"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MessageSquarePlus, PlusCircle } from "lucide-react";

const TABS = [
  { href: "/", label: "Explore", icon: Compass },
  { href: "/join", label: "Get Listed", icon: PlusCircle },
  { href: "/request", label: "Request", icon: MessageSquarePlus },
] as const;

export function MobileTabBar() {
  const pathname = usePathname();

  if (pathname?.startsWith("/member/") || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="pointer-events-auto liquid-glass-chrome grid w-full max-w-[340px] grid-cols-3 gap-1 rounded-full p-1.5">
        {TABS.map((tab) => {
          const isActive =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] leading-none transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-primary ${
                isActive
                  ? "bg-brand-primary-soft/90 font-semibold text-brand-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.92),0_1px_2px_rgba(6,78,41,0.10)]"
                  : "bg-transparent font-medium text-ink-muted shadow-none hover:text-ink-primary"
              }`}
            >
              <Icon
                aria-hidden="true"
                className="h-[19px] w-[19px] shrink-0"
                strokeWidth={isActive ? 2.25 : 1.75}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
