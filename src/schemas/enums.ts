import { z } from "zod";

export const ProviderEnum = z.enum(["openrouter"]);
export type Provider = z.infer<typeof ProviderEnum>;

export const ToolEnum = z.enum([
  "capture_lead",
  "book_meeting",
  "escalate_to_human",
]);
export type AgentTool = z.infer<typeof ToolEnum>;
