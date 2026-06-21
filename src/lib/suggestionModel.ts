import "server-only";

import type { LanguageModel } from "ai";
import { getModel } from "@/lib/providers";
import { isProviderConfigured } from "@/lib/providerEnv";
import type { Agent } from "@/schemas/agent";
import type { Provider } from "@/schemas/enums";

export type PersonaModelInfo = {
  model: LanguageModel;
  modelId: string;
  provider: Provider;
};

/** LLM for a persona — uses provider/model set on the agent only. */
export function resolvePersonaModel(agent: Agent | null): PersonaModelInfo | null {
  if (!agent) return null;
  if (!isProviderConfigured(agent.provider)) return null;

  return {
    model: getModel(agent.provider, agent.model),
    modelId: agent.model,
    provider: agent.provider,
  };
}

/** @deprecated Use resolvePersonaModel */
export const resolveSuggestionModel = resolvePersonaModel;

export type SuggestionModelInfo = PersonaModelInfo;
