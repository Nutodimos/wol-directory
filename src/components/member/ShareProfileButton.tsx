"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

interface ShareProfileButtonProps {
  fullName: string;
  headline: string;
}

export function ShareProfileButton({
  fullName,
  headline,
}: ShareProfileButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${fullName} — ${headline}`,
          text: `Check out ${fullName} (${headline}) on the RCCG Well of Life Youth Church directory.`,
          url,
        });
        return;
      } catch {
        // User cancelled native share or share failed; fall back to copy.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-live="polite"
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span className="text-emerald-700">Link copied</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
