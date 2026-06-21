import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireAdminProfile } from "@/lib/viewerProfile";
import * as profileRepo from "@/repositories/profileRepo";
import * as usageRepo from "@/repositories/usageRepo";
import type { UserUsageSummary } from "@/repositories/usageRepo";

export type UsageWindow = "today" | "7d" | "30d";

function sinceDate(window: UsageWindow): string {
  const d = new Date();
  if (window === "today") return d.toISOString().slice(0, 10);
  if (window === "7d") {
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  }
  d.setDate(d.getDate() - 29);
  return d.toISOString().slice(0, 10);
}

export async function recordSuggestionForUser(
  userId: string,
  costUsd = 0,
): Promise<void> {
  const supabase = await createClient();
  await usageRepo.recordSuggestionUsage(supabase, userId, costUsd);
}

export async function getAdminUsageReport(
  window: UsageWindow = "7d",
): Promise<{
  window: UsageWindow;
  total: number;
  total_cost_usd: number;
  users: UserUsageSummary[];
}> {
  await requireAdminProfile();
  const supabase = await createClient();
  const since = sinceDate(window);

  const [profiles, rows] = await Promise.all([
    profileRepo.listProfiles(supabase),
    usageRepo.getUsageTotalsSince(supabase, since),
  ]);

  const totalsByUser = new Map<string, number>();
  const costByUser = new Map<string, number>();
  for (const row of rows) {
    totalsByUser.set(
      row.user_id,
      (totalsByUser.get(row.user_id) ?? 0) + row.suggestions_count,
    );
    costByUser.set(
      row.user_id,
      (costByUser.get(row.user_id) ?? 0) + Number(row.cost_usd ?? 0),
    );
  }

  const users: UserUsageSummary[] = profiles.map((p) => ({
    user_id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: p.role,
    total: totalsByUser.get(p.id) ?? 0,
    cost_usd: costByUser.get(p.id) ?? 0,
  }));

  users.sort((a, b) => b.total - a.total || b.cost_usd - a.cost_usd);

  return {
    window,
    total: users.reduce((sum, u) => sum + u.total, 0),
    total_cost_usd: users.reduce((sum, u) => sum + u.cost_usd, 0),
    users,
  };
}

export async function getAdminOverviewStats(): Promise<{
  personaCount: number;
  userCount: number;
  adminCount: number;
  suggestionsToday: number;
}> {
  await requireAdminProfile();
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const profiles = await profileRepo.listProfiles(supabase);
  const rows = await usageRepo.getUsageTotalsSince(supabase, today);
  const suggestionsToday = rows.reduce((s, r) => s + r.suggestions_count, 0);

  return {
    personaCount: 0, // filled by caller with agentService
    userCount: profiles.length,
    adminCount: profiles.filter((p) => p.role === "admin").length,
    suggestionsToday,
  };
}
