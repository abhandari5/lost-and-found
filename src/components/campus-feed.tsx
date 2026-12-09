"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle, HandHeart, MagnifyingGlass } from "@phosphor-icons/react/ssr";
import { markFeedSeen } from "@/app/actions/feed";
import { timeAgo } from "@/lib/format";
import type { Activity } from "@/lib/types";

const ICONS = { lost: MagnifyingGlass, found: HandHeart, returned: CheckCircle } as const;

export function CampusFeed({ items, seenAt, userId }: { items: Activity[]; seenAt: string | null; userId: string | null }) {
  // Keep the "new" markers from this visit even after the badge is cleared.
  const [lastSeen] = useState(seenAt);

  useEffect(() => {
    markFeedSeen();
  }, []);

  if (!items.length) {
    return (
      <div className="mt-6 rounded-card border border-dashed border-line-strong p-6 sm:p-8">
        <p className="text-lg font-medium">Nothing on campus yet.</p>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Every new lost report, found item, and return shows up here for everyone.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {items.map((a) => {
        const Icon = ICONS[a.kind] ?? MagnifyingGlass;
        const mine = userId !== null && a.actor_id === userId;
        const isNew = !mine && (!lastSeen || a.created_at > lastSeen);
        return (
          <li key={a.id}>
            <Link href={`/items/${a.item_id}`} className="group flex gap-4 py-4">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-full ${
                  a.kind === "returned" ? "bg-ok-soft text-ok" : isNew ? "bg-accent text-accent-ink" : "bg-sunken text-muted"
                }`}
              >
                <Icon size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block leading-snug group-hover:underline group-hover:underline-offset-4 ${isNew ? "font-medium" : ""}`}>
                  {a.title}
                  {isNew && <span className="sr-only"> (new)</span>}
                </span>
                {a.body && <span className="mt-0.5 block text-[15px] text-muted">{mine ? "You posted this." : a.body}</span>}
                <span className="mt-1 block text-sm text-muted">{timeAgo(a.created_at)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
