import Link from "next/link";
import { Tag } from "@phosphor-icons/react/ssr";

export function Wordmark() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 rounded-ctl" aria-label="Campus Lost & Found, home">
      <span className="grid size-9 place-items-center rounded-ctl bg-accent text-accent-ink transition-transform duration-300 group-hover:-rotate-12">
        <Tag size={20} weight="bold" aria-hidden />
      </span>
      <span className="whitespace-nowrap font-display text-[16px] font-semibold leading-none tracking-tight sm:text-[17px]">
        Campus Lost&nbsp;&amp;&nbsp;Found
      </span>
    </Link>
  );
}
