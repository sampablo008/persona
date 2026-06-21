"use client";

import { useEffect, useState } from "react";
import type { Agent } from "@/schemas/agent";
import type { WaChat } from "@/schemas/wa";
import { ChatActionsMenu } from "@/components/inbox/ChatActionsMenu";
import { ChatAvatar } from "@/components/inbox/ChatAvatar";
import { PersonaPickerPopover } from "@/components/inbox/PersonaPickerPopover";
import { chatDisplayName, chatDisplaySubtitle, formatWaJidPhone } from "@/lib/chatDisplay";

type ResolvedPersona = {
  personaId: string | null;
  personaName: string | null;
  source: string;
};

type ChatThreadHeaderProps = {
  chat: WaChat;
  agents: Agent[];
  isAdmin?: boolean;
  onSettingsChange: (updates: {
    ai_enabled?: boolean;
    persona_id?: string | null;
    is_archived?: boolean;
  }) => void;
  onOpenPreview: () => void;
  onBack?: () => void;
};

export function ChatThreadHeader({
  chat,
  agents,
  isAdmin = false,
  onSettingsChange,
  onOpenPreview,
  onBack,
}: ChatThreadHeaderProps) {
  const [aiEnabled, setAiEnabled] = useState(chat.ai_enabled);
  const [archived, setArchived] = useState(chat.is_archived);
  const [personaId, setPersonaId] = useState(chat.persona_id ?? "");
  const [resolved, setResolved] = useState<ResolvedPersona | null>(null);

  const subtitle = chatDisplaySubtitle(chat) ?? (chat.is_group ? null : formatWaJidPhone(chat.jid));

  useEffect(() => {
    setAiEnabled(chat.ai_enabled);
    setArchived(chat.is_archived);
    setPersonaId(chat.persona_id ?? "");
  }, [chat.id, chat.ai_enabled, chat.is_archived, chat.persona_id]);

  useEffect(() => {
    void fetch(`/api/wa/chats/${chat.id}/persona`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ResolvedPersona | null) => setResolved(data))
      .catch(() => setResolved(null));
  }, [chat.id, chat.persona_id]);

  return (
    <header className="space-y-2 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="mt-2 shrink-0 rounded-md border border-zinc-300 px-2 py-1 text-xs md:hidden dark:border-zinc-700"
              aria-label="Back to chats"
            >
              ←
            </button>
          ) : null}
          <ChatAvatar chat={chat} size="lg" className="mt-0.5" />
          <div className="min-w-0">
            <h2 className="truncate font-medium">{chatDisplayName(chat)}</h2>
            {subtitle ? (
              <p className="truncate text-xs text-zinc-500">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <PersonaPickerPopover
            chatId={chat.id}
            agents={agents}
            personaId={personaId}
            resolved={resolved}
            disabled={archived}
            isAdmin={isAdmin}
            onSelect={(id) => {
              setPersonaId(id ?? "");
              onSettingsChange({ persona_id: id });
            }}
          />
          <ChatActionsMenu
            aiEnabled={aiEnabled}
            archived={archived}
            onAiToggle={(checked) => {
              setAiEnabled(checked);
              onSettingsChange({ ai_enabled: checked });
            }}
            onArchiveToggle={(checked) => {
              setArchived(checked);
              onSettingsChange({ is_archived: checked });
            }}
            onTestPersona={onOpenPreview}
          />
        </div>
      </div>

      {archived ? (
        <p className="rounded-md bg-zinc-100 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          Archived — hidden from inbox. AI suggestions and sending are disabled.
        </p>
      ) : null}
    </header>
  );
}
