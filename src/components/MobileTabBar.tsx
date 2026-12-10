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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-3">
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
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 py-1.5 text-[11px] leading-none transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-primary ${
                isActive
                  ? "font-semibold text-brand-primary"
                  : "font-medium text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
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
