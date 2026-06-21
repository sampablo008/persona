import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import {
  requireSupabasePublicConfig,
  requireSupabaseServiceRoleKey,
} from "@/lib/supabase/config";

/**
 * Service-role client — bypasses RLS. Use only in trusted server/worker code.
 */
export function createAdminClient() {
  const { url } = requireSupabasePublicConfig();
  const serviceRoleKey = requireSupabaseServiceRoleKey();

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
