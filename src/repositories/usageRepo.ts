import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export type UsageRow = {
  user_id: string;
  day: string;
  suggestions_count: number;
  cost_usd: number;
};

export type UserUsageSummary = {
  user_id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  total: number;
  cost_usd: number;
};

export async function recordSuggestionUsage(
  supabase: SupabaseClient<Database>,
  userId: string,
  costUsd = 0,
): Promise<void> {
  const { error } = await supabase.rpc("increment_suggestion_usage", {
    p_user_id: userId,
    p_cost_usd: costUsd,
  });
  if (error) throw new Error(error.message);
}

export async function getUsageTotalsSince(
  supabase: SupabaseClient<Database>,
  since: string,
): Promise<UsageRow[]> {
  const { data, error } = await supabase
    .from("usage_daily")
    .select("user_id, day, suggestions_count, cost_usd")
    .gte("day", since);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getUserUsageToday(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<number> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("usage_daily")
    .select("suggestions_count")
    .eq("user_id", userId)
    .eq("day", today)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data?.suggestions_count ?? 0;
}
