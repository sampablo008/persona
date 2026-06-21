import { redis, redisDelRequired, redisGetSafe, redisSetSafe } from "@/lib/redis";
import {
  PersonaChunkListSchema,
  type PersonaChunk,
} from "@/schemas/persona";

function chunksKey(agentId: string) {
  return `agent:${agentId}:persona:chunks`;
}

export const personaChunkRepo = {
  async set(agentId: string, chunks: PersonaChunk[]): Promise<void> {
    await redisSetSafe(chunksKey(agentId), JSON.stringify(chunks));
  },

  async get(agentId: string): Promise<PersonaChunk[]> {
    const raw = await redisGetSafe<string>(chunksKey(agentId));
    if (!raw) return [];
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return PersonaChunkListSchema.parse(data);
  },

  async remove(agentId: string): Promise<void> {
    try {
      await redisDelRequired(chunksKey(agentId));
    } catch {
      // Best-effort cleanup when Redis is read-only or unavailable.
    }
  },
};
