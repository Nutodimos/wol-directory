"use client";

import { useState } from "react";
import {
  UnifiedOnboardingForm,
  type UnifiedOnboardingResult,
} from "@/components/join/UnifiedOnboardingForm";
import { SubmissionSuccess } from "@/components/join/SubmissionSuccess";

interface JoinFlowProps {
  initialCategory?: string;
}

export function JoinFlow({ initialCategory }: JoinFlowProps) {
  const [submitted, setSubmitted] = useState<UnifiedOnboardingResult | null>(
    null,
  );

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl">
        <SubmissionSuccess
          fullName={submitted.fullName}
          hasUploadedCv={submitted.hasUploadedCv}
          editToken={submitted.editToken}
          phoneWhatsapp={submitted.phoneWhatsapp}
          cvData={submitted.cvData}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-2xl border border-brand-navy-mid bg-brand-navy px-6 py-6 text-white shadow-[var(--surface-shadow)] sm:px-8 sm:py-7">
        <div
          aria-hidden="true"
          className="mb-4 h-1 w-12 rounded-full bg-brand-gold"
        />
        <h1 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Get listed on KingdomLink
        </h1>
        <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-white/80 sm:text-base">
          Create your business, trade, or career listing in 2 minutes. Members
          contact you straight on WhatsApp.
        </p>
      </header>

      <UnifiedOnboardingForm
        initialCategory={initialCategory}
        onSuccess={(result) => setSubmitted(result)}
      />
    </div>
  );
}
