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
      <SubmissionSuccess
        fullName={submitted.fullName}
        hasUploadedCv={submitted.hasUploadedCv}
        editToken={submitted.editToken}
        phoneWhatsapp={submitted.phoneWhatsapp}
        cvData={submitted.cvData}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Get hired across the KingdomLink community
        </h1>
        <p className="text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
          List your business, trade, or career profile in 2 minutes. Members reach you straight on WhatsApp.
        </p>
      </div>

      <UnifiedOnboardingForm
        initialCategory={initialCategory}
        onSuccess={(result) => setSubmitted(result)}
      />
    </div>
  );
}
