"use client";

import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ChatAvatar } from "@/components/inbox/ChatAvatar";
import { chatDisplayName } from "@/lib/chatDisplay";
import type { WaChat } from "@/schemas/wa";

function formatChatTime(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

type ChatSidebarProps = {
  chats: WaChat[];
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  isLoading: boolean;
};

export function ChatSidebar({
  chats,
  selectedChatId,
  onSelectChat,
  search,
  onSearchChange,
  isLoading,
}: ChatSidebarProps) {
  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-border bg-surface">
      <div className="border-b border-border p-3">
        <input
          type="search"
          placeholder="Search chats…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full rounded-md border border-input px-3 py-2 text-sm"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-3">
            <LoadingSkeleton variant="table" rows={6} />
          </div>
        ) : chats.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-fg">
            No conversations yet. Messages appear here when you receive them on WhatsApp.
          </p>
        ) : (
          <ul>
            {chats.map((chat) => {
              const active = chat.id === selectedChatId;
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => onSelectChat(chat.id)}
                    className={`flex w-full gap-3 border-b border-border px-3 py-3 text-left transition hover:bg-surface-2 ${
                      active ? "bg-surface-2" : ""
                    }`}
                  >
                    <ChatAvatar chat={chat} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-medium">{chatDisplayName(chat)}</span>
                        <span className="shrink-0 text-xs text-muted-fg">
                          {formatChatTime(chat.last_message_at)}
                        </span>
                      </div>
                      <p className="truncate text-sm text-muted-fg">
                        {chat.last_message_preview || "No messages"}
                      </p>
                    </div>
                    {chat.unread_count > 0 ? (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center self-center rounded-full bg-accent px-1.5 text-xs font-medium text-on-accent">
                        {chat.unread_count > 99 ? "99+" : chat.unread_count}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
