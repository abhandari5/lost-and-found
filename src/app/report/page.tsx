import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HandArrowDown, Question } from "@phosphor-icons/react/ssr";

export const metadata: Metadata = { title: "New report" };

export default function ReportChooser() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">What happened?</h1>
      <div className="mt-8 grid gap-3">
        <Link href="/report/lost" className="tap group flex min-h-28 items-center gap-4 rounded-card bg-ink p-5 text-canvas hover:bg-ink-2">
          <span className="grid size-12 shrink-0 place-items-center rounded-ctl bg-canvas/10">
            <Question size={26} aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block font-display text-xl font-semibold">Report Lost Item</span>
            <span className="block text-[15px] text-canvas/75">I can&apos;t find something of mine.</span>
          </span>
          <ArrowRight size={22} aria-hidden className="transition-transform group-hover:translate-x-1" />
        </Link>
        <Link href="/report/found" className="tap group flex min-h-28 items-center gap-4 rounded-card bg-accent p-5 text-accent-ink hover:brightness-[0.97]">
          <span className="grid size-12 shrink-0 place-items-center rounded-ctl bg-accent-ink/10">
            <HandArrowDown size={26} aria-hidden />
          </span>
          <span className="flex-1">
            <span className="block font-display text-xl font-semibold">Report Found Item</span>
            <span className="block text-[15px] text-accent-ink/75">I picked up something that isn&apos;t mine.</span>
          </span>
          <ArrowRight size={22} aria-hidden className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <p className="mt-8 text-[15px] text-muted">
        Not sure it&apos;s really gone?{" "}
        <Link href="/search" className="font-medium text-ink underline underline-offset-4">
          Search what&apos;s been turned in
        </Link>{" "}
        first.
      </p>
    </div>
  );
}
