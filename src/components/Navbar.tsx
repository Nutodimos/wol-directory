"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { AboutSheetButton } from "@/components/AboutSheetButton";

const NAV_LINKS = [
  { href: "/", label: "Explore" },
  { href: "/request", label: "Request a Service" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 pt-[env(safe-area-inset-top)] md:px-6 md:pt-3">
      <div className="liquid-glass-chrome rounded-none border-x-0 border-t-0 md:mx-auto md:max-w-6xl md:rounded-2xl md:border">
        <div className="flex h-14 items-center justify-between px-4 sm:px-5 md:h-[68px]">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
          >
            <BrandLogo compact />
          </Link>

          {/* Mobile about & disclaimer sheet trigger */}
          <AboutSheetButton />

          {/* Desktop navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1.5 md:flex"
          >
            {NAV_LINKS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex min-h-[44px] items-center rounded-xl px-3.5 text-sm font-medium transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                    isActive
                      ? "bg-brand-primary-soft/85 text-brand-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                      : "text-ink-muted hover:bg-white/70 hover:text-ink-primary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/join"
              className="liquid-cta-sheen ml-2 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] hover:bg-brand-primary-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            >
              Get Listed
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
