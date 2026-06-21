import { z } from "zod";

export const ChatRequestSchema = z.object({
  agentId: z.string().min(1),
  sessionId: z.string().min(1).optional(),
  messages: z.array(z.looseObject({})),
  id: z.string().optional(),
  trigger: z.string().optional(),
  messageId: z.string().optional(),
});

export type ChatRequest = z.infer<typeof ChatRequestSchema>;
