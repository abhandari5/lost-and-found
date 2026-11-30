"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "@/app/actions/auth";
import { CAMPUS_EMAIL_DOMAIN } from "@/lib/constants";
import { Field, FormError } from "./ui";
import { btn } from "./styles";

export function AuthForm({ next, initialMode }: { next: string; initialMode: "signin" | "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [inState, inAction, inPending] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction, upPending] = useActionState<AuthState, FormData>(signUp, {});
  const isUp = mode === "signup";
  const state = isUp ? upState : inState;
  const pending = isUp ? upPending : inPending;

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        {isUp ? "Create your account" : "Sign in"}
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        {isUp
          ? "You need an account to report items and claim them. Other people only see your first name and last initial."
          : "Welcome back. Sign in to report or claim items."}
      </p>

      <form key={mode} action={isUp ? upAction : inAction} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next} />
        <FormError message={state.error} />
        {state.info && (
          <div role="status" className="rounded-ctl bg-ok-soft px-4 py-3 text-[15px] text-ink">
            {state.info}
          </div>
        )}
        {isUp && (
          <Field label="Full name">
            {(p) => <input {...p} name="full_name" className="field" autoComplete="name" defaultValue={state.name} required />}
          </Field>
        )}
        <Field label={CAMPUS_EMAIL_DOMAIN ? "Campus email" : "Email"} hint={isUp && CAMPUS_EMAIL_DOMAIN ? `Must end in @${CAMPUS_EMAIL_DOMAIN}` : undefined}>
          {(p) => (
            <input {...p} name="email" type="email" className="field" autoComplete="email" inputMode="email" defaultValue={state.email} required />
          )}
        </Field>
        <Field label="Password" hint={isUp ? "At least 8 characters." : undefined}>
          {(p) => (
            <input
              {...p}
              name="password"
              type="password"
              className="field"
              autoComplete={isUp ? "new-password" : "current-password"}
              minLength={isUp ? 8 : undefined}
              required
            />
          )}
        </Field>
        {isUp && (
          <fieldset>
            <legend className="text-[15px] font-medium">I am a</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  ["student", "Student"],
                  ["staff", "Faculty or staff"],
                ] as const
              ).map(([v, l]) => (
                <label
                  key={v}
                  className="tap flex h-12 cursor-pointer items-center justify-center rounded-ctl border border-line-strong bg-surface text-[15px] has-[:checked]:border-ink has-[:checked]:bg-accent-soft has-[:checked]:font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
                >
                  <input type="radio" name="role" value={v} defaultChecked={v === "student"} className="sr-only" />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
          {pending ? "One moment…" : isUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-[15px] text-muted">
        {isUp ? "Already have an account?" : "New here?"}{" "}
        <button type="button" onClick={() => setMode(isUp ? "signin" : "signup")} className="font-medium text-ink underline underline-offset-4">
          {isUp ? "Sign in" : "Create an account"}
        </button>
      </p>
    </div>
  );
}
