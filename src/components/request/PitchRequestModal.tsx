"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  PlusCircle,
  X,
} from "lucide-react";
import type { PublicServiceRequestRow } from "@/types/database";
import { SearchableSelect } from "@/components/ui/SearchableSelect";

const LAST_PITCH_PROFILE_KEY = "kingdomlink-last-pitch-profile-id";

export interface ApprovedBusinessOption {
  id: string;
  full_name: string;
  headline: string;
  category: string;
  is_verified: boolean;
}

interface PitchRequestModalProps {
  request: PublicServiceRequestRow;
  approvedBusinesses: ApprovedBusinessOption[];
  onClose: () => void;
}

export function PitchRequestModal({
  request,
  approvedBusinesses,
  onClose,
}: PitchRequestModalProps) {
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [pitchNote, setPitchNote] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [readyPitch, setReadyPitch] = useState<{
    whatsappUrl: string;
    posterName: string;
  } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedId = window.localStorage.getItem(LAST_PITCH_PROFILE_KEY);
      if (savedId && approvedBusinesses.some((biz) => biz.id === savedId)) {
        setSelectedProfileId((prev) => prev || savedId);
      }
    } catch {
      // Ignore storage access errors in private browsing.
    }
  }, [approvedBusinesses]);

  function handleSelectBusiness(profileId: string) {
    setSelectedProfileId(profileId);
    try {
      if (profileId) {
        window.localStorage.setItem(LAST_PITCH_PROFILE_KEY, profileId);
      }
    } catch {
      // Ignore storage access errors.
    }
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    modalRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusables = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) =>
            el.getClientRects().length > 0 &&
            window.getComputedStyle(el).visibility !== "hidden",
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
            !modalRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (
            !active ||
            active === last ||
            !modalRef.current.contains(active)
          ) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!selectedProfileId) {
      setError("Select your listed business to pitch.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/service-requests/${request.id}/pitch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile_id: selectedProfileId,
          pitch_note: pitchNote,
          website,
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        whatsappUrl?: string;
        posterName?: string;
        error?: string;
      };

      if (!response.ok || !result.whatsappUrl) {
        setError(
          result.error || "Could not prepare WhatsApp pitch. Please try again.",
        );
        return;
      }

      try {
        window.localStorage.setItem(LAST_PITCH_PROFILE_KEY, selectedProfileId);
      } catch {
        // Ignore storage access errors.
      }

      setReadyPitch({
        whatsappUrl: result.whatsappUrl,
        posterName: result.posterName ?? request.requester_name,
      });

      // Attempt immediate open; fallback CTA stays visible in case mobile blocks async popups.
      window.open(result.whatsappUrl, "_blank", "noopener,noreferrer");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pitch-modal-title"
      onClick={() => !submitting && onClose()}
      className="backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-ink-primary/35 backdrop-blur-[3px] sm:items-center sm:p-4"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="sheet-enter sm:modal-enter liquid-glass-sheet max-h-[90dvh] w-full max-w-md overflow-x-hidden overflow-y-auto rounded-t-[28px] border-b-0 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] focus:outline-none sm:rounded-2xl sm:border sm:pb-6"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink-primary/15 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="pitch-modal-title"
              className="text-lg font-bold text-brand-navy"
            >
              Pitch for this request
            </h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{request.location}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.95]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Request summary */}
        <div className="mt-4 rounded-xl border border-border-hairline bg-bg-subtle/70 p-3.5 text-sm text-ink-primary">
          <p className="line-clamp-3 break-words [overflow-wrap:anywhere]">{request.need_description}</p>
          {request.budget_or_urgency ? (
            <p className="mt-1.5 text-xs font-medium text-brand-gold-text">
              {request.budget_or_urgency}
            </p>
          ) : null}
        </div>

        {approvedBusinesses.length === 0 ? (
          <div className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">
              Only approved businesses listed on KingdomLink can pitch for open
              requests.
            </p>
            <Link
              href="/join"
              className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Your Business First</span>
            </Link>
          </div>
        ) : readyPitch ? (
          <div className="mt-5 space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-lime-soft text-brand-lime-text">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-brand-navy">
                Your WhatsApp pitch is ready
              </h3>
              <p className="text-sm text-ink-muted">
                Tap below to open WhatsApp and send your profile link directly
                to {readyPitch.posterName}.
              </p>
            </div>
            <a
              href={readyPitch.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>Open WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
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
                htmlFor="pitch-business"
                className="block text-sm font-semibold text-brand-navy"
              >
                Select your listed business *
              </label>
              <SearchableSelect
                id="pitch-business"
                value={selectedProfileId}
                onChange={handleSelectBusiness}
                options={approvedBusinesses.map((biz) => ({
                  value: biz.id,
                  label: biz.full_name,
                  subtitle: biz.headline,
                  badge: biz.is_verified ? "Verified" : undefined,
                }))}
                placeholder="Choose your listed business"
                searchPlaceholder="Search your business name..."
                title="Select Your Business"
              />
              <p className="text-xs text-ink-muted">
                Not listed yet?{" "}
                <Link
                  href="/join"
                  className="rounded-sm font-semibold text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                >
                  Add your business
                </Link>
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="pitch-note"
                  className="block text-sm font-semibold text-brand-navy"
                >
                  Short pitch note (optional)
                </label>
                <span className="text-xs text-ink-muted tabular-nums">
                  {pitchNote.length} / 300
                </span>
              </div>
              <textarea
                id="pitch-note"
                rows={3}
                value={pitchNote}
                onChange={(e) => setPitchNote(e.target.value)}
                placeholder="e.g. I'm around Ajah and available this Saturday morning."
                className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-brand-accent/25 bg-brand-accent-soft px-3.5 py-2.5 text-sm text-brand-accent-text"
              >
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              )}
              <span>
                {submitting ? "Preparing pitch..." : "Send Pitch on WhatsApp"}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
