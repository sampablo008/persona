"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/personas", label: "Personas" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/usage", label: "Usage" },
  { href: "/settings/ai", label: "AI defaults" },
  { href: "/admin/providers", label: "Providers" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full shrink-0 md:w-52">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Admin
      </p>
      <nav className="flex flex-row flex-wrap gap-1 md:flex-col">
        {nav.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-md px-3 py-2 text-sm ${
                active
                  ? "bg-zinc-900 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <p className="mb-2 text-xs text-zinc-500">Operator view</p>
        <Link
          href="/inbox"
          className="text-sm text-violet-600 hover:underline dark:text-violet-400"
        >
          Open inbox →
        </Link>
      </div>
    </aside>
  );
}
