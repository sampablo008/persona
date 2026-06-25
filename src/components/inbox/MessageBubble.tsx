"use client";

import { useState } from "react";
import { TranslatedText } from "@/components/inbox/TranslatedText";
import { AlertCircle, Check, CheckCheck, Clock, ImageIcon, Reply } from "@/components/icons";
import type { WaMessage } from "@/schemas/wa";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Status conveyed by icon + accessible label (not color/glyph alone). */
function StatusIcon({ status }: { status: WaMessage["status"] }) {
  const cls = "h-3.5 w-3.5";
  switch (status) {
    case "read":
      // WhatsApp blue double-tick for read.
      return (
        <CheckCheck className={`${cls} text-[#53bdeb]`} aria-label="Read" role="img" />
      );
    case "delivered":
      return <CheckCheck className={cls} aria-label="Delivered" role="img" />;
    case "sent":
      return <Check className={cls} aria-label="Sent" role="img" />;
    case "pending":
      return <Clock className={cls} aria-label="Sending" role="img" />;
    case "failed":
      return <AlertCircle className="h-3.5 w-3.5 text-destructive" aria-label="Failed to send" role="img" />;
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

  if (message.message_type === "video") {
    return { text: message.body?.trim() || "Video" };
  }

  if (message.message_type === "document") {
    return { text: message.body?.trim() || "Document" };
  }

  if (message.message_type === "sticker") {
    return { text: message.body?.trim() || "Sticker" };
  }

  return {
    text: message.body?.trim() || "Unsupported message",
  };
}

type MessageBubbleProps = {
  message: WaMessage;
  /** Translation request in flight for this message. */
  translating?: boolean;
  onEnrichMedia?: (messageId: string) => void;
  onReply?: (message: WaMessage) => void;
  isReplyTarget?: boolean;
  /** Show the WhatsApp tail — only on the last bubble of a sender group. */
  showTail?: boolean;
};

export function MessageBubble({
  message,
  translating = false,
  onEnrichMedia,
  onReply,
  isReplyTarget,
  showTail = true,
}: MessageBubbleProps) {
  const isMe = message.from_me;
  const { text, subtext } = displayBody(message);
  const [enriching, setEnriching] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const mediaPending = Boolean(
    (message.message_type === "audio" && message.media_url && !message.transcript) ||
      (message.message_type === "image" && message.media_url && !message.body?.trim()),
  );

  const translateIncoming = !isMe && text.trim().length > 0 && !mediaPending;
  const translation =
    translateIncoming && message.translated_lang && message.translated_lang !== "en"
      ? message.translation_en
      : null;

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
        className={`relative max-w-[85%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm transition ${
          isMe
            ? `wa-bubble-out ${showTail ? "rounded-tr-none wa-tail-out" : ""}`
            : `wa-bubble-in ${showTail ? "rounded-tl-none wa-tail-in" : ""}`
        } ${isReplyTarget ? "ring-2 ring-ring" : ""}`}
      >
        {message.media_url && message.message_type === "image" ? (
          imgFailed ? (
            <div className="mb-2 flex h-32 w-48 items-center justify-center rounded-lg bg-black/20 text-current opacity-60">
              <ImageIcon className="h-8 w-8" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={message.media_url}
              alt={message.body ?? "Image"}
              onError={() => setImgFailed(true)}
              className="mb-2 max-h-48 rounded-lg object-cover"
            />
          )
        ) : null}

        {message.media_url && message.message_type === "audio" ? (
          <audio controls src={message.media_url} className="mb-2 max-w-full" preload="metadata">
            <track kind="captions" />
          </audio>
        ) : null}

        {subtext ? (
          <p className="mb-1 text-[10px] uppercase tracking-wide text-current opacity-60">
            {subtext}
          </p>
        ) : null}

        <TranslatedText
          text={text}
          translated={translation}
          isLoading={translateIncoming && translating}
          italic={mediaPending}
          originalClassName="whitespace-pre-wrap break-words"
          translationClassName="mt-1.5 text-[10px] leading-relaxed text-current opacity-60"
          loadingClassName="mt-1.5 text-[10px] text-current opacity-60"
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

        <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-current opacity-60">
          <span className="nums-tabular">{formatTime(message.timestamp)}</span>
          {isMe ? <StatusIcon status={message.status} /> : null}
        </div>
      </div>
      {replyButton}
    </div>
  );
}
