"use client";

import { useCallback, useEffect, useState } from "react";
import type { WaChat } from "@/schemas/wa";

export function useWaChats(accountId: string | null, search = "") {
  const [data, setData] = useState<WaChat[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!accountId) {
      setData([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/wa/accounts/${accountId}/chats${params}`);
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error ?? "Failed to load chats");
      }
      const json = (await res.json()) as WaChat[];
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, [accountId, search]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { data, isLoading, error, refetch };
}
