import "server-only";

import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServiceRoleKey } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import * as profileRepo from "@/repositories/profileRepo";
import type { Profile, UpdateProfileInput } from "@/schemas/profile";
import type { UserRole } from "@/schemas/role";

function roleFromAuthMetadata(user: User): UserRole | undefined {
  const role = user.app_metadata?.role;
  if (role === "admin" || role === "user") return role;
  return undefined;
}

function profileFieldsFromUser(user: User): profileRepo.EnsureProfileInput {
  const meta = user.user_metadata ?? {};
  return {
    email: user.email ?? null,
    full_name:
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      null,
    avatar_url: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
    role: roleFromAuthMetadata(user),
  };
}

async function resolveBootstrapRole(
  admin: ReturnType<typeof createAdminClient>,
  preferred?: UserRole,
): Promise<UserRole> {
  if (preferred) return preferred;

  const { count, error } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if (error) throw new Error(error.message);
  return (count ?? 0) === 0 ? "admin" : "user";
}

async function ensureProfileForUser(user: User): Promise<Profile | null> {
  if (!getSupabaseServiceRoleKey()) return null;

  try {
    const admin = createAdminClient();
    const fields = profileFieldsFromUser(user);
    const role = await resolveBootstrapRole(admin, fields.role);
    return await profileRepo.ensureProfile(admin, user.id, { ...fields, role });
  } catch {
    return null;
  }
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const profile = await profileRepo.getProfileByUserId(supabase, user.id);
  if (profile) return profile;

  return ensureProfileForUser(user);
}

export async function updateCurrentProfile(
  input: UpdateProfileInput,
): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return profileRepo.updateProfile(supabase, user.id, input);
}
