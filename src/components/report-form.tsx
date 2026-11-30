"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Plus, X } from "@phosphor-icons/react/ssr";
import { createReport, type ReportState } from "@/app/actions/items";
import { CATEGORIES, DESKS, LOCATIONS, categoryLabel } from "@/lib/constants";
import { todayISO } from "@/lib/format";
import { Field, FormError } from "./ui";
import { btn } from "./styles";
import { PhotoPicker } from "./photo-picker";
import { Select } from "./select";

type Kind = "lost" | "found";

const QUESTION_IDEAS = [
  "What color is the case or cover?",
  "What's stuck on it or written on it?",
  "What's inside it?",
  "What does the lock screen show?",
  "Is there any damage? Where?",
];

type Values = {
  title: string;
  category: string;
  description: string;
  location: string;
  location_detail: string;
  happened_on: string;
  photo_path: string;
  photo_preview: string;
  questions: string[];
  private_notes: string;
  handoff: "with_finder" | "desk";
  desk: string;
};

export function ReportForm({ kind, userId }: { kind: Kind; userId: string }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(createReport, {});
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [v, setV] = useState<Values>({
    title: "",
    category: "",
    description: "",
    location: "",
    location_detail: "",
    happened_on: todayISO(),
    photo_path: "",
    photo_preview: "",
    questions: [""],
    private_notes: "",
    handoff: "with_finder",
    desk: "",
  });
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));

  const steps =
    kind === "lost"
      ? ["What did you lose?", "Where and when?", "Add a photo", "Check and send"]
      : ["What did you find?", "Where and when?", "Add a photo", "Owner check", "Check and send"];
  const last = steps.length - 1;
  const ownerStep = kind === "found" ? 3 : -1;

  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (v.title.trim().length < 2) e.title = "Give it a short name, like “Black AirPods case”.";
      if (!v.category) e.category = "Pick the closest category.";
    }
    if (s === 1) {
      if (!v.location) e.location = "Pick a campus location. Choose “Not sure” if you don't know.";
      if (!v.happened_on) e.happened_on = "Pick a date.";
      else if (v.happened_on > todayISO()) e.happened_on = "The date can't be in the future.";
    }
    if (s === ownerStep) {
      if (!v.questions.some((q) => q.trim().length >= 4)) e.questions = "Add at least one question.";
      if (v.handoff === "desk" && !v.desk) e.desk = "Pick the desk where you left it.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (validate(step)) setStep((s) => Math.min(s + 1, last));
  }

  const verb = kind === "lost" ? "lost" : "found";

  return (
    <form
      action={action}
      className="mx-auto max-w-xl"
      noValidate
      onKeyDown={(e) => {
        // Enter moves to the next step instead of sending the report early.
        if (e.key === "Enter" && step < last && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          next();
        }
      }}
    >
      {/* Values posted to the server. Visible inputs are controlled and mirror these. */}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="title" value={v.title} />
      <input type="hidden" name="category" value={v.category} />
      <input type="hidden" name="description" value={v.description} />
      <input type="hidden" name="location" value={v.location} />
      <input type="hidden" name="location_detail" value={v.location_detail} />
      <input type="hidden" name="happened_on" value={v.happened_on} />
      <input type="hidden" name="photo_path" value={v.photo_path} />
      {kind === "found" && (
        <>
          {v.questions.map((q, i) => (
            <input key={i} type="hidden" name="question" value={q} />
          ))}
          <input type="hidden" name="private_notes" value={v.private_notes} />
          <input type="hidden" name="handoff" value={v.handoff} />
          <input type="hidden" name="desk" value={v.desk} />
        </>
      )}

      <div className="mb-8">
        <p className="text-sm text-muted">
          Step {step + 1} of {steps.length}
        </p>
        <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }} aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${i <= step ? "bg-ink" : "bg-line"}`} />
          ))}
        </div>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-6 font-display text-3xl font-semibold tracking-tight outline-none sm:text-4xl"
        >
          {steps[step]}
        </h1>
      </div>

      <div key={step} className="rise space-y-6">
        {step === 0 && (
          <>
            <Field label="Item name" hint="A few words someone would search for." error={errors.title}>
              {(p) => (
                <input
                  {...p}
                  className="field"
                  value={v.title}
                  maxLength={80}
                  autoFocus
                  placeholder={kind === "lost" ? "Navy Hydro Flask water bottle" : "Black wireless headphones"}
                  onChange={(e) => set("title", e.target.value)}
                />
              )}
            </Field>
            <fieldset>
              <legend className="text-[15px] font-medium">Category</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CATEGORIES.map((c) => (
                  <label
                    key={c.id}
                    className="tap flex min-h-12 cursor-pointer items-center rounded-ctl border border-line-strong bg-surface px-3 py-2 text-[15px] leading-tight has-[:checked]:border-ink has-[:checked]:bg-accent-soft has-[:checked]:font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
                  >
                    <input
                      type="radio"
                      name="category_pick"
                      value={c.id}
                      checked={v.category === c.id}
                      onChange={() => set("category", c.id)}
                      className="sr-only"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
              {errors.category && <p className="mt-2 text-sm font-medium text-danger">{errors.category}</p>}
            </fieldset>
            <Field
              label="Description"
              optional
              hint={
                kind === "lost"
                  ? "Color, brand, size, anything that helps someone recognize it."
                  : "Keep it general. Leave out the details only the owner would know, so you can ask about them later."
              }
            >
              {(p) => (
                <textarea
                  {...p}
                  className="field min-h-28 resize-y"
                  value={v.description}
                  maxLength={600}
                  onChange={(e) => set("description", e.target.value)}
                />
              )}
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Field
              label={kind === "lost" ? "Where did you last have it?" : "Where did you find it?"}
              error={errors.location}
            >
              {(p) => (
                <Select
                  {...p}
                  value={v.location}
                  onChange={(val) => set("location", val)}
                  placeholder="Choose a place"
                  title="Campus location"
                  options={LOCATIONS.map((l) => ({ value: l, label: l }))}
                />
              )}
            </Field>
            <Field label="Room or spot" optional hint="For example “2nd floor study tables” or “Room 210”.">
              {(p) => (
                <input
                  {...p}
                  className="field"
                  value={v.location_detail}
                  maxLength={120}
                  onChange={(e) => set("location_detail", e.target.value)}
                />
              )}
            </Field>
            <Field label={`When did you ${kind === "lost" ? "lose" : "find"} it?`} error={errors.happened_on}>
              {(p) => (
                <input
                  {...p}
                  type="date"
                  className="field"
                  value={v.happened_on}
                  max={todayISO()}
                  onChange={(e) => set("happened_on", e.target.value)}
                />
              )}
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-[15px] leading-relaxed text-muted">
              {kind === "lost"
                ? "Optional. An older photo of the item helps finders recognize it."
                : "Optional but helpful. Owners recognize their things faster from a photo."}
            </p>
            <PhotoPicker
              userId={userId}
              value={v.photo_path}
              preview={v.photo_preview}
              onChange={(path, preview) => setV((p) => ({ ...p, photo_path: path, photo_preview: preview }))}
              hint={
                kind === "found"
                  ? "Don't show names, ID numbers, cards, or an unlocked screen."
                  : "JPG or PNG. We shrink it before uploading."
              }
            />
          </>
        )}

        {step === ownerStep && (
          <>
            <div className="flex gap-3 rounded-card bg-accent-soft p-4 text-[15px] leading-relaxed text-ink">
              <Lock size={22} aria-hidden className="mt-0.5 shrink-0" />
              <p>
                Anyone who claims this item has to answer your questions. You compare their answers with your private notes
                before you hand anything over.
              </p>
            </div>

            <fieldset className="space-y-3">
              <legend className="text-[15px] font-medium">Questions for the owner</legend>
              <p className="-mt-1 text-sm text-muted">Ask about something you can see but didn&apos;t put in the description.</p>
              {v.questions.map((q, i) => (
                <div key={i} className="flex gap-2">
                  <label className="sr-only" htmlFor={`q-${i}`}>
                    Question {i + 1}
                  </label>
                  <input
                    id={`q-${i}`}
                    className="field"
                    value={q}
                    maxLength={200}
                    placeholder="What's stuck on the back?"
                    aria-invalid={errors.questions && i === 0 ? true : undefined}
                    onChange={(e) => set("questions", v.questions.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                  {v.questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => set("questions", v.questions.filter((_, j) => j !== i))}
                      className="tap grid size-12 shrink-0 place-items-center rounded-ctl border border-line-strong hover:border-ink"
                      aria-label={`Remove question ${i + 1}`}
                    >
                      <X size={18} aria-hidden />
                    </button>
                  )}
                </div>
              ))}
              {errors.questions && <p className="text-sm font-medium text-danger">{errors.questions}</p>}
              {v.questions.length < 3 && (
                <button
                  type="button"
                  onClick={() => set("questions", [...v.questions, ""])}
                  className="inline-flex items-center gap-1.5 rounded-ctl py-1 text-[15px] font-medium underline-offset-4 hover:underline"
                >
                  <Plus size={16} weight="bold" aria-hidden /> Add another question
                </button>
              )}
              <div>
                <p className="text-sm text-muted">Ideas:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUESTION_IDEAS.filter((idea) => !v.questions.includes(idea)).map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => {
                        const empty = v.questions.findIndex((q) => !q.trim());
                        if (empty >= 0) set("questions", v.questions.map((x, j) => (j === empty ? idea : x)));
                        else if (v.questions.length < 3) set("questions", [...v.questions, idea]);
                      }}
                      className="tap rounded-ctl bg-sunken px-3 py-2 text-left text-sm text-ink hover:bg-line"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>

            <Field
              label="Your private notes"
              optional
              hint="The real answers, in your words. Only you can see this."
            >
              {(p) => (
                <textarea
                  {...p}
                  className="field min-h-24 resize-y"
                  value={v.private_notes}
                  maxLength={600}
                  placeholder="Sticker of a cactus on the back. Small dent near the bottom."
                  onChange={(e) => set("private_notes", e.target.value)}
                />
              )}
            </Field>

            <fieldset>
              <legend className="text-[15px] font-medium">Where is it now?</legend>
              <div className="mt-2 grid gap-2">
                {(
                  [
                    ["with_finder", "I have it", "You'll set a time and place to meet once you approve a claim."],
                    ["desk", "I left it at a desk", "The owner picks it up there with their code."],
                  ] as const
                ).map(([val, label, sub]) => (
                  <label
                    key={val}
                    className="tap flex cursor-pointer gap-3 rounded-ctl border border-line-strong bg-surface p-4 has-[:checked]:border-ink has-[:checked]:bg-accent-soft has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink"
                  >
                    <input
                      type="radio"
                      name="handoff_pick"
                      value={val}
                      checked={v.handoff === val}
                      onChange={() => set("handoff", val)}
                      className="mt-1 size-4 accent-[var(--ink)]"
                    />
                    <span>
                      <span className="block font-medium">{label}</span>
                      <span className="block text-sm text-muted">{sub}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {v.handoff === "desk" && (
              <Field label="Which desk?" error={errors.desk}>
                {(p) => (
                  <Select
                    {...p}
                    value={v.desk}
                    onChange={(val) => set("desk", val)}
                    placeholder="Choose a desk"
                    title="Which desk?"
                    options={DESKS.map((d) => ({ value: d, label: d }))}
                  />
                )}
              </Field>
            )}
          </>
        )}

        {step === last && (
          <>
            <FormError message={state.error} />
            <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
              {v.photo_preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.photo_preview} alt="" className="aspect-[16/9] w-full object-cover" />
              )}
              <dl className="divide-y divide-line">
                <Review label="Item" value={v.title} onEdit={() => setStep(0)} />
                <Review label="Category" value={categoryLabel(v.category)} onEdit={() => setStep(0)} />
                {v.description && <Review label="Description" value={v.description} onEdit={() => setStep(0)} />}
                <Review
                  label={kind === "lost" ? "Last seen" : "Found at"}
                  value={[v.location, v.location_detail].filter(Boolean).join(", ")}
                  onEdit={() => setStep(1)}
                />
                <Review
                  label="Date"
                  value={new Date(v.happened_on + "T12:00:00").toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                  onEdit={() => setStep(1)}
                />
                <Review label="Photo" value={v.photo_path ? "Added" : "None"} onEdit={() => setStep(2)} />
                {kind === "found" && (
                  <>
                    <Review
                      label="Questions"
                      value={v.questions.filter((q) => q.trim()).join("\n")}
                      onEdit={() => setStep(ownerStep)}
                    />
                    <Review
                      label="Kept"
                      value={v.handoff === "desk" ? v.desk : "With you"}
                      onEdit={() => setStep(ownerStep)}
                    />
                  </>
                )}
              </dl>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {kind === "lost"
                ? "Anyone using the app can see your report. Your name and email are not shown."
                : "The post shows the item, place, and date. Your name, email, and private notes are not shown."}
            </p>
          </>
        )}
      </div>

      <div className="mt-10 flex items-center gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep((s) => s - 1)} className={btn.ghost} disabled={pending}>
            <ArrowLeft size={18} aria-hidden /> Back
          </button>
        )}
        {step < last ? (
          <button key="next" type="button" onClick={next} className={`${btn.primary} ml-auto min-w-36`}>
            {step === 2 && !v.photo_path ? "Skip for now" : "Next"} <ArrowRight size={18} aria-hidden />
          </button>
        ) : (
          <button key="submit" type="submit" className={`${btn.accent} ml-auto min-w-40`} disabled={pending}>
            {pending ? "Sending…" : `Send ${verb} report`}
          </button>
        )}
      </div>
    </form>
  );
}

function Review({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="grid grid-cols-[96px_1fr_auto] items-start gap-3 px-4 py-3.5 sm:grid-cols-[120px_1fr_auto]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="whitespace-pre-line text-[15px] text-ink">{value}</dd>
      <button
        type="button"
        onClick={onEdit}
        className="rounded text-sm font-medium underline underline-offset-4"
        aria-label={`Edit ${label.toLowerCase()}`}
      >
        Edit
      </button>
    </div>
  );
}
