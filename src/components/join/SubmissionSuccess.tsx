"use client";

import { useEffect, useRef, useState } from "react";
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
  const [copyFailed, setCopyFailed] = useState(false);
  const editInputRef = useRef<HTMLInputElement | null>(null);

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
    setCopyFailed(false);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(editUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
      editInputRef.current?.focus();
      editInputRef.current?.select();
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
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-lime-soft text-brand-lime-text">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-brand-navy">
          Listing submitted for review
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
          Thank you, {fullName}. The KingdomLink team will review your details
          and publish your listing to the directory shortly.
        </p>

        {editToken ? (
          <div className="mt-6 rounded-xl border border-border-hairline bg-bg-subtle/70 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-hairline/70 bg-bg-surface text-brand-navy shadow-xs">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-semibold text-brand-navy">
                  Save your private edit link
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  Keep this private link to update your details, add photos, or
                  pause your listing anytime, no login needed.
                </p>
              </div>
            </div>

            <div className="mt-4">
              <input
                ref={editInputRef}
                type="text"
                readOnly
                value={editUrl}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                aria-label="Private edit link"
                className="min-h-[42px] w-full rounded-xl border border-border-hairline bg-bg-surface px-3.5 font-mono text-xs text-brand-navy select-all focus-visible:border-brand-navy focus-visible:ring-3 focus-visible:ring-brand-navy/15 focus-visible:outline-none"
              />
              {copyFailed ? (
                <p
                  role="status"
                  className="mt-1.5 text-xs font-medium text-ink-muted"
                >
                  Select and copy the link above
                </p>
              ) : null}
            </div>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href={buildWhatsAppUrl(
                  phoneWhatsapp ?? "",
                  `My private KingdomLink edit link (keep this private):\n${editUrl}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-cta-sheen inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Save to My WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEditLink}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-4 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
              >
                {copied ? (
                  <Check
                    className="h-4 w-4 shrink-0 text-brand-lime-text"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                )}
                <span>{copied ? "Link copied" : "Copy Edit Link"}</span>
              </button>
            </div>
          </div>
        ) : null}

        {!hasUploadedCv && cvData ? (
          <div className="mt-6 rounded-xl border border-border-hairline bg-bg-subtle/60 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-hairline/70 bg-bg-surface text-brand-navy shadow-xs">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-semibold text-brand-navy">
                  Your 1-page PDF profile is ready
                </h3>
                <p className="text-sm text-ink-muted">
                  Save a clean 1-page PDF copy to your device for job
                  applications or sharing on WhatsApp.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadCv}
              disabled={downloading}
              className="liquid-cta-sheen mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-navy px-5 text-base font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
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
              <p className="mt-2 text-sm font-medium text-brand-lime-text">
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
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
          >
            Back to Explore
          </Link>
        </div>
      </div>
    </div>
  );
}
