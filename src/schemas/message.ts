import { z } from "zod";

export const MessageRoleEnum = z.enum(["user", "assistant", "tool"]);

export const MessageSchema = z.object({
  id: z.string().min(1),
  role: MessageRoleEnum,
  content: z.string(),
  toolCalls: z.unknown().optional(),
  createdAt: z.string().datetime(),
});

export type Message = z.infer<typeof MessageSchema>;
export type MessageRole = z.infer<typeof MessageRoleEnum>;
