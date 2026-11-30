import type { Metadata } from "next";
import Link from "next/link";
import { Eye, EyeSlash, Key, Lock, Question, ShieldCheck } from "@phosphor-icons/react/ssr";
import { btn } from "@/components/styles";

export const metadata: Metadata = { title: "How returns work" };

const FLOW = [
  {
    Icon: Question,
    title: "The finder asks, the owner answers",
    body: "When you post a found item, you describe it in general terms and write one to three questions about details you held back, like a sticker or what's inside. Anyone who claims it has to answer them.",
  },
  {
    Icon: Lock,
    title: "Private notes stay with the finder",
    body: "The finder can save the real answers as private notes. Only they can see them, and the claim screen puts the notes right next to the claimant's answers so checking takes seconds.",
  },
  {
    Icon: ShieldCheck,
    title: "Nothing moves until the finder approves",
    body: "If the answers match, the finder approves and writes where and when to pick it up. If several people claim the same item, the finder can compare every claim before choosing.",
  },
  {
    Icon: Key,
    title: "A code confirms the handoff",
    body: "The approved owner gets a 6-character pickup code that only they can see. At pickup the finder types it in. That marks the item returned and closes any other claims.",
  },
];

const VISIBLE = [
  ["Item name, category, photo, place and date", true],
  ["The finder's questions", true],
  ["Who posted it (name or email)", false],
  ["The finder's private notes", false],
  ["A claimant's answers", "Finder only"],
  ["The pickup code", "Owner only"],
] as const;

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
        How we make sure it goes back to the right person
      </h1>
      <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-muted">
        Anyone can say “that&apos;s mine.” So before an item changes hands, the person claiming it has to show they know it.
      </p>

      <ol className="mt-12 space-y-10">
        {FLOW.map(({ Icon, title, body }) => (
          <li key={title} className="grid grid-cols-[48px_1fr] gap-4 sm:gap-6">
            <span className="grid size-12 place-items-center rounded-ctl bg-accent text-accent-ink">
              <Icon size={24} aria-hidden />
            </span>
            <div>
              <h2 className="text-xl font-medium">{title}</h2>
              <p className="mt-1.5 max-w-[62ch] text-[16px] leading-relaxed text-ink-2">{body}</p>
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="who-sees" className="mt-16 rounded-card bg-surface p-6 ring-1 ring-line sm:p-8">
        <h2 id="who-sees" className="font-display text-2xl font-semibold tracking-tight">
          Who sees what
        </h2>
        <ul className="mt-5 divide-y divide-line">
          {VISIBLE.map(([what, shown]) => (
            <li key={what} className="flex items-center justify-between gap-4 py-3">
              <span>{what}</span>
              <span className={`inline-flex shrink-0 items-center gap-1.5 text-[15px] ${shown === true ? "text-ink" : "text-muted"}`}>
                {shown === true ? <Eye size={18} aria-hidden /> : <EyeSlash size={18} aria-hidden />}
                {shown === true ? "Anyone using the app" : shown === false ? "Nobody" : shown}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tips" className="mt-16">
        <h2 id="tips" className="font-display text-2xl font-semibold tracking-tight">
          Tips for finders
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink-2 marker:text-muted">
          <li>Leave one or two details out of the description so you have something to ask about.</li>
          <li>Don&apos;t photograph ID cards, bank cards, or an unlocked phone screen.</li>
          <li>For valuables like laptops and wallets, leaving the item at a campus desk is safer than meeting.</li>
          <li>If something feels off, decline. The owner can still go to the campus lost and found office with proof.</li>
        </ul>
      </section>

      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/report/found" className={btn.accent}>
          Report Found Item
        </Link>
        <Link href="/search" className={btn.ghost}>
          Search found items
        </Link>
      </div>
    </div>
  );
}
