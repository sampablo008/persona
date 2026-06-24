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
    return <span className="text-sm text-muted-fg">…</span>;
  }

  if (!profile) {
    return (
      <Link
        href="/login"
        className="rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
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
        className="max-w-[10rem] truncate text-sm text-muted-fg hover:text-foreground sm:max-w-[14rem]"
      >
        {display}
      </Link>
      <Link
        href="/api/auth/logout"
        prefetch={false}
        className="shrink-0 rounded-md border border-input px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-2"
      >
        Sign out
      </Link>
    </div>
  );
}
