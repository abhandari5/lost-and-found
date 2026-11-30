import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarBlank, CheckCircle, Lock, MapPin, Storefront, User } from "@phosphor-icons/react/ssr";
import { ItemThumb } from "@/components/item-thumb";
import { ItemGrid } from "@/components/item-card";
import { ClaimStatusText } from "@/components/claim-status";
import { btn } from "@/components/styles";
import { setItemStatus } from "@/app/actions/items";
import { getItem, getMatchesForLost, getMyClaimFor, getOwnerView, getSession, photoUrl } from "@/lib/data";
import { categoryLabel } from "@/lib/constants";
import { timeAgo, whenPhrase } from "@/lib/format";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const found = await getItem(id);
  return { title: found?.item.title ?? "Item" };
}

export default async function ItemPage({ params, searchParams }: { params: Params; searchParams: Promise<{ new?: string }> }) {
  const [{ id }, sp, session] = await Promise.all([params, searchParams, getSession()]);
  const data = await getItem(id);
  if (!data) notFound();
  const { item, questions } = data;
  const isOwner = session?.userId === item.user_id;
  const isFound = item.kind === "found";

  const [owner, myClaim, matches] = await Promise.all([
    isOwner && isFound ? getOwnerView(item.id) : null,
    session && !isOwner && isFound ? getMyClaimFor(item.id, session.userId) : null,
    isOwner && !isFound && item.status === "open" ? getMatchesForLost(item, session?.userId) : [],
  ]);

  const matchNotes = Object.fromEntries(matches.map((m) => [m.item.id, m.reasons.join(" · ")]));

  return (
    <div>
      <Link href={isOwner ? "/activity" : "/search"} className="group mb-6 inline-flex items-center gap-1.5 rounded-ctl text-[15px] text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden className="transition-transform group-hover:-translate-x-0.5" />
        {isOwner ? "My items" : "Search"}
      </Link>

      {sp.new && (
        <div role="status" className="rise mb-8 flex gap-3 rounded-card bg-ok-soft p-4 text-ink sm:p-5">
          <CheckCircle size={24} weight="fill" aria-hidden className="mt-0.5 shrink-0 text-ok" />
          <div>
            <p className="font-medium">{isFound ? "Your post is live." : "Your report is saved."}</p>
            <p className="mt-0.5 text-[15px] text-ink-2">
              {isFound
                ? "We'll alert you when someone claims it. You'll check their answers before anything is handed over."
                : matches.length
                  ? "We already see some possible matches below. We'll also alert you if anything new is posted."
                  : "Nothing similar has been turned in yet. We'll alert you as soon as something is."}
            </p>
          </div>
        </div>
      )}

      <article className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <ItemThumb
          src={photoUrl(item.photo_path)}
          title={item.title}
          category={item.category}
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="aspect-[4/3] rounded-card md:sticky md:top-24 md:self-start"
        />

        <div>
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{item.title}</h1>
          <p className="mt-2 text-[15px] text-muted">
            {isFound ? "Found" : "Lost"} {whenPhrase(item.happened_on)} · {categoryLabel(item.category)} · posted {timeAgo(item.created_at)}
          </p>

          {item.status !== "open" && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-ctl bg-ok-soft px-3 py-2 text-[15px] font-medium text-ok">
              <CheckCircle size={18} weight="fill" aria-hidden />
              {item.status === "returned" ? "Returned to its owner" : isFound ? "No longer available" : "Marked as found"}
            </p>
          )}

          <dl className="mt-6 space-y-4 border-t border-line pt-6">
            <Row icon={<MapPin size={20} aria-hidden />} label={isFound ? "Found at" : "Last seen"}>
              {item.location}
              {item.location_detail && <span className="text-muted">, {item.location_detail}</span>}
            </Row>
            <Row icon={<CalendarBlank size={20} aria-hidden />} label="Date">
              {new Date(item.happened_on + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </Row>
            {isFound && (
              <Row icon={item.handoff === "desk" ? <Storefront size={20} aria-hidden /> : <User size={20} aria-hidden />} label="Kept">
                {item.handoff === "desk" ? item.desk : "With the person who found it"}
              </Row>
            )}
          </dl>

          {item.description && (
            <p className="mt-6 whitespace-pre-line text-[16px] leading-relaxed text-ink-2">{item.description}</p>
          )}

          {/* Visitor looking at a found item */}
          {isFound && !isOwner && item.status === "open" && (
            <div className="mt-8 rounded-card bg-surface p-5 ring-1 ring-line">
              {myClaim ? (
                <>
                  <p className="font-medium">You sent a claim for this item.</p>
                  <p className="mt-1 text-[15px] text-muted">
                    Status: <ClaimStatusText status={myClaim.status} />
                  </p>
                  <Link href={`/claims/${myClaim.id}`} className={`${btn.primary} mt-4 w-full sm:w-auto`}>
                    View your claim <ArrowRight size={18} aria-hidden />
                  </Link>
                </>
              ) : (
                <>
                  <p className="font-medium">Is this yours?</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">
                    The finder will ask you {questions.length === 1 ? "one question" : `${questions.length} questions`} about it.
                    You get a pickup code once they approve your answers.
                  </p>
                  <Link href={`/items/${item.id}/claim`} className={`${btn.accent} mt-4 w-full sm:w-auto`}>
                    This is mine <ArrowRight size={18} aria-hidden />
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Visitor looking at a lost report */}
          {!isFound && !isOwner && item.status === "open" && (
            <div className="mt-8 rounded-card bg-surface p-5 ring-1 ring-line">
              <p className="font-medium">Have you seen it?</p>
              <p className="mt-1 text-[15px] text-muted">Post it as found. The owner gets an alert and can claim it.</p>
              <Link href="/report/found" className={`${btn.accent} mt-4 w-full sm:w-auto`}>
                Report Found Item
              </Link>
            </div>
          )}

          {/* Finder's own post */}
          {owner && (
            <div className="mt-8 space-y-6">
              <section aria-labelledby="claims-h" className="rounded-card bg-surface p-5 ring-1 ring-line">
                <h2 id="claims-h" className="text-lg font-medium">
                  Claims {owner.claims.length > 0 && <span className="text-muted">({owner.claims.length})</span>}
                </h2>
                {owner.claims.length ? (
                  <ul className="mt-3 divide-y divide-line">
                    {owner.claims.map((c) => (
                      <li key={c.id}>
                        <Link href={`/claims/${c.id}`} className="group flex items-center gap-3 py-3">
                          <span className="flex-1">
                            <span className="block font-medium group-hover:underline group-hover:underline-offset-4">{c.claimantName}</span>
                            <span className="block text-sm text-muted">
                              <ClaimStatusText status={c.status} /> · {timeAgo(c.created_at)}
                            </span>
                          </span>
                          <ArrowRight size={18} aria-hidden className="text-muted" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-[15px] text-muted">No one has claimed it yet. We&apos;ll alert you when someone does.</p>
                )}
              </section>

              <section aria-labelledby="check-h" className="rounded-card bg-surface p-5 ring-1 ring-line">
                <h2 id="check-h" className="flex items-center gap-2 text-lg font-medium">
                  <Lock size={18} aria-hidden /> Your owner check
                </h2>
                <ol className="mt-3 list-decimal space-y-1 pl-5 text-[15px]">
                  {questions.map((q) => (
                    <li key={q.id}>{q.question}</li>
                  ))}
                </ol>
                <p className="mt-4 text-sm text-muted">Private notes</p>
                <p className="mt-1 whitespace-pre-line text-[15px]">{owner.notes || "None added."}</p>
              </section>

              {item.status === "open" && (
                <form action={setItemStatus}>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="status" value="closed" />
                  <button className="text-[15px] font-medium text-danger underline underline-offset-4">Take this post down</button>
                </form>
              )}
            </div>
          )}

          {/* Owner of a lost report */}
          {isOwner && !isFound && (
            <form action={setItemStatus} className="mt-8 flex flex-wrap items-center gap-3">
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="status" value={item.status === "open" ? "closed" : "open"} />
              <button className={item.status === "open" ? btn.primary : btn.ghost}>
                {item.status === "open" ? "I got it back" : "Still missing? Reopen"}
              </button>
              {item.status === "open" && <span className="text-sm text-muted">This stops new match alerts.</span>}
            </form>
          )}
        </div>
      </article>

      {isOwner && !isFound && item.status === "open" && (
        <section aria-labelledby="matches-h" className="mt-16">
          <h2 id="matches-h" className="font-display text-2xl font-semibold tracking-tight">
            Possible matches
          </h2>
          {matches.length ? (
            <>
              <p className="mt-1 text-[15px] text-muted">Found items that look similar. Open one and choose “This is mine” to claim it.</p>
              <div className="mt-5">
                <ItemGrid items={matches.map((m) => m.item)} notes={matchNotes} />
              </div>
            </>
          ) : (
            <p className="mt-2 max-w-[60ch] text-[15px] text-muted">
              Nothing similar yet. We check every new found item against your report and send you an alert when one looks close.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div>
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="text-[16px]">{children}</dd>
      </div>
    </div>
  );
}
