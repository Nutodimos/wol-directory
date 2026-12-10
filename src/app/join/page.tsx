import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JoinFlow } from "@/components/join/JoinFlow";

export const metadata: Metadata = {
  title: "Get Listed",
  description:
    "List your business, trade, or career profile in 2 minutes and get hired by RCCG Well of Life members on WhatsApp.",
  openGraph: {
    title: "Get Listed | Well of Life Business Directory",
    description:
      "List your business, trade, or career profile in 2 minutes and get hired by RCCG Well of Life members on WhatsApp.",
    type: "website",
    url: "/join",
  },
  twitter: {
    card: "summary_large_image",
    title: "Get Listed | Well of Life Business Directory",
    description:
      "List your business, trade, or career profile in 2 minutes and get hired by RCCG Well of Life members on WhatsApp.",
  },
};

export default function JoinPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 hidden min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 md:inline-flex"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Explore</span>
      </Link>

      <JoinFlow />
    </div>
  );
}
