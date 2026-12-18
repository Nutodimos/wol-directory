import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { OrvilynCredit } from "@/components/OrvilynCredit";

const QUICK_LINKS = [
  { label: "Explore Directory", href: "/" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Get Listed", href: "/join" },
  { label: "Post a Need", href: "/request?new=1" },
  { label: "Admin", href: "/admin" },
];

const CATEGORY_LINKS = [
  { label: "Professional Services", href: "/?group=professional" },
  { label: "Home & Repairs", href: "/?group=home" },
  { label: "Fashion & Beauty", href: "/?group=fashion" },
  { label: "Events & Media", href: "/?group=events" },
];

export function Footer() {
  return (
    <footer className="relative z-10 overflow-x-clip bg-[#081C36] text-white">
      <div className="mx-auto hidden max-w-6xl px-6 py-12 md:block">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Column 1: Brand & Motto */}
          <div className="min-w-0 space-y-4 md:col-span-4">
            <Link
              href="/"
              className="inline-flex rounded-xl transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light"
            >
              <BrandLogo inverted />
            </Link>
            <p className="max-w-xs text-sm not-italic leading-relaxed text-slate-300">
              Connecting the kingdom community. Empowering purpose.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div className="min-w-0 space-y-3 md:col-span-2">
            <h2 className="text-sm font-semibold text-white">Quick Links</h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="whitespace-nowrap rounded-sm transition-colors duration-150 ease-[var(--ease-out)] hover:text-brand-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Categories */}
          <div className="min-w-0 space-y-3 md:col-span-3">
            <h2 className="text-sm font-semibold text-white">Categories</h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="whitespace-nowrap rounded-sm transition-colors duration-150 ease-[var(--ease-out)] hover:text-brand-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/#categories"
                  className="inline-flex items-center rounded-sm text-brand-gold-light underline decoration-brand-gold-light/50 underline-offset-4 transition-colors duration-150 ease-[var(--ease-out)] hover:text-white hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light"
                >
                  More Categories →
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Stay Connected */}
          <div className="min-w-0 space-y-4 md:col-span-3">
            <h2 className="text-sm font-semibold text-white">Stay Connected</h2>
            <div className="flex items-center gap-2.5">
              {/* Facebook (dormant) */}
              <span
                aria-disabled="true"
                aria-label="Facebook (coming soon)"
                title="Official link coming soon"
                className="flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300/75"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M13.5 21v-7.2h2.4l.4-2.8h-2.8V9.2c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8V11H8v2.8h2.5V21h3Z" />
                </svg>
              </span>

              {/* WhatsApp (dormant) */}
              <span
                aria-disabled="true"
                aria-label="WhatsApp (coming soon)"
                title="Official link coming soon"
                className="flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300/75"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                  <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
                </svg>
              </span>

              {/* YouTube (dormant) */}
              <span
                aria-disabled="true"
                aria-label="YouTube (coming soon)"
                title="Official link coming soon"
                className="flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300/75"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8ZM10 15.2V8.8L15.6 12 10 15.2Z" />
                </svg>
              </span>

              {/* LinkedIn (dormant) */}
              <span
                aria-disabled="true"
                aria-label="LinkedIn (coming soon)"
                title="Official link coming soon"
                className="flex h-9 w-9 cursor-default items-center justify-center rounded-full border border-white/10 bg-white/10 text-slate-300/75"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M6.9 8.5a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8ZM5.3 19.5V10h3.2v9.5H5.3Zm5.2 0V10h3v1.3h.1c.4-.8 1.5-1.6 3-1.6 3.2 0 3.8 2.1 3.8 4.9v4.9h-3.2v-4.3c0-1 0-2.4-1.5-2.4s-1.7 1.1-1.7 2.3v4.4h-3.5Z" />
                </svg>
              </span>
            </div>

            <div
              className="h-px w-12 bg-brand-gold-light/40"
              aria-hidden="true"
            />
            <p className="text-xs not-italic text-brand-gold-light">
              Together, we thrive.
            </p>
          </div>
        </div>

        {/* Bottom Legal & Attribution Bar */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
          <span>© 2026 KingdomLink. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-3">
            <span>Built for our church community</span>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <OrvilynCredit inverted />
          </div>
        </div>
      </div>

      {/* Mobile-only compact footer bar */}
      <div className="border-t border-white/10 px-4 pt-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-300">
          <span>© 2026 KingdomLink</span>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Link
              href="/admin"
              className="rounded-sm font-medium text-slate-200 transition-colors duration-150 ease-[var(--ease-out)] hover:text-brand-gold-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light"
            >
              Admin
            </Link>
            <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />
            <OrvilynCredit inverted />
          </div>
        </div>
      </div>
    </footer>
  );
}
