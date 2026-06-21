import "server-only";

import type { LanguageModel } from "ai";
import { getOpenRouterProvider } from "@/lib/openrouter";
import type { Provider } from "@/schemas/enums";

export function getModel(provider: Provider, model: string): LanguageModel {
  switch (provider) {
    case "openrouter":
      return getOpenRouterProvider()(model);
    default: {
      const _exhaustive: never = provider;
      throw new Error(`Unknown provider: ${_exhaustive}`);
    }
  }
}

export { getOpenRouterProvider, isOpenRouterConfigured } from "@/lib/openrouter";
