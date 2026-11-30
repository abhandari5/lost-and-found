import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReportForm } from "@/components/report-form";
import { getSession } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Report lost item" };

export default async function ReportLostPage() {
  const session = await getSession();
  if (!session && hasSupabase) redirect("/signin?next=/report/lost");
  return <ReportForm kind="lost" userId={session?.userId ?? "preview"} />;
}
