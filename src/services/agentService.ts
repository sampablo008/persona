import { nanoid } from "nanoid";
import { NotFoundError } from "@/lib/errors";
import { agentRepo } from "@/repositories/agentRepo";
import {
  CreateAgentSchema,
  UpdateAgentSchema,
  type Agent,
  type CreateAgentInput,
  type UpdateAgentInput,
} from "@/schemas/agent";
import { personaIngestService } from "@/services/personaIngestService";

export const agentService = {
  async createAgent(input: CreateAgentInput): Promise<Agent> {
    const parsed = CreateAgentSchema.parse(input);
    const id = nanoid();
    const { personaCore, goalCore } = await personaIngestService.ingest({
      agentId: id,
      name: parsed.name,
      personaRaw: parsed.personaRaw,
      goal: parsed.goal,
      provider: parsed.provider,
      model: parsed.model,
    });
    return agentRepo.create({
      ...parsed,
      id,
      personaCore,
      goalCore,
    });
  },

  async listAgents(): Promise<Agent[]> {
    return agentRepo.list();
  },

  async getAgent(id: string): Promise<Agent> {
    const agent = await agentRepo.get(id);
    if (!agent) throw new NotFoundError(`Agent not found: ${id}`);
    return agent;
  },

  async updateAgent(id: string, patch: UpdateAgentInput): Promise<Agent> {
    const parsed = UpdateAgentSchema.parse(patch);
    const existing = await agentRepo.get(id);
    if (!existing) throw new NotFoundError(`Agent not found: ${id}`);

    const personaOrGoalChanged =
      (parsed.personaRaw !== undefined &&
        parsed.personaRaw !== existing.personaRaw) ||
      (parsed.goal !== undefined && parsed.goal !== existing.goal);

    let personaCore = existing.personaCore;
    let goalCore = existing.goalCore;

    if (personaOrGoalChanged) {
      const ingested = await personaIngestService.ingest({
        agentId: id,
        name: parsed.name ?? existing.name,
        personaRaw: parsed.personaRaw ?? existing.personaRaw,
        goal: parsed.goal ?? existing.goal,
        provider: parsed.provider ?? existing.provider,
        model: parsed.model ?? existing.model,
      });
      personaCore = ingested.personaCore;
      goalCore = ingested.goalCore;
    }

    const updated = await agentRepo.update(id, {
      ...parsed,
      personaCore,
      goalCore,
    });
    if (!updated) throw new NotFoundError(`Agent not found: ${id}`);
    return updated;
  },

  async deleteAgent(id: string): Promise<void> {
    const removed = await agentRepo.remove(id);
    if (!removed) throw new NotFoundError(`Agent not found: ${id}`);
    await personaIngestService.remove(id);
  },
};
