import "server-only";

import { ForbiddenError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { getViewerProfile } from "@/lib/viewerProfile";
import * as aiSettingsRepo from "@/repositories/aiSettingsRepo";
import * as waAuditService from "@/services/waAuditService";
import type { AiSettings, UpdateAiSettingsInput } from "@/schemas/wa";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function getMyAiSettings(): Promise<AiSettings | null> {
  const { supabase, user } = await requireUser();
  return aiSettingsRepo.getSettingsByUserId(supabase, user.id);
}

export async function updateMyAiSettings(input: UpdateAiSettingsInput): Promise<AiSettings> {
  const { supabase, user } = await requireUser();
  const profile = await getViewerProfile();
  const isAdmin = profile?.role === "admin";

  const sanitized: UpdateAiSettingsInput = isAdmin
    ? input
    : {
        default_persona_id: input.default_persona_id,
      };

  if (
    !isAdmin &&
    (input.redact_pii !== undefined ||
      input.daily_suggestion_cap !== undefined ||
      input.model !== undefined ||
      input.temperature !== undefined ||
      input.language !== undefined ||
      input.tone !== undefined)
  ) {
    throw new ForbiddenError("Only admins can change AI workspace settings");
  }

  const settings = await aiSettingsRepo.upsertSettings(supabase, user.id, sanitized);
  void waAuditService.logWaEvent(user.id, "settings_updated", {
    resourceType: "ai_settings",
    resourceId: user.id,
    metadata: {
      redact_pii: input.redact_pii,
      daily_suggestion_cap: input.daily_suggestion_cap,
    },
  });
  return settings;
}
