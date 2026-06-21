"use client";

import { useState, useEffect } from "react";

type MessageComposerProps = {
  disabled?: boolean;
  draft?: string;
  onDraftChange?: (text: string) => void;
  onSend: (text: string) => Promise<void>;
};

export function MessageComposer({
  disabled,
  draft = "",
  onDraftChange,
  onSend,
}: MessageComposerProps) {
  const [text, setText] = useState(draft);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setText(draft);
  }, [draft]);

  function updateText(value: string) {
    setText(value);
    onDraftChange?.(value);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || disabled) return;

    setSending(true);
    try {
      await onSend(trimmed);
      updateText("");
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex gap-2 border-t border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <textarea
        rows={2}
        value={text}
        onChange={(e) => updateText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void handleSubmit(e);
          }
        }}
        disabled={disabled || sending}
        placeholder={disabled ? "Connect WhatsApp to send messages" : "Type a message…"}
        className="max-h-32 min-h-[48px] flex-1 resize-none rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />
      <button
        type="submit"
        disabled={disabled || sending || !text.trim()}
        className="shrink-0 self-end rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {sending ? "…" : "Send"}
      </button>
    </form>
  );
}
