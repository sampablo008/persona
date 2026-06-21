import { leadRepo } from "@/repositories/leadRepo";
import { CreateLeadSchema, type CreateLeadInput, type Lead } from "@/schemas/lead";

export const leadService = {
  async captureLead(input: CreateLeadInput): Promise<Lead> {
    const parsed = CreateLeadSchema.parse(input);
    return leadRepo.create(parsed);
  },

  async listLeads(agentId: string): Promise<Lead[]> {
    return leadRepo.listByAgent(agentId);
  },
};
