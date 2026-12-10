"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import {
  downloadTradespersonCv,
  type TradespersonCvData,
} from "@/lib/pdf/generateTradespersonCv";

interface GeneratedCvButtonProps {
  cvData: TradespersonCvData;
}

export function GeneratedCvButton({ cvData }: GeneratedCvButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      await downloadTradespersonCv(cvData);
    } catch {
      setError("Could not generate PDF CV. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {downloading ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <Download aria-hidden="true" className="h-4 w-4 text-brand-primary" />
        )}
        <span>
          {downloading ? "Generating PDF..." : "Download PDF Profile"}
        </span>
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
