"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { WaMessage } from "@/schemas/wa";

type WaRealtimeOptions = {
  accountId: string | null;
  chatId: string | null;
  onChatChange?: () => void;
  onMessageInsert?: (message: WaMessage) => void;
  onMessageUpdate?: (message: WaMessage) => void;
};

export function useWaRealtime({
  accountId,
  chatId,
  onChatChange,
  onMessageInsert,
  onMessageUpdate,
}: WaRealtimeOptions) {
  useEffect(() => {
    if (!isSupabaseConfigured() || !accountId) return;

    const supabase = createClient();
    const channels: ReturnType<typeof supabase.channel>[] = [];

    const chatsChannel = supabase
      .channel(`wa_chats:${accountId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "wa_chats",
          filter: `wa_account_id=eq.${accountId}`,
        },
        () => onChatChange?.(),
      )
      .subscribe();

    channels.push(chatsChannel);

    if (chatId) {
      const messagesChannel = supabase
        .channel(`wa_messages:${chatId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "wa_messages",
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            onMessageInsert?.(payload.new as WaMessage);
          },
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "wa_messages",
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            onMessageUpdate?.(payload.new as WaMessage);
          },
        )
        .subscribe();

      channels.push(messagesChannel);
    }

    return () => {
      for (const ch of channels) {
        void supabase.removeChannel(ch);
      }
    };
  }, [accountId, chatId, onChatChange, onMessageInsert, onMessageUpdate]);
}
