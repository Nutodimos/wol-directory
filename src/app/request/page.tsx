import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Briefcase, ClipboardList } from "lucide-react";
import {
  getApprovedProfiles,
  getPublicServiceRequests,
} from "@/lib/data/directory";
import { RequestsHub } from "@/components/request/RequestsHub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Service Requests",
  description:
    "Post what you need or pitch for open requests from KingdomLink members directly on WhatsApp.",
  openGraph: {
    title: "Service Requests | KingdomLink",
    description:
      "Post what you need or pitch for open requests from KingdomLink members directly on WhatsApp.",
    type: "website",
    url: "/request",
  },
  twitter: {
    card: "summary_large_image",
    title: "Service Requests | KingdomLink",
    description:
      "Post what you need or pitch for open requests from KingdomLink members directly on WhatsApp.",
  },
};

interface RequestPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function RequestPage({ searchParams }: RequestPageProps) {
  const { new: newParam } = await searchParams;
  const [requests, profiles] = await Promise.all([
    getPublicServiceRequests(),
    getApprovedProfiles(),
  ]);

  const approvedBusinesses = profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name,
    headline: p.headline,
    category: p.category,
    is_verified: p.is_verified,
  }));

  const initialTab =
    newParam === "1" || requests.length === 0 ? "post" : "open";

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 hidden min-h-[44px] items-center gap-1.5 rounded-lg text-sm font-medium text-ink-muted transition-[transform,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97] md:inline-flex"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Explore</span>
      </Link>

      {/* Signature Royal Navy Editorial Header Banner */}
      <section className="relative mb-6 overflow-hidden rounded-2xl border border-brand-gold/20 bg-gradient-to-r from-[#0B2444] via-[#103059] to-[#081C36] p-6 text-white shadow-[var(--surface-shadow)] sm:p-8">
        <svg
          aria-hidden="true"
          viewBox="0 0 480 480"
          fill="none"
          className="pointer-events-none absolute -right-20 -bottom-24 h-[260px] w-[260px] text-brand-gold-light opacity-25 sm:-right-10 sm:-bottom-24 sm:h-[320px] sm:w-[320px]"
        >
          <circle
            cx="240"
            cy="240"
            r="228"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <circle
            cx="240"
            cy="240"
            r="172"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="6 6"
          />
          <circle
            cx="240"
            cy="240"
            r="116"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </svg>

        <div className="relative z-[1]">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Service Requests
          </h1>
          <p className="mt-2 max-w-xl text-pretty text-sm leading-relaxed text-white/80 sm:text-base">
            Post what you need or pitch for an open request with your listed
            KingdomLink business.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white tabular-nums">
              <ClipboardList
                className="h-3.5 w-3.5 text-brand-gold-light"
                aria-hidden="true"
              />
              <span>
                {requests.length} open right now
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/30 bg-brand-gold/15 px-3 py-1 text-xs font-semibold text-brand-gold-light tabular-nums">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {approvedBusinesses.length}{" "}
                {approvedBusinesses.length === 1 ? "business" : "businesses"}{" "}
                ready to pitch
              </span>
            </span>
          </div>
        </div>
      </section>

      <RequestsHub
        requests={requests}
        approvedBusinesses={approvedBusinesses}
        initialTab={initialTab}
      />
    </div>
  );
}
