import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { btn } from "@/components/styles";
import { getSession, shortName } from "@/lib/data";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/signin?next=/account");
  const name = session.profile?.full_name ?? "";
  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Account</h1>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-muted">Name</dt>
          <dd className="text-right">{name || "Not set"}</dd>
        </div>
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-muted">Others see</dt>
          <dd className="text-right">{shortName(name)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-muted">Email</dt>
          <dd className="truncate text-right">{session.email}</dd>
        </div>
        <div className="flex justify-between gap-4 py-4">
          <dt className="text-muted">Role</dt>
          <dd className="text-right">{session.profile?.role === "staff" ? "Faculty or staff" : "Student"}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-muted">Your email is never shown to other people.</p>
      <form action={signOut} className="mt-8">
        <button className={`${btn.ghost} w-full`}>Sign out</button>
      </form>
    </div>
  );
}
