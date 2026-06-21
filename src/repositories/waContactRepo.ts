import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { WaContact } from "@/schemas/wa";

type Row = Database["public"]["Tables"]["wa_contacts"]["Row"];

function mapRow(row: Row): WaContact {
  return {
    id: row.id,
    wa_account_id: row.wa_account_id,
    jid: row.jid,
    name: row.name,
    push_name: row.push_name,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getContactByJid(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
  jid: string,
): Promise<WaContact | null> {
  const { data, error } = await supabase
    .from("wa_contacts")
    .select("*")
    .eq("wa_account_id", waAccountId)
    .eq("jid", jid)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function listContactsByAccountId(
  supabase: SupabaseClient<Database>,
  waAccountId: string,
): Promise<WaContact[]> {
  const { data, error } = await supabase
    .from("wa_contacts")
    .select("*")
    .eq("wa_account_id", waAccountId)
    .order("name", { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
}

export async function upsertContact(
  supabase: SupabaseClient<Database>,
  input: Database["public"]["Tables"]["wa_contacts"]["Insert"],
): Promise<WaContact> {
  const { data, error } = await supabase
    .from("wa_contacts")
    .upsert(input, { onConflict: "wa_account_id,jid" })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}
