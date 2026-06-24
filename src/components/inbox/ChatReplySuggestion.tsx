"use client";

import { useTranslation } from "@/hooks/useTranslation";
import type { ChatSuggestionState } from "@/hooks/useChatSuggestion";

type ChatReplySuggestionProps = {
  chatId: string;
  state: ChatSuggestionState;
  /** Latest inbound message — used to show English review when the chat is not in English. */
  referenceText?: string | null;
  onUseReply: (text: string) => void;
  onRegenerate: () => void;
};

export function ChatReplySuggestion({
  chatId,
  state,
  referenceText,
  onUseReply,
  onRegenerate,
}: ChatReplySuggestionProps) {
  if (!state) return null;

  if (state === "loading") {
    return (
      <div className="border-t border-border bg-primary/5 px-3 py-2">
        <p className="text-xs text-muted-fg">Summarizing chat and drafting a reply…</p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-border bg-primary/5 px-3 py-2">
        <span className="text-xs text-destructive">Could not generate a reply suggestion</span>
        <button
          type="button"
          onClick={onRegenerate}
          className="text-xs text-primary hover:underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <SuggestionCard
      chatId={chatId}
      state={state}
      referenceText={referenceText}
      onUseReply={onUseReply}
      onRegenerate={onRegenerate}
    />
  );
}

function SuggestionCard({
  chatId,
  state,
  referenceText,
  onUseReply,
  onRegenerate,
}: {
  chatId: string;
  state: Exclude<ChatSuggestionState, "loading" | "error" | null>;
  referenceText?: string | null;
  onUseReply: (text: string) => void;
  onRegenerate: () => void;
}) {
  const ref = referenceText?.trim() || undefined;
  const { isLoading, isEnglish, translated } = useTranslation(state.reply, true, {
    chatId,
    referenceText: ref,
  });
  const showEnglish = !isEnglish && Boolean(translated);

  return (
    <div className="space-y-2 border-t border-border bg-primary/5 px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-medium text-primary">
            Suggested reply
            {state.persona_name ? (
              <span className="ml-1 font-normal text-primary">
                · {state.persona_name}
              </span>
            ) : null}
          </p>
          {state.context_summary ? (
            <p className="text-xs text-muted-fg">{state.context_summary}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          className="shrink-0 text-xs text-primary hover:underline"
        >
          Regenerate
        </button>
      </div>
      <button
        type="button"
        onClick={() => onUseReply(state.reply)}
        className="w-full rounded-lg border border-primary/30 bg-surface px-3 py-2.5 text-left text-sm text-foreground transition hover:border-primary/50 hover:bg-primary/10"
      >
        <span className="block whitespace-pre-wrap">{state.reply}</span>
        {isLoading ? (
          <span className="mt-1.5 block text-xs text-muted-fg">translating for review…</span>
        ) : null}
        {showEnglish ? (
          <span className="mt-1.5 block border-t border-primary/30 pt-1.5 text-xs text-muted-fg">
            <span className="font-medium text-primary">In English:</span>{" "}
            {translated}
          </span>
        ) : null}
      </button>
      <p className="text-[11px] text-muted-fg">
        Click to use the original reply above · English line is for review only
      </p>
    </div>
  );
}
