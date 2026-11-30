import Link from "next/link";
import { btn } from "@/components/styles";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="font-display text-4xl font-semibold tracking-tight">We can&apos;t find that page.</h1>
      <p className="mt-3 text-[16px] text-muted">The item may have been taken down, or the link is wrong.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/search" className={btn.primary}>
          Search items
        </Link>
        <Link href="/" className={btn.ghost}>
          Home
        </Link>
      </div>
    </div>
  );
}
