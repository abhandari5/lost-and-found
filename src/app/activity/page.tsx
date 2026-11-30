import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { ItemThumb } from "@/components/item-thumb";
import { ClaimStatusText } from "@/components/claim-status";
import { btn } from "@/components/styles";
import { getActivity, getSession, photoUrl } from "@/lib/data";
import { timeAgo, whenPhrase } from "@/lib/format";
import type { Item } from "@/lib/types";

export const metadata: Metadata = { title: "My items" };

export default async function ActivityPage() {
  const session = await getSession();
  if (!session) redirect("/signin?next=/activity");
  const { lost, found, myClaims, incoming } = await getActivity(session.userId);
  const pendingReviews = incoming.filter((c) => c.status === "pending");
  const empty = !lost.length && !found.length && !myClaims.length;

  return (
    <div className="space-y-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">My items</h1>

      {pendingReviews.length > 0 && (
        <section aria-labelledby="todo-h" className="rounded-card bg-accent-soft p-5 sm:p-6">
          <h2 id="todo-h" className="text-lg font-medium">
            {pendingReviews.length === 1 ? "1 claim needs your review" : `${pendingReviews.length} claims need your review`}
          </h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {pendingReviews.map((c) => (
              <li key={c.id}>
                <Link href={`/claims/${c.id}`} className="group flex items-center gap-3 py-3">
                  <span className="flex-1">
                    <span className="block font-medium group-hover:underline group-hover:underline-offset-4">{c.item.title}</span>
                    <span className="block text-sm text-ink-2">Claim sent {timeAgo(c.created_at)}</span>
                  </span>
                  <span className="text-[15px] font-medium">Review</span>
                  <ArrowRight size={18} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {empty && (
        <div className="max-w-lg rounded-card border border-dashed border-line-strong p-6 sm:p-8">
          <p className="text-lg font-medium">Nothing here yet.</p>
          <p className="mt-2 text-[15px] text-muted">Reports you send and items you claim will show up here so you can follow them.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/report/lost" className={btn.primary}>
              Report Lost Item
            </Link>
            <Link href="/report/found" className={btn.ghost}>
              Report Found Item
            </Link>
          </div>
        </div>
      )}

      {myClaims.length > 0 && (
        <Group title="Things I've claimed">
          {myClaims.map((c) => (
            <Row
              key={c.id}
              href={`/claims/${c.id}`}
              item={c.item}
              sub={<ClaimStatusText status={c.status} />}
              highlight={c.status === "approved"}
            />
          ))}
        </Group>
      )}

      {lost.length > 0 && (
        <Group title="Things I lost">
          {lost.map((i) => (
            <Row
              key={i.id}
              href={`/items/${i.id}`}
              item={i}
              sub={i.status === "open" ? `Lost ${whenPhrase(i.happened_on)} · still looking` : "Found it"}
            />
          ))}
        </Group>
      )}

      {found.length > 0 && (
        <Group title="Things I found">
          {found.map((i) => {
            const n = incoming.filter((c) => c.item_id === i.id && c.status === "pending").length;
            const sub =
              i.status === "returned" ? "Returned to owner" : i.status === "closed" ? "Taken down" : n ? `${n} claim${n > 1 ? "s" : ""} to review` : "Waiting for the owner";
            return <Row key={i.id} href={`/items/${i.id}`} item={i} sub={sub} highlight={n > 0} />;
          })}
        </Group>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
      <ul className="mt-3 divide-y divide-line border-y border-line">{children}</ul>
    </section>
  );
}

function Row({ href, item, sub, highlight }: { href: string; item: Item; sub: React.ReactNode; highlight?: boolean }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-4 py-3">
        <ItemThumb src={photoUrl(item.photo_path)} title={item.title} category={item.category} sizes="64px" className="size-16 shrink-0 rounded-ctl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium group-hover:underline group-hover:underline-offset-4">{item.title}</span>
          <span className={`block text-[15px] ${highlight ? "font-medium text-ink" : "text-muted"}`}>{sub}</span>
        </span>
        <ArrowRight size={18} aria-hidden className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}
