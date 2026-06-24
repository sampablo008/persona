"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WaAccount } from "@/schemas/wa";

export function useWaAccounts() {
  const [data, setData] = useState<WaAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const refetch = useCallback(async () => {
    // Only show the loading state on the first fetch. Background polls (e.g.
    // while a QR is pending) must not toggle isLoading, or the page swaps to a
    // skeleton on every poll and appears to constantly reload.
    if (!hasLoadedRef.current) setIsLoading(true);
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
      hasLoadedRef.current = true;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { data, isLoading, error, refetch };
}
