import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { WaMessage } from "@/schemas/wa";

type Row = Database["public"]["Tables"]["wa_messages"]["Row"];

function mapRow(row: Row): WaMessage {
  return {
    id: row.id,
    chat_id: row.chat_id,
    wa_message_id: row.wa_message_id,
    from_me: row.from_me,
    body: row.body,
    media_url: row.media_url,
    media_mime: row.media_mime,
    message_type: row.message_type,
    quoted_wa_message_id: row.quoted_wa_message_id,
    timestamp: row.timestamp,
    status: row.status,
    transcript: row.transcript,
    translation_en: row.translation_en,
    translated_lang: row.translated_lang,
    translated_at: row.translated_at,
    created_at: row.created_at,
  };
}

export async function getMessageById(
  supabase: SupabaseClient<Database>,
  messageId: string,
): Promise<WaMessage | null> {
  const { data, error } = await supabase
    .from("wa_messages")
    .select("*")
    .eq("id", messageId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function updateMessage(
  supabase: SupabaseClient<Database>,
  messageId: string,
  updates: Database["public"]["Tables"]["wa_messages"]["Update"],
): Promise<WaMessage> {
  const { data, error } = await supabase
    .from("wa_messages")
    .update(updates)
    .eq("id", messageId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function getMessagesByIds(
  supabase: SupabaseClient<Database>,
  chatId: string,
  ids: string[],
): Promise<WaMessage[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("wa_messages")
    .select("*")
    .eq("chat_id", chatId)
    .in("id", ids);

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
}

/** Write-through persisted translations. One small update per row, run in parallel. */
export async function setTranslations(
  supabase: SupabaseClient<Database>,
  updates: { id: string; translation_en: string; translated_lang: string }[],
): Promise<void> {
  const at = new Date().toISOString();
  await Promise.all(
    updates.map(async ({ id, translation_en, translated_lang }) => {
      const { error } = await supabase
        .from("wa_messages")
        .update({ translation_en, translated_lang, translated_at: at })
        .eq("id", id);
      if (error) throw new Error(error.message);
    }),
  );
}

export async function listMessagesByChatId(
  supabase: SupabaseClient<Database>,
  chatId: string,
  options?: { limit?: number; before?: string },
): Promise<WaMessage[]> {
  let query = supabase
    .from("wa_messages")
    .select("*")
    .eq("chat_id", chatId)
    .order("timestamp", { ascending: false })
    .limit(options?.limit ?? 50);

  if (options?.before) {
    query = query.lt("timestamp", options.before);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow).reverse();
}

export async function insertMessage(
  supabase: SupabaseClient<Database>,
  input: Database["public"]["Tables"]["wa_messages"]["Insert"],
): Promise<WaMessage> {
  const { data, error } = await supabase.from("wa_messages").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function upsertMessage(
  supabase: SupabaseClient<Database>,
  input: Database["public"]["Tables"]["wa_messages"]["Insert"],
): Promise<WaMessage> {
  const { data, error } = await supabase
    .from("wa_messages")
    .upsert(input, { onConflict: "chat_id,wa_message_id" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}
