"use client";

import Link from "next/link";
import type { Profile } from "@/schemas/profile";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type NavUserMenuProps = {
  profile: Profile | null;
  loading: boolean;
};

export function NavUserMenu({ profile, loading }: NavUserMenuProps) {
  if (!isSupabaseConfigured()) return null;

  if (loading) {
    return <span className="text-sm text-zinc-400">…</span>;
  }

  if (!profile) {
    return (
      <Link
        href="/login"
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        Sign in
      </Link>
    );
  }

  const display = profile.full_name?.trim() || profile.email || "Account";

  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      <Link
        href="/settings/profile"
        title={profile.email ?? undefined}
        className="max-w-[10rem] truncate text-sm text-zinc-600 hover:text-zinc-900 sm:max-w-[14rem] dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        {display}
      </Link>
      <Link
        href="/api/auth/logout"
        prefetch={false}
        className="shrink-0 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        Sign out
      </Link>
    </div>
  );
}
