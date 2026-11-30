"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, House, ListChecks, MagnifyingGlass, Plus } from "@phosphor-icons/react/ssr";
import { isActive } from "./nav-config";

const TABS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/search", label: "Search", Icon: MagnifyingGlass },
  { href: "/report", label: "Report", Icon: Plus },
  { href: "/alerts", label: "Alerts", Icon: Bell },
  { href: "/activity", label: "My items", Icon: ListChecks },
];

export function TabBar({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          const isReport = href === "/report";
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className="tap relative flex h-16 flex-col items-center justify-center gap-1 text-[12px] text-muted aria-[current=page]:text-ink aria-[current=page]:font-medium"
              >
                {isReport ? (
                  <span className="grid size-9 place-items-center rounded-ctl bg-accent text-accent-ink">
                    <Icon size={20} weight="bold" aria-hidden />
                  </span>
                ) : (
                  <Icon size={24} weight={active ? "fill" : "regular"} aria-hidden />
                )}
                <span className={isReport ? "sr-only" : undefined}>{label}</span>
                {href === "/alerts" && unread > 0 && (
                  <span className="absolute right-[calc(50%-18px)] top-2 size-2.5 rounded-full bg-accent ring-2 ring-surface">
                    <span className="sr-only">{unread} unread</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
