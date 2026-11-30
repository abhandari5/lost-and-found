import { MagnifyingGlass } from "@phosphor-icons/react/ssr";

export function SearchBox({
  defaultValue = "",
  size = "md",
  hidden,
}: {
  defaultValue?: string;
  size?: "md" | "lg";
  hidden?: Record<string, string | undefined>;
}) {
  const h = size === "lg" ? "h-14 text-[17px]" : "h-12 text-base";
  return (
    <form action="/search" role="search" className="relative">
      {hidden &&
        Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label htmlFor={`q-${size}`} className="sr-only">
        Search items
      </label>
      <MagnifyingGlass size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <input
        id={`q-${size}`}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="Try “keys”"
        autoComplete="off"
        enterKeyHint="search"
        className={`field ${h} !pl-11 !pr-28`}
      />
      <button
        type="submit"
        className="tap absolute right-1.5 top-1/2 h-[calc(100%-12px)] -translate-y-1/2 rounded-[7px] bg-ink px-4 text-[15px] font-medium text-canvas hover:bg-ink-2"
      >
        Search
      </button>
    </form>
  );
}
