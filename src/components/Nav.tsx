"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavMobileMenu } from "@/components/NavMobileMenu";
import { NavUserMenu } from "@/components/nav/NavUserMenu";
import { useViewerProfile } from "@/hooks/useViewerProfile";
import {
  ADMIN_NAV_LINKS,
  isNavActive,
  USER_NAV_LINKS,
} from "@/lib/navLinks";

function navLinkClass(active: boolean): string {
  return active
    ? "rounded-md bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
    : "rounded-md px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100";
}

export function Nav() {
  const pathname = usePathname();
  const { profile, loading, isAdmin } = useViewerProfile();
  const links = isAdmin ? ADMIN_NAV_LINKS : USER_NAV_LINKS;
  const homeHref = isAdmin ? "/admin" : "/inbox";

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            href={homeHref}
            className="shrink-0 pr-2 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 sm:pr-4 sm:text-base"
          >
            Persona
          </Link>
          {!loading ? (
            <div className="hidden items-center gap-0.5 border-l border-zinc-200 pl-2 dark:border-zinc-800 sm:pl-4 md:flex">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={navLinkClass(isNavActive(pathname, link.href))}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="hidden md:block">
          <NavUserMenu profile={profile} loading={loading} />
        </div>

        <NavMobileMenu
          isAdmin={isAdmin}
          loading={loading}
          profile={profile}
          pathname={pathname}
        />
      </nav>
    </header>
  );
}
