import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Opening an alert marks it read, then goes to what it points at.
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .select("href")
    .maybeSingle();
  const href = data?.href?.startsWith("/") ? data.href : "/alerts";
  return NextResponse.redirect(new URL(href, request.url));
}
