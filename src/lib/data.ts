import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createClient } from "./supabase/server";
import { hasSupabase, SUPABASE_URL } from "./supabase/env";
import type { Activity, Claim, Item, ItemKind, Notification, Profile, Question } from "./types";

export function photoUrl(path: string | null) {
  if (!path || !SUPABASE_URL) return null;
  return `${SUPABASE_URL}/storage/v1/object/public/item-photos/${path}`;
}

export function shortName(full: string | undefined | null) {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "A campus member";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

export const getSession = cache(async (): Promise<{ userId: string; email: string; profile: Profile | null } | null> => {
  if (!hasSupabase) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("id, full_name, role").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? "", profile: profile as Profile | null };
});

export type SearchParams = {
  q?: string;
  kind?: ItemKind;
  category?: string;
  location?: string;
  includeReturned?: boolean;
  limit?: number;
};

function cleanQuery(q: string) {
  return q.replace(/[%_,()\\.*:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export async function searchItems(params: SearchParams): Promise<Item[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  let query = supabase
    .from("items")
    .select("*")
    .eq("kind", params.kind ?? "found")
    .order("created_at", { ascending: false })
    .limit(params.limit ?? 48);

  if (!params.includeReturned) query = query.eq("status", "open");
  if (params.category) query = query.eq("category", params.category);
  if (params.location) query = query.eq("location", params.location);

  const q = cleanQuery(params.q ?? "");
  if (q) {
    const words = q.split(" ").filter((w) => w.length > 1).slice(0, 4);
    for (const w of words) {
      query = query.or(`title.ilike.%${w}%,description.ilike.%${w}%,location_detail.ilike.%${w}%`);
    }
  }

  const { data } = await query;
  return (data as Item[]) ?? [];
}

export async function getItem(id: string) {
  if (!hasSupabase || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("*").eq("id", id).maybeSingle();
  if (!item) return null;
  const { data: questions } = await supabase
    .from("item_questions")
    .select("*")
    .eq("item_id", id)
    .order("position");
  return { item: item as Item, questions: (questions as Question[]) ?? [] };
}

export async function getOwnerView(itemId: string) {
  const supabase = await createClient();
  const [{ data: notes }, { data: claims }] = await Promise.all([
    supabase.from("item_private_notes").select("notes").eq("item_id", itemId).maybeSingle(),
    supabase.from("claims").select("*").eq("item_id", itemId).order("created_at"),
  ]);
  const list = (claims as Claim[]) ?? [];
  const names = await profileNames(list.map((c) => c.claimant_id));
  return { notes: notes?.notes ?? "", claims: list.map((c) => ({ ...c, claimantName: names[c.claimant_id] })) };
}

export async function getMyClaimFor(itemId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("claims")
    .select("*")
    .eq("item_id", itemId)
    .eq("claimant_id", userId)
    .maybeSingle();
  return data as Claim | null;
}

async function profileNames(ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) return {} as Record<string, string>;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name").in("id", unique);
  return Object.fromEntries((data ?? []).map((p) => [p.id, shortName(p.full_name)])) as Record<string, string>;
}

// ---------------------------------------------------------------------------
// Matching: explains *why* a found item might be the lost one.
// ---------------------------------------------------------------------------
const STOP = new Set(["the", "and", "with", "for", "my", "a", "an", "of", "in", "on"]);
function words(s: string) {
  return new Set(
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !STOP.has(w)),
  );
}

export type Match = { item: Item; score: number; reasons: string[] };

export function scoreMatch(lost: Pick<Item, "title" | "description" | "category" | "location" | "happened_on">, found: Item): Match {
  const reasons: string[] = [];
  let score = 0;
  if (found.category === lost.category) {
    score += 3;
    reasons.push("Same type of item");
  }
  if (found.location === lost.location && lost.location !== "Not sure") {
    score += 2;
    reasons.push("Same place");
  }
  const a = words(`${lost.title} ${lost.description}`);
  const b = words(`${found.title} ${found.description}`);
  const shared = [...a].filter((w) => b.has(w));
  if (shared.length) {
    score += Math.min(shared.length, 3) * 1.5;
    reasons.push(`Mentions ${shared.slice(0, 3).map((w) => `“${w}”`).join(", ")}`);
  }
  const days = (new Date(found.happened_on).getTime() - new Date(lost.happened_on).getTime()) / 86400000;
  if (days >= -1 && days <= 7) {
    score += 1;
    reasons.push(days <= 0 ? "Found the same day" : "Found soon after");
  }
  return { item: found, score, reasons };
}

export async function getMatchesForLost(lost: Item, excludeUser?: string): Promise<Match[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const since = new Date(new Date(lost.happened_on).getTime() - 3 * 86400000).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("items")
    .select("*")
    .eq("kind", "found")
    .eq("status", "open")
    .eq("category", lost.category)
    .gte("happened_on", since)
    .order("created_at", { ascending: false })
    .limit(60);
  return ((data as Item[]) ?? [])
    .filter((f) => f.user_id !== excludeUser)
    .map((f) => scoreMatch(lost, f))
    .filter((m) => m.score >= 4)
    .sort((x, y) => y.score - x.score)
    .slice(0, 6);
}

// ---------------------------------------------------------------------------
// Activity, claims, alerts
// ---------------------------------------------------------------------------
export async function getActivity(userId: string) {
  const supabase = await createClient();
  const [{ data: mine }, { data: myClaims }] = await Promise.all([
    supabase.from("items").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("claims").select("*, item:items(*)").eq("claimant_id", userId).order("created_at", { ascending: false }),
  ]);
  const items = (mine as Item[]) ?? [];
  const foundIds = items.filter((i) => i.kind === "found").map((i) => i.id);
  let incoming: (Claim & { item: Item })[] = [];
  if (foundIds.length) {
    const { data } = await supabase
      .from("claims")
      .select("*, item:items(*)")
      .in("item_id", foundIds)
      .in("status", ["pending", "approved"])
      .order("created_at", { ascending: false });
    incoming = (data as (Claim & { item: Item })[]) ?? [];
  }
  return {
    lost: items.filter((i) => i.kind === "lost"),
    found: items.filter((i) => i.kind === "found"),
    myClaims: (myClaims as (Claim & { item: Item })[]) ?? [],
    incoming,
  };
}

export async function getClaim(id: string, userId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: claim } = await supabase.from("claims").select("*").eq("id", id).maybeSingle();
  if (!claim) return null;
  const c = claim as Claim;
  const found = await getItem(c.item_id);
  if (!found) return null;
  const isFinder = found.item.user_id === userId;
  const isClaimant = c.claimant_id === userId;
  let notes = "";
  let code: string | null = null;
  let claimantName = "";
  let otherApproved = false;
  if (isFinder) {
    const [{ data: n }, names, { count }] = await Promise.all([
      supabase.from("item_private_notes").select("notes").eq("item_id", c.item_id).maybeSingle(),
      profileNames([c.claimant_id]),
      supabase
        .from("claims")
        .select("id", { count: "exact", head: true })
        .eq("item_id", c.item_id)
        .eq("status", "approved")
        .neq("id", c.id),
    ]);
    notes = n?.notes ?? "";
    claimantName = names[c.claimant_id] ?? "A campus member";
    otherApproved = (count ?? 0) > 0;
  }
  if (isClaimant && c.status === "approved") {
    const { data } = await supabase.from("claim_codes").select("code").eq("claim_id", c.id).maybeSingle();
    code = data?.code ?? null;
  }
  return { claim: c, item: found.item, questions: found.questions, isFinder, isClaimant, notes, code, claimantName, otherApproved };
}

export async function getNotifications(): Promise<Notification[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(60);
  return (data as Notification[]) ?? [];
}

export async function getUnreadCount(): Promise<number> {
  const session = await getSession();
  if (!session) return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Public campus feed: every new lost report, found post, and return.
// "Seen" is a cookie so it works for signed-out visitors too.
// ---------------------------------------------------------------------------
export const FEED_SEEN_COOKIE = "feed_seen";

export async function getCampusActivity(limit = 60): Promise<Activity[]> {
  if (!hasSupabase) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("activity").select("*").order("created_at", { ascending: false }).limit(limit);
  return (data as Activity[]) ?? [];
}

export async function getFeedSeenAt(): Promise<string | null> {
  const raw = (await cookies()).get(FEED_SEEN_COOKIE)?.value;
  return raw && !Number.isNaN(Date.parse(raw)) ? raw : null;
}

export async function getCampusUnreadCount(): Promise<number> {
  if (!hasSupabase) return 0;
  const [session, seenAt] = await Promise.all([getSession(), getFeedSeenAt()]);
  const supabase = await createClient();
  // First visit: only count the last day so the badge isn't a wall of history.
  const since = seenAt ?? new Date(Date.now() - 86400000).toISOString();
  let query = supabase.from("activity").select("id", { count: "exact", head: true }).gt("created_at", since);
  if (session) query = query.or(`actor_id.is.null,actor_id.neq.${session.userId}`);
  const { count } = await query;
  return count ?? 0;
}
