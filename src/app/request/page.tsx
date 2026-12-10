import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getApprovedProfiles,
  getPublicServiceRequests,
} from "@/lib/data/directory";
import { RequestsHub } from "@/components/request/RequestsHub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Service Requests",
  description:
    "Post what you need or pitch for open requests from RCCG Well of Life members directly on WhatsApp.",
  openGraph: {
    title: "Service Requests | Well of Life Business Directory",
    description:
      "Post what you need or pitch for open requests from RCCG Well of Life members directly on WhatsApp.",
    type: "website",
    url: "/request",
  },
  twitter: {
    card: "summary_large_image",
    title: "Service Requests | Well of Life Business Directory",
    description:
      "Post what you need or pitch for open requests from RCCG Well of Life members directly on WhatsApp.",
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
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/"
        className="mb-4 hidden min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-transform duration-150 ease-out hover:text-slate-900 active:scale-[0.97] md:inline-flex"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Explore</span>
      </Link>

      <div className="mb-6 space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Service Requests
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          Post what you need or pitch for an open request with your listed Well
          of Life business.
        </p>
      </div>

      <RequestsHub
        requests={requests}
        approvedBusinesses={approvedBusinesses}
        initialTab={initialTab}
      />
    </div>
  );
}
