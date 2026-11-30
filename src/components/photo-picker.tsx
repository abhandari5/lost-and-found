"use client";

import { useId, useRef, useState } from "react";
import { Camera, Trash } from "@phosphor-icons/react/ssr";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/supabase/env";

async function shrink(file: File, max = 1600): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.82),
  );
}

export function PhotoPicker({
  userId,
  value,
  preview,
  onChange,
  hint,
}: {
  userId: string;
  value: string;
  preview: string;
  onChange: (path: string, preview: string) => void;
  hint: string;
}) {
  const inputId = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "uploading" | "error">("idle");
  const [message, setMessage] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setState("error");
      setMessage("That file isn't a photo.");
      return;
    }
    setState("uploading");
    setMessage("");
    try {
      const blob = await shrink(file);
      const local = URL.createObjectURL(blob);
      if (!hasSupabase) throw new Error("offline");
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const supabase = createClient();
      const { error } = await supabase.storage.from("item-photos").upload(path, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      });
      if (error) throw error;
      onChange(path, local);
      setState("idle");
    } catch {
      setState("error");
      setMessage("The photo didn't upload. Check your connection and try again, or skip it.");
    } finally {
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div>
      {value && preview ? (
        <div className="relative overflow-hidden rounded-card ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your photo" className="aspect-[4/3] w-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 flex gap-2 bg-gradient-to-t from-black/60 to-transparent p-3 pt-10">
            <label
              htmlFor={inputId}
              className="tap inline-flex h-11 cursor-pointer items-center gap-2 rounded-ctl bg-surface px-4 text-[15px] font-medium text-ink"
            >
              <Camera size={18} aria-hidden /> Replace
            </label>
            <button
              type="button"
              onClick={() => onChange("", "")}
              className="tap inline-flex h-11 items-center gap-2 rounded-ctl bg-surface px-4 text-[15px] font-medium text-ink"
            >
              <Trash size={18} aria-hidden /> Remove
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="tap flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-line-strong bg-surface p-6 text-center hover:border-ink"
        >
          <span className="grid size-14 place-items-center rounded-full bg-sunken">
            <Camera size={28} aria-hidden />
          </span>
          <span className="text-[17px] font-medium">
            {state === "uploading" ? "Uploading…" : "Take or choose a photo"}
          </span>
          <span className="max-w-[36ch] text-[15px] text-muted">{hint}</span>
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={state === "uploading"}
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {message}
        </p>
      )}
    </div>
  );
}
