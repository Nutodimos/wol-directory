"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  MessageSquarePlus,
  MessageSquareText,
  PlusCircle,
  Search,
  X,
} from "lucide-react";
import { ALL_CATEGORIES } from "@/lib/constants";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { CategoryIcon } from "@/components/CategoryIcon";

export interface PaletteProfileItem {
  id: string;
  slug: string;
  full_name: string;
  headline: string;
  category: string;
  service_areas: string[];
  avatar_url: string | null;
  is_verified: boolean;
}

export interface PaletteRequestItem {
  id: string;
  need_description: string;
  location: string;
  budget_or_urgency: string | null;
}

interface QuickSearchPaletteProps {
  open: boolean;
  onClose: () => void;
  profiles: PaletteProfileItem[];
  openRequests: PaletteRequestItem[];
}

interface QuickActionEntry {
  id: string;
  label: string;
  subtitle: string;
  href: string;
  keywords: string;
  icon: "join" | "request" | "verified";
}

interface SelectableItem {
  key: string;
  href: string;
}

const QUICK_ACTIONS: readonly QuickActionEntry[] = [
  {
    id: "action-join",
    label: "List your business or skill",
    subtitle: "Create your directory profile in 2 minutes",
    href: "/join",
    keywords: "list your business or skill join register create profile",
    icon: "join",
  },
  {
    id: "action-request",
    label: "Post a service need",
    subtitle: "Describe what you need and get replies",
    href: "/request?new=1",
    keywords: "post a service need request hire help",
    icon: "request",
  },
  {
    id: "action-verified",
    label: "Browse verified members",
    subtitle: "Filter directory to reviewed members",
    href: "/?verified=1#directory-results",
    keywords: "browse verified members directory trusted",
    icon: "verified",
  },
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const lower = haystack.toLowerCase();
  return tokens.every((token) => lower.includes(token));
}

export function QuickSearchPalette({
  open,
  onClose,
  profiles,
  openRequests,
}: QuickSearchPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Reset state and focus search input immediately on open
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    function handleWindowKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
      }
    }

    window.addEventListener("keydown", handleWindowKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleWindowKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const tokens = useMemo(
    () => query.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [query],
  );

  const matchedProfiles = useMemo(() => {
    if (tokens.length === 0) {
      return profiles.slice(0, 6);
    }
    return profiles
      .filter((profile) =>
        matchesAllTokens(
          `${profile.full_name} ${profile.headline} ${profile.category} ${profile.service_areas.join(" ")}`,
          tokens,
        ),
      )
      .slice(0, 6);
  }, [profiles, tokens]);

  const matchedCategories = useMemo(() => {
    if (tokens.length === 0) {
      return ALL_CATEGORIES.slice(0, 4);
    }
    return ALL_CATEGORIES.filter((category) =>
      matchesAllTokens(category, tokens),
    ).slice(0, 4);
  }, [tokens]);

  const matchedRequests = useMemo(() => {
    if (tokens.length === 0) {
      return openRequests.slice(0, 3);
    }
    return openRequests
      .filter((req) =>
        matchesAllTokens(
          `${req.need_description} ${req.location} ${req.budget_or_urgency ?? ""}`,
          tokens,
        ),
      )
      .slice(0, 3);
  }, [openRequests, tokens]);

  const matchedActions = useMemo(() => {
    if (tokens.length === 0) {
      return QUICK_ACTIONS;
    }
    return QUICK_ACTIONS.filter((action) =>
      matchesAllTokens(`${action.label} ${action.subtitle} ${action.keywords}`, tokens),
    );
  }, [tokens]);

  const hasExactMatches =
    matchedProfiles.length > 0 ||
    matchedCategories.length > 0 ||
    matchedRequests.length > 0 ||
    matchedActions.length > 0;

  const trimmedQuery = query.trim();

  const selectableItems = useMemo<SelectableItem[]>(() => {
    const items: SelectableItem[] = [];
    for (const profile of matchedProfiles) {
      items.push({
        key: `member-${profile.id}`,
        href: `/member/${profile.slug}`,
      });
    }
    for (const category of matchedCategories) {
      items.push({
        key: `cat-${category}`,
        href: `/?cat=${encodeURIComponent(category)}#directory-results`,
      });
    }
    for (const req of matchedRequests) {
      items.push({
        key: `req-${req.id}`,
        href: "/request",
      });
    }
    for (const action of matchedActions) {
      items.push({
        key: action.id,
        href: action.href,
      });
    }
    if (!hasExactMatches && trimmedQuery) {
      items.push({
        key: "fallback-directory-search",
        href: `/?q=${encodeURIComponent(trimmedQuery)}#directory-results`,
      });
    }
    return items;
  }, [
    matchedProfiles,
    matchedCategories,
    matchedRequests,
    matchedActions,
    hasExactMatches,
    trimmedQuery,
  ]);

  const safeActiveIndex =
    selectableItems.length === 0
      ? 0
      : Math.min(activeIndex, selectableItems.length - 1);

  useEffect(() => {
    if (!open) return;
    const activeEl = itemRefs.current[safeActiveIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [open, safeActiveIndex]);

  function activateItem(href: string) {
    onClose();
    router.push(href);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      if (selectableItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % selectableItems.length);
      return;
    }
    if (e.key === "ArrowUp") {
      if (selectableItems.length === 0) return;
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + selectableItems.length) % selectableItems.length,
      );
      return;
    }
    if (e.key === "Enter") {
      const current = selectableItems[safeActiveIndex];
      if (!current) return;
      e.preventDefault();
      activateItem(current.href);
    }
  }

  if (!open || typeof document === "undefined") {
    return null;
  }

  let cursor = 0;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-brand-navy-deep/55 px-3 pt-4 backdrop-blur-[2px] sm:px-4 sm:pt-[10vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick search"
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border-hairline bg-bg-surface shadow-[0_24px_60px_-16px_rgba(8,28,54,0.45)]"
      >
        {/* Top Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-border-hairline px-4 py-3">
          <Search
            className="size-5 shrink-0 text-brand-navy/70"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search members, skills, areas, or requests..."
            aria-label="Search members, categories, requests, and actions"
            className="min-h-[38px] flex-1 bg-transparent text-base text-brand-navy placeholder:text-ink-muted/75 focus-visible:outline-none sm:text-[15px]"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="inline-flex h-8 items-center justify-center rounded-lg px-2 text-xs font-semibold text-ink-muted transition-colors duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
            >
              Clear
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border-hairline bg-bg-page text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Results List */}
        <div className="max-h-[min(68dvh,460px)] overflow-y-auto p-2">
          {/* Members Section */}
          {matchedProfiles.length > 0 ? (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Members
              </div>
              <div className="space-y-0.5">
                {matchedProfiles.map((profile) => {
                  const idx = cursor;
                  cursor += 1;
                  const isActive = idx === safeActiveIndex;
                  const avatarSrc = optimizeImageUrl(
                    profile.avatar_url,
                    "avatar",
                  );
                  const primaryArea = profile.service_areas[0];

                  return (
                    <button
                      key={profile.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => activateItem(`/member/${profile.slug}`)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy active:scale-[0.99] ${
                        isActive
                          ? "bg-brand-primary-soft text-brand-navy"
                          : "text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page"
                      }`}
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-hairline bg-brand-primary-soft text-xs font-bold text-brand-navy">
                        {avatarSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={avatarSrc}
                            alt=""
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span>{getInitials(profile.full_name)}</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-brand-navy">
                            {profile.full_name}
                          </span>
                          {profile.is_verified ? (
                            <BadgeCheck
                              className="size-4 shrink-0 text-brand-signal"
                              aria-label="Verified"
                            />
                          ) : null}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                          <span className="truncate">
                            {profile.headline || profile.category}
                          </span>
                          {primaryArea ? (
                            <span className="inline-flex shrink-0 items-center gap-1 text-ink-muted/90">
                              <span aria-hidden="true">·</span>
                              <MapPin className="size-3 shrink-0" aria-hidden="true" />
                              <span>{primaryArea}</span>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <ArrowRight
                        className={`size-4 shrink-0 ${
                          isActive ? "text-brand-navy" : "text-ink-muted/50"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Categories Section */}
          {matchedCategories.length > 0 ? (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Categories
              </div>
              <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-2">
                {matchedCategories.map((category) => {
                  const idx = cursor;
                  cursor += 1;
                  const isActive = idx === safeActiveIndex;

                  return (
                    <button
                      key={category}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() =>
                        activateItem(
                          `/?cat=${encodeURIComponent(category)}#directory-results`,
                        )
                      }
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy active:scale-[0.99] ${
                        isActive
                          ? "bg-brand-primary-soft text-brand-navy"
                          : "text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page"
                      }`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                          isActive
                            ? "border-brand-gold-border bg-brand-gold-soft text-brand-navy"
                            : "border-border-hairline bg-bg-page text-brand-navy/80"
                        }`}
                      >
                        <CategoryIcon category={category} className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-brand-navy">
                        {category}
                      </span>
                      <ArrowRight
                        className={`size-3.5 shrink-0 ${
                          isActive ? "text-brand-navy" : "text-ink-muted/45"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Open Service Requests Section */}
          {matchedRequests.length > 0 ? (
            <div className="mb-2">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Open Service Requests
              </div>
              <div className="space-y-0.5">
                {matchedRequests.map((req) => {
                  const idx = cursor;
                  cursor += 1;
                  const isActive = idx === safeActiveIndex;

                  return (
                    <button
                      key={req.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => activateItem("/request")}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy active:scale-[0.99] ${
                        isActive
                          ? "bg-brand-primary-soft text-brand-navy"
                          : "text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page"
                      }`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand-gold-border bg-brand-gold-soft text-brand-gold-text">
                        <MessageSquareText
                          className="size-4"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium text-brand-navy">
                          {req.need_description}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3 shrink-0" aria-hidden="true" />
                            <span>{req.location}</span>
                          </span>
                          {req.budget_or_urgency ? (
                            <span className="rounded bg-bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-brand-navy/85">
                              {req.budget_or_urgency}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <ArrowRight
                        className={`size-4 shrink-0 ${
                          isActive ? "text-brand-navy" : "text-ink-muted/50"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Quick Actions Section */}
          {matchedActions.length > 0 ? (
            <div>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Quick Actions
              </div>
              <div className="space-y-0.5">
                {matchedActions.map((action) => {
                  const idx = cursor;
                  cursor += 1;
                  const isActive = idx === safeActiveIndex;

                  return (
                    <button
                      key={action.id}
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => activateItem(action.href)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy active:scale-[0.99] ${
                        isActive
                          ? "bg-brand-primary-soft text-brand-navy"
                          : "text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page"
                      }`}
                    >
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                          action.icon === "verified"
                            ? "border-brand-lime-fill/25 bg-brand-lime-soft text-brand-signal"
                            : "border-border-hairline bg-bg-page text-brand-navy"
                        }`}
                      >
                        {action.icon === "join" ? (
                          <PlusCircle className="size-4" aria-hidden="true" />
                        ) : action.icon === "request" ? (
                          <MessageSquarePlus
                            className="size-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <BadgeCheck className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-brand-navy">
                          {action.label}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {action.subtitle}
                        </p>
                      </div>
                      <ArrowRight
                        className={`size-4 shrink-0 ${
                          isActive ? "text-brand-navy" : "text-ink-muted/50"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Fallback search action when query yields no direct item matches */}
          {!hasExactMatches && trimmedQuery ? (
            <div className="py-2">
              {(() => {
                const idx = cursor;
                cursor += 1;
                const isActive = idx === safeActiveIndex;
                return (
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() =>
                      activateItem(
                        `/?q=${encodeURIComponent(trimmedQuery)}#directory-results`,
                      )
                    }
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-100 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-navy ${
                      isActive
                        ? "bg-brand-primary-soft text-brand-navy"
                        : "text-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-page"
                    }`}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gold text-brand-navy">
                      <Search className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-brand-navy">
                        Search directory for &ldquo;{trimmedQuery}&rdquo;
                      </p>
                      <p className="text-xs text-ink-muted">
                        View all matching profiles and skills
                      </p>
                    </div>
                    <ArrowRight
                      className="size-4 shrink-0 text-brand-navy"
                      aria-hidden="true"
                    />
                  </button>
                );
              })()}
            </div>
          ) : null}
        </div>

        {/* Desktop Keyboard Hint Footer */}
        <div className="hidden items-center justify-between border-t border-border-hairline bg-bg-page px-4 py-2.5 text-xs text-ink-muted sm:flex">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex min-w-[24px] items-center justify-center rounded border border-border-hairline bg-bg-surface px-1.5 py-0.5 font-sans text-[11px] font-semibold text-brand-navy">
                ↑↓
              </kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex min-w-[24px] items-center justify-center rounded border border-border-hairline bg-bg-surface px-1.5 py-0.5 font-sans text-[11px] font-semibold text-brand-navy">
                ↵
              </kbd>
              <span>Open</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex items-center justify-center rounded border border-border-hairline bg-bg-surface px-1.5 py-0.5 font-sans text-[11px] font-semibold text-brand-navy">
                Esc
              </kbd>
              <span>Close</span>
            </span>
          </div>
          <span className="font-medium tabular-nums">
            {selectableItems.length}{" "}
            {selectableItems.length === 1 ? "result" : "results"}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
