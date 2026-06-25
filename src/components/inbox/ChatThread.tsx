"use client";

import { Fragment, useEffect, useRef } from "react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { Inbox } from "@/components/icons";
import { MessageBubble } from "@/components/inbox/MessageBubble";
import { MessageComposer } from "@/components/inbox/MessageComposer";
import { ChatReplySuggestion } from "@/components/inbox/ChatReplySuggestion";
import { ChatThreadHeader } from "@/components/inbox/ChatThreadHeader";
import { ReplyTargetBar } from "@/components/inbox/ReplyTargetBar";
import { chatDisplayName } from "@/lib/chatDisplay";
import type { Agent } from "@/schemas/agent";
import type { WaChat, WaMessage } from "@/schemas/wa";
import type { ChatSuggestionState } from "@/hooks/useChatSuggestion";
import type { MessageReplyState } from "@/hooks/useMessageReplySuggestion";

type ChatThreadProps = {
  chat: WaChat | null;
  agents: Agent[];
  isAdmin?: boolean;
  messages: WaMessage[];
  /** Message ids whose translation is currently in flight. */
  translatingIds: Set<string>;
  isLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  onSend: (text: string) => Promise<void>;
  canSend: boolean;
  chatSuggestion: ChatSuggestionState;
  onUseSuggestedReply: (text: string) => void;
  onRegenerateSuggestion: () => void;
  onChatSettingsChange: (updates: {
    ai_enabled?: boolean;
    persona_id?: string | null;
    is_archived?: boolean;
  }) => void;
  onOpenPersonaPreview: () => void;
  onBack?: () => void;
  composerDraft: string;
  onComposerDraftChange: (text: string) => void;
  onEnrichMedia?: (messageId: string) => Promise<void>;
  replyToMessage: WaMessage | null;
  onReplyToMessage: (message: WaMessage | null) => void;
  messageReplySuggestion: MessageReplyState;
  onRegenerateMessageReplySuggestion: () => void;
};

export function ChatThread({
  chat,
  agents,
  isAdmin = false,
  messages,
  translatingIds,
  isLoading,
  hasMore,
  onLoadMore,
  onSend,
  canSend,
  chatSuggestion,
  onUseSuggestedReply,
  onRegenerateSuggestion,
  onChatSettingsChange,
  onOpenPersonaPreview,
  onBack,
  composerDraft,
  onComposerDraftChange,
  onEnrichMedia,
  replyToMessage,
  onReplyToMessage,
  messageReplySuggestion,
  onRegenerateMessageReplySuggestion,
}: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, chat?.id]);

  if (!chat) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted-fg">
          <Inbox className="h-6 w-6" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">No conversation selected</p>
          <p className="mt-0.5 text-sm text-muted-fg">
            Pick a chat from the list to view messages.
          </p>
        </div>
      </div>
    );
  }

  const aiActive = chat.ai_enabled && !chat.is_archived;
  const targetedSuggestionState = mapMessageReplyState(
    messageReplySuggestion,
    chatSuggestion,
  );
  const suggestionState = replyToMessage ? targetedSuggestionState : chatSuggestion;
  const onRegenerate = replyToMessage
    ? onRegenerateMessageReplySuggestion
    : onRegenerateSuggestion;

  const suggestionReferenceText = replyToMessage
    ? replyToMessage.body?.trim() || replyToMessage.transcript?.trim() || null
    : latestInboundReferenceText(messages);

  return (
    <div className="flex h-full flex-col bg-background">
      <ChatThreadHeader
        chat={chat}
        agents={agents}
        isAdmin={isAdmin}
        onSettingsChange={onChatSettingsChange}
        onOpenPreview={onOpenPersonaPreview}
        onBack={onBack}
      />

      <div className="wa-chat-bg flex-1 overflow-y-auto px-4 py-3 md:px-8 lg:px-16">
        <div className="mx-auto flex max-w-3xl flex-col">
          {hasMore ? (
            <button
              type="button"
              onClick={onLoadMore}
              className="wa-date-pill mx-auto mb-3 rounded-full px-3 py-1 text-xs shadow-sm hover:opacity-80"
            >
              Load older messages
            </button>
          ) : null}

          {isLoading ? <LoadingSkeleton variant="chat" rows={6} /> : null}

          {!isLoading && messages.length === 0 ? (
            <p className="wa-date-pill mx-auto rounded-lg px-3 py-2 text-center text-sm shadow-sm">
              No messages in this chat yet.
            </p>
          ) : null}

          {messages.map((msg, i) => {
            const prev = messages[i - 1];
            const next = messages[i + 1];
            const showDate = !prev || dayKey(prev.timestamp) !== dayKey(msg.timestamp);
            const showTail =
              !next ||
              next.from_me !== msg.from_me ||
              dayKey(next.timestamp) !== dayKey(msg.timestamp);
            return (
              <Fragment key={msg.id}>
                {showDate ? (
                  <div className="my-2 flex justify-center">
                    <span className="wa-date-pill rounded-lg px-3 py-1 text-xs font-medium uppercase shadow-sm">
                      {dayLabel(msg.timestamp)}
                    </span>
                  </div>
                ) : null}
                <div className={showTail ? "mb-2" : "mb-0.5"}>
                  <MessageBubble
                    message={msg}
                    translating={translatingIds.has(msg.id)}
                    onEnrichMedia={onEnrichMedia}
                    onReply={canSend ? onReplyToMessage : undefined}
                    isReplyTarget={replyToMessage?.id === msg.id}
                    showTail={showTail}
                  />
                </div>
              </Fragment>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {replyToMessage ? (
        <ReplyTargetBar
          message={replyToMessage}
          senderName={chatDisplayName(chat)}
          onCancel={() => onReplyToMessage(null)}
        />
      ) : null}

      {aiActive ? (
        <ChatReplySuggestion
          chatId={chat.id}
          state={suggestionState}
          referenceText={suggestionReferenceText}
          onUseReply={onUseSuggestedReply}
          onRegenerate={onRegenerate}
        />
      ) : null}

      <MessageComposer
        disabled={!canSend}
        draft={composerDraft}
        onDraftChange={onComposerDraftChange}
        onSend={onSend}
      />
    </div>
  );
}

/** Stable per-day key (local time) for grouping messages by date. */
function dayKey(iso: string): string {
  return new Date(iso).toDateString();
}

/** WhatsApp-style date separator label: Today / Yesterday / full date. */
function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" });
}

function latestInboundReferenceText(messages: WaMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (!m || m.from_me) continue;
    const text = m.body?.trim() || m.transcript?.trim();
    if (text) return text;
  }
  return null;
}

function mapMessageReplyState(
  state: MessageReplyState,
  fallback: ChatSuggestionState,
): ChatSuggestionState {
  switch (state.kind) {
    case "loading":
      return "loading";
    case "error":
      return "error";
    case "ready":
      return {
        id: `ephemeral-${state.suggestion.target_message_id}`,
        chat_id: "",
        latest_message_id: state.suggestion.target_message_id,
        context_summary: state.suggestion.context_summary,
        reply: state.suggestion.reply,
        model: state.suggestion.model,
        persona_id: state.suggestion.persona_id,
        persona_name: state.suggestion.persona_name,
        created_at: new Date().toISOString(),
      };
    case "idle":
    default:
      return fallback;
  }
}
