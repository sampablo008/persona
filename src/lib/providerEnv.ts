import "server-only";

import { isOpenRouterConfigured } from "@/lib/openrouter";
import {
  PROVIDER_ENV_KEYS,
  PROVIDER_LABELS,
} from "@/lib/providerConstants";
import type { Provider } from "@/schemas/enums";

export { PROVIDER_ENV_KEYS, PROVIDER_LABELS } from "@/lib/providerConstants";

export type ProviderEnvStatus = {
  id: Provider;
  label: string;
  envKey: string;
  configured: boolean;
};

export function getProviderEnvStatus(): ProviderEnvStatus[] {
  const configured: Record<Provider, boolean> = {
    openrouter: isOpenRouterConfigured(),
  };

  return (Object.keys(PROVIDER_ENV_KEYS) as Provider[]).map((id) => ({
    id,
    label: PROVIDER_LABELS[id],
    envKey: PROVIDER_ENV_KEYS[id],
    configured: configured[id],
  }));
}

export function isProviderConfigured(provider: Provider): boolean {
  return getProviderEnvStatus().find((p) => p.id === provider)?.configured ?? false;
}
