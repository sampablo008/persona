/**
 * Seed Supabase Auth users for local/dev.
 *
 * Creates 4 users + 1 admin:
 *   user1@persona.com / User1@123
 *   user2@persona.com / User2@123
 *   user3@persona.com / User3@123
 *   user4@persona.com / User4@123
 *   admin@persona.com / Admin@123  (app_metadata.role = "admin")
 *
 * Profiles are created automatically via the on_auth_user_created trigger.
 *
 * Usage:
 *   pnpm seed:users
 *
 * Requires in .env (or environment):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type AdminClient = SupabaseClient;

type SeedUser = {
  email: string;
  password: string;
  fullName: string;
  role: "user" | "admin";
};

const SEED_USERS: SeedUser[] = [
  ...[1, 2, 3, 4].map<SeedUser>((n) => ({
    email: `user${n}@persona.com`,
    password: `User${n}@123`,
    fullName: `User ${n}`,
    role: "user",
  })),
  {
    email: "admin@persona.com",
    password: "Admin@123",
    fullName: "Admin",
    role: "admin",
  },
];

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing ${name}. Set it in .env before running seed:users.`);
  }
  return value;
}

async function findUserByEmail(
  supabase: AdminClient,
  email: string,
): Promise<{ id: string; email?: string } | null> {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(error.message);

    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return { id: match.id, email: match.email };

    if (data.users.length < perPage) break;
    page += 1;
  }

  return null;
}

async function upsertProfile(
  supabase: AdminClient,
  userId: string,
  seed: SeedUser,
): Promise<void> {
  const { data: existing, error: readError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (readError) throw new Error(`${seed.email} profile: ${readError.message}`);

  if (existing) {
    const { error } = await supabase
      .from("profiles")
      .update({
        email: seed.email,
        full_name: seed.fullName,
        role: seed.role,
      })
      .eq("id", userId);
    if (error) throw new Error(`${seed.email} profile: ${error.message}`);
    return;
  }

  const { error } = await supabase.from("profiles").insert({
    id: userId,
    email: seed.email,
    full_name: seed.fullName,
    role: seed.role,
  });
  if (error) throw new Error(`${seed.email} profile: ${error.message}`);
}

async function upsertUser(
  supabase: AdminClient,
  seed: SeedUser,
  password: string,
): Promise<"created" | "updated"> {
  const existing = await findUserByEmail(supabase, seed.email);

  const payload = {
    email: seed.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: seed.fullName },
    app_metadata: { role: seed.role },
  };

  let userId: string;

  if (existing) {
    const { error } = await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: seed.fullName },
      app_metadata: { role: seed.role },
    });
    if (error) throw new Error(`${seed.email}: ${error.message}`);
    userId = existing.id;
  } else {
    const { data, error } = await supabase.auth.admin.createUser(payload);
    if (error) throw new Error(`${seed.email}: ${error.message}`);
    if (!data.user) throw new Error(`${seed.email}: createUser returned no user`);
    userId = data.user.id;
  }

  await upsertProfile(supabase, userId, seed);
  return existing ? "updated" : "created";
}

async function main() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("Seeding users…\n");

  for (const seed of SEED_USERS) {
    const action = await upsertUser(supabase, seed, seed.password);
    console.log(`${action === "created" ? "+" : "~"} ${seed.email} (${seed.role}) — ${seed.fullName}`);
  }

  console.log("\nDone. Sign in with email + password:");
  for (const seed of SEED_USERS) {
    console.log(`  ${seed.email}  ${seed.password}`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
