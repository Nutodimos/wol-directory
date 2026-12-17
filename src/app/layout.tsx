import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { SITE_NAME } from "@/lib/constants";
import {
  getApprovedProfiles,
  getPublicServiceRequests,
} from "@/lib/data/directory";
import type {
  PaletteProfileItem,
  PaletteRequestItem,
} from "@/components/QuickSearchPalette";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B2444",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Connecting the kingdom community. Empowering purpose. Find trusted businesses, trades, and talent and connect directly on WhatsApp.",
  icons: {
    icon: [{ url: "/brand/wol-official-mark.png", type: "image/png" }],
    shortcut: "/brand/wol-official-mark.png",
    apple: [{ url: "/brand/wol-official-mark.png", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KingdomLink",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description:
      "Connecting the kingdom community. Empowering purpose. Find trusted businesses, trades, and talent and connect directly on WhatsApp.",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description:
      "Connecting the kingdom community. Empowering purpose. Find trusted businesses, trades, and talent and connect directly on WhatsApp.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profiles, openRequests] = await Promise.all([
    getApprovedProfiles(),
    getPublicServiceRequests(),
  ]);

  const paletteProfiles: PaletteProfileItem[] = profiles.map((p) => ({
    id: p.id,
    slug: p.slug,
    full_name: p.full_name,
    headline: p.headline,
    category: p.category,
    service_areas: p.service_areas,
    avatar_url: p.avatar_url,
    is_verified: p.is_verified,
  }));

  const paletteRequests: PaletteRequestItem[] = openRequests.map((r) => ({
    id: r.id,
    need_description: r.need_description,
    location: r.location,
    budget_or_urgency: r.budget_or_urgency,
  }));

  const openRequestsCount = openRequests.length;

  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="relative flex min-h-dvh flex-col bg-bg-page text-ink-primary selection:bg-brand-gold/25 selection:text-brand-navy">
        <Navbar
          openRequestsCount={openRequestsCount}
          paletteProfiles={paletteProfiles}
          paletteRequests={paletteRequests}
        />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileTabBar openRequestsCount={openRequestsCount} />
      </body>
    </html>
  );
}
