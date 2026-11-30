"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Plus, UserCircle } from "@phosphor-icons/react/ssr";
import { Wordmark } from "./wordmark";
import { isActive } from "./nav-config";

export function SiteHeader({ signedIn, unread, name }: { signedIn: boolean; unread: number; name: string }) {
  const pathname = usePathname();
  const links = [
    { href: "/search", label: "Search" },
    { href: "/activity", label: "My items" },
    { href: "/how-it-works", label: "How returns work" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-canvas">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Wordmark />
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(pathname, l.href) ? "page" : undefined}
              className="rounded-ctl px-3 py-2 text-[15px] text-muted transition-colors hover:text-ink aria-[current=page]:text-ink aria-[current=page]:font-medium"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <Link
            href="/alerts"
            className="relative grid size-11 place-items-center rounded-ctl text-ink transition-colors hover:bg-sunken"
            aria-label={unread ? `Alerts, ${unread} unread` : "Alerts"}
          >
            <Bell size={22} weight={isActive(pathname, "/alerts") ? "fill" : "regular"} aria-hidden />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 grid min-w-[18px] place-items-center rounded-full bg-accent px-1 font-mono text-[11px] font-semibold leading-[18px] text-accent-ink ring-2 ring-canvas">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
          {signedIn ? (
            <Link
              href="/account"
              className="hidden size-11 place-items-center rounded-ctl text-ink transition-colors hover:bg-sunken md:grid"
              aria-label={`Account${name ? `, signed in as ${name}` : ""}`}
            >
              <UserCircle size={24} aria-hidden />
            </Link>
          ) : (
            <Link href="/signin" className="tap whitespace-nowrap rounded-ctl px-3 py-2 text-[15px] font-medium text-ink hover:bg-sunken">
              Sign in
            </Link>
          )}
          <Link
            href="/report"
            className="tap hidden h-11 items-center gap-2 rounded-ctl bg-ink px-4 text-[15px] font-medium text-canvas hover:bg-ink-2 md:flex"
          >
            <Plus size={18} weight="bold" aria-hidden />
            New report
          </Link>
        </div>
      </div>
    </header>
  );
}
