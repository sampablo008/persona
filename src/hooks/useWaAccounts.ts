"use client";

import { useCallback, useEffect, useState } from "react";
import type { WaAccount } from "@/schemas/wa";

export function useWaAccounts() {
  const [data, setData] = useState<WaAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/wa/accounts");
      if (res.status === 401) throw new Error("Sign in to manage WhatsApp accounts");
      if (res.status === 503) throw new Error("WhatsApp is not configured yet");
      if (!res.ok) throw new Error("Failed to load accounts");
      const json = (await res.json()) as WaAccount[];
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { data, isLoading, error, refetch };
}
