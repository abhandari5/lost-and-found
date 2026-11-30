"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CaretDown, Check } from "@phosphor-icons/react/ssr";

export type Option = { value: string; label: string };

/**
 * Custom dropdown (replaces the native <select>).
 * Desktop: popover under the button. Phone: sheet from the bottom of the screen.
 * Keyboard: arrows, Home/End, type a letter to jump, Enter/Space to choose, Esc to close.
 */
export function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Choose",
  title,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  /** Heading shown on the phone sheet, usually the field label. */
  title?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-label"?: string;
}) {
  const autoId = useId();
  const buttonId = id ?? autoId;
  const listId = `${buttonId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxH: number }>({
    left: 0,
    width: 0,
    top: 0,
    maxH: 320,
  });

  // The list is portaled to <body> so parent transforms and stacking can't trap it.
  // On larger screens it is placed under the button (or above, if there is no room below).
  function measure() {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    if (below < 220 && above > below) {
      setPos({ left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6, maxH: Math.min(320, above) });
    } else {
      setPos({ left: r.left, width: r.width, top: r.bottom + 6, maxH: Math.min(320, below) });
    }
  }
  const typed = useRef({ text: "", at: 0 });

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  function openList() {
    measure();
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function choose(i: number) {
    const o = options[i];
    if (o) onChange(o.value);
    close();
  }

  // Close when clicking or tapping outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !popRef.current?.contains(t)) close(false);
    };
    const onResize = () => close(false);
    const onScroll = (e: Event) => {
      if (!popRef.current?.contains(e.target as Node)) measure();
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onResize);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [open]);

  // Move focus into the list and keep the active option in view.
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function onListKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, last));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Escape") close();
    else if (e.key === "Tab") close(false);
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = e.timeStamp;
      typed.current.text = now - typed.current.at > 700 ? e.key.toLowerCase() : typed.current.text + e.key.toLowerCase();
      typed.current.at = now;
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
      return;
    } else return;
    e.preventDefault();
  }

  function onButtonKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openList();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onButtonKey}
        className={`field tap flex items-center justify-between gap-2 text-left aria-expanded:border-ink ${invalid ? "!border-danger" : ""}`}
      >
        <span className={`truncate ${selected ? "text-ink" : "text-muted"}`}>{selected?.label ?? placeholder}</span>
        <CaretDown
          size={18}
          weight="bold"
          aria-hidden
          className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        createPortal(
        <>
          {/* Dim the page behind the sheet on phones. */}
          <div aria-hidden className="sheet-backdrop fixed inset-0 z-40 bg-black/40 sm:hidden" onClick={() => close(false)} />
          <div
            ref={popRef}
            style={
              {
                "--pop-left": `${pos.left}px`,
                "--pop-w": `${pos.width}px`,
                "--pop-top": pos.top !== undefined ? `${pos.top}px` : "auto",
                "--pop-bottom": pos.bottom !== undefined ? `${pos.bottom}px` : "auto",
                "--pop-h": `${pos.maxH}px`,
              } as React.CSSProperties
            }
            className="select-pop fixed inset-x-0 bottom-0 z-50 max-h-[70dvh] overflow-hidden rounded-t-card bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(20,20,25,0.18)] sm:right-auto sm:bottom-[var(--pop-bottom)] sm:left-[var(--pop-left)] sm:top-[var(--pop-top)] sm:max-h-[var(--pop-h)] sm:w-[var(--pop-w)] sm:rounded-card sm:pb-0 sm:shadow-[0_12px_32px_rgba(20,20,25,0.14)] sm:ring-1 sm:ring-line"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:hidden">
              <span className="font-medium">{title ?? ariaLabel ?? placeholder}</span>
              <button type="button" onClick={() => close()} className="rounded-ctl px-2 py-1 text-[15px] font-medium underline-offset-4 hover:underline">
                Done
              </button>
            </div>
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={buttonId}
              aria-activedescendant={`${listId}-${active}`}
              onKeyDown={onListKey}
              className="max-h-[calc(70dvh-56px)] overflow-y-auto overscroll-contain p-1.5 outline-none sm:max-h-[var(--pop-h)]"
            >
              {options.map((o, i) => {
                const isSel = o.value === value;
                return (
                  <li
                    key={o.value || "__empty"}
                    id={`${listId}-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={isSel}
                    onPointerMove={() => setActive(i)}
                    onClick={() => choose(i)}
                    className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[8px] px-3.5 py-2.5 text-[16px] sm:min-h-11 sm:text-[15px] ${
                      i === active ? "bg-sunken" : ""
                    } ${isSel ? "font-medium text-ink" : "text-ink-2"}`}
                  >
                    <span>{o.label}</span>
                    {isSel && <Check size={18} weight="bold" aria-hidden className="shrink-0" />}
                  </li>
                );
              })}
            </ul>
          </div>
        </>,
          document.body,
        )}
    </div>
  );
}
