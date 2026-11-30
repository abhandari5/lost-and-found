import Link from "next/link";
import { MapPin } from "@phosphor-icons/react/ssr";
import { ItemThumb } from "./item-thumb";
import { photoUrl } from "@/lib/data";
import { whenPhrase } from "@/lib/format";
import type { Item } from "@/lib/types";

export function ItemCard({ item, index = 0, note }: { item: Item; index?: number; note?: string }) {
  const verb = item.kind === "found" ? "Found" : "Lost";
  return (
    <li className="rise" style={{ "--i": Math.min(index, 8) } as React.CSSProperties}>
      <Link href={`/items/${item.id}`} className="group block rounded-card focus-visible:outline-offset-4">
        <ItemThumb
          src={photoUrl(item.photo_path)}
          title={item.title}
          category={item.category}
          className="aspect-[4/3] rounded-card transition-[filter] duration-300 group-hover:brightness-95"
        />
        <div className="px-0.5 pt-3">
          <h3 className="line-clamp-1 text-[16px] font-medium leading-snug text-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
            {item.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-[14px] text-muted">
            <MapPin size={15} aria-hidden className="shrink-0" />
            <span className="truncate">{item.location}</span>
          </p>
          <p className="mt-0.5 text-[14px] text-muted">
            {verb} {whenPhrase(item.happened_on)}
            {item.status === "returned" && <span className="text-ok"> · Returned</span>}
          </p>
          {note && <p className="mt-1.5 text-[13px] leading-snug text-ink-2">{note}</p>}
        </div>
      </Link>
    </li>
  );
}

export function ItemGrid({ items, notes }: { items: Item[]; notes?: Record<string, string> }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item, i) => (
        <ItemCard key={item.id} item={item} index={i} note={notes?.[item.id]} />
      ))}
    </ul>
  );
}
