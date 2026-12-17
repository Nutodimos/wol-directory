"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, MessageCircle, Share2 } from "lucide-react";

interface ShareProfileButtonProps {
  fullName: string;
  headline: string;
  slug?: string;
}

function legacyCopyToClipboard(text: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

export function ShareProfileButton({
  fullName,
  headline,
  slug,
}: ShareProfileButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function getProfileUrl(): string {
    if (typeof window === "undefined") return "";
    if (slug) {
      return `${window.location.origin}/member/${encodeURIComponent(slug)}`;
    }
    return window.location.href;
  }

  function showStatus(next: "copied" | "failed") {
    setStatus(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setStatus("idle"), 2000);
  }

  async function handleShare() {
    const url = getProfileUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${fullName} — ${headline}`,
          text: `Check out ${fullName} (${headline}) on KingdomLink.`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        // Native share unavailable or failed; fall back to copy.
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showStatus("copied");
        return;
      }
    } catch {
      // Fall through to legacy textarea copy.
    }

    if (legacyCopyToClipboard(url)) {
      showStatus("copied");
    } else {
      showStatus("failed");
    }
  }

  function handleReferOnWhatsApp() {
    const url = getProfileUrl();
    const message = `Hi! Check out ${fullName} (${headline}) on KingdomLink: ${url}`;
    const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappShareUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={handleReferOnWhatsApp}
        aria-label={`Refer ${fullName} on WhatsApp`}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-2.5 text-sm font-medium text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-whatsapp/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-lime-soft/50 active:scale-[0.97] sm:px-3.5"
      >
        <MessageCircle
          className="h-4 w-4 shrink-0 text-whatsapp"
          aria-hidden="true"
        />
        <span className="sm:hidden">Refer</span>
        <span className="hidden sm:inline">Refer on WhatsApp</span>
      </button>

      <button
        type="button"
        onClick={handleShare}
        aria-live="polite"
        aria-label={
          status === "copied"
            ? "Link copied"
            : status === "failed"
              ? "Copy failed"
              : `Share ${fullName}'s profile`
        }
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-2.5 text-sm font-medium text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] min-[430px]:px-3.5"
      >
        {status === "copied" ? (
          <>
            <Check
              className="h-4 w-4 shrink-0 text-brand-signal"
              aria-hidden="true"
            />
            <span className="text-brand-lime-text">Link copied</span>
          </>
        ) : status === "failed" ? (
          <>
            <AlertCircle
              className="h-4 w-4 shrink-0 text-brand-accent-text"
              aria-hidden="true"
            />
            <span className="text-brand-accent-text">Copy failed</span>
          </>
        ) : (
          <>
            <Share2
              className="h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <span className="hidden min-[430px]:inline">Share</span>
          </>
        )}
      </button>
    </div>
  );
}
