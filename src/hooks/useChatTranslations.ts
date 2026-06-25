"use client";

import { useEffect, useRef, useState } from "react";
import { isWithinTranslateWindow } from "@/lib/translationConstants";
import type { WaMessage } from "@/schemas/wa";

type Translations = Record<string, { translation_en: string; translated_lang: string }>;

/** Display text the operator sees for a message (mirrors MessageBubble). */
function displayText(m: WaMessage): string {
  return (m.body ?? m.transcript ?? "").trim();
}

/** Media still being enriched — no stable text to translate yet, so skip. */
function mediaPending(m: WaMessage): boolean {
  return Boolean(
    (m.message_type === "audio" && m.media_url && !m.transcript) ||
      (m.message_type === "image" && m.media_url && !m.body?.trim()),
  );
}

/** True when a message needs translating and hasn't been yet. */
export function needsTranslation(m: WaMessage): boolean {
  return (
    !m.from_me &&
    m.translation_en == null &&
    !mediaPending(m) &&
    isWithinTranslateWindow(m.timestamp) &&
    displayText(m).length > 0
  );
}

/**
 * Translate inbound messages for a chat in a single batched call, then persist
 * the result on each row (server-side). Already-translated messages carry
 * `translation_en` from the DB, so a re-opened chat translates nothing.
 *
 * Returns the set of message ids currently in flight (for a "translating…" hint).
 */
export function useChatTranslations(
  chatId: string | null,
  messages: WaMessage[],
  patchTranslations: (t: Translations) => void,
): Set<string> {
  const requested = useRef<Set<string>>(new Set());
  const [pending, setPending] = useState<Set<string>>(new Set());

  // New chat → forget what we asked for in the previous one.
  useEffect(() => {
    requested.current = new Set();
    setPending(new Set());
  }, [chatId]);

  useEffect(() => {
    if (!chatId) return;

    const ids = messages
      .filter((m) => needsTranslation(m) && !requested.current.has(m.id))
      .map((m) => m.id);
    if (ids.length === 0) return;

    for (const id of ids) requested.current.add(id);
    setPending((prev) => new Set([...prev, ...ids]));

    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(`/api/wa/chats/${chatId}/translate`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageIds: ids }),
        });
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as { translations: Translations };
        if (cancelled) return;
        patchTranslations(json.translations);
      } catch {
        // Network/transient error — drop from requested so a later render retries.
        for (const id of ids) requested.current.delete(id);
      } finally {
        if (!cancelled) {
          setPending((prev) => {
            const next = new Set(prev);
            for (const id of ids) next.delete(id);
            return next;
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chatId, messages, patchTranslations]);

  return pending;
}
