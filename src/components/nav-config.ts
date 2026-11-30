export const NAV = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Search" },
  { href: "/report", label: "Report" },
  { href: "/alerts", label: "Alerts" },
  { href: "/activity", label: "My items" },
] as const;

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
