"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Info, Lock, MapPin, ShieldCheck, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { OrvilynCredit } from "@/components/OrvilynCredit";
import { CHURCH_LOCATION } from "@/lib/constants";

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter(
    (el) =>
      !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );
}

export function AboutSheetButton() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const panel = panelRef.current;
      panel?.focus();

      function handleKeyDown(e: KeyboardEvent) {
        if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false);
          return;
        }

        if (e.key === "Tab" && panel) {
          const focusables = getFocusableElements(panel);
          if (focusables.length === 0) {
            e.preventDefault();
            panel.focus();
            return;
          }

          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          const active = document.activeElement as HTMLElement | null;

          if (e.shiftKey) {
            if (
              !active ||
              active === panel ||
              active === first ||
              !panel.contains(active)
            ) {
              e.preventDefault();
              last.focus();
            }
          } else if (!active || active === last || !panel.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = previousOverflow;
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="About and community note"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-slate-100 hover:text-slate-900 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary md:hidden"
      >
        <Info className="h-5 w-5" />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-sheet-title"
          onClick={() => setOpen(false)}
          className="backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 md:hidden"
        >
          <div
            ref={panelRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="sheet-enter w-full max-w-lg rounded-t-3xl bg-white px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl outline-none"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />

            <div className="flex items-start justify-between gap-3">
              <div id="about-sheet-title">
                <BrandLogo compact />
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-slate-100 hover:text-slate-900 active:scale-[0.95]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-2.5 text-sm text-slate-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>{CHURCH_LOCATION}</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <ShieldCheck className="h-4 w-4 text-brand-primary" />
                  <span>Community note</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Business listings are shared by RCCG Well of Life Youth Church
                  members and reviewed by youth executives before they appear
                  here. All bookings, pricing, and conversations happen directly
                  between members via WhatsApp or phone.
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex flex-col gap-1">
                  <OrvilynCredit />
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors duration-150 ease-[var(--ease-out)] hover:text-slate-800"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Executive Admin</span>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-800 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-200 active:scale-[0.97]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
