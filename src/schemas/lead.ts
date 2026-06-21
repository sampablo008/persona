import { z } from "zod";

export const LeadSchema = z.object({
  id: z.string().min(1),
  agentId: z.string().min(1),
  sessionId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  notes: z.string().default(""),
  createdAt: z.string().datetime(),
});

export const CreateLeadSchema = LeadSchema.omit({
  id: true,
  createdAt: true,
});

export type Lead = z.infer<typeof LeadSchema>;
export type CreateLeadInput = z.infer<typeof CreateLeadSchema>;
