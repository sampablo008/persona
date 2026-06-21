import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

type Row = Database["public"]["Tables"]["wa_sessions"]["Row"];

/** Service-role only — stores encrypted Baileys session state. */
export async function getSessionByAccountId(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
): Promise<Row | null> {
  const { data, error } = await supabase
    .from("wa_sessions")
    .select("*")
    .eq("wa_account_id", waAccountId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function upsertSession(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
  credsEncrypted: string,
  keysEncrypted?: string | null,
): Promise<Row> {
  const { data, error } = await supabase
    .from("wa_sessions")
    .upsert(
      {
        wa_account_id: waAccountId,
        creds_encrypted: credsEncrypted,
        keys_encrypted: keysEncrypted ?? null,
      },
      { onConflict: "wa_account_id" },
    )
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteSessionByAccountId(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
): Promise<void> {
  const { error } = await supabase.from("wa_sessions").delete().eq("wa_account_id", waAccountId);
  if (error) throw new Error(error.message);
}
