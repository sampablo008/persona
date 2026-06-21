"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/types";
import {
  requireSupabasePublicConfig,
  supabaseClientOptions,
} from "@/lib/supabase/config";

export function createClient() {
  const { url, anonKey } = requireSupabasePublicConfig();
  return createBrowserClient<Database>(url, anonKey, supabaseClientOptions);
}
