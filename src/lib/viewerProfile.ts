import "server-only";

import { redirect } from "next/navigation";
import { ForbiddenError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import * as profileRepo from "@/repositories/profileRepo";
import type { Profile } from "@/schemas/profile";

export async function getViewerProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return profileRepo.getProfileByUserId(supabase, user.id);
}

export async function requireAuthProfile(): Promise<Profile> {
  const profile = await getViewerProfile();
  if (!profile) throw new ForbiddenError("Not authenticated");
  return profile;
}

export async function requireAdminProfile(): Promise<Profile> {
  const profile = await requireAuthProfile();
  if (profile.role !== "admin") {
    throw new ForbiddenError("Admin access required");
  }
  return profile;
}

/** Server component guard — redirects non-admins to inbox. */
export async function requireAdminPage(): Promise<Profile> {
  const profile = await getViewerProfile();
  if (!profile) redirect("/login?next=/admin");
  if (profile.role !== "admin") redirect("/inbox");
  return profile;
}

export function isAdmin(profile: Profile | null | undefined): boolean {
  return profile?.role === "admin";
}
