"use client";

import { useActionState, useState } from "react";
import { Check, X } from "@phosphor-icons/react/ssr";
import { completeHandoff, decideClaim, type DecideState } from "@/app/actions/claims";
import { Field, FormError } from "./ui";
import { btn } from "./styles";

export function DecisionForm({ claimId, defaultPickup }: { claimId: string; defaultPickup: string }) {
  const [state, action, pending] = useActionState<DecideState, FormData>(decideClaim, {});
  const [choice, setChoice] = useState<"" | "approve" | "decline">("");

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="claim_id" value={claimId} />
      <FormError message={state.error} />
      <fieldset>
        <legend className="text-[15px] font-medium">Do the answers match what you see?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(
            [
              ["approve", "Yes, approve", Check],
              ["decline", "No, decline", X],
            ] as const
          ).map(([val, label, Icon]) => (
            <label
              key={val}
              className="tap flex h-14 cursor-pointer items-center justify-center gap-2 rounded-ctl border border-line-strong bg-surface font-medium has-[:checked]:border-ink has-[:checked]:bg-accent-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name="decision"
                value={val}
                checked={choice === val}
                onChange={() => setChoice(val)}
                className="sr-only"
              />
              <Icon size={18} weight="bold" aria-hidden />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {choice === "approve" && (
        <Field label="Pickup instructions" hint="Where and when they can get it. They'll see this with their pickup code.">
          {(p) => (
            <textarea
              {...p}
              name="pickup"
              className="field min-h-24 resize-y"
              defaultValue={defaultPickup}
              maxLength={300}
              required
              placeholder="Student Union lobby by the stairs, weekdays 12 to 1 pm."
            />
          )}
        </Field>
      )}
      {choice === "decline" && (
        <Field label="Reason" optional hint="Keep it short and kind. They'll see this.">
          {(p) => (
            <input {...p} name="note" className="field" maxLength={300} placeholder="The sticker you described isn't on this one." />
          )}
        </Field>
      )}

      <button type="submit" disabled={!choice || pending} className={`${btn.primary} w-full`}>
        {pending ? "Saving…" : choice === "decline" ? "Decline claim" : "Approve and send pickup code"}
      </button>
    </form>
  );
}

export function HandoffForm({ claimId }: { claimId: string }) {
  const [state, action, pending] = useActionState<DecideState, FormData>(completeHandoff, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="claim_id" value={claimId} />
      <FormError message={state.error} />
      <Field label="Pickup code" hint="Ask the owner to show you the 6-character code on their phone.">
        {(p) => (
          <input
            {...p}
            name="code"
            className="field font-mono text-2xl uppercase tracking-[0.3em]"
            maxLength={6}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            required
          />
        )}
      </Field>
      <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
        {pending ? "Checking…" : "Confirm handoff"}
      </button>
    </form>
  );
}
