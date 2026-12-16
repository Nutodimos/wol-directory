import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { OrvilynCredit } from "@/components/OrvilynCredit";
import { SITE_TAGLINE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="relative z-10 hidden border-t border-border-hairline/80 bg-white/75 backdrop-blur-md md:block">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md space-y-2.5">
            <BrandLogo />
            <p className="text-sm text-ink-muted">{SITE_TAGLINE}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-ink-muted">
            <Link
              href="/"
              className="transition-colors duration-150 ease-[var(--ease-out)] hover:text-ink-primary"
            >
              Explore
            </Link>
            <Link
              href="/join"
              className="transition-colors duration-150 ease-[var(--ease-out)] hover:text-ink-primary"
            >
              Get Listed
            </Link>
            <Link
              href="/request"
              className="transition-colors duration-150 ease-[var(--ease-out)] hover:text-ink-primary"
            >
              Request a Service
            </Link>
            <Link
              href="/admin"
              className="text-ink-muted/75 transition-colors duration-150 ease-[var(--ease-out)] hover:text-ink-primary"
            >
              Admin
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-border-hairline/60 pt-6 text-xs leading-relaxed text-ink-muted md:flex-row md:items-end">
          <p className="max-w-3xl">
            Community Note: Business and talent listings are shared by
            KingdomLink community members and reviewed by our team before they
            appear here. All bookings, pricing, and conversations happen
            directly between members via WhatsApp or phone.
          </p>
          <div className="shrink-0">
            <OrvilynCredit />
          </div>
        </div>
      </div>
    </footer>
  );
}
