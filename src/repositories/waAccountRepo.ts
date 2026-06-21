import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { WaAccount } from "@/schemas/wa";

type Row = Database["public"]["Tables"]["wa_accounts"]["Row"];

function mapRow(row: Row): WaAccount {
  return {
    id: row.id,
    user_id: row.user_id,
    phone: row.phone,
    display_name: row.display_name,
    default_persona_id: row.default_persona_id ?? null,
    session_status: row.session_status,
    last_seen_at: row.last_seen_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listAccountsByUserId(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<WaAccount[]> {
  const { data, error } = await supabase
    .from("wa_accounts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapRow);
}

export async function getAccountById(
  supabase: SupabaseClient<Database>,
  accountId: string,
): Promise<WaAccount | null> {
  const { data, error } = await supabase
    .from("wa_accounts")
    .select("*")
    .eq("id", accountId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data) : null;
}

export async function createAccount(
  supabase: SupabaseClient<Database>,
  userId: string,
  displayName?: string,
): Promise<WaAccount> {
  const { data, error } = await supabase
    .from("wa_accounts")
    .insert({
      user_id: userId,
      display_name: displayName ?? null,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function updateAccount(
  supabase: SupabaseClient<Database>,
  accountId: string,
  updates: Database["public"]["Tables"]["wa_accounts"]["Update"],
): Promise<WaAccount> {
  const { data, error } = await supabase
    .from("wa_accounts")
    .update(updates)
    .eq("id", accountId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapRow(data);
}

export async function deleteAccount(
  supabase: SupabaseClient<Database>,
  accountId: string,
): Promise<void> {
  const { error } = await supabase.from("wa_accounts").delete().eq("id", accountId);
  if (error) throw new Error(error.message);
}
