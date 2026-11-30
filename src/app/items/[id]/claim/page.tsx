import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/ssr";
import { ClaimForm } from "@/components/claim-form";
import { ItemThumb } from "@/components/item-thumb";
import { getItem, getMyClaimFor, getSession, photoUrl } from "@/lib/data";
import { whenPhrase } from "@/lib/format";

export const metadata: Metadata = { title: "Claim item" };

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/signin?next=/items/${id}/claim`);
  const data = await getItem(id);
  if (!data || data.item.kind !== "found") notFound();
  const { item, questions } = data;
  if (item.user_id === session.userId || item.status !== "open") redirect(`/items/${id}`);
  const existing = await getMyClaimFor(id, session.userId);
  if (existing) redirect(`/claims/${existing.id}`);

  return (
    <div className="mx-auto max-w-xl">
      <Link href={`/items/${id}`} className="group mb-6 inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Back to item
      </Link>
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Show it&apos;s yours</h1>
      <p className="mt-2 text-[16px] leading-relaxed text-muted">
        The finder compares your answers with what they can see on the item. If they match, you get a pickup code.
      </p>

      <div className="mt-6 flex items-center gap-4 rounded-card bg-surface p-3 ring-1 ring-line">
        <ItemThumb src={photoUrl(item.photo_path)} title={item.title} category={item.category} sizes="80px" className="size-20 shrink-0 rounded-ctl" />
        <div className="min-w-0">
          <p className="truncate font-medium">{item.title}</p>
          <p className="text-sm text-muted">
            Found {whenPhrase(item.happened_on)} at {item.location}
          </p>
        </div>
      </div>

      <ClaimForm itemId={item.id} questions={questions.map((q) => ({ id: q.id, question: q.question }))} />
    </div>
  );
}
