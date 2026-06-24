"use client";

import type { WaMessage } from "@/schemas/wa";

type ReplyTargetBarProps = {
  message: WaMessage;
  senderName?: string | null;
  onCancel: () => void;
};

function previewFor(message: WaMessage): string {
  if (message.body?.trim()) return message.body.trim();
  if (message.transcript?.trim()) return message.transcript.trim();
  switch (message.message_type) {
    case "image":
      return "Photo";
    case "audio":
      return "Voice message";
    case "video":
      return "Video";
    case "document":
      return "Document";
    case "sticker":
      return "Sticker";
    default:
      return `[${message.message_type}]`;
  }
}

export function ReplyTargetBar({
  message,
  senderName,
  onCancel,
}: ReplyTargetBarProps) {
  const label = message.from_me ? "You" : senderName?.trim() || "Them";
  const preview = previewFor(message);

  return (
    <div className="flex items-stretch gap-2 border-t border-border bg-surface-2 px-3 py-2">
      <div className="w-1 shrink-0 rounded bg-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-primary">
          Replying to {label}
        </p>
        <p className="truncate text-xs text-muted-fg">{preview}</p>
      </div>
      <button
        type="button"
        onClick={onCancel}
        aria-label="Cancel reply"
        className="shrink-0 self-start rounded p-1 text-muted-fg hover:bg-surface-2 hover:text-foreground"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
        </svg>
      </button>
    </div>
  );
}
