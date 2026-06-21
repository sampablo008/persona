import type { Provider } from "@/schemas/enums";

export const DEFAULT_MODELS: Record<Provider, string> = {
  openrouter: "openai/gpt-4o-mini",
};

export const PROVIDER_ENV_KEYS: Record<Provider, string> = {
  openrouter: "OPENROUTER_API_KEY",
};

export const PROVIDER_LABELS: Record<Provider, string> = {
  openrouter: "OpenRouter",
};
