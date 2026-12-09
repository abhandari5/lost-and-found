"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { FEED_SEEN_COOKIE } from "@/lib/data";

// Marks the public campus feed as seen, which clears its part of the bell badge.
export async function markFeedSeen() {
  (await cookies()).set(FEED_SEEN_COOKIE, new Date().toISOString(), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
  revalidatePath("/", "layout");
}
