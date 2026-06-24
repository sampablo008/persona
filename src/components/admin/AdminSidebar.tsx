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
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-fg">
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
                  ? "bg-primary font-medium text-on-primary hover:bg-primary-hover"
                  : "text-muted-fg hover:bg-surface-2"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 border-t border-border pt-4">
        <p className="mb-2 text-xs text-muted-fg">Operator view</p>
        <Link
          href="/inbox"
          className="text-sm text-primary hover:underline"
        >
          Open inbox →
        </Link>
      </div>
    </aside>
  );
}
