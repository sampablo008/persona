"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NavUserMenu } from "@/components/nav/NavUserMenu";
import type { Profile } from "@/schemas/profile";
import {
  ADMIN_NAV_LINKS,
  isNavActive,
  USER_NAV_LINKS,
} from "@/lib/navLinks";

type NavMobileMenuProps = {
  isAdmin: boolean;
  loading: boolean;
  profile: Profile | null;
  pathname: string;
};

export function NavMobileMenu({
  isAdmin,
  loading,
  profile,
  pathname,
}: NavMobileMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const links = isAdmin ? ADMIN_NAV_LINKS : USER_NAV_LINKS;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
        className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium dark:border-zinc-700"
      >
        {open ? "Close" : "Menu"}
      </button>
      {open && !loading ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-lg border border-zinc-200 bg-white py-2 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
          <ul className="flex flex-col">
            {links.map((link) => {
              const active = isNavActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-2.5 text-sm ${
                      active
                        ? "font-medium text-zinc-900 dark:text-zinc-50"
                        : "text-zinc-600 dark:text-zinc-400"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <NavUserMenu profile={profile} loading={false} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
