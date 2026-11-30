import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Bell, CheckCircle, HandArrowDown, MagnifyingGlass, XCircle } from "@phosphor-icons/react/ssr";
import { markAllRead } from "@/app/actions/claims";
import { getNotifications, getSession } from "@/lib/data";
import { timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "Alerts" };

const ICONS: Record<string, React.ComponentType<{ size?: number; weight?: "regular" | "fill"; "aria-hidden"?: boolean }>> = {
  match: MagnifyingGlass,
  claim_new: HandArrowDown,
  claim_approved: CheckCircle,
  claim_returned: CheckCircle,
  claim_declined: XCircle,
};

export default async function AlertsPage() {
  const session = await getSession();
  if (!session) redirect("/signin?next=/alerts");
  const list = await getNotifications();
  const unread = list.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Alerts</h1>
        {unread > 0 && (
          <form action={markAllRead}>
            <button className="rounded-ctl px-2 py-1 text-[15px] font-medium underline-offset-4 hover:underline">Mark all as read</button>
          </form>
        )}
      </div>

      {list.length ? (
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
