import "server-only";

import { getDailySuggestionUsage } from "@/lib/waRateLimit";
import { WA_DAILY_SUGGESTION_CAP_DEFAULT, WA_SEND_LIMIT_PER_MINUTE } from "@/lib/waConstants";
import { createClient } from "@/lib/supabase/server";
import * as aiSettingsRepo from "@/repositories/aiSettingsRepo";

export async function getMyWaUsage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const settings = await aiSettingsRepo.getSettingsByUserId(supabase, user.id);
  const cap = settings?.daily_suggestion_cap ?? WA_DAILY_SUGGESTION_CAP_DEFAULT;
  const suggestions = await getDailySuggestionUsage(user.id, cap);

  return {
    suggestions,
    sendLimitPerMinute: WA_SEND_LIMIT_PER_MINUTE,
    redactPii: settings?.redact_pii ?? true,
    dailySuggestionCap: cap,
  };
}
