"use client";

import { useState } from "react";
import { TranslatedText } from "@/components/inbox/TranslatedText";
import type { WaMessage } from "@/schemas/wa";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function statusLabel(status: WaMessage["status"]) {
  switch (status) {
    case "read":
      return "✓✓";
    case "delivered":
      return "✓✓";
    case "sent":
      return "✓";
    case "pending":
      return "…";
    case "failed":
      return "!";
    default:
      return "";
  }
}

function displayBody(message: WaMessage): { text: string; subtext?: string } {
  if (message.message_type === "audio") {
    if (message.transcript) {
      return { text: message.transcript, subtext: "Voice message" };
    }
    if (message.media_url) {
      return { text: "Transcribing voice note…", subtext: "Voice message" };
    }
    return { text: "Voice message" };
  }

  if (message.message_type === "image") {
    if (message.body?.trim()) {
      return { text: message.body };
    }
    if (message.media_url) {
      return { text: "Analyzing image…" };
    }
    return { text: "Image" };
  }

  return {
    text: message.body ?? `[${message.message_type}]`,
  };
}

type MessageBubbleProps = {
  chatId: string;
  message: WaMessage;
  onEnrichMedia?: (messageId: string) => void;
  onReply?: (message: WaMessage) => void;
  isReplyTarget?: boolean;
};

export function MessageBubble({
  chatId,
  message,
  onEnrichMedia,
  onReply,
  isReplyTarget,
}: MessageBubbleProps) {
  const isMe = message.from_me;
  const { text, subtext } = displayBody(message);
  const [enriching, setEnriching] = useState(false);

  const mediaPending = Boolean(
    (message.message_type === "audio" && message.media_url && !message.transcript) ||
      (message.message_type === "image" && message.media_url && !message.body?.trim()),
  );

  const translateIncoming = !isMe && text.trim().length > 0 && !mediaPending;

  const canReply = Boolean(onReply) && !isMe;

  async function handleEnrich() {
    if (!onEnrichMedia) return;
    setEnriching(true);
    try {
      await onEnrichMedia(message.id);
    } finally {
      setEnriching(false);
    }
  }

  const replyButton = canReply ? (
    <button
      type="button"
      onClick={() => onReply?.(message)}
      title="Reply to this message"
      aria-label="Reply to this message"
      className={`shrink-0 rounded-full border border-zinc-200 bg-white p-1.5 text-zinc-500 shadow-sm transition hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100 ${
        isReplyTarget ? "md:opacity-100" : ""
      }`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-3.5 w-3.5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M8.78 4.22a.75.75 0 0 1 0 1.06L5.56 8.5h6.69A4.75 4.75 0 0 1 17 13.25v2a.75.75 0 0 1-1.5 0v-2A3.25 3.25 0 0 0 12.25 10H5.56l3.22 3.22a.75.75 0 1 1-1.06 1.06l-4.5-4.5a.75.75 0 0 1 0-1.06l4.5-4.5a.75.75 0 0 1 1.06 0Z"
          clipRule="evenodd"
        />
      </svg>
    </button>
  ) : null;

  return (
    <div
      className={`group flex items-center gap-2 ${isMe ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm transition ${
          isMe
            ? "rounded-br-md bg-emerald-600 text-white"
            : "rounded-bl-md bg-white text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
        } ${isReplyTarget ? "ring-2 ring-violet-400 dark:ring-violet-500" : ""}`}
      >
        {message.media_url && message.message_type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.media_url}
            alt={message.body ?? "Image"}
            className="mb-2 max-h-48 rounded-lg object-cover"
          />
        ) : null}

        {message.media_url && message.message_type === "audio" ? (
          <audio controls src={message.media_url} className="mb-2 max-w-full" preload="metadata">
            <track kind="captions" />
          </audio>
        ) : null}

        {subtext ? (
          <p
            className={`mb-1 text-[10px] uppercase tracking-wide ${
              isMe ? "text-emerald-200" : "text-zinc-400"
            }`}
          >
            {subtext}
          </p>
        ) : null}

        <TranslatedText
          chatId={chatId}
          text={text}
          translateEnabled={translateIncoming}
          italic={mediaPending}
          originalClassName="whitespace-pre-wrap break-words"
          translationClassName={`mt-1.5 text-[10px] leading-relaxed ${
            isMe ? "text-emerald-200" : "text-zinc-500 dark:text-zinc-400"
          }`}
          loadingClassName={`mt-1.5 text-[10px] ${isMe ? "text-emerald-200" : "text-zinc-400"}`}
        />

        {mediaPending && onEnrichMedia ? (
          <button
            type="button"
            disabled={enriching}
            onClick={handleEnrich}
            className={`mt-2 text-xs underline ${isMe ? "text-emerald-100" : "text-blue-600 dark:text-blue-400"}`}
          >
            {enriching ? "Processing…" : "Process now"}
          </button>
        ) : null}

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
            isMe ? "text-emerald-100" : "text-zinc-400"
          }`}
        >
          <span>{formatTime(message.timestamp)}</span>
          {isMe ? <span>{statusLabel(message.status)}</span> : null}
        </div>
      </div>
      {replyButton}
    </div>
  );
}
