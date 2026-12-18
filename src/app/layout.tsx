import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { SITE_NAME } from "@/lib/constants";
import { getPublicServiceRequests } from "@/lib/data/directory";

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
  const openRequests = await getPublicServiceRequests();
  const openRequestsCount = openRequests.length;

  return (
    <html lang="en" className={plusJakartaSans.variable}>
      <body className="relative flex min-h-dvh min-w-0 flex-col overflow-x-clip bg-bg-page text-ink-primary selection:bg-brand-gold/25 selection:text-brand-navy">
        <Navbar openRequestsCount={openRequestsCount} />
        <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
        <Footer />
        <MobileTabBar openRequestsCount={openRequestsCount} />
      </body>
    </html>
  );
}
