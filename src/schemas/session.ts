import { z } from "zod";

export const SessionMetaSchema = z.object({
  id: z.string().min(1),
  agentId: z.string().min(1),
  createdAt: z.string().datetime(),
  lastActiveAt: z.string().datetime(),
  escalated: z.boolean().optional(),
});

export type SessionMeta = z.infer<typeof SessionMetaSchema>;
