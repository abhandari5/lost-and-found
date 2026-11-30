import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { X } from "@phosphor-icons/react/ssr";
import { FilterBar } from "@/components/filter-bar";
import { ItemGrid } from "@/components/item-card";
import { SearchBox } from "@/components/search-box";
import { searchItems } from "@/lib/data";
import { categoryLabel } from "@/lib/constants";

export const metadata: Metadata = { title: "Search" };

type SP = Promise<{ q?: string; kind?: string; category?: string; location?: string }>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kind = sp.kind === "lost" ? "lost" : "found";
  const q = (sp.q ?? "").slice(0, 60);
  const items = await searchItems({ q, kind, category: sp.category, location: sp.location });

  const chips: { label: string; key: string }[] = [];
  if (q) chips.push({ label: `“${q}”`, key: "q" });
  if (sp.category) chips.push({ label: categoryLabel(sp.category), key: "category" });
  if (sp.location) chips.push({ label: sp.location, key: "location" });

  const without = (key: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && k !== key) p.set(k, v);
    const s = p.toString();
    return `/search${s ? `?${s}` : ""}`;
  };

  const noun = kind === "found" ? (items.length === 1 ? "found item" : "found items") : items.length === 1 ? "lost report" : "lost reports";

  return (
    <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-12">
      <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Search</h1>
        <SearchBox defaultValue={q} hidden={{ kind: sp.kind, category: sp.category, location: sp.location }} />
        <Suspense>
          <FilterBar />
        </Suspense>
      </aside>

      <section aria-labelledby="results-heading" aria-live="polite">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="results-heading" className="text-[17px] font-medium">
            {items.length} {noun}
            {items.length === 48 ? " (newest first)" : ""}
          </h2>
          {chips.map((c) => (
            <Link
              key={c.key}
              href={without(c.key)}
              className="tap inline-flex h-9 items-center gap-1.5 rounded-ctl bg-sunken pl-3 pr-2 text-sm text-ink hover:bg-line"
              aria-label={`Remove filter ${c.label}`}
            >
              {c.label}
              <X size={14} weight="bold" aria-hidden />
            </Link>
          ))}
        </div>

        {kind === "lost" && (
          <p className="mt-2 max-w-[60ch] text-[15px] text-muted">
            These are things people are looking for. If you have one of them, post it with Report Found Item so the owner can
            claim it.
          </p>
        )}

        <div className="mt-6">
          {items.length ? (
            <ItemGrid items={items} />
          ) : (
            <div className="max-w-lg rounded-card border border-dashed border-line-strong p-6 sm:p-8">
              <p className="text-lg font-medium">No matches yet.</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                {kind === "found"
                  ? "Nobody has posted anything like that. Report it as lost and we'll alert you when a similar item is turned in."
                  : "No one has reported anything like that as lost."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {kind === "found" && (
                  <Link href="/report/lost" className="tap rounded-ctl bg-ink px-4 py-3 text-[15px] font-medium text-canvas">
                    Report Lost Item
                  </Link>
                )}
                {chips.length > 0 && (
                  <Link href={kind === "lost" ? "/search?kind=lost" : "/search"} className="tap rounded-ctl border border-line-strong px-4 py-3 text-[15px] font-medium">
                    Clear filters
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
