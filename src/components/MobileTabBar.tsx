"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, MessageSquarePlus, PlusCircle } from "lucide-react";

const TABS = [
  { href: "/", label: "Explore", icon: Compass },
  { href: "/join", label: "Get Listed", icon: PlusCircle },
  { href: "/request", label: "Request", icon: MessageSquarePlus },
] as const;

interface MobileTabBarProps {
  openRequestsCount?: number;
}

export function MobileTabBar({ openRequestsCount = 0 }: MobileTabBarProps) {
  const pathname = usePathname();

  if (pathname?.startsWith("/member/") || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="pointer-events-auto grid w-full max-w-[340px] grid-cols-3 gap-1 rounded-full border border-border-hairline bg-bg-surface p-1.5 shadow-[0_8px_28px_-8px_rgba(11,36,68,0.18)]">
        {TABS.map((tab) => {
          const isActive =
            tab.href === "/"
              ? pathname === "/"
              : pathname === tab.href || pathname?.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          const showRequestBadge =
            tab.href === "/request" && openRequestsCount > 0;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              aria-label={
                showRequestBadge
                  ? `${tab.label} (${openRequestsCount} open)`
                  : undefined
              }
              className={`relative flex min-h-[50px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] leading-none transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy ${
                isActive
                  ? "bg-brand-primary-soft font-semibold text-brand-navy"
                  : "bg-transparent font-medium text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  aria-hidden="true"
                  className="h-[19px] w-[19px] shrink-0"
                  strokeWidth={isActive ? 2.25 : 1.75}
                />
                {showRequestBadge ? (
                  <span className="absolute -top-1.5 -right-3.5 inline-flex min-w-[16px] items-center justify-center rounded-full border border-brand-gold-border bg-brand-gold-soft px-1 py-0.5 text-[10px] font-bold leading-none text-brand-navy tabular-nums">
                    {openRequestsCount > 99 ? "99+" : openRequestsCount}
                  </span>
                ) : null}
              </span>
              <span className="max-w-full truncate">{tab.label}</span>
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-1 w-1 rounded-full bg-brand-gold"
                />
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
