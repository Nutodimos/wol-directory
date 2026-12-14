"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { serviceRequestSchema } from "@/lib/validation/serviceRequest";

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
      <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          {submittedState.isPublic ? "Request is now live" : "Private request sent"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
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
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              View on Open Requests
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97]"
            >
              Back to Explore
            </Link>
          )}
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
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
      className="space-y-6 rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8"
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
            className="block text-sm font-semibold text-slate-900"
          >
            What do you need? *
          </label>
          <span className="text-xs text-slate-500 tabular-nums">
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
          className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
        />
        {fieldErrors.need_description ? (
          <p id="need-desc-error" className="text-sm text-red-600">
            {fieldErrors.need_description}
          </p>
        ) : null}
      </div>

      <div className="space-y-2.5">
        <label
          htmlFor="need-location"
          className="block text-sm font-semibold text-slate-900"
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
          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
        />
        <div className="flex flex-wrap gap-2">
          {QUICK_AREAS.map((area) => {
            const active = location.trim().toLowerCase() === area.toLowerCase();
            return (
              <button
                key={area}
                type="button"
                onClick={() => setLocation(area)}
                className={`inline-flex min-h-[40px] items-center rounded-lg border px-3 text-xs font-medium transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
                  active
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {area}
              </button>
            );
          })}
        </div>
        {fieldErrors.location ? (
          <p id="need-location-error" className="text-sm text-red-600">
            {fieldErrors.location}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="need-budget"
          className="block text-sm font-semibold text-slate-900"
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
          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
        />
        {fieldErrors.budget_or_urgency ? (
          <p id="need-budget-error" className="text-sm text-red-600">
            {fieldErrors.budget_or_urgency}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="need-name"
            className="block text-sm font-semibold text-slate-900"
          >
            Your Name *
          </label>
          <input
            id="need-name"
            type="text"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.requester_name)}
            aria-describedby={
              fieldErrors.requester_name ? "need-name-error" : undefined
            }
            placeholder="e.g. Mr. Segun Adewale"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
          />
          {fieldErrors.requester_name ? (
            <p id="need-name-error" className="text-sm text-red-600">
              {fieldErrors.requester_name}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="need-whatsapp"
            className="block text-sm font-semibold text-slate-900"
          >
            Your WhatsApp Number *
          </label>
          <input
            id="need-whatsapp"
            type="tel"
            value={requesterWhatsapp}
            onChange={(e) => setRequesterWhatsapp(e.target.value)}
            aria-invalid={Boolean(fieldErrors.requester_whatsapp)}
            aria-describedby={
              fieldErrors.requester_whatsapp ? "need-whatsapp-error" : undefined
            }
            placeholder="e.g. 0803 123 4567"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:border-brand-primary focus-visible:ring-3 focus-visible:ring-brand-primary/15 focus-visible:outline-none sm:text-sm"
          />
          {fieldErrors.requester_whatsapp ? (
            <p id="need-whatsapp-error" className="text-sm text-red-600">
              {fieldErrors.requester_whatsapp}
            </p>
          ) : null}
        </div>
      </div>

      {/* Visibility Toggle */}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <input
          type="checkbox"
          checked={keepPrivate}
          onChange={(e) => setKeepPrivate(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 accent-brand-primary"
        />
        <span className="space-y-1 text-sm">
          <span className="flex items-center gap-1.5 font-semibold text-slate-900">
            <Lock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>Keep this request private (match me through the KingdomLink team)</span>
          </span>
          <span className="block text-xs leading-relaxed text-slate-600">
            {keepPrivate
              ? "Your request will only be visible to the KingdomLink team, who will connect you on WhatsApp."
              : "By default, your request appears on Open Requests for 14 days so listed businesses can pitch you on WhatsApp. Your phone number is never printed on the board."}
          </span>
        </span>
      </label>

      {formError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {formError}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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
