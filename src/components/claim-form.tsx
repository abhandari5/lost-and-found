"use client";

import { useActionState } from "react";
import { createClaim, type ClaimFormState } from "@/app/actions/claims";
import { Field, FormError } from "./ui";
import { btn } from "./styles";

export function ClaimForm({ itemId, questions }: { itemId: string; questions: { id: string; question: string }[] }) {
  const [state, action, pending] = useActionState<ClaimFormState, FormData>(createClaim, {});
  return (
    <form action={action} className="mt-8 space-y-8">
      <input type="hidden" name="item_id" value={itemId} />
      <FormError message={state.error} />

      <fieldset className="space-y-5">
        <legend className="text-lg font-medium">The finder&apos;s questions</legend>
        {questions.map((q, i) => (
          <Field key={q.id} label={`${i + 1}. ${q.question}`}>
            {(p) => <input {...p} name={`answer_${q.id}`} className="field" required maxLength={300} autoComplete="off" />}
          </Field>
        ))}
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="text-lg font-medium">About when you lost it</legend>
        <Field label="Where do you think you lost it?">
          {(p) => <input {...p} name="lost_where" className="field" required maxLength={200} placeholder="Library, 2nd floor tables" />}
        </Field>
        <Field label="When?" optional>
          {(p) => <input {...p} name="lost_when" className="field" maxLength={120} placeholder="Tuesday afternoon" />}
        </Field>
        <Field label="Anything else that shows it's yours" optional hint="A detail the finder didn't ask about, or where you bought it.">
          {(p) => <textarea {...p} name="extra" className="field min-h-24 resize-y" maxLength={600} />}
        </Field>
      </fieldset>

      <div className="rounded-card bg-sunken p-4 text-[15px] leading-relaxed text-ink-2">
        The finder sees your answers and your first name with last initial. They never see your email. Only claim things
        that belong to you.
      </div>

      <button type="submit" disabled={pending} className={`${btn.accent} w-full`}>
        {pending ? "Sending…" : "Send claim"}
      </button>
    </form>
  );
}
