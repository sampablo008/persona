"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AiSuggestion, WaMessage } from "@/schemas/wa";

export type ChatSuggestionState = AiSuggestion | "loading" | null | "error";

function messageReady(msg: WaMessage): boolean {
  const hasText = Boolean(msg.body?.trim() || msg.transcript?.trim());
  const mediaPending =
    (msg.message_type === "audio" && msg.media_url && !msg.transcript) ||
    (msg.message_type === "image" && msg.media_url && !msg.body?.trim());
  return hasText && !mediaPending;
}

function latestInbound(messages: WaMessage[]): WaMessage | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!m || m.from_me || !messageReady(m)) continue;
    return m;
  }
  return null;
}

/** Last ready message in either direction — the anchor we draft the next reply from. */
function latestReady(messages: WaMessage[]): WaMessage | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!m || !messageReady(m)) continue;
    return m;
  }
  return null;
}

export function useChatSuggestion(
  chatId: string | null,
  messages: WaMessage[],
  aiEnabled: boolean,
) {
  const [state, setState] = useState<ChatSuggestionState>(null);
  const inflight = useRef(false);

  const inbound = useMemo(() => latestInbound(messages), [messages]);
  const inboundId = inbound?.id ?? null;

  // Anchor on the last ready message in either direction. When it's our own
  // message, the backend drafts a follow-up so suggestions keep coming without
  // waiting for them to reply.
  const anchor = useMemo(() => latestReady(messages), [messages]);
  const anchorId = anchor?.id ?? null;

  const fetchCached = useCallback(async (id: string) => {
    const res = await fetch(`/api/wa/chats/${id}/suggestions`);
    if (!res.ok) return null;
    const data = (await res.json()) as { suggestion: AiSuggestion | null };
    return data.suggestion;
  }, []);

  const generate = useCallback(async (id: string, force = false) => {
    if (inflight.current) return;
    inflight.current = true;
    setState("loading");

    try {
      const url = force
        ? `/api/wa/chats/${id}/suggestions?force=true`
        : `/api/wa/chats/${id}/suggestions`;
      const res = await fetch(url, { method: "POST" });
      const data = (await res.json()) as { suggestion?: AiSuggestion; error?: string };
      if (!res.ok) {
        setState("error");
        return;
      }
      if (data.suggestion) {
        setState(data.suggestion);
      }
    } finally {
      inflight.current = false;
    }
  }, []);

  const loadOrGenerate = useCallback(
    async (id: string, latestMessageId: string) => {
      const cached = await fetchCached(id);
      if (cached?.latest_message_id === latestMessageId && cached.reply.trim()) {
        setState(cached);
        return;
      }
      await generate(id);
    },
    [fetchCached, generate],
  );

  useEffect(() => {
    setState(null);
  }, [chatId]);

  useEffect(() => {
    // Need an active chat, AI on, at least one inbound message to ground the
    // conversation, and a latest message to anchor on.
    if (!chatId || !aiEnabled || !inboundId || !anchorId) {
      setState(null);
      return;
    }

    void loadOrGenerate(chatId, anchorId);
  }, [chatId, aiEnabled, inboundId, anchorId, loadOrGenerate]);

  const regenerate = useCallback(() => {
    if (!chatId) return;
    void generate(chatId, true);
  }, [chatId, generate]);

  return { suggestion: state, regenerate, latestInbound: inbound };
}
