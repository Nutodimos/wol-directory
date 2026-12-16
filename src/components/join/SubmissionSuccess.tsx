"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  KeyRound,
  MessageCircle,
} from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/phone";
import {
  downloadTradespersonCv,
  type TradespersonCvData,
} from "@/lib/pdf/generateTradespersonCv";

interface SubmissionSuccessProps {
  fullName: string;
  hasUploadedCv: boolean;
  editToken?: string | null;
  phoneWhatsapp?: string;
  cvData?: TradespersonCvData;
}

export function SubmissionSuccess({
  fullName,
  hasUploadedCv,
  editToken,
  phoneWhatsapp,
  cvData,
}: SubmissionSuccessProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const editUrl = editToken
    ? origin
      ? `${origin}/edit/${editToken}`
      : `/edit/${editToken}`
    : "";

  async function handleCopyEditLink() {
    if (!editUrl) return;
    try {
      await navigator.clipboard.writeText(editUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable or denied
    }
  }

  async function handleDownloadCv() {
    if (!cvData) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadTradespersonCv(cvData);
      setDownloaded(true);
    } catch {
      setDownloadError("Could not generate your PDF CV. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="liquid-glass-card rounded-2xl p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Listing submitted for review
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
          Thank you, {fullName}. The KingdomLink team will review your details
          and publish your listing to the directory shortly.
        </p>

        {editToken ? (
          <div className="mt-6 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#15803D] shadow-xs">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Save your private edit link
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Keep this private link to update your details, add photos, or
                  pause your listing anytime, no login needed.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href={buildWhatsAppUrl(
                  phoneWhatsapp ?? "",
                  `My private KingdomLink edit link (keep this private):\n${editUrl}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Save to My WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEditLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
              >
                {copied ? (
                  <Check
                    className="h-4 w-4 shrink-0 text-[#15803D]"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy
                    className="h-4 w-4 shrink-0 text-slate-500"
                    aria-hidden="true"
                  />
                )}
                <span>{copied ? "Link copied" : "Copy Edit Link"}</span>
              </button>
            </div>
          </div>
        ) : null}

        {!hasUploadedCv && cvData ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-brand-primary shadow-xs">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-slate-900">
                  Your 1-page PDF profile is ready
                </h3>
                <p className="text-sm text-slate-600">
                  Save a clean 1-page PDF copy to your device for job
                  applications or sharing on WhatsApp.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadCv}
              disabled={downloading}
              className="liquid-cta-sheen mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>
                {downloading
                  ? "Generating PDF..."
                  : downloaded
                    ? "Download PDF Profile Again"
                    : "Download PDF Profile"}
              </span>
            </button>

            {downloaded ? (
              <p className="mt-2 text-sm font-medium text-emerald-700">
                PDF CV downloaded to your device.
              </p>
            ) : null}
            {downloadError ? (
              <p className="mt-2 text-sm text-red-600">{downloadError}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-6 pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
          >
            Back to Explore
          </Link>
        </div>
      </div>
    </div>
  );
}
