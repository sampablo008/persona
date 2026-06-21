import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { AuditAction } from "@/repositories/waAuditRepo";
import * as waAuditRepo from "@/repositories/waAuditRepo";

export async function logWaEvent(
  userId: string,
  action: AuditAction,
  options?: {
    resourceType?: string;
    resourceId?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  try {
    const supabase = await createClient();
    await waAuditRepo.insertAuditEntry(supabase, {
      user_id: userId,
      action,
      resource_type: options?.resourceType ?? null,
      resource_id: options?.resourceId ?? null,
      metadata: (options?.metadata ?? {}) as never,
    });
  } catch {
    // Audit must not break primary flows
  }
}

export async function listMyAuditLog(limit = 50) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return waAuditRepo.listRecentByUser(supabase, user.id, limit);
}
