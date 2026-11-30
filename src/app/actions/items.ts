"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/data";
import { CATEGORIES, DESKS, LOCATIONS } from "@/lib/constants";

export type ReportState = { error?: string };

const str = (f: FormData, k: string, max = 600) => String(f.get(k) ?? "").trim().slice(0, max);

export async function createReport(_: ReportState, form: FormData): Promise<ReportState> {
  const session = await getSession();
  if (!session) return { error: "Sign in to send a report." };

  const kind = form.get("kind") === "found" ? "found" : "lost";
  const title = str(form, "title", 80);
  const category = str(form, "category");
  const location = str(form, "location");
  const happened_on = str(form, "happened_on", 10);
  const photo = str(form, "photo_path", 300);

  if (title.length < 2) return { error: "Give the item a short name." };
  if (!CATEGORIES.some((c) => c.id === category)) return { error: "Pick a category." };
  if (!(LOCATIONS as readonly string[]).includes(location)) return { error: "Pick a campus location." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(happened_on)) return { error: "Pick a date." };
  if (photo && !photo.startsWith(session.userId + "/")) return { error: "That photo upload didn't work. Try again." };

  let handoff: "with_finder" | "desk" | null = null;
  let desk: string | null = null;
  const questions: string[] = [];
  let notes = "";

  if (kind === "found") {
    handoff = form.get("handoff") === "desk" ? "desk" : "with_finder";
    if (handoff === "desk") {
      desk = str(form, "desk", 120);
      if (!(DESKS as readonly string[]).includes(desk)) return { error: "Pick where you left it." };
    }
    for (const q of form.getAll("question")) {
      const v = String(q).trim().slice(0, 200);
      if (v.length >= 4) questions.push(v);
    }
    if (!questions.length) return { error: "Add at least one question only the owner could answer." };
    notes = str(form, "private_notes");
  }

  const supabase = await createClient();
  const { data: item, error } = await supabase
    .from("items")
    .insert({
      kind,
      user_id: session.userId,
      title,
      description: str(form, "description"),
      category,
      location,
      location_detail: str(form, "location_detail", 120),
      happened_on,
      photo_path: photo || null,
      handoff,
      desk,
    })
    .select("id")
    .single();
  if (error || !item) return { error: "We couldn't save your report. Try again in a moment." };

  if (kind === "found") {
    await supabase
      .from("item_questions")
      .insert(questions.slice(0, 3).map((question, position) => ({ item_id: item.id, question, position })));
    await supabase.from("item_private_notes").insert({ item_id: item.id, notes });
  }

  revalidatePath("/");
  redirect(`/items/${item.id}?new=1`);
}

export async function setItemStatus(form: FormData) {
  const session = await getSession();
  if (!session) return;
  const id = str(form, "id", 40);
  const status = form.get("status") === "open" ? "open" : "closed";
  const supabase = await createClient();
  await supabase.from("items").update({ status }).eq("id", id).eq("user_id", session.userId);
  revalidatePath(`/items/${id}`);
  revalidatePath("/activity");
}
