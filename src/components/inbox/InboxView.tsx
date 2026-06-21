"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/Toast";
import { ChatSidebar } from "@/components/inbox/ChatSidebar";
import { ChatThread } from "@/components/inbox/ChatThread";
import { PersonaPreviewModal } from "@/components/inbox/PersonaPreviewModal";
import { WaAccountChip } from "@/components/wa/WaAccountChip";
import { useWaAccounts } from "@/hooks/useWaAccounts";
import { useWaChats } from "@/hooks/useWaChats";
import { useWaMessages } from "@/hooks/useWaMessages";
import { useWaRealtime } from "@/hooks/useWaRealtime";
import { useSelectedWaAccount } from "@/hooks/useSelectedWaAccount";
import { useChatSuggestion } from "@/hooks/useChatSuggestion";
import { useViewerProfile } from "@/hooks/useViewerProfile";
import { useMessageReplySuggestion } from "@/hooks/useMessageReplySuggestion";
import type { Agent } from "@/schemas/agent";
import type { WaMessage } from "@/schemas/wa";

export function InboxView() {
  const { data: accounts, isLoading: accountsLoading, error: accountsError } = useWaAccounts();
  const { selectedId, selected, selectAccount } = useSelectedWaAccount(accounts);
  const [search, setSearch] = useState("");
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [composerDraft, setComposerDraft] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [replyToMessageId, setReplyToMessageId] = useState<string | null>(null);

  const {
    data: chats,
    isLoading: chatsLoading,
    error: chatsError,
    refetch: refetchChats,
  } = useWaChats(selectedId, search);
  const {
    data: messages,
    isLoading: messagesLoading,
    hasMore,
    loadMore,
    appendMessage,
    updateMessage,
    refetch: refetchMessages,
  } = useWaMessages(selectedChatId);

  const selectedChat = chats.find((c) => c.id === selectedChatId) ?? null;
  const { showToast } = useToast();
  const { isAdmin } = useViewerProfile();

  const suggestionsEnabled =
    Boolean(selectedChat?.ai_enabled) && !selectedChat?.is_archived;

  const { suggestion: chatSuggestion, regenerate: regenerateSuggestion } = useChatSuggestion(
    selectedChatId,
    messages,
    suggestionsEnabled,
  );

  const replyToMessage = useMemo(
    () => messages.find((m) => m.id === replyToMessageId) ?? null,
    [messages, replyToMessageId],
  );

  const {
    state: messageReplySuggestion,
    regenerate: regenerateMessageReplySuggestion,
  } = useMessageReplySuggestion(
    replyToMessage && !replyToMessage.from_me ? replyToMessage.id : null,
    suggestionsEnabled,
  );

  useEffect(() => {
    setReplyToMessageId(null);
  }, [selectedChatId]);

  useEffect(() => {
    void fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : { agents: [] }))
      .then((json: { agents: Agent[] }) => setAgents(json.agents ?? []))
      .catch(() => setAgents([]));
  }, []);

  useEffect(() => {
    if (accountsError) showToast(accountsError, "error");
  }, [accountsError, showToast]);

  useEffect(() => {
    if (chatsError) showToast(chatsError, "error");
  }, [chatsError, showToast]);

  useEffect(() => {
    if (chatsLoading || chats.length === 0) return;
    if (selectedChatId && chats.some((c) => c.id === selectedChatId)) return;
    setSelectedChatId(chats[0]!.id);
  }, [chats, chatsLoading, selectedChatId]);

  useWaRealtime({
    accountId: selectedId,
    chatId: selectedChatId,
    onChatChange: refetchChats,
    onMessageInsert: (msg) => {
      appendMessage(msg);
      void refetchChats();
    },
    onMessageUpdate: (msg) => {
      updateMessage(msg);
    },
  });

  useEffect(() => {
    if (!selectedChatId) return;
    void fetch(`/api/wa/chats/${selectedChatId}/read`, { method: "POST" }).then(() =>
      refetchChats(),
    );
  }, [selectedChatId, refetchChats]);

  const handleSend = useCallback(
    async (text: string) => {
      if (!selectedChatId) return;
      try {
        const res = await fetch(`/api/wa/chats/${selectedChatId}/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            reply_to_message_id: replyToMessageId ?? undefined,
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          throw new Error(data.error ?? "Send failed");
        }
        setComposerDraft("");
        setReplyToMessageId(null);
        await refetchMessages();
        await refetchChats();
        showToast("Message sent", "success");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Send failed", "error");
        throw err;
      }
    },
    [selectedChatId, replyToMessageId, refetchMessages, refetchChats, showToast],
  );

  const handleUseSuggestedReply = useCallback((text: string) => {
    setComposerDraft(text);
  }, []);

  const handleReplyToMessage = useCallback((message: WaMessage | null) => {
    setReplyToMessageId(message?.id ?? null);
  }, []);

  const handleEnrichMedia = useCallback(
    async (messageId: string) => {
      const res = await fetch(`/api/wa/messages/${messageId}/enrich`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Enrich failed");
      }
      const data = (await res.json()) as { message: WaMessage };
      updateMessage(data.message);
      showToast("Media processed", "success");
    },
    [updateMessage, showToast],
  );

  const handleChatSettingsChange = useCallback(
    async (updates: {
      ai_enabled?: boolean;
      persona_id?: string | null;
      is_archived?: boolean;
    }) => {
      if (!selectedChatId) return;
      const res = await fetch(`/api/wa/chats/${selectedChatId}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        showToast("Failed to update chat settings", "error");
        return;
      }
      if (updates.is_archived) {
        setSelectedChatId(null);
        setComposerDraft("");
        setMobileShowThread(false);
        showToast("Chat archived", "success");
      }
      await refetchChats();
    },
    [selectedChatId, refetchChats, showToast],
  );

  const canSend =
    selected?.session_status === "connected" && !selectedChat?.is_archived;

  if (accountsLoading) {
    return <p className="text-zinc-500">Loading accounts…</p>;
  }

  if (accounts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 p-12 text-center">
        <p className="text-zinc-600 dark:text-zinc-400">
          Link a WhatsApp account to open your inbox.
        </p>
        <Link
          href="/accounts"
          className="mt-4 inline-block rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Manage accounts
        </Link>
      </div>
    );
  }

  const hideSidebarOnMobile = Boolean(selectedChatId && mobileShowThread);
  const showThreadOnMobile = Boolean(selectedChatId && mobileShowThread);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-hidden md:gap-3">
      <WaAccountChip
        accounts={accounts}
        selectedId={selectedId}
        onSelect={(id) => {
          selectAccount(id);
          setSelectedChatId(null);
          setComposerDraft("");
          setMobileShowThread(false);
        }}
      />

      {!canSend && selected ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Account not connected.{" "}
          <Link href="/accounts" className="underline">
            Reconnect
          </Link>{" "}
          to send messages.
        </p>
      ) : null}

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 md:grid-cols-[minmax(260px,1fr)_minmax(0,3fr)]">
        <div
          className={`min-h-0 overflow-hidden ${hideSidebarOnMobile ? "hidden md:block" : "block"}`}
        >
          <ChatSidebar
            chats={chats}
            selectedChatId={selectedChatId}
            onSelectChat={(id) => {
              setSelectedChatId(id);
              setComposerDraft("");
              setMobileShowThread(true);
            }}
            search={search}
            onSearchChange={setSearch}
            isLoading={chatsLoading}
          />
        </div>
        <div
          className={`min-h-0 overflow-hidden ${
            !selectedChatId
              ? "hidden md:block"
              : showThreadOnMobile
                ? "block"
                : "hidden md:block"
          }`}
        >
          <ChatThread
            chat={selectedChat}
            agents={agents}
            isAdmin={isAdmin}
            messages={messages}
            isLoading={messagesLoading}
            hasMore={hasMore}
            onLoadMore={loadMore}
            onSend={handleSend}
            canSend={canSend}
            chatSuggestion={chatSuggestion}
            onUseSuggestedReply={handleUseSuggestedReply}
            onRegenerateSuggestion={regenerateSuggestion}
            onChatSettingsChange={handleChatSettingsChange}
            onOpenPersonaPreview={() => setPreviewOpen(true)}
            onBack={() => setMobileShowThread(false)}
            composerDraft={composerDraft}
            onComposerDraftChange={setComposerDraft}
            onEnrichMedia={handleEnrichMedia}
            replyToMessage={replyToMessage}
            onReplyToMessage={handleReplyToMessage}
            messageReplySuggestion={messageReplySuggestion}
            onRegenerateMessageReplySuggestion={regenerateMessageReplySuggestion}
          />
        </div>
      </div>

      {selectedChatId ? (
        <PersonaPreviewModal
          chatId={selectedChatId}
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          onUseSuggestion={(text) => setComposerDraft(text)}
        />
      ) : null}
    </div>
  );
}
