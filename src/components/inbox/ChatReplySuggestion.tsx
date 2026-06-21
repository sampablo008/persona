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
      <div className="border-t border-zinc-200 bg-violet-50/50 px-3 py-2 dark:border-zinc-800 dark:bg-violet-950/20">
        <p className="text-xs text-zinc-500">Summarizing chat and drafting a reply…</p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-zinc-200 bg-violet-50/50 px-3 py-2 dark:border-zinc-800 dark:bg-violet-950/20">
        <span className="text-xs text-red-500">Could not generate a reply suggestion</span>
        <button
          type="button"
          onClick={onRegenerate}
          className="text-xs text-blue-600 hover:underline dark:text-blue-400"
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
    <div className="space-y-2 border-t border-zinc-200 bg-violet-50/50 px-3 py-3 dark:border-zinc-800 dark:bg-violet-950/20">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
            Suggested reply
            {state.persona_name ? (
              <span className="ml-1 font-normal text-violet-600/80 dark:text-violet-400/80">
                · {state.persona_name}
              </span>
            ) : null}
          </p>
          {state.context_summary ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{state.context_summary}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          className="shrink-0 text-xs text-blue-600 hover:underline dark:text-blue-400"
        >
          Regenerate
        </button>
      </div>
      <button
        type="button"
        onClick={() => onUseReply(state.reply)}
        className="w-full rounded-lg border border-violet-300 bg-white px-3 py-2.5 text-left text-sm text-zinc-900 transition hover:border-violet-400 hover:bg-violet-50 dark:border-violet-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-violet-950/50"
      >
        <span className="block whitespace-pre-wrap">{state.reply}</span>
        {isLoading ? (
          <span className="mt-1.5 block text-xs text-zinc-500">translating for review…</span>
        ) : null}
        {showEnglish ? (
          <span className="mt-1.5 block border-t border-violet-200 pt-1.5 text-xs text-zinc-600 dark:border-violet-800 dark:text-zinc-400">
            <span className="font-medium text-violet-700 dark:text-violet-300">In English:</span>{" "}
            {translated}
          </span>
        ) : null}
      </button>
      <p className="text-[11px] text-zinc-400">
        Click to use the original reply above · English line is for review only
      </p>
    </div>
  );
}
