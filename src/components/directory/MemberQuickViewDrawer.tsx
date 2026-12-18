"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  X,
} from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { buildTelUrl, buildWhatsAppUrl } from "@/lib/phone";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { CategoryIcon } from "@/components/CategoryIcon";

interface MemberQuickViewDrawerProps {
  profile: ProfileRow | null;
  isSaved: boolean;
  onToggleSave: (profileId: string) => void;
  onClose: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberQuickViewDrawer({
  profile,
  isSaved,
  onToggleSave,
  onClose,
}: MemberQuickViewDrawerProps) {
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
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
    setActivePhotoIndex(null);
  }, [profile?.id]);

  useEffect(() => {
    if (!profile || !mounted) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocused = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocused?.focus?.();
    };
  }, [profile, mounted]);

  useEffect(() => {
    if (!profile || !mounted) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (activePhotoIndex !== null) {
          setActivePhotoIndex(null);
          return;
        }
        onClose();
        return;
      }

      if (activePhotoIndex !== null && profile && profile.work_photos.length > 1) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setActivePhotoIndex((prev) =>
            prev === null ? 0 : (prev + 1) % profile.work_photos.length,
          );
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setActivePhotoIndex((prev) =>
            prev === null
              ? 0
              : (prev - 1 + profile.work_photos.length) %
                profile.work_photos.length,
          );
          return;
        }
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
  }, [profile, mounted, activePhotoIndex, onClose]);

  if (!mounted || !profile) {
    return null;
  }

  const avatarPhoto = optimizeImageUrl(profile.avatar_url, "avatar");
  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const whatsappMessage =
    profile.track === "corporate"
      ? `Hi ${firstName}, I saw your profile on KingdomLink and would like to connect about a role or project.`
      : `Hi ${firstName}, I found your business on KingdomLink and would like to ask about your services.`;
  const whatsappUrl = buildWhatsAppUrl(profile.phone_whatsapp, whatsappMessage);
  const telUrl = buildTelUrl(profile.phone_whatsapp);
  const hasWorkPhotos = profile.work_photos.length > 0;
  const hasSkills = (profile.skills ?? []).length > 0;
  const hasPastJobs = (profile.past_jobs ?? []).length > 0;

  const activePhotoUrl =
    activePhotoIndex !== null && profile.work_photos[activePhotoIndex]
      ? optimizeImageUrl(profile.work_photos[activePhotoIndex], "full") ||
        profile.work_photos[activePhotoIndex]
      : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-member-name"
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
        } relative flex flex-col overflow-hidden bg-bg-surface shadow-[0_24px_56px_-12px_rgba(8,28,54,0.38)] focus:outline-none`}
      >
        {/* Editorial Deep Royal Navy Top Banner */}
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0B2444] via-[#0E2C52] to-[#081C36] px-5 pt-3 pb-5 text-white sm:px-6 sm:pt-5 sm:pb-6">
          {/* Delicate Gold Arc Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            fill="none"
            className="pointer-events-none absolute -top-16 -right-14 size-48 text-brand-gold-light opacity-20"
          >
            <circle
              cx="110"
              cy="110"
              r="102"
              stroke="currentColor"
              strokeWidth="1.25"
            />
            <circle
              cx="110"
              cy="110"
              r="72"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          </svg>

          {/* Mobile sheet grab handle */}
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25 sm:hidden" />

          <div className="relative z-[1] flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-white/10 sm:size-[72px]">
                {avatarPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPhoto}
                    alt={profile.full_name}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <span className="text-xl font-bold tracking-tight text-brand-gold-light">
                    {getInitials(profile.full_name)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="quick-view-member-name"
                    className="truncate text-lg font-bold tracking-tight text-white sm:text-xl"
                  >
                    {profile.full_name}
                  </h2>
                  {profile.is_verified ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-lime-soft px-2 py-0.5 text-[11px] font-semibold text-brand-lime-text">
                      <BadgeCheck className="size-3.5" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-sm leading-snug text-slate-200">
                  {profile.headline || profile.category}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={
                  isSaved ? "Remove from shortlist" : "Save to shortlist"
                }
                onClick={() => onToggleSave(profile.id)}
                className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light active:scale-[0.97] ${
                  isSaved
                    ? "border-brand-gold bg-brand-gold/20 text-brand-gold-light"
                    : "border-white/15 bg-white/10 text-white [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                }`}
              >
                <Bookmark
                  className={`size-4 ${isSaved ? "fill-brand-gold text-brand-gold-light" : ""}`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-5 py-5 sm:px-6">
          {/* Category + Years Experience + Rating */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-subtle px-3 py-1 text-xs font-semibold text-brand-navy">
              <CategoryIcon
                category={profile.category}
                className="size-3.5 text-brand-navy/80"
              />
              <span>{profile.category}</span>
            </span>

            {profile.years_experience > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-bg-subtle px-3 py-1 text-xs font-semibold text-ink-primary tabular-nums">
                <Briefcase
                  className="size-3.5 text-brand-navy/70"
                  aria-hidden="true"
                />
                <span>
                  {profile.years_experience}{" "}
                  {profile.years_experience === 1
                    ? "yr experience"
                    : "yrs experience"}
                </span>
              </span>
            ) : null}

            {profile.recommendation_count > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold-border bg-brand-gold-soft px-3 py-1 text-xs font-semibold text-brand-gold-text tabular-nums">
                <Star
                  className="size-3.5 shrink-0 fill-brand-gold text-brand-gold"
                  aria-hidden="true"
                />
                <span>
                  {Number(profile.average_rating || 5).toFixed(1)} (
                  {profile.recommendation_count}{" "}
                  {profile.recommendation_count === 1 ? "rating" : "ratings"})
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-hairline bg-bg-subtle px-3 py-1 text-xs font-semibold text-ink-muted">
                <Star className="size-3.5 shrink-0" aria-hidden="true" />
                <span>No ratings yet</span>
              </span>
            )}
          </div>

          {/* Service Areas */}
          {profile.service_areas.length > 0 ? (
            <div>
              <h3 className="text-xs font-semibold text-ink-muted">
                Service areas
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {profile.service_areas.map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center gap-1 rounded-lg bg-bg-subtle px-2.5 py-1 text-xs font-medium text-brand-navy"
                  >
                    <MapPin
                      className="size-3 shrink-0 text-brand-navy/70"
                      aria-hidden="true"
                    />
                    <span>{area}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Bio */}
          {profile.bio.trim() ? (
            <div>
              <h3 className="text-xs font-semibold text-ink-muted">About</h3>
              <p className="mt-1.5 whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-ink-primary">
                {profile.bio.trim()}
              </p>
            </div>
          ) : null}

          {/* Work Photos */}
          {hasWorkPhotos ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-ink-muted">
                  Work photos
                </h3>
                <span className="text-xs font-medium text-ink-muted tabular-nums">
                  {profile.work_photos.length}{" "}
                  {profile.work_photos.length === 1 ? "photo" : "photos"}
                </span>
              </div>

              {activePhotoUrl && activePhotoIndex !== null ? (
                <div className="mt-2.5 overflow-hidden rounded-2xl border border-border-hairline bg-brand-navy-deep">
                  <div className="relative aspect-[4/3] w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activePhotoUrl}
                      alt={`${profile.full_name} work sample ${activePhotoIndex + 1}`}
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setActivePhotoIndex(null)}
                      aria-label="Back to gallery grid"
                      className="absolute top-2.5 right-2.5 flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full bg-brand-navy-deep/85 text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-navy"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 text-xs text-slate-200">
                    <span className="tabular-nums">
                      Photo {activePhotoIndex + 1} of{" "}
                      {profile.work_photos.length}
                    </span>
                    {profile.work_photos.length > 1 ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhotoIndex(
                              (activePhotoIndex -
                                1 +
                                profile.work_photos.length) %
                                profile.work_photos.length,
                            )
                          }
                          aria-label="Previous photo"
                          className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg bg-white/10 text-white transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                        >
                          <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhotoIndex(
                              (activePhotoIndex + 1) %
                                profile.work_photos.length,
                            )
                          }
                          aria-label="Next photo"
                          className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg bg-white/10 text-white transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold-light [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/20"
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {profile.work_photos.map((photoUrl, idx) => {
                    const thumbUrl =
                      optimizeImageUrl(photoUrl, "gallery") || photoUrl;
                    return (
                      <button
                        key={`${photoUrl}-${idx}`}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        aria-label={`View work photo ${idx + 1}`}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border-hairline bg-bg-subtle transition-[transform,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/40"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumbUrl}
                          alt={`${profile.full_name} work sample ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* Skills */}
          {hasSkills ? (
            <div>
              <h3 className="text-xs font-semibold text-ink-muted">Skills</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {profile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="max-w-full break-words [overflow-wrap:anywhere] rounded-lg border border-border-hairline bg-bg-page px-2.5 py-1 text-xs font-medium text-brand-navy"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Recent Jobs */}
          {hasPastJobs ? (
            <div>
              <h3 className="text-xs font-semibold text-ink-muted">
                Recent jobs
              </h3>
              <div className="mt-2 space-y-2.5">
                {profile.past_jobs.map((job, idx) => (
                  <div
                    key={`${job.title}-${idx}`}
                    className="rounded-xl border border-border-hairline bg-bg-page/70 p-3.5"
                  >
                    <p className="break-words [overflow-wrap:anywhere] text-sm font-semibold text-brand-navy">
                      {job.title}
                    </p>
                    {job.description ? (
                      <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-ink-muted">
                        {job.description}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="shrink-0 border-t border-border-hairline bg-bg-surface px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] sm:flex-1 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover"
            >
              <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Message on WhatsApp</span>
            </a>

            <a
              href={telUrl}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-surface px-3.5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
            >
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              <span>Call</span>
            </a>

            <Link
              href={`/member/${profile.slug}`}
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-brand-navy/35 bg-bg-surface px-3.5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft"
            >
              <span>Full profile</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
