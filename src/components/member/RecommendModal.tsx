"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck, ThumbsUp, X } from "lucide-react";
import { recommendationSchema } from "@/lib/validation/recommendation";

interface RecommendModalProps {
  profileId: string;
  memberName: string;
}

export function RecommendModal({ profileId, memberName }: RecommendModalProps) {
  const firstName = memberName.trim().split(/\s+/)[0] || memberName;
  const [open, setOpen] = useState(false);
  const [recommenderName, setRecommenderName] = useState("");
  const [recommenderPhone, setRecommenderPhone] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const triggerButtonRef = useRef<HTMLButtonElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("vouch") === "1") {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerButtonRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalPanelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        handleClose();
        return;
      }

      if (e.key === "Tab" && modalPanelRef.current) {
        const focusables = Array.from(
          modalPanelRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) => !el.hasAttribute("disabled") && el.offsetParent !== null,
        );

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (
            !active ||
            active === first ||
            !modalPanelRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !modalPanelRef.current.contains(active)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, submitting]);

  function resetForm() {
    setRecommenderName("");
    setRecommenderPhone("");
    setNote("");
    setWebsite("");
    setFieldErrors({});
    setFormError(null);
    setSubmitted(false);
  }

  function handleClose() {
    if (submitting) return;
    setOpen(false);
    resetForm();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const payload = {
      profile_id: profileId,
      recommender_name: recommenderName,
      recommender_phone: recommenderPhone,
      note,
      website,
    };

    const validation = recommendationSchema.safeParse(payload);
    if (!validation.success) {
      const flat = validation.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      for (const [key, msgs] of Object.entries(flat)) {
        if (msgs?.[0]) nextErrors[key] = msgs[0];
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!response.ok) {
        if (result.fieldErrors) {
          const nextErrors: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(result.fieldErrors)) {
            if (msgs?.[0]) nextErrors[key] = msgs[0];
          }
          setFieldErrors(nextErrors);
        }
        setFormError(
          result.error || "Could not submit your vouch. Please try again.",
        );
        return;
      }

      setSubmitted(true);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <button
        ref={triggerButtonRef}
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-brand-navy/35 bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97]"
      >
        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
        <span>Vouch for {firstName}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recommend-modal-title"
          onClick={handleClose}
          className="backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-ink-primary/35 backdrop-blur-[3px] sm:items-center sm:p-4"
        >
          <div
            ref={modalPanelRef}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="sheet-enter sm:modal-enter liquid-glass-sheet max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border-b-0 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] outline-none sm:rounded-2xl sm:border sm:pb-6"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-primary/15 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="recommend-modal-title"
                  className="text-balance text-lg font-bold text-brand-navy"
                >
                  Vouch for {memberName}
                </h2>
                {!submitted ? (
                  <p className="mt-1 text-pretty text-sm text-ink-muted">
                    Vouch for a member whose service you have personally used.
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close modal"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.95]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-5 space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-lime-soft text-brand-lime-text">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-balance text-base font-bold text-brand-navy">
                    Vouch submitted
                  </h3>
                  <p className="text-pretty text-sm leading-relaxed text-ink-muted">
                    Thanks for vouching. Our review team will confirm and
                    publish it on {memberName}&apos;s profile shortly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  className="liquid-cta-sheen inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {/* Honeypot */}
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="rec-name"
                    className="block text-sm font-semibold text-brand-navy"
                  >
                    Your Name *
                  </label>
                  <input
                    id="rec-name"
                    type="text"
                    autoComplete="name"
                    value={recommenderName}
                    onChange={(e) => setRecommenderName(e.target.value)}
                    placeholder="e.g. Funke Bello"
                    aria-invalid={Boolean(fieldErrors.recommender_name)}
                    aria-describedby={
                      fieldErrors.recommender_name
                        ? "rec-name-error"
                        : undefined
                    }
                    className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                  />
                  {fieldErrors.recommender_name ? (
                    <p
                      id="rec-name-error"
                      className="text-sm text-brand-accent-text"
                    >
                      {fieldErrors.recommender_name}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="rec-phone"
                    className="block text-sm font-semibold text-brand-navy"
                  >
                    Your Phone Number *
                  </label>
                  <input
                    id="rec-phone"
                    type="tel"
                    autoComplete="tel"
                    value={recommenderPhone}
                    onChange={(e) => setRecommenderPhone(e.target.value)}
                    placeholder="e.g. 0803 123 4567"
                    aria-invalid={Boolean(fieldErrors.recommender_phone)}
                    aria-describedby={
                      fieldErrors.recommender_phone
                        ? "rec-phone-hint rec-phone-error"
                        : "rec-phone-hint"
                    }
                    className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                  />
                  <p
                    id="rec-phone-hint"
                    className="flex items-center gap-1.5 text-xs text-ink-muted"
                  >
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <span>
                      Used only to confirm your vouch. Never shown publicly.
                    </span>
                  </p>
                  {fieldErrors.recommender_phone ? (
                    <p
                      id="rec-phone-error"
                      className="text-sm text-brand-accent-text"
                    >
                      {fieldErrors.recommender_phone}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="rec-note"
                      className="block text-sm font-semibold text-brand-navy"
                    >
                      Short Testimonial (optional)
                    </label>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {note.length} / 500
                    </span>
                  </div>
                  <textarea
                    id="rec-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Share how they helped you or why you vouch for their work..."
                    aria-invalid={Boolean(fieldErrors.note)}
                    aria-describedby={
                      fieldErrors.note ? "rec-note-error" : undefined
                    }
                    className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
                  />
                  {fieldErrors.note ? (
                    <p
                      id="rec-note-error"
                      className="text-sm text-brand-accent-text"
                    >
                      {fieldErrors.note}
                    </p>
                  ) : null}
                </div>

                {formError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-brand-accent/25 bg-brand-accent-soft px-3.5 py-2.5 text-sm text-brand-accent-text"
                  >
                    {formError}
                  </div>
                ) : null}

                <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={submitting}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>
                      {submitting ? "Submitting..." : "Submit Vouch"}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
