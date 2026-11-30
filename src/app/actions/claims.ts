"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getItem, getSession } from "@/lib/data";

export type ClaimFormState = { error?: string };
export type DecideState = { error?: string; ok?: boolean };

const str = (f: FormData, k: string, max = 600) => String(f.get(k) ?? "").trim().slice(0, max);

export async function createClaim(_: ClaimFormState, form: FormData): Promise<ClaimFormState> {
  const session = await getSession();
  if (!session) return { error: "Sign in to claim this item." };
  const itemId = str(form, "item_id", 40);
  const found = await getItem(itemId);
  if (!found || found.item.kind !== "found") return { error: "This item no longer exists." };
  if (found.item.status !== "open") return { error: "This item has already been returned." };
  if (found.item.user_id === session.userId) return { error: "You posted this item, so you can't claim it." };

  const answers = found.questions.map((q) => ({ question: q.question, answer: str(form, `answer_${q.id}`, 300) }));
  if (answers.some((a) => a.answer.length < 2)) return { error: "Answer every question. Short answers are fine." };
  const lost_where = str(form, "lost_where", 200);
  if (lost_where.length < 2) return { error: "Tell the finder where you think you lost it." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("claims")
    .insert({
      item_id: itemId,
      claimant_id: session.userId,
      answers,
      lost_where,
      lost_when: str(form, "lost_when", 120),
      extra: str(form, "extra"),
    })
    .select("id")
    .single();
  if (error || !data) {
    return {
      error: error?.code === "23505" ? "You already sent a claim for this item." : "We couldn't send your claim. Try again.",
    };
  }
  revalidatePath("/activity");
  redirect(`/claims/${data.id}?sent=1`);
}

function rpcError(message: string) {
  // Messages raised by our database functions are written for people; pass them through.
  return message.replace(/^.*?ERROR:\s*/, "");
}

export async function decideClaim(_: DecideState, form: FormData): Promise<DecideState> {
  const session = await getSession();
  if (!session) return { error: "Sign in again." };
  const id = str(form, "claim_id", 40);
  const approve = form.get("decision") === "approve";
  const supabase = await createClient();
  const { error } = await supabase.rpc("decide_claim", {
    p_claim: id,
    p_approve: approve,
    p_note: str(form, "note", 300),
    p_pickup: str(form, "pickup", 300),
  });
  if (error) return { error: rpcError(error.message) };
  revalidatePath(`/claims/${id}`);
  revalidatePath("/activity");
  return { ok: true };
}

export async function completeHandoff(_: DecideState, form: FormData): Promise<DecideState> {
  const session = await getSession();
  if (!session) return { error: "Sign in again." };
  const id = str(form, "claim_id", 40);
  const code = str(form, "code", 12).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) return { error: "Pickup codes are 6 characters." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_handoff", { p_claim: id, p_code: code });
  if (error) return { error: rpcError(error.message) };
  revalidatePath(`/claims/${id}`);
  revalidatePath("/activity");
  return { ok: true };
}

export async function withdrawClaim(form: FormData) {
  const session = await getSession();
  if (!session) return;
  const id = str(form, "claim_id", 40);
  const supabase = await createClient();
  await supabase.rpc("withdraw_claim", { p_claim: id });
  revalidatePath(`/claims/${id}`);
  revalidatePath("/activity");
}

export async function markAllRead() {
  const session = await getSession();
  if (!session) return;
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  revalidatePath("/", "layout");
}
