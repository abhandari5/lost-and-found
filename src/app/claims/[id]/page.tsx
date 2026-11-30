import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check, CheckCircle, Lock } from "@phosphor-icons/react/ssr";
import { ItemThumb } from "@/components/item-thumb";
import { ClaimStatusText } from "@/components/claim-status";
import { DecisionForm, HandoffForm } from "@/components/claim-review";
import { withdrawClaim } from "@/app/actions/claims";
import { getClaim, getSession, photoUrl } from "@/lib/data";
import { timeAgo, whenPhrase } from "@/lib/format";
import type { ClaimStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Claim" };

export default async function ClaimPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const session = await getSession();
  if (!session) redirect(`/signin?next=/claims/${id}`);
  const data = await getClaim(id, session.userId);
  if (!data || (!data.isFinder && !data.isClaimant)) notFound();
  const { claim, item, isFinder, notes, code, claimantName, otherApproved } = data;

  const itemCard = (
    <Link href={`/items/${item.id}`} className="group flex items-center gap-4 rounded-card bg-surface p-3 ring-1 ring-line">
      <ItemThumb src={photoUrl(item.photo_path)} title={item.title} category={item.category} sizes="80px" className="size-20 shrink-0 rounded-ctl" />
      <div className="min-w-0">
        <p className="truncate font-medium group-hover:underline group-hover:underline-offset-4">{item.title}</p>
        <p className="text-sm text-muted">
          Found {whenPhrase(item.happened_on)} at {item.location}
          {item.location_detail ? `, ${item.location_detail}` : ""}
        </p>
      </div>
    </Link>
  );

  const answers = (
    <dl className="divide-y divide-line">
      {claim.answers.map((a, i) => (
        <div key={i} className="py-3.5 first:pt-0">
          <dt className="text-sm text-muted">{a.question}</dt>
          <dd className="mt-1 text-[17px] font-medium">{a.answer}</dd>
        </div>
      ))}
      <div className="py-3.5">
        <dt className="text-sm text-muted">Where they think they lost it</dt>
        <dd className="mt-1 text-[16px]">
          {claim.lost_where}
          {claim.lost_when && <span className="text-muted"> · {claim.lost_when}</span>}
        </dd>
      </div>
      {claim.extra && (
        <div className="py-3.5 last:pb-0">
          <dt className="text-sm text-muted">Anything else</dt>
          <dd className="mt-1 whitespace-pre-line text-[16px]">{claim.extra}</dd>
        </div>
      )}
    </dl>
  );

  // ------------------------------------------------------------------ finder
  if (isFinder) {
    return (
      <div>
        <Link href={`/items/${item.id}`} className="mb-6 inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink">
          <ArrowLeft size={16} aria-hidden /> Back to item
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Check {claimantName}&apos;s claim</h1>
        <p className="mt-2 text-[15px] text-muted">
          Sent {timeAgo(claim.created_at)} · <ClaimStatusText status={claim.status} />
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px] lg:gap-10">
          <section aria-labelledby="ans-h" className="rounded-card bg-surface p-5 ring-1 ring-line sm:p-6">
            <h2 id="ans-h" className="mb-4 text-lg font-medium">
              Their answers
            </h2>
            {answers}
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {itemCard}
            <section aria-labelledby="notes-h" className="rounded-card bg-accent-soft p-5">
              <h2 id="notes-h" className="flex items-center gap-2 font-medium">
                <Lock size={18} aria-hidden /> Your private notes
              </h2>
              <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed">{notes || "You didn't add notes. Look at the item itself to check the answers."}</p>
            </section>
          </aside>
        </div>

        <section aria-labelledby="decide-h" className="mt-8 max-w-xl">
          {claim.status === "pending" && !otherApproved && item.status === "open" && (
            <>
              <h2 id="decide-h" className="sr-only">
                Decision
              </h2>
              <DecisionForm
                claimId={claim.id}
                defaultPickup={item.handoff === "desk" && item.desk ? `Pick it up at the ${item.desk}. Bring your student ID.` : ""}
              />
            </>
          )}
          {claim.status === "pending" && otherApproved && (
            <p className="rounded-card bg-sunken p-4 text-[15px]">
              You already approved another claim for this item. If that handoff falls through, you can come back to this one.
            </p>
          )}
          {claim.status === "approved" && (
            <div className="rounded-card bg-surface p-5 ring-1 ring-line sm:p-6">
              <h2 id="decide-h" className="text-lg font-medium">
                Hand it over
              </h2>
              <p className="mb-5 mt-1 text-[15px] text-muted">
                You told them: <span className="text-ink">{claim.pickup_instructions}</span>
              </p>
              <HandoffForm claimId={claim.id} />
            </div>
          )}
          {claim.status === "returned" && (
            <p className="flex items-center gap-2 rounded-card bg-ok-soft p-4 font-medium text-ok">
              <CheckCircle size={22} weight="fill" aria-hidden /> Returned. Thanks for bringing it back.
            </p>
          )}
          {(claim.status === "declined" || claim.status === "withdrawn") && (
            <p className="rounded-card bg-sunken p-4 text-[15px]">
              {claim.status === "declined" ? "You declined this claim." : "They withdrew this claim."}
              {claim.decision_note && <span className="text-muted"> Note: {claim.decision_note}</span>}
            </p>
          )}
        </section>
      </div>
    );
  }

  // --------------------------------------------------------------- claimant
  const steps: { label: string; state: "done" | "current" | "todo" }[] = (() => {
    const s: ClaimStatus = claim.status;
    const reviewed = s !== "pending";
    return [
      { label: "Claim sent", state: "done" },
      { label: "Finder checks your answers", state: reviewed ? "done" : "current" },
      { label: "Pick it up with your code", state: s === "returned" ? "done" : s === "approved" ? "current" : "todo" },
      { label: "Back with you", state: s === "returned" ? "done" : "todo" },
    ];
  })();
  const ended = claim.status === "declined" || claim.status === "withdrawn";

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/activity" className="mb-6 inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> My items
      </Link>

      {sp.sent && claim.status === "pending" && (
        <div role="status" className="rise mb-6 flex gap-3 rounded-card bg-ok-soft p-4">
          <CheckCircle size={24} weight="fill" aria-hidden className="mt-0.5 shrink-0 text-ok" />
          <p className="text-[15px]">
            <span className="font-medium">Claim sent.</span> We&apos;ll alert you when the finder has checked your answers.
          </p>
        </div>
      )}

      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Your claim</h1>
      <p className="mt-2 text-[15px] text-muted">
        <ClaimStatusText status={claim.status} />
      </p>
      <div className="mt-6">{itemCard}</div>

      {claim.status === "approved" && code && (
        <section aria-labelledby="code-h" className="rise mt-8 rounded-card bg-ink p-6 text-canvas sm:p-8">
          <h2 id="code-h" className="text-[15px] text-canvas/75">
            Your pickup code
          </h2>
          <p className="mt-2 font-mono text-5xl font-semibold tracking-[0.25em] sm:text-6xl" aria-label={code.split("").join(" ")}>
            {code}
          </p>
          <div className="mt-6 border-t border-canvas/15 pt-5">
            <p className="text-sm text-canvas/75">Where to get it</p>
            <p className="mt-1 whitespace-pre-line text-[17px] leading-relaxed">{claim.pickup_instructions}</p>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-canvas/75">
            Show this code in person. Don&apos;t send it in a message. The item is only marked returned once the code is entered.
          </p>
        </section>
      )}

      {ended ? (
        <div className="mt-8 rounded-card bg-sunken p-5">
          <p className="font-medium">{claim.status === "declined" ? "The finder didn't approve this claim." : "You withdrew this claim."}</p>
          {claim.decision_note && <p className="mt-1 text-[15px] text-ink-2">“{claim.decision_note}”</p>}
          {claim.status === "declined" && (
            <p className="mt-3 text-[15px] text-muted">
              If you&apos;re sure it&apos;s yours, contact the campus lost and found office with proof such as a receipt or an older photo of it.
            </p>
          )}
        </div>
      ) : (
        <ol className="mt-8 space-y-0" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
              {i < steps.length - 1 && (
                <span aria-hidden className={`absolute left-[13px] top-8 h-[calc(100%-32px)] w-0.5 ${s.state === "done" ? "bg-ink" : "bg-line"}`} />
              )}
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full ${
                  s.state === "done" ? "bg-ink text-canvas" : s.state === "current" ? "bg-accent text-accent-ink ring-4 ring-accent-soft" : "border-2 border-line-strong"
                }`}
              >
                {s.state === "done" && <Check size={14} weight="bold" aria-hidden />}
              </span>
              <span className={`pt-0.5 text-[16px] ${s.state === "todo" ? "text-muted" : "font-medium"}`}>
                {s.label}
                <span className="sr-only">{s.state === "done" ? " (done)" : s.state === "current" ? " (in progress)" : ""}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <section aria-labelledby="mine-h" className="mt-10 rounded-card bg-surface p-5 ring-1 ring-line">
        <h2 id="mine-h" className="mb-4 font-medium">
          What you told the finder
        </h2>
        {answers}
      </section>

      {(claim.status === "pending" || claim.status === "approved") && (
        <form action={withdrawClaim} className="mt-6">
          <input type="hidden" name="claim_id" value={claim.id} />
          <button className="text-[15px] font-medium text-danger underline underline-offset-4">Withdraw claim</button>
        </form>
      )}
    </div>
  );
}
