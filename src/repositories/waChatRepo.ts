import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { WaChat } from "@/schemas/wa";

type Row = Database["public"]["Tables"]["wa_chats"]["Row"];

function mapRow(row: Row): WaChat {
  return {
    id: row.id,
    wa_account_id: row.wa_account_id,
    jid: row.jid,
    is_group: row.is_group,
    title: row.title,
    unread_count: row.unread_count,
    last_message_at: row.last_message_at,
    last_message_preview: row.last_message_preview,
    persona_id: row.persona_id,
    ai_enabled: row.ai_enabled,
    is_archived: row.is_archived ?? false,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listChatsByAccountId(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
  limit = 50,
): Promise<WaChat[]> {
  const { data, error } = await supabase
    .from("wa_chats")
    .select("*")
    .eq("wa_account_id", waAccountId)
    .eq("is_archived", false)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
}

export async function getChatById(
  supabase: SupabaseClient<Database>,
  chatId: string,
): Promise<WaChat | null> {
  const { data, error } = await supabase.from("wa_chats").select("*").eq("id", chatId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function upsertChat(
  supabase: SupabaseClient<Database>,
  input: Database["public"]["Tables"]["wa_chats"]["Insert"],
): Promise<WaChat> {
  const { data, error } = await supabase
    .from("wa_chats")
    .upsert(input, { onConflict: "wa_account_id,jid" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function updateChat(
  supabase: SupabaseClient<Database>,
  chatId: string,
  updates: Database["public"]["Tables"]["wa_chats"]["Update"],
): Promise<WaChat> {
  const { data, error } = await supabase
    .from("wa_chats")
    .update(updates)
    .eq("id", chatId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}
