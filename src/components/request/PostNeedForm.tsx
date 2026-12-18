"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Globe, Loader2, Lock } from "lucide-react";
import { serviceRequestSchema } from "@/lib/validation/serviceRequest";

const FIELD_ORDER: Array<{ key: string; elementId: string }> = [
  { key: "need_description", elementId: "need-desc" },
  { key: "location", elementId: "need-location" },
  { key: "budget_or_urgency", elementId: "need-budget" },
  { key: "requester_name", elementId: "need-name" },
  { key: "requester_whatsapp", elementId: "need-whatsapp" },
];

function focusFirstInvalidField(errors: Record<string, string>) {
  const firstInvalid = FIELD_ORDER.find((field) => Boolean(errors[field.key]));
  if (!firstInvalid) return;
  window.requestAnimationFrame(() => {
    const el = document.getElementById(firstInvalid.elementId);
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
    el.focus({ preventScroll: true });
  });
}

const QUICK_AREAS = [
  "Lekki",
  "Ajah",
  "Sangotedo",
  "Abijo",
  "Lakowe",
  "Victoria Island",
  "Ikeja",
  "Lagos Mainland",
  "Remote",
] as const;

interface PostNeedFormProps {
  onSuccess?: (result: { isPublic: boolean }) => void;
  onViewBoard?: () => void;
}

export function PostNeedForm({ onSuccess, onViewBoard }: PostNeedFormProps) {
  const [needDescription, setNeedDescription] = useState("");
  const [location, setLocation] = useState("");
  const [budgetOrUrgency, setBudgetOrUrgency] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [requesterWhatsapp, setRequesterWhatsapp] = useState("");
  const [keepPrivate, setKeepPrivate] = useState(false);
  const [website, setWebsite] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState<{
    requesterName: string;
    isPublic: boolean;
  } | null>(null);

  function resetAll() {
    setNeedDescription("");
    setLocation("");
    setBudgetOrUrgency("");
    setRequesterName("");
    setRequesterWhatsapp("");
    setKeepPrivate(false);
    setWebsite("");
    setFieldErrors({});
    setFormError(null);
    setSubmittedState(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const payload = {
      need_description: needDescription,
      location,
      budget_or_urgency: budgetOrUrgency,
      requester_name: requesterName,
      requester_whatsapp: requesterWhatsapp,
      is_public: !keepPrivate,
      website,
    };

    const validation = serviceRequestSchema.safeParse(payload);
    if (!validation.success) {
      const flat = validation.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      for (const [key, msgs] of Object.entries(flat)) {
        if (msgs?.[0]) nextErrors[key] = msgs[0];
      }
      setFieldErrors(nextErrors);
      setFormError("Please review the highlighted fields below.");
      focusFirstInvalidField(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/service-requests", {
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
          result.error || "Could not send your request. Please try again.",
        );
        return;
      }

      const isPublic = !keepPrivate;
      setSubmittedState({
        requesterName: validation.data.requester_name,
        isPublic,
      });
      onSuccess?.({ isPublic });
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedState) {
    return (
      <div className="liquid-glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-lime-soft text-brand-lime-text">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy">
          {submittedState.isPublic ? "Request is now live" : "Private request sent"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
          {submittedState.isPublic
            ? `Thank you, ${submittedState.requesterName}. Your request is live on Open Requests so listed KingdomLink businesses can pitch you on WhatsApp.`
            : `Thank you, ${submittedState.requesterName}. Your private request has been sent to the KingdomLink team and they will follow up with you on WhatsApp.`}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {submittedState.isPublic && onViewBoard ? (
            <button
              type="button"
              onClick={() => {
                resetAll();
                onViewBoard();
              }}
              className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              View on Open Requests
            </button>
          ) : (
            <Link
              href="/"
              className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              Back to Explore
            </Link>
          )}
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
          >
            Post Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="liquid-glass-card space-y-6 rounded-2xl p-6 sm:p-8"
    >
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
        <div className="flex items-center justify-between">
          <label
            htmlFor="need-desc"
            className="block text-sm font-semibold text-brand-navy"
          >
            What do you need? *
          </label>
          <span className="text-xs text-ink-muted tabular-nums">
            {needDescription.length} / 1000
          </span>
        </div>
        <textarea
          id="need-desc"
          rows={4}
          value={needDescription}
          onChange={(e) => setNeedDescription(e.target.value)}
          aria-invalid={Boolean(fieldErrors.need_description)}
          aria-describedby={
            fieldErrors.need_description ? "need-desc-error" : undefined
          }
          placeholder="e.g. Looking for a reliable plumber to fix a kitchen leak this Saturday."
          className="w-full rounded-xl border border-border-hairline bg-bg-surface p-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
        />
        {fieldErrors.need_description ? (
          <p id="need-desc-error" className="text-sm text-brand-accent-text">
            {fieldErrors.need_description}
          </p>
        ) : null}
      </div>

      <div className="space-y-2.5">
        <label
          htmlFor="need-location"
          className="block text-sm font-semibold text-brand-navy"
        >
          Where are you located? *
        </label>
        <input
          id="need-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-invalid={Boolean(fieldErrors.location)}
          aria-describedby={
            fieldErrors.location ? "need-location-error" : undefined
          }
          placeholder="e.g. Sangotedo, Lekki"
          className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {QUICK_AREAS.map((area) => {
            const active = location.trim().toLowerCase() === area.toLowerCase();
            return (
              <button
                key={area}
                type="button"
                onClick={() => setLocation(area)}
                className={`inline-flex min-h-[40px] items-center rounded-lg border px-3 text-xs font-medium transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                  active
                    ? "border-brand-navy bg-brand-navy text-white"
                    : "border-border-hairline bg-bg-subtle text-ink-primary [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-surface"
                }`}
              >
                {area}
              </button>
            );
          })}
        </div>
        {fieldErrors.location ? (
          <p id="need-location-error" className="text-sm text-brand-accent-text">
            {fieldErrors.location}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="need-budget"
          className="block text-sm font-semibold text-brand-navy"
        >
          Budget or when you need it (optional)
        </label>
        <input
          id="need-budget"
          type="text"
          value={budgetOrUrgency}
          onChange={(e) => setBudgetOrUrgency(e.target.value)}
          aria-invalid={Boolean(fieldErrors.budget_or_urgency)}
          aria-describedby={
            fieldErrors.budget_or_urgency ? "need-budget-error" : undefined
          }
          placeholder="e.g. Needed by Friday, budget around ₦30,000"
          className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
        />
        {fieldErrors.budget_or_urgency ? (
          <p id="need-budget-error" className="text-sm text-brand-accent-text">
            {fieldErrors.budget_or_urgency}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="need-name"
            className="block text-sm font-semibold text-brand-navy"
          >
            Your Name *
          </label>
          <input
            id="need-name"
            type="text"
            autoComplete="name"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.requester_name)}
            aria-describedby={
              fieldErrors.requester_name ? "need-name-error" : undefined
            }
            placeholder="e.g. Mr. Segun Adewale"
            className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
          />
          {fieldErrors.requester_name ? (
            <p id="need-name-error" className="text-sm text-brand-accent-text">
              {fieldErrors.requester_name}
            </p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-1.5">
          <label
            htmlFor="need-whatsapp"
            className="block text-sm font-semibold text-brand-navy"
          >
            Your WhatsApp Number *
          </label>
          <input
            id="need-whatsapp"
            type="tel"
            autoComplete="tel"
            value={requesterWhatsapp}
            onChange={(e) => setRequesterWhatsapp(e.target.value)}
            aria-invalid={Boolean(fieldErrors.requester_whatsapp)}
            aria-describedby={
              fieldErrors.requester_whatsapp ? "need-whatsapp-error" : undefined
            }
            placeholder="e.g. 0803 123 4567"
            className="min-h-[44px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-base text-ink-primary placeholder:text-ink-muted/65 focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none sm:text-sm"
          />
          {fieldErrors.requester_whatsapp ? (
            <p
              id="need-whatsapp-error"
              className="text-sm text-brand-accent-text"
            >
              {fieldErrors.requester_whatsapp}
            </p>
          ) : null}
        </div>
      </div>

      {/* Visibility Radio Group */}
      <div className="space-y-2">
        <span
          id="request-visibility-label"
          className="block text-sm font-semibold text-brand-navy"
        >
          Who can see this request?
        </span>
        <div
          role="radiogroup"
          aria-labelledby="request-visibility-label"
          className="grid gap-2.5 sm:grid-cols-2"
        >
          <label
            className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition-[border-color,background-color] duration-150 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-navy ${
              !keepPrivate
                ? "border-brand-navy bg-brand-primary-soft/65"
                : "border-border-hairline bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle/50"
            }`}
          >
            <input
              type="radio"
              name="request-visibility"
              value="public"
              checked={!keepPrivate}
              onChange={() => setKeepPrivate(false)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand-navy focus:outline-none"
            />
            <span className="min-w-0 space-y-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-brand-navy">
                <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Public on Open Requests</span>
              </span>
              <span className="block text-xs leading-relaxed text-ink-muted">
                Visible for 14 days so vetted businesses can pitch you on
                WhatsApp. Your phone number stays hidden.
              </span>
            </span>
          </label>

          <label
            className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition-[border-color,background-color] duration-150 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-navy ${
              keepPrivate
                ? "border-brand-navy bg-brand-primary-soft/65"
                : "border-border-hairline bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle/50"
            }`}
          >
            <input
              type="radio"
              name="request-visibility"
              value="private"
              checked={keepPrivate}
              onChange={() => setKeepPrivate(true)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-brand-navy focus:outline-none"
            />
            <span className="min-w-0 space-y-1 text-sm">
              <span className="flex items-center gap-1.5 font-semibold text-brand-navy">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Private — Match via Team</span>
              </span>
              <span className="block text-xs leading-relaxed text-ink-muted">
                Only our youth executives see this request and connect you on
                WhatsApp.
              </span>
            </span>
          </label>
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          className="rounded-xl border border-brand-accent/25 bg-brand-accent-soft px-4 py-3 text-sm text-brand-accent-text"
        >
          {formError}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        <span>
          {submitting
            ? "Posting request..."
            : keepPrivate
              ? "Send Private Request"
              : "Post Request"}
        </span>
      </button>
    </form>
  );
}
