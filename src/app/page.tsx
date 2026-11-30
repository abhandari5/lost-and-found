import Link from "next/link";
import { ArrowRight, HandArrowDown, MagnifyingGlass, Question } from "@phosphor-icons/react/ssr";
import { ItemGrid } from "@/components/item-card";
import { SearchBox } from "@/components/search-box";
import { searchItems } from "@/lib/data";
import { LOCATIONS } from "@/lib/constants";

const PLACES = LOCATIONS.filter((l) => l !== "Not sure" && l !== "Outdoors on campus");

const STEPS = [
  { title: "Report it", body: "Say what you lost and where you last had it. Takes about a minute." },
  { title: "Get matched", body: "When someone posts a similar item nearby, you get an alert." },
  { title: "Prove it's yours", body: "Answer the finder's questions about details only the owner would know." },
  { title: "Pick it up", body: "Once approved, show your 6-character pickup code to collect it." },
];

export default async function HomePage() {
  const recent = await searchItems({ kind: "found", limit: 8 });

  return (
    <div className="space-y-16 md:space-y-24">
      <section className="grid gap-8 pt-2 md:grid-cols-[1.15fr_1fr] md:items-end md:gap-12 md:pt-6">
        <div className="rise">
          <h1 className="font-display text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-5xl lg:text-[4rem]">
            Lost something on campus?
          </h1>
          <p className="mt-4 max-w-[34ch] text-lg leading-relaxed text-muted">
            Check what people have turned in, or report it and get an alert when it shows up.
          </p>
          <div className="mt-7 max-w-xl">
            <SearchBox size="lg" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
          <Link
            href="/report/lost"
            className="tap rise group flex min-h-[112px] items-center gap-4 rounded-card bg-ink p-5 text-canvas hover:bg-ink-2"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-ctl bg-canvas/10">
              <Question size={26} aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-display text-xl font-semibold tracking-tight">Report Lost Item</span>
              <span className="mt-0.5 block text-[15px] text-canvas/75">Describe it and where you last had it.</span>
            </span>
            <ArrowRight size={22} aria-hidden className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
          <Link
            href="/report/found"
            className="tap rise group flex min-h-[112px] items-center gap-4 rounded-card bg-accent p-5 text-accent-ink hover:brightness-[0.97]"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-ctl bg-accent-ink/10">
              <HandArrowDown size={26} aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block font-display text-xl font-semibold tracking-tight">Report Found Item</span>
              <span className="mt-0.5 block text-[15px] text-accent-ink/75">Post it so the owner can claim it.</span>
            </span>
            <ArrowRight size={22} aria-hidden className="shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="places">
        <h2 id="places" className="font-display text-2xl font-semibold tracking-tight">
          Browse by place
        </h2>
        <ul className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {PLACES.map((place) => (
            <li key={place} className="shrink-0">
              <Link
                href={`/search?location=${encodeURIComponent(place)}`}
                className="tap inline-flex h-11 items-center rounded-ctl border border-line-strong bg-surface px-4 text-[15px] text-ink hover:border-ink"
              >
                {place}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent" className="font-display text-2xl font-semibold tracking-tight">
            Turned in recently
          </h2>
          {recent.length > 0 && (
            <Link href="/search" className="group inline-flex items-center gap-1 text-[15px] font-medium text-ink">
              See all
              <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
        <div className="mt-5">
          {recent.length ? (
            <ItemGrid items={recent} />
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-line-strong p-6 sm:flex-row sm:items-center sm:p-8">
              <span className="grid size-12 place-items-center rounded-ctl bg-sunken text-muted">
                <MagnifyingGlass size={24} aria-hidden />
              </span>
              <div className="flex-1">
                <p className="font-medium">Nothing has been turned in yet.</p>
                <p className="mt-1 text-[15px] text-muted">If you picked something up, post it so the owner can find it.</p>
              </div>
              <Link href="/report/found" className="tap rounded-ctl bg-ink px-4 py-3 text-[15px] font-medium text-canvas">
                Report Found Item
              </Link>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="how" className="rounded-card bg-surface p-6 ring-1 ring-line sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="how" className="max-w-[22ch] font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            How you get it back
          </h2>
          <Link href="/how-it-works" className="group inline-flex items-center gap-1 text-[15px] font-medium">
            Why we ask questions first
            <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative lg:pr-8">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent font-mono text-sm font-semibold text-accent-ink">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <span aria-hidden className="hidden h-px flex-1 bg-line-strong lg:block" />}
              </div>
              <h3 className="mt-4 text-[17px] font-medium">{s.title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
