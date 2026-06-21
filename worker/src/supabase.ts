import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { WorkerEnv } from "./env.js";

export type WaSessionStatus = "disconnected" | "connecting" | "qr_pending" | "connected";
export type WaMessageType =
  | "text"
  | "image"
  | "audio"
  | "video"
  | "document"
  | "sticker"
  | "reaction"
  | "other";
export type WaMessageStatus = "pending" | "sent" | "delivered" | "read" | "failed";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WorkerDatabase = any;

export function createSupabaseAdmin(env: WorkerEnv): SupabaseClient<WorkerDatabase> {
  return createClient<WorkerDatabase>(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function updateAccountStatus(
  supabase: SupabaseClient<WorkerDatabase>,
  accountId: string,
  session_status: WaSessionStatus,
  extra?: { phone?: string; last_seen_at?: string },
) {
  const { error } = await supabase
    .from("wa_accounts")
    .update({
      session_status,
      ...extra,
      last_seen_at: extra?.last_seen_at ?? new Date().toISOString(),
    })
    .eq("id", accountId);

  if (error) throw new Error(error.message);
}
