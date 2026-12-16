"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Info, Lock, ShieldCheck, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { OrvilynCredit } from "@/components/OrvilynCredit";
import { SITE_TAGLINE } from "@/lib/constants";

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
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/60 text-ink-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(6,78,41,0.08)] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-white/90 hover:text-ink-primary active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary md:hidden"
      >
        <Info className="h-5 w-5" />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="about-sheet-title"
              onClick={() => setOpen(false)}
              style={{ zIndex: 60 }}
              className="backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-ink-primary/40 backdrop-blur-[3px] md:hidden"
            >
              <div
                ref={panelRef}
                tabIndex={-1}
                onClick={(e) => e.stopPropagation()}
                className="sheet-enter liquid-glass-sheet w-full max-w-lg rounded-t-[28px] border-b-0 px-5 pt-3.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none"
              >
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink-primary/15" />

                <div className="flex items-start justify-between gap-3">
                  <div id="about-sheet-title">
                    <BrandLogo compact />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] hover:bg-white/75 hover:text-ink-primary active:scale-[0.95]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  <p className="text-sm text-ink-muted">{SITE_TAGLINE}</p>

                  <div className="rounded-2xl border border-white/85 bg-white/65 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                      <ShieldCheck className="h-4 w-4 text-brand-signal" />
                      <span>Community note</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      Business and talent listings are shared by KingdomLink
                      community members and reviewed by our team before they appear
                      here. All bookings, pricing, and conversations happen directly
                      between members via WhatsApp or phone.
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-border-hairline/70 pt-3">
                    <div className="flex flex-col gap-1">
                      <OrvilynCredit />
                      <Link
                        href="/admin"
                        onClick={() => setOpen(false)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors duration-150 ease-[var(--ease-out)] hover:text-ink-primary"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Admin</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-white/80 bg-white/75 px-4 text-sm font-semibold text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-white active:scale-[0.97]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
