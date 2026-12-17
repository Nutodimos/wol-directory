"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Calendar,
  ChevronDown,
  GraduationCap,
  Home,
  Laptop,
  MessageCircle,
  PlusCircle,
  Scissors,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AboutSheetButton } from "@/components/AboutSheetButton";
import {
  QuickSearchPalette,
  type PaletteProfileItem,
  type PaletteRequestItem,
} from "@/components/QuickSearchPalette";

interface NavbarProps {
  openRequestsCount?: number;
  paletteProfiles?: PaletteProfileItem[];
  paletteRequests?: PaletteRequestItem[];
}

type OpenMenu = "explore" | "members" | null;

const EXPLORE_GROUPS = [
  {
    id: "professional",
    label: "Professional Services",
    hint: "Finance, legal, consulting",
    icon: Briefcase,
  },
  {
    id: "home",
    label: "Home & Repairs",
    hint: "Solar, plumbing, auto & trades",
    icon: Home,
  },
  {
    id: "fashion",
    label: "Fashion & Beauty",
    hint: "Tailoring, hair & styling",
    icon: Scissors,
  },
  {
    id: "events",
    label: "Events & Media",
    hint: "Catering, photo & branding",
    icon: Calendar,
  },
  {
    id: "technology",
    label: "Technology",
    hint: "Software, web & IT support",
    icon: Laptop,
  },
  {
    id: "education",
    label: "Education & Training",
    hint: "Tutoring, coaching & classes",
    icon: GraduationCap,
  },
] as const;

const MEMBER_ACTIONS = [
  {
    href: "/join",
    label: "List your business or skill",
    description: "Create your directory profile",
    icon: PlusCircle,
  },
  {
    href: "/request",
    label: "Pitch open requests",
    description: "Respond to live community needs",
    icon: MessageCircle,
  },
  {
    href: "/#how-it-works",
    label: "How verification works",
    description: "Reviewed before publishing & vouched",
    icon: ShieldCheck,
  },
] as const;

export function Navbar({
  openRequestsCount = 0,
  paletteProfiles = [],
  paletteRequests = [],
}: NavbarProps) {
  const pathname = usePathname();

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);

  const isHome = pathname === "/";
  const isRequestsPage =
    pathname === "/request" || pathname?.startsWith("/request/");
  const isJoinPage = pathname === "/join" || pathname?.startsWith("/join/");

  // Close menus and palette on route change
  useEffect(() => {
    setOpenMenu(null);
    setPaletteOpen(false);
  }, [pathname]);

  // Global Cmd/Ctrl + K shortcut to toggle QuickSearchPalette
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenMenu(null);
        setPaletteOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Close dropdown menus on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;

    function handlePointerDown(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  return (
    <>
      {/* Top thin Deep Royal Navy Announcement Strip */}
      <div className="bg-brand-navy-deep pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium">
          <Users
            className="size-3.5 shrink-0 text-brand-gold-light"
            aria-hidden="true"
          />
          <span>A community built on connection and opportunity</span>
        </div>
      </div>

      {/* Sticky White Header */}
      <header
        ref={headerRef}
        className="sticky top-0 z-30 border-b border-border-hairline bg-bg-surface/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 md:h-[72px] lg:gap-3">
          <Link
            href="/"
            onClick={() => setOpenMenu(null)}
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            <BrandLogo compact />
          </Link>

          {/* Mobile right controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setPaletteOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={paletteOpen}
              aria-label="Open quick search"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-hairline bg-bg-surface text-ink-muted transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35 [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <AboutSheetButton />
          </div>

          {/* Desktop center navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-0.5 md:flex lg:gap-1"
          >
            {/* 1. Explore Category Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === "explore"}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenMenu((prev) => (prev === "explore" ? null : "explore"))
                }
                className={`inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] transition-[background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:px-4 lg:text-sm ${
                  openMenu === "explore"
                    ? "bg-brand-primary-soft font-semibold text-brand-navy"
                    : isHome
                      ? "font-semibold text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                      : "font-medium text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                }`}
              >
                <span>Explore</span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] ${
                    openMenu === "explore" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === "explore" ? (
                <div
                  role="menu"
                  aria-label="Browse categories"
                  style={{ transformOrigin: "top left" }}
                  className="popover-enter absolute left-0 top-full mt-2 w-[460px] overflow-hidden rounded-2xl border border-border-hairline bg-bg-surface shadow-[var(--surface-shadow-hover)]"
                >
                  <div className="grid grid-cols-2 gap-1 p-2.5">
                    {EXPLORE_GROUPS.map((group) => {
                      const Icon = group.icon;
                      return (
                        <Link
                          key={group.id}
                          role="menuitem"
                          href={`/?group=${group.id}#directory-results`}
                          onClick={() => setOpenMenu(null)}
                          className="group flex items-start gap-2.5 rounded-xl p-2.5 transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-navy transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-brand-navy [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-brand-gold-light">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-brand-navy">
                              {group.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-ink-muted">
                              {group.hint}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-border-hairline bg-bg-page px-4 py-2.5 text-xs font-semibold">
                    <Link
                      role="menuitem"
                      href="/?verified=1#directory-results"
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1.5 rounded-md text-brand-navy transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-primary-hover"
                    >
                      <BadgeCheck
                        className="size-4 text-brand-signal"
                        aria-hidden="true"
                      />
                      <span>Verified members only</span>
                    </Link>
                    <Link
                      role="menuitem"
                      href="/#directory-results"
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1 rounded-md text-brand-navy transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
                    >
                      <span>Browse all</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            {/* 2. Open Requests with Live Count Badge */}
            <Link
              href="/request"
              onClick={() => setOpenMenu(null)}
              aria-current={isRequestsPage ? "page" : undefined}
              className={`inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13px] transition-[background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:px-4 lg:text-sm ${
                isRequestsPage
                  ? "bg-brand-primary-soft font-semibold text-brand-navy"
                  : "font-medium text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
              }`}
            >
              <span>Open Requests</span>
              {openRequestsCount > 0 ? (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full border border-brand-gold-border bg-brand-gold-soft px-1.5 py-0.5 text-[11px] font-bold leading-none text-brand-navy tabular-nums">
                  {openRequestsCount}
                </span>
              ) : null}
            </Link>

            {/* 3. For Members Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === "members"}
                aria-haspopup="menu"
                onClick={() =>
                  setOpenMenu((prev) => (prev === "members" ? null : "members"))
                }
                className={`inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] transition-[background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:px-4 lg:text-sm ${
                  openMenu === "members" || isJoinPage
                    ? "bg-brand-primary-soft font-semibold text-brand-navy"
                    : "font-medium text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
                }`}
              >
                <span>For members</span>
                <ChevronDown
                  className={`size-4 shrink-0 transition-transform duration-150 ease-[var(--ease-out)] ${
                    openMenu === "members" ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {openMenu === "members" ? (
                <div
                  role="menu"
                  aria-label="Member actions"
                  style={{ transformOrigin: "top left" }}
                  className="popover-enter absolute left-0 top-full mt-2 w-[300px] overflow-hidden rounded-2xl border border-border-hairline bg-bg-surface p-2 shadow-[var(--surface-shadow-hover)]"
                >
                  {MEMBER_ACTIONS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        role="menuitem"
                        href={item.href}
                        onClick={() => setOpenMenu(null)}
                        className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary-soft text-brand-navy transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-brand-navy [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-brand-gold-light">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-brand-navy">
                            {item.label}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink-muted">
                            {item.description}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </nav>

          {/* Desktop right CTAs + Global Command Palette Trigger */}
          <div className="hidden items-center gap-1.5 md:flex lg:gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setPaletteOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={paletteOpen}
              aria-label="Open quick search"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-border-hairline bg-bg-surface text-ink-muted transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:w-auto lg:gap-2 lg:px-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="hidden text-xs font-medium text-ink-muted lg:inline">
                Search...
              </span>
              <kbd className="hidden items-center rounded border border-border-hairline bg-bg-page px-1.5 py-0.5 font-sans text-[10px] font-semibold leading-none text-ink-muted lg:inline-flex">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/request?new=1"
              onClick={() => setOpenMenu(null)}
              className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full border border-brand-navy px-3 py-2 text-[13px] font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:px-4 lg:text-sm"
            >
              Post a Need
            </Link>
            <Link
              href="/join"
              onClick={() => setOpenMenu(null)}
              className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full bg-brand-gold px-3.5 py-2 text-[13px] font-semibold text-brand-navy transition-[transform,background-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-gold-hover active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy lg:px-5 lg:text-sm"
            >
              Get Listed
            </Link>
          </div>
        </div>
      </header>

      <QuickSearchPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        profiles={paletteProfiles}
        openRequests={paletteRequests}
      />
    </>
  );
}
