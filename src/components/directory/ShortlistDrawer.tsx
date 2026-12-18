"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  MapPin,
  MessageCircle,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/phone";
import { optimizeImageUrl } from "@/lib/cloudinary";

interface ShortlistDrawerProps {
  open: boolean;
  profiles: ProfileRow[];
  onClose: () => void;
  onRemove: (profileId: string) => void;
  onClear: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ShortlistDrawer({
  open,
  profiles,
  onClose,
  onRemove,
  onClear,
}: ShortlistDrawerProps) {
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(min-width: 640px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open || !mounted) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocused?.focus?.();
    };
  }, [open, mounted]);

  useEffect(() => {
    if (!open || !mounted) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter(
          (el) =>
            el.getClientRects().length > 0 &&
            window.getComputedStyle(el).visibility !== "hidden",
        );

        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (
            !active ||
            active === first ||
            !drawerRef.current.contains(active)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          !active ||
          active === last ||
          !drawerRef.current.contains(active)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, mounted, onClose]);

  if (!mounted || !open) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortlist-drawer-title"
      onClick={onClose}
      className="backdrop-enter fixed inset-0 z-50 flex items-end justify-end bg-ink-primary/40 backdrop-blur-[3px] sm:items-stretch"
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`${
          isDesktop
            ? "drawer-enter h-full w-full max-w-lg rounded-none border-l border-border-hairline"
            : "sheet-enter max-h-[90dvh] w-full rounded-t-[28px] border-t border-border-hairline"
        } relative flex flex-col overflow-hidden bg-bg-page shadow-[0_24px_56px_-12px_rgba(8,28,54,0.38)] focus:outline-none`}
      >
        {/* Header */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0B2444] via-[#0E2C52] to-[#081C36] px-5 pt-3 pb-4 text-white sm:px-6 sm:pt-5 sm:pb-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/15 text-brand-gold-light">
                <Bookmark
                  className="size-5 fill-brand-gold text-brand-gold-light"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="shortlist-drawer-title"
                    className="text-lg font-bold tracking-tight text-white"
                  >
                    Saved shortlist
                  </h2>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold text-brand-gold-light tabular-nums">
                    {profiles.length}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-200">
                  Compare saved members and reach out on WhatsApp
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close shortlist"
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Saved Stack */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">
          {profiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-border-hairline bg-bg-surface px-6 py-12 text-center shadow-[var(--surface-shadow)]">
              <div className="flex size-12 items-center justify-center rounded-full bg-brand-gold-soft text-brand-gold-text">
                <Bookmark className="size-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-bold text-brand-navy">
                Your shortlist is empty
              </h3>
              <p className="mt-1 max-w-xs text-sm text-ink-muted">
                Bookmark members from the directory to compare them side by side.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map((profile) => {
                const avatarPhoto = optimizeImageUrl(
                  profile.avatar_url,
                  "avatar",
                );
                const coverPhoto = optimizeImageUrl(
                  profile.work_photos[0],
                  "card",
                );
                const thumbnailPhoto = avatarPhoto || coverPhoto;
                const displayedAreas = profile.service_areas.slice(0, 2);
                const extraAreas =
                  profile.service_areas.length - displayedAreas.length;
                const firstName =
                  profile.full_name.trim().split(/\s+/)[0] || "there";
                const whatsappMessage =
                  profile.track === "corporate"
                    ? `Hi ${firstName}, I saw your profile on KingdomLink and would like to connect about a role or project.`
                    : `Hi ${firstName}, I found your business on KingdomLink and would like to ask about your services.`;
                const whatsappUrl = buildWhatsAppUrl(
                  profile.phone_whatsapp,
                  whatsappMessage,
                );

                return (
                  <article
                    key={profile.id}
                    className="min-w-0 overflow-hidden rounded-2xl border border-border-hairline bg-bg-surface p-4 shadow-[var(--surface-shadow)]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-hairline/70 bg-brand-primary-soft text-brand-navy">
                        {thumbnailPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnailPhoto}
                            alt={profile.full_name}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="text-sm font-bold">
                            {getInitials(profile.full_name)}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-sm font-bold text-brand-navy">
                                {profile.full_name}
                              </h3>
                              {profile.is_verified ? (
                                <BadgeCheck
                                  className="size-4 shrink-0 text-brand-signal"
                                  aria-label="Verified Member"
                                />
                              ) : null}
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-xs font-medium text-ink-muted">
                              {profile.headline || profile.category}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemove(profile.id)}
                            aria-label={`Remove ${profile.full_name} from shortlist`}
                            title="Remove from shortlist"
                            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-ink-muted transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-soft [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-accent"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                          {displayedAreas.length > 0 ? (
                            <span className="inline-flex min-w-0 items-center gap-1">
                              <MapPin
                                className="size-3.5 shrink-0 text-brand-navy/70"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {displayedAreas.join(", ")}
                                {extraAreas > 0 ? ` +${extraAreas}` : ""}
                              </span>
                            </span>
                          ) : null}

                          {profile.recommendation_count > 0 ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-brand-navy tabular-nums">
                              <Star
                                className="size-3.5 shrink-0 fill-brand-gold text-brand-gold"
                                aria-hidden="true"
                              />
                              <span>
                                {Number(profile.average_rating || 5).toFixed(1)}{" "}
                                <span className="font-medium text-ink-muted">
                                  ({profile.recommendation_count})
                                </span>
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                              <Star
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>No ratings yet</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 border-t border-border-hairline/70 pt-3">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-3 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover"
                      >
                        <MessageCircle
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>WhatsApp</span>
                      </a>

                      <Link
                        href={`/member/${profile.slug}`}
                        onClick={onClose}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-brand-navy/30 bg-bg-surface px-3 text-xs font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft"
                      >
                        <span>Profile</span>
                        <ArrowRight
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border-hairline bg-bg-surface px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClear}
              disabled={profiles.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-border-hairline bg-bg-surface px-4 text-xs font-semibold text-ink-muted transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-accent/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-accent-soft [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-accent"
            >
              Clear shortlist
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-brand-navy px-5 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-hover"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
