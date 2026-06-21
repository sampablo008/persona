import { tool, zodSchema, type ToolSet } from "ai";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { leadRepo } from "@/repositories/leadRepo";
import { sessionRepo } from "@/repositories/sessionRepo";
import type { Agent } from "@/schemas/agent";

type ToolContext = {
  agentId: string;
  sessionId: string;
};

async function withToolLogging<T>(
  name: string,
  ctx: ToolContext,
  input: unknown,
  fn: () => Promise<T>,
): Promise<T> {
  logger.toolCall(name, {
    agentId: ctx.agentId,
    sessionId: ctx.sessionId,
    input,
  });
  try {
    const result = await fn();
    logger.toolResult(name, {
      agentId: ctx.agentId,
      sessionId: ctx.sessionId,
      success: true,
    });
    return result;
  } catch (err) {
    logger.toolResult(name, {
      agentId: ctx.agentId,
      sessionId: ctx.sessionId,
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    });
    throw err;
  }
}

export function buildTools(agent: Agent, ctx: ToolContext): ToolSet {
  const enabled = new Set(agent.tools);
  const tools: ToolSet = {};

  if (enabled.has("capture_lead")) {
    tools.capture_lead = tool({
      description:
        "Capture lead contact information when the visitor shares their details.",
      inputSchema: zodSchema(
        z.object({
          name: z.string().min(1),
          email: z.string().email(),
          phone: z.string().optional(),
          notes: z.string().optional(),
        }),
      ),
      execute: async (input) =>
        withToolLogging("capture_lead", ctx, input, async () => {
          const { name, email, phone, notes } = input;
          const lead = await leadRepo.create({
            agentId: ctx.agentId,
            sessionId: ctx.sessionId,
            name,
            email,
            phone,
            notes: notes ?? "",
          });
          return {
            success: true,
            leadId: lead.id,
            message: `Thanks ${name}! We have your details and will follow up at ${email}.`,
          };
        }),
    });
  }

  if (enabled.has("book_meeting")) {
    tools.book_meeting = tool({
      description: "Help the visitor book a meeting (placeholder flow).",
      inputSchema: zodSchema(
        z.object({
          preferredTime: z.string().optional(),
          timezone: z.string().optional(),
        }),
      ),
      execute: async (input) =>
        withToolLogging("book_meeting", ctx, input, async () => {
          const { preferredTime, timezone } = input;
          return {
            success: true,
            message: `Meeting booking is not fully integrated yet. Please share your availability${preferredTime ? ` (${preferredTime})` : ""}${timezone ? ` in ${timezone}` : ""}, and a team member will confirm shortly.`,
          };
        }),
    });
  }

  if (enabled.has("escalate_to_human")) {
    tools.escalate_to_human = tool({
      description: "Escalate the conversation to a human teammate.",
      inputSchema: zodSchema(
        z.object({
          reason: z.string().min(1),
        }),
      ),
      execute: async (input) =>
        withToolLogging("escalate_to_human", ctx, input, async () => {
          const { reason } = input;
          await sessionRepo.setEscalated(ctx.sessionId);
          return {
            success: true,
            message: `I've flagged this conversation for a human teammate. Reason: ${reason}. Someone will follow up soon.`,
          };
        }),
    });
  }

  return tools;
}
