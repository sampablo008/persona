export type NavLink = { href: string; label: string };

export const USER_NAV_LINKS: NavLink[] = [
  { href: "/inbox", label: "Inbox" },
  { href: "/accounts", label: "WhatsApp" },
  { href: "/settings/profile", label: "Profile" },
];

export const ADMIN_NAV_LINKS: NavLink[] = [
  { href: "/admin", label: "Admin" },
  { href: "/inbox", label: "Inbox" },
  { href: "/accounts", label: "WhatsApp" },
  { href: "/settings/profile", label: "Profile" },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
