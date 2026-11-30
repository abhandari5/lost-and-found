import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getSession } from "@/lib/data";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string }> }) {
  const sp = await searchParams;
  const next = sp.next?.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/";
  if (await getSession()) redirect(next);
  return (
    <div className="mx-auto max-w-md pt-4">
      <AuthForm next={next} initialMode={sp.mode === "signup" ? "signup" : "signin"} />
    </div>
  );
}
