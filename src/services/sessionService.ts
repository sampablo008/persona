import { NotFoundError } from "@/lib/errors";
import { sessionRepo } from "@/repositories/sessionRepo";
import type { SessionMeta } from "@/schemas/session";

export const sessionService = {
  async getOrCreateSession(
    sessionId: string | undefined,
    agentId: string,
  ): Promise<SessionMeta> {
    if (sessionId) {
      const existing = await sessionRepo.getMeta(sessionId);
      if (existing) {
        if (existing.agentId !== agentId) {
          throw new NotFoundError("Session not found for this agent");
        }
        await sessionRepo.touch(sessionId);
        return existing;
      }

      return sessionRepo.create(agentId, sessionId);
    }

    return sessionRepo.create(agentId);
  },

  async getMessages(sessionId: string) {
    return sessionRepo.getMessages(sessionId);
  },
};
