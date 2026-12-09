import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CheckCircle, HandArrowDown, MagnifyingGlass, XCircle } from "@phosphor-icons/react/ssr";
import { markAllRead } from "@/app/actions/claims";
import { CampusFeed } from "@/components/campus-feed";
import { getCampusActivity, getCampusUnreadCount, getFeedSeenAt, getNotifications, getSession } from "@/lib/data";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Alerts" };

const ICONS: Record<string, React.ComponentType<{ size?: number; weight?: "regular" | "fill"; "aria-hidden"?: boolean }>> = {
  match: MagnifyingGlass,
  claim_new: HandArrowDown,
  claim_approved: CheckCircle,
  claim_returned: CheckCircle,
  claim_declined: XCircle,
};

export default async function AlertsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: tabParam } = await searchParams;
  const session = await getSession();
  // Signed-out visitors can still follow what's happening on campus.
  const tab = tabParam === "campus" || !session ? "campus" : "mine";

  const [list, campusUnread] = await Promise.all([session ? getNotifications() : Promise.resolve([]), getCampusUnreadCount()]);
  const unread = list.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Alerts</h1>
        {tab === "mine" && unread > 0 && (
          <form action={markAllRead}>
            <button className="rounded-ctl px-2 py-1 text-[15px] font-medium underline-offset-4 hover:underline">Mark all as read</button>
          </form>
        )}
      </div>

      <nav aria-label="Alert type" className="mt-5 flex gap-1 border-b border-line">
        <TabLink href={session ? "/alerts" : "/signin?next=/alerts"} active={tab === "mine"} count={unread}>
          For you
        </TabLink>
        <TabLink href="/alerts?tab=campus" active={tab === "campus"} count={tab === "campus" ? 0 : campusUnread}>
          Campus
        </TabLink>
      </nav>

      {tab === "campus" ? (
        <CampusSection userId={session?.userId ?? null} />
      ) : list.length ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {list.map((n) => {
            const Icon = ICONS[n.kind] ?? Bell;
            return (
              <li key={n.id}>
                <a href={`/alerts/${n.id}`} className="group flex gap-4 py-4">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${n.read_at ? "bg-sunken text-muted" : "bg-accent text-accent-ink"}`}>
                    <Icon size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block leading-snug group-hover:underline group-hover:underline-offset-4 ${n.read_at ? "" : "font-medium"}`}>
                      {n.title}
                      {!n.read_at && <span className="sr-only"> (unread)</span>}
                    </span>
                    {n.body && <span className="mt-0.5 block text-[15px] text-muted">{n.body}</span>}
                    <span className="mt-1 block text-sm text-muted">{timeAgo(n.created_at)}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-6 rounded-card border border-dashed border-line-strong p-6 sm:p-8">
          <p className="text-lg font-medium">No alerts yet.</p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            You&apos;ll get one when a found item looks like something you reported lost, when someone claims an item you
            found, and when a claim you sent is reviewed.
          </p>
        </div>
      )}
    </div>
  );
}

async function CampusSection({ userId }: { userId: string | null }) {
  const [items, seenAt] = await Promise.all([getCampusActivity(), getFeedSeenAt()]);
  return <CampusFeed items={items} seenAt={seenAt} userId={userId} />;
}

function TabLink({ href, active, count, children }: { href: string; active: boolean; count: number; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="-mb-px flex items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-[15px] text-muted transition-colors hover:text-ink aria-[current=page]:border-ink aria-[current=page]:font-medium aria-[current=page]:text-ink"
    >
      {children}
      {count > 0 && (
        <span className="grid min-w-[18px] place-items-center rounded-full bg-accent px-1 font-mono text-[11px] font-semibold leading-[18px] text-accent-ink">
          {count > 9 ? "9+" : count}
          <span className="sr-only"> new</span>
        </span>
      )}
    </Link>
  );
}
