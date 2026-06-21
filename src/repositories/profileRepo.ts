import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { Profile, UpdateProfileInput } from "@/schemas/profile";
import type { UserRole } from "@/schemas/role";

type DbProfile = Database["public"]["Tables"]["profiles"]["Row"];

function mapProfile(row: DbProfile): Profile {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    role: (row.role as UserRole) ?? "user",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listProfiles(
  supabase: SupabaseClient<Database>,
): Promise<Profile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map(mapProfile);
}

export async function updateProfileRole(
  supabase: SupabaseClient<Database>,
  userId: string,
  role: UserRole,
): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapProfile(data);
}

export async function getProfileByUserId(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapProfile(data);
}

export type EnsureProfileInput = {
  email?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  role?: UserRole;
};

export async function ensureProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: EnsureProfileInput,
): Promise<Profile> {
  const existing = await getProfileByUserId(supabase, userId);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("profiles")
    .insert({
      id: userId,
      email: input.email ?? null,
      full_name: input.full_name ?? null,
      avatar_url: input.avatar_url ?? null,
      role: input.role ?? "user",
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapProfile(data);
}

export async function updateProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: UpdateProfileInput,
): Promise<Profile> {
  const updates: Partial<DbProfile> = {};
  if (input.full_name !== undefined) updates.full_name = input.full_name;
  if (input.avatar_url !== undefined) {
    updates.avatar_url = input.avatar_url === "" ? null : input.avatar_url;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapProfile(data);
}
