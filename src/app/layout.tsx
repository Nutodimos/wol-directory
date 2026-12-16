import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { SITE_NAME } from "@/lib/constants";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F6F9F7",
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
    icon: [{ url: "/brand/kingdomlink-mark.svg", type: "image/svg+xml" }],
    shortcut: "/brand/kingdomlink-mark.svg",
    apple: [{ url: "/brand/kingdomlink-mark.svg", type: "image/svg+xml" }],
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="relative flex min-h-dvh flex-col bg-bg-page text-ink-primary selection:bg-brand-primary/15 selection:text-brand-primary">
        <div className="liquid-backdrop" aria-hidden="true" />
        <Navbar />
        <main className="flex-1 pb-28 md:pb-0">{children}</main>
        <Footer />
        <MobileTabBar />
      </body>
    </html>
  );
}
