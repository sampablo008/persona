import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { createClient } from "@/lib/supabase/server";
import { requireAdminProfile } from "@/lib/viewerProfile";
import { agentService } from "@/services/agentService";
import * as profileRepo from "@/repositories/profileRepo";
import * as usageRepo from "@/repositories/usageRepo";
import * as waAuditRepo from "@/repositories/waAuditRepo";

export const runtime = "nodejs";

export async function GET() {
  try {
    const viewer = await requireAdminProfile();
    const supabase = await createClient();
    const today = new Date().toISOString().slice(0, 10);

    const [profiles, agents, usageRows, recentAudit] = await Promise.all([
      profileRepo.listProfiles(supabase),
      agentService.listAgents(),
      usageRepo.getUsageTotalsSince(supabase, today),
      waAuditRepo.listRecentByUser(supabase, viewer.id, 5),
    ]);

    return NextResponse.json({
      personaCount: agents.length,
      userCount: profiles.length,
      adminCount: profiles.filter((p) => p.role === "admin").length,
      suggestionsToday: usageRows.reduce((s, r) => s + r.suggestions_count, 0),
      recentAudit,
    });
  } catch (err) {
    return handleError(err);
  }
}
