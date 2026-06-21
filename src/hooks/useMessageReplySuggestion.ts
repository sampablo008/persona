"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MessageReplySuggestion = {
  context_summary: string;
  reply: string;
  persona_id: string | null;
  persona_name: string | null;
  model: string;
  target_message_id: string;
};

export type MessageReplyState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; suggestion: MessageReplySuggestion }
  | { kind: "error"; message: string };

export function useMessageReplySuggestion(messageId: string | null, enabled: boolean) {
  const [state, setState] = useState<MessageReplyState>({ kind: "idle" });
  const inflight = useRef<string | null>(null);

  const fetchSuggestion = useCallback(async (id: string) => {
    inflight.current = id;
    setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/wa/messages/${id}/reply-suggestion`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        suggestion?: MessageReplySuggestion;
        error?: string;
      };
      if (inflight.current !== id) return;
      if (!res.ok || !data.suggestion) {
        setState({
          kind: "error",
          message: data.error ?? "Could not generate a reply",
        });
        return;
      }
      setState({ kind: "ready", suggestion: data.suggestion });
    } catch (err) {
      if (inflight.current !== id) return;
      setState({
        kind: "error",
        message: err instanceof Error ? err.message : "Network error",
      });
    }
  }, []);

  useEffect(() => {
    if (!messageId || !enabled) {
      inflight.current = null;
      setState({ kind: "idle" });
      return;
    }
    void fetchSuggestion(messageId);
  }, [messageId, enabled, fetchSuggestion]);

  const regenerate = useCallback(() => {
    if (!messageId || !enabled) return;
    void fetchSuggestion(messageId);
  }, [messageId, enabled, fetchSuggestion]);

  return { state, regenerate };
}
