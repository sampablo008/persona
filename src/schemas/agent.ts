import { z } from "zod";
import { ProviderEnum, ToolEnum } from "@/schemas/enums";
import {
  CommunicationStyleSchema,
  DEFAULT_COMMUNICATION_STYLE,
} from "@/schemas/style";
import {
  GOAL_CORE_MAX_CHARS,
  GOAL_RAW_MAX_CHARS,
  PERSONA_CORE_MAX_CHARS,
  PERSONA_RAW_MAX_CHARS,
} from "@/lib/personaConstants";

const agentFields = {
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  personaRaw: z.string().min(1).max(PERSONA_RAW_MAX_CHARS),
  personaCore: z.string().min(1).max(PERSONA_CORE_MAX_CHARS),
  goal: z.string().min(1).max(GOAL_RAW_MAX_CHARS),
  goalCore: z.string().min(1).max(GOAL_CORE_MAX_CHARS),
  provider: ProviderEnum,
  model: z.string().min(1),
  temperature: z.number().min(0).max(2).default(0.7),
  tools: z.array(ToolEnum).default([]),
  greeting: z.string().min(1).max(1000),
  communicationStyle: CommunicationStyleSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
};

export const AgentSchema = z
  .object({
    ...agentFields,
    /** @deprecated Legacy field — migrated to personaRaw/personaCore on read */
    persona: z.string().optional(),
  })
  .transform((data) => {
    const personaRaw =
      data.personaRaw ??
      (typeof data.persona === "string" ? data.persona : "");
    const personaCore =
      data.personaCore ??
      personaRaw.slice(0, PERSONA_CORE_MAX_CHARS);
    const goalCore =
      data.goalCore ?? data.goal.slice(0, GOAL_CORE_MAX_CHARS);
    const communicationStyle = CommunicationStyleSchema.parse(
      data.communicationStyle ?? DEFAULT_COMMUNICATION_STYLE,
    );

    return {
      id: data.id,
      name: data.name,
      personaRaw,
      personaCore,
      goal: data.goal,
      goalCore,
      provider: data.provider,
      model: data.model,
      temperature: data.temperature,
      tools: data.tools,
      greeting: data.greeting,
      communicationStyle,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  });

export const CreateAgentSchema = z.object({
  name: agentFields.name,
  personaRaw: agentFields.personaRaw,
  goal: agentFields.goal,
  provider: agentFields.provider,
  model: agentFields.model,
  temperature: agentFields.temperature,
  tools: agentFields.tools,
  greeting: agentFields.greeting,
  communicationStyle: CommunicationStyleSchema,
});

export const UpdateAgentSchema = CreateAgentSchema.partial();

export type Agent = z.infer<typeof AgentSchema>;
export type CreateAgentInput = z.infer<typeof CreateAgentSchema>;
export type UpdateAgentInput = z.infer<typeof UpdateAgentSchema>;
