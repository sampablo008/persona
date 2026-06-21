import { nanoid } from "nanoid";
import { redis } from "@/lib/redis";
import { LeadSchema, type CreateLeadInput, type Lead } from "@/schemas/lead";

function leadKey(id: string) {
  return `lead:${id}`;
}

function agentLeadsKey(agentId: string) {
  return `agent:${agentId}:leads`;
}

export const leadRepo = {
  async create(input: CreateLeadInput): Promise<Lead> {
    const lead: Lead = {
      ...input,
      id: nanoid(),
      notes: input.notes ?? "",
      createdAt: new Date().toISOString(),
    };

    await redis.set(leadKey(lead.id), JSON.stringify(lead));
    await redis.rpush(agentLeadsKey(input.agentId), lead.id);
    return lead;
  },

  async get(id: string): Promise<Lead | null> {
    const raw = await redis.get<string>(leadKey(id));
    if (!raw) return null;
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return LeadSchema.parse(data);
  },

  async listByAgent(agentId: string): Promise<Lead[]> {
    const ids = await redis.lrange(agentLeadsKey(agentId), 0, -1);
    if (!ids.length) return [];

    const leads = await Promise.all(
      ids.map(async (id) => {
        const raw = await redis.get<string>(leadKey(String(id)));
        if (!raw) return null;
        const data = typeof raw === "string" ? JSON.parse(raw) : raw;
        return LeadSchema.safeParse(data);
      }),
    );

    const parsed: Lead[] = [];
    for (const result of leads) {
      if (result?.success) parsed.push(result.data);
    }
    return parsed.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },
};
