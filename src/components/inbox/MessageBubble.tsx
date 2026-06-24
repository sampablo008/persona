"use client";

import { useState } from "react";
import { TranslatedText } from "@/components/inbox/TranslatedText";
import { AlertCircle, Check, CheckCheck, Clock, Reply } from "@/components/icons";
import type { WaMessage } from "@/schemas/wa";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Status conveyed by icon + accessible label (not color/glyph alone). */
function StatusIcon({ status }: { status: WaMessage["status"] }) {
  const cls = "h-3.5 w-3.5";
  switch (status) {
    case "read":
      return <CheckCheck className={`${cls} text-on-accent`} aria-label="Read" role="img" />;
    case "delivered":
      return <CheckCheck className={cls} aria-label="Delivered" role="img" />;
    case "sent":
      return <Check className={cls} aria-label="Sent" role="img" />;
    case "pending":
      return <Clock className={cls} aria-label="Sending" role="img" />;
    case "failed":
      return <AlertCircle className={cls} aria-label="Failed to send" role="img" />;
    default:
      return null;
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
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted-fg shadow-sm transition hover:text-foreground md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 ${
        isReplyTarget ? "md:opacity-100" : ""
      }`}
    >
      <Reply className="h-4 w-4" />
    </button>
  ) : null;

  return (
    <div
      className={`group flex items-center gap-2 ${isMe ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm transition ${
          isMe
            ? "rounded-br-md bg-accent text-on-accent"
            : "rounded-bl-md bg-surface text-foreground"
        } ${isReplyTarget ? "ring-2 ring-ring" : ""}`}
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
              isMe ? "text-on-accent/70" : "text-muted-fg"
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
            isMe ? "text-on-accent/70" : "text-muted-fg"
          }`}
          loadingClassName={`mt-1.5 text-[10px] ${isMe ? "text-on-accent/70" : "text-muted-fg"}`}
        />

        {mediaPending && onEnrichMedia ? (
          <button
            type="button"
            disabled={enriching}
            onClick={handleEnrich}
            className={`mt-2 text-xs underline ${isMe ? "text-on-accent/70" : "text-primary"}`}
          >
            {enriching ? "Processing…" : "Process now"}
          </button>
        ) : null}

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
            isMe ? "text-on-accent/70" : "text-muted-fg"
          }`}
        >
          <span className="nums-tabular">{formatTime(message.timestamp)}</span>
          {isMe ? <StatusIcon status={message.status} /> : null}
        </div>
      </div>
      {replyButton}
    </div>
  );
}
