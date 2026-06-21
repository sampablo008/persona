import "server-only";

import type { Provider } from "@/schemas/enums";
import { personaChunkRepo } from "@/repositories/personaChunkRepo";
import { personaCompileService } from "@/services/personaCompileService";
import { chunkPersonaRaw } from "@/services/personaChunkService";

export const personaIngestService = {
  async ingest(input: {
    agentId: string;
    name: string;
    personaRaw: string;
    goal: string;
    provider: Provider;
    model: string;
  }): Promise<{ personaCore: string; goalCore: string }> {
    const [compiled] = await Promise.all([
      personaCompileService.compile({
        name: input.name,
        personaRaw: input.personaRaw,
        goal: input.goal,
        provider: input.provider,
        model: input.model,
      }),
      (async () => {
        const chunks = chunkPersonaRaw(input.personaRaw);
        await personaChunkRepo.set(input.agentId, chunks);
      })(),
    ]);

    return compiled;
  },

  async remove(agentId: string): Promise<void> {
    await personaChunkRepo.remove(agentId);
  },
};
