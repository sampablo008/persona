import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/supabase/types";

export type AuditAction =
  | "account_created"
  | "account_deleted"
  | "account_connected"
  | "message_sent"
  | "suggestion_generated"
  | "suggestion_preview"
  | "chat_archived"
  | "settings_updated";

type InsertRow = {
  user_id: string;
  action: AuditAction;
  resource_type?: string | null;
  resource_id?: string | null;
  metadata?: Json;
};

export async function insertAuditEntry(
  supabase: SupabaseClient<Database>,
  entry: InsertRow,
): Promise<void> {
  const { error } = await supabase.from("wa_audit_log").insert(entry);
  if (error) throw new Error(error.message);
}

export async function listRecentByUser(
  supabase: SupabaseClient<Database>,
  userId: string,
  limit = 50,
) {
  const { data, error } = await supabase
    .from("wa_audit_log")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data ?? [];
}
