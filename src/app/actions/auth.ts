"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";
import { CAMPUS_EMAIL_DOMAIN } from "@/lib/constants";

export type AuthState = { error?: string; info?: string; email?: string; name?: string };

function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!hasSupabase) return { error: "The database isn't connected yet.", email };
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.message.includes("confirm")
        ? "Check your inbox and confirm your email first."
        : "That email and password don't match an account.",
      email,
    };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const name = String(form.get("full_name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = form.get("role") === "staff" ? "staff" : "student";
  if (!hasSupabase) return { error: "The database isn't connected yet.", email, name };
  if (name.length < 2) return { error: "Enter your name.", email, name };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address.", email, name };
  if (CAMPUS_EMAIL_DOMAIN && !email.endsWith("@" + CAMPUS_EMAIL_DOMAIN)) {
    return { error: `Use your @${CAMPUS_EMAIL_DOMAIN} email.`, email, name };
  }
  if (password.length < 8) return { error: "Use at least 8 characters for your password.", email, name };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, role } },
  });
  if (error) return { error: error.message, email, name };
  if (!data.session) {
    return { info: "Almost done. Open the link we emailed you, then sign in.", email, name };
  }
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  if (hasSupabase) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}
