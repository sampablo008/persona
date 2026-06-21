import { nanoid } from "nanoid";
import {
  redis,
  redisDelRequired,
  redisGetSafe,
  redisSaddRequired,
  redisSetRequired,
  redisSremRequired,
} from "@/lib/redis";
import {
  AgentSchema,
  type Agent,
  type CreateAgentInput,
  type UpdateAgentInput,
} from "@/schemas/agent";

const INDEX_KEY = "agents:index";

function agentKey(id: string) {
  return `agent:${id}`;
}

type CreateAgentPayload = CreateAgentInput & {
  personaCore: string;
  goalCore: string;
  id?: string;
};

export const agentRepo = {
  async create(input: CreateAgentPayload): Promise<Agent> {
    const now = new Date().toISOString();
    const agent: Agent = {
      ...input,
      id: input.id ?? nanoid(),
      temperature: input.temperature ?? 0.7,
      tools: input.tools ?? [],
      createdAt: now,
      updatedAt: now,
    };

    await redisSetRequired(agentKey(agent.id), JSON.stringify(agent));
    await redisSaddRequired(INDEX_KEY, agent.id);
    return agent;
  },

  async get(id: string): Promise<Agent | null> {
    const raw = await redis.get<string>(agentKey(id));
    if (!raw) return null;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return AgentSchema.parse(data);
  },

  async list(): Promise<Agent[]> {
    const ids = await redis.smembers(INDEX_KEY);
    if (!ids.length) return [];

    const agents = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<string>(agentKey(id));
        if (!raw) return null;
        const data = typeof raw === "string" ? JSON.parse(raw) : raw;
        return AgentSchema.safeParse(data);
      }),
    );

    const parsed: Agent[] = [];
    for (const result of agents) {
      if (result?.success) parsed.push(result.data);
    }
    return parsed.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  async update(
    id: string,
    patch: UpdateAgentInput & { personaCore?: string; goalCore?: string },
  ): Promise<Agent | null> {
    const existing = await this.get(id);
    if (!existing) return null;

    const updated: Agent = {
      ...existing,
      ...patch,
      id: existing.id,
      updatedAt: new Date().toISOString(),
    };

    await redisSetRequired(agentKey(id), JSON.stringify(updated));
    return updated;
  },

  async remove(id: string): Promise<boolean> {
    const raw = await redisGetSafe<string>(agentKey(id));
    if (!raw) return false;
    await redisDelRequired(agentKey(id));
    await redisSremRequired(INDEX_KEY, id);
    return true;
  },
};
