"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { CATEGORIES, LOCATIONS } from "@/lib/constants";
import { Select } from "./select";

export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`/search?${next.toString()}`, { scroll: false }));
  }

  const kind = params.get("kind") === "lost" ? "lost" : "found";

  return (
    <div className="space-y-4" aria-busy={pending}>
      <div role="radiogroup" aria-label="Show" className="inline-grid grid-cols-2 rounded-ctl bg-sunken p-1">
        {(["found", "lost"] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() => set("kind", k === "found" ? "" : k)}
            className="tap h-10 rounded-[7px] px-4 text-[15px] text-muted aria-checked:bg-surface aria-checked:font-medium aria-checked:text-ink aria-checked:shadow-[0_1px_2px_rgba(20,20,25,0.08)]"
          >
            {k === "found" ? "Found items" : "Lost reports"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:max-w-xl lg:grid-cols-1">
        <div>
          <label htmlFor="f-category" className="mb-1.5 block text-sm font-medium">
            Category
          </label>
          <Select
            id="f-category"
            value={params.get("category") ?? ""}
            onChange={(val) => set("category", val)}
            placeholder="Any category"
            title="Category"
            options={[{ value: "", label: "Any category" }, ...CATEGORIES.map((c) => ({ value: c.id, label: c.label }))]}
          />
        </div>
        <div>
          <label htmlFor="f-location" className="mb-1.5 block text-sm font-medium">
            Place
          </label>
          <Select
            id="f-location"
            value={params.get("location") ?? ""}
            onChange={(val) => set("location", val)}
            placeholder="Anywhere on campus"
            title="Place"
            options={[
              { value: "", label: "Anywhere on campus" },
              ...LOCATIONS.filter((l) => l !== "Not sure").map((l) => ({ value: l, label: l })),
            ]}
          />
        </div>
      </div>
      <div className={`h-0.5 overflow-hidden rounded-full ${pending ? "bg-sunken" : "bg-transparent"}`} aria-hidden>
        {pending && <div className="h-full w-1/3 animate-[slide_900ms_ease-in-out_infinite] bg-ink" />}
      </div>
    </div>
  );
}
