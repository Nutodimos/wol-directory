"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackToDirectoryLink() {
  const router = useRouter();

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (typeof window === "undefined") return;
    if (window.history.length <= 1 || !document.referrer) return;

    try {
      const referrerUrl = new URL(document.referrer);
      if (
        referrerUrl.origin === window.location.origin &&
        referrerUrl.pathname === "/"
      ) {
        e.preventDefault();
        router.back();
      }
    } catch {
      // Ignore malformed referrer and let <Link href="/"> navigate normally.
    }
  }

  return (
    <Link
      href="/"
      onClick={handleClick}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg text-sm font-medium text-ink-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>Back to directory</span>
    </Link>
  );
}
