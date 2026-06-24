"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavMobileMenu } from "@/components/NavMobileMenu";
import { NavUserMenu } from "@/components/nav/NavUserMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useViewerProfile } from "@/hooks/useViewerProfile";
import {
  ADMIN_NAV_LINKS,
  isNavActive,
  USER_NAV_LINKS,
} from "@/lib/navLinks";

function navLinkClass(active: boolean): string {
  return active
    ? "rounded-md bg-surface-2 px-3 py-1.5 text-sm font-medium text-foreground"
    : "rounded-md px-3 py-1.5 text-sm text-muted-fg hover:bg-surface-2 hover:text-foreground";
}

export function Nav() {
  const pathname = usePathname();
  const { profile, loading, isAdmin } = useViewerProfile();
  const links = isAdmin ? ADMIN_NAV_LINKS : USER_NAV_LINKS;
  const homeHref = isAdmin ? "/admin" : "/inbox";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link
            href={homeHref}
            className="flex shrink-0 items-center gap-2 pr-2 sm:pr-4"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-on-primary text-sm font-bold">
              P
            </span>
            <span className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Persona
            </span>
          </Link>
          {!loading ? (
            <div className="hidden items-center gap-0.5 border-l border-border pl-2 sm:pl-4 md:flex">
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

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <div className="hidden md:block">
            <NavUserMenu profile={profile} loading={loading} />
          </div>
          <NavMobileMenu
            isAdmin={isAdmin}
            loading={loading}
            profile={profile}
            pathname={pathname}
          />
        </div>
      </nav>
    </header>
  );
}
