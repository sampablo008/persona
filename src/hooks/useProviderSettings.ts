"use client";

import { useCallback, useEffect, useState } from "react";
import type { ProviderEnvStatus } from "@/lib/providerEnv";

export function useProviderSettings() {
  const [providers, setProviders] = useState<ProviderEnvStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/settings/providers");
      if (!res.ok) throw new Error("Failed to load provider settings");
      const json = (await res.json()) as { providers: ProviderEnvStatus[] };
      setProviders(json.providers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/settings/providers");
        if (!res.ok) throw new Error("Failed to load provider settings");
        const json = (await res.json()) as { providers: ProviderEnvStatus[] };
        if (!cancelled) setProviders(json.providers);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const missing = providers.filter((p) => !p.configured);
  const configured = providers.filter((p) => p.configured);

  return { providers, configured, missing, isLoading, error, refetch };
}
