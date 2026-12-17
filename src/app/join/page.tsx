import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JoinFlow } from "@/components/join/JoinFlow";
import { BUSINESS_CATEGORIES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Get Listed",
  description:
    "List your business, trade, or career profile in 2 minutes and get hired by KingdomLink community members on WhatsApp.",
  openGraph: {
    title: "Get Listed | KingdomLink",
    description:
      "List your business, trade, or career profile in 2 minutes and get hired by KingdomLink community members on WhatsApp.",
    type: "website",
    url: "/join",
  },
  twitter: {
    card: "summary_large_image",
    title: "Get Listed | KingdomLink",
    description:
      "List your business, trade, or career profile in 2 minutes and get hired by KingdomLink community members on WhatsApp.",
  },
};

interface JoinPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function JoinPage({ searchParams }: JoinPageProps) {
  const { category } = await searchParams;
  const normalizedCategory =
    typeof category === "string" ? category.trim().toLowerCase() : "";
  const matchedCategory = normalizedCategory
    ? BUSINESS_CATEGORIES.find(
        (item) => item.toLowerCase() === normalizedCategory,
      )
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/"
        className="mb-4 hidden min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-ink-muted transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy md:inline-flex [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Explore</span>
      </Link>

      <JoinFlow initialCategory={matchedCategory} />
    </div>
  );
}
