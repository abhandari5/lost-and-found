import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReportForm } from "@/components/report-form";
import { getSession } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Report found item" };

export default async function ReportFoundPage() {
  const session = await getSession();
  if (!session && hasSupabase) redirect("/signin?next=/report/found");
  return <ReportForm kind="found" userId={session?.userId ?? "preview"} />;
}
