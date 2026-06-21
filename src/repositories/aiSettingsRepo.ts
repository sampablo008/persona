import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { AiSettings, UpdateAiSettingsInput } from "@/schemas/wa";

type Row = Database["public"]["Tables"]["ai_settings"]["Row"];

function mapRow(row: Row): AiSettings {
  return {
    user_id: row.user_id,
    default_persona_id: row.default_persona_id,
    model: row.model,
    temperature: row.temperature,
    language: row.language,
    tone: row.tone,
    redact_pii: row.redact_pii ?? true,
    daily_suggestion_cap: row.daily_suggestion_cap ?? 200,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getSettingsByUserId(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AiSettings | null> {
  const { data, error } = await supabase
    .from("ai_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function upsertSettings(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: UpdateAiSettingsInput,
): Promise<AiSettings> {
  const { data, error } = await supabase
    .from("ai_settings")
    .upsert({ user_id: userId, ...input }, { onConflict: "user_id" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}
