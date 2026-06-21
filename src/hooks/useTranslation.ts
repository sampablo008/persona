"use client";

import { useEffect, useState } from "react";
import type { TranslateResponse } from "@/schemas/translate";

const clientCache = new Map<string, TranslateResponse>();

export type TranslationState = {
  isLoading: boolean;
  isEnglish: boolean;
  translated: string | null;
};

export type TranslationContext = {
  referenceText?: string;
  chatId?: string;
  personaId?: string;
};

function cacheKey(text: string, context?: TranslationContext): string {
  const ref = context?.referenceText?.trim();
  const scope = context?.chatId ?? context?.personaId ?? "";
  const body = ref ? `${text}\n---\n${ref}` : text;
  return scope ? `${scope}\n---\n${body}` : body;
}

export function useTranslation(
  text: string,
  enabled: boolean,
  context?: TranslationContext,
): TranslationState {
  const trimmed = text.trim();
  const key = cacheKey(trimmed, context);
  const [state, setState] = useState<TranslationState>(() => {
    if (!enabled || !trimmed) {
      return { isLoading: false, isEnglish: true, translated: null };
    }
    const cached = clientCache.get(key);
    if (!cached) {
      return { isLoading: true, isEnglish: true, translated: null };
    }
    return {
      isLoading: false,
      isEnglish: cached.isEnglish,
      translated: cached.translated ?? null,
    };
  });

  useEffect(() => {
    if (!enabled || !trimmed) {
      setState({ isLoading: false, isEnglish: true, translated: null });
      return;
    }

    if (!context?.chatId && !context?.personaId) {
      setState({ isLoading: false, isEnglish: true, translated: null });
      return;
    }

    const cached = clientCache.get(key);
    if (cached) {
      setState({
        isLoading: false,
        isEnglish: cached.isEnglish,
        translated: cached.translated ?? null,
      });
      return;
    }

    let cancelled = false;
    setState({ isLoading: true, isEnglish: true, translated: null });

    async function load() {
      try {
        const body: {
          text: string;
          referenceText?: string;
          chatId?: string;
          personaId?: string;
        } = { text: trimmed };
        const ref = context?.referenceText?.trim();
        if (ref) body.referenceText = ref;
        if (context?.chatId) body.chatId = context.chatId;
        if (context?.personaId) body.personaId = context.personaId;

        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as TranslateResponse;
        if (cancelled) return;
        clientCache.set(key, json);
        setState({
          isLoading: false,
          isEnglish: json.isEnglish,
          translated: json.translated ?? null,
        });
      } catch {
        if (!cancelled) {
          setState({ isLoading: false, isEnglish: true, translated: null });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [trimmed, enabled, key, context?.referenceText, context?.chatId, context?.personaId]);

  return state;
}
