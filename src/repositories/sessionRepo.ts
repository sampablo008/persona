import { nanoid } from "nanoid";
import { redis } from "@/lib/redis";
import { MessageSchema, type Message } from "@/schemas/message";
import { SessionMetaSchema, type SessionMeta } from "@/schemas/session";

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

function metaKey(sessionId: string) {
  return `session:${sessionId}:meta`;
}

function messagesKey(sessionId: string) {
  return `session:${sessionId}:messages`;
}

export const sessionRepo = {
  async create(agentId: string, id = nanoid()): Promise<SessionMeta> {
    const now = new Date().toISOString();
    const session: SessionMeta = {
      id,
      agentId,
      createdAt: now,
      lastActiveAt: now,
    };

    await redis.set(metaKey(session.id), JSON.stringify(session), {
      ex: SESSION_TTL_SECONDS,
    });
    return session;
  },

  async getMeta(id: string): Promise<SessionMeta | null> {
    const raw = await redis.get<string>(metaKey(id));
    if (!raw) return null;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return SessionMetaSchema.parse(data);
  },

  async appendMessage(sessionId: string, message: Message): Promise<void> {
    await redis.rpush(messagesKey(sessionId), JSON.stringify(message));
    await this.touch(sessionId);
  },

  async getMessages(sessionId: string, limit = 50): Promise<Message[]> {
    const rawMessages = await redis.lrange(messagesKey(sessionId), -limit, -1);
    if (!rawMessages.length) return [];

    return rawMessages.map((raw) => {
      const data = typeof raw === "string" ? JSON.parse(raw) : raw;
      return MessageSchema.parse(data);
    });
  },

  async touch(sessionId: string): Promise<void> {
    const now = new Date().toISOString();
    const meta = await this.getMeta(sessionId);
    if (!meta) return;

    const updated: SessionMeta = { ...meta, lastActiveAt: now };
    await redis.set(metaKey(sessionId), JSON.stringify(updated), {
      ex: SESSION_TTL_SECONDS,
    });
    await redis.expire(messagesKey(sessionId), SESSION_TTL_SECONDS);
  },

  async setEscalated(sessionId: string): Promise<void> {
    const meta = await this.getMeta(sessionId);
    if (!meta) return;

    const updated: SessionMeta = { ...meta, escalated: true };
    await redis.set(metaKey(sessionId), JSON.stringify(updated), {
      ex: SESSION_TTL_SECONDS,
    });
  },
};
