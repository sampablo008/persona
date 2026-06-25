"use client";

import { useCallback, useEffect, useState } from "react";
import type { WaMessage } from "@/schemas/wa";

export function useWaMessages(chatId: string | null) {
  const [data, setData] = useState<WaMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const refetch = useCallback(async () => {
    if (!chatId) {
      setData([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/wa/chats/${chatId}/messages?limit=50`);
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error ?? "Failed to load messages");
      }
      const json = (await res.json()) as WaMessage[];
      setData(json);
      setHasMore(json.length >= 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, [chatId]);

  const loadMore = useCallback(async () => {
    if (!chatId || data.length === 0) return;
    const oldest = data[0];
    if (!oldest) return;

    const res = await fetch(
      `/api/wa/chats/${chatId}/messages?limit=50&before=${encodeURIComponent(oldest.timestamp)}`,
    );
    if (!res.ok) return;
    const older = (await res.json()) as WaMessage[];
    setHasMore(older.length >= 50);
    if (older.length > 0) {
      setData((prev) => [...older, ...prev]);
    }
  }, [chatId, data]);

  const appendMessage = useCallback((msg: WaMessage) => {
    setData((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  }, []);

  const updateMessage = useCallback((msg: WaMessage) => {
    setData((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
  }, []);

  const patchTranslations = useCallback(
    (translations: Record<string, { translation_en: string; translated_lang: string }>) => {
      setData((prev) =>
        prev.map((m) => {
          const t = translations[m.id];
          return t ? { ...m, translation_en: t.translation_en, translated_lang: t.translated_lang } : m;
        }),
      );
    },
    [],
  );

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    data,
    isLoading,
    error,
    hasMore,
    refetch,
    loadMore,
    appendMessage,
    updateMessage,
    patchTranslations,
    setData,
  };
}
