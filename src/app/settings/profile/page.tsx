import Link from "next/link";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { UserDefaultPersona } from "@/components/settings/UserDefaultPersona";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAdmin } from "@/lib/viewerProfile";
import { getCurrentProfile } from "@/services/profileService";

export default async function ProfileSettingsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Supabase is not configured. Add{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          and{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          to your environment.
        </p>
      </div>
    );
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Your account is signed in, but no profile row exists yet. Add{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">
            SUPABASE_SERVICE_ROLE_KEY
          </code>{" "}
          to the app environment and reload, or run{" "}
          <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">pnpm seed:users</code>{" "}
          to backfill seeded accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Manage your account details.
        </p>
      </div>
      <ProfileForm profile={profile} />
      {!isAdmin(profile) ? <UserDefaultPersona /> : null}
      {isAdmin(profile) ? (
        <p className="text-sm text-zinc-500">
          Workspace AI defaults are in{" "}
          <Link href="/settings/ai" className="underline">
            AI defaults
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
