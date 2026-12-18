import Link from "next/link";
import {
  BadgeCheck,
  Bookmark,
  Eye,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Star,
} from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/phone";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { CategoryIcon } from "@/components/CategoryIcon";

interface MemberCardProps {
  profile: ProfileRow;
  onQuickView?: (profile: ProfileRow) => void;
  isSaved?: boolean;
  onToggleSave?: (profileId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberCard({
  profile,
  onQuickView,
  isSaved = false,
  onToggleSave,
}: MemberCardProps) {
  const displayedAreas = profile.service_areas.slice(0, 2);
  const extraAreas = profile.service_areas.length - displayedAreas.length;
  const displayedSkills = (profile.skills ?? []).slice(0, 2);
  const extraSkills = (profile.skills ?? []).length - displayedSkills.length;
  const coverPhoto = optimizeImageUrl(profile.work_photos[0], "card");
  const avatarPhoto = optimizeImageUrl(profile.avatar_url, "avatar");
  const thumbnailPhoto = avatarPhoto || coverPhoto;
  const workPhotoCount = profile.work_photos.length;
  const formattedRating = Number(profile.average_rating || 5).toFixed(1);
  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const whatsappMessage =
    profile.track === "corporate"
      ? `Hi ${firstName}, I saw your profile on KingdomLink and would like to connect about a role or project.`
      : `Hi ${firstName}, I found your business on KingdomLink and would like to ask about your services.`;
  const whatsappUrl = buildWhatsAppUrl(profile.phone_whatsapp, whatsappMessage);

  return (
    <article className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border-hairline bg-bg-surface p-4 shadow-[var(--surface-shadow)] transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] sm:p-5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[var(--surface-shadow-hover)]">
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/member/${profile.slug}`}
            className="group flex min-w-0 flex-1 items-start gap-3.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
          >
            {/* Left Square/Portrait Thumbnail */}
            <div
              className={`relative size-20 shrink-0 overflow-hidden rounded-xl border border-border-hairline/70 sm:size-[88px] ${
                thumbnailPhoto
                  ? "bg-brand-primary-soft"
                  : profile.track === "corporate"
                    ? "flex items-center justify-center bg-brand-gold-soft text-brand-gold-text"
                    : "flex items-center justify-center bg-brand-primary-soft text-brand-navy"
              }`}
            >
              {thumbnailPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbnailPhoto}
                  alt={profile.full_name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top transition-transform duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                />
              ) : (
                <span className="text-lg font-bold tracking-tight">
                  {getInitials(profile.full_name)}
                </span>
              )}

              {workPhotoCount > 0 ? (
                <span
                  aria-label={`${workPhotoCount} work ${workPhotoCount === 1 ? "photo" : "photos"}`}
                  className="pointer-events-none absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-brand-navy-deep/85 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white tabular-nums backdrop-blur-[2px]"
                >
                  <ImageIcon className="size-2.5 shrink-0" aria-hidden="true" />
                  <span>{workPhotoCount}</span>
                </span>
              ) : null}
            </div>

            {/* Right Text Stack */}
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <h3 className="truncate text-base font-bold text-brand-navy">
                  {profile.full_name}
                </h3>
                {profile.is_verified ? (
                  <span
                    title="Verified Member"
                    className="inline-flex shrink-0 items-center text-brand-signal"
                  >
                    <BadgeCheck className="size-4" aria-hidden="true" />
                    <span className="sr-only">Verified Member</span>
                  </span>
                ) : null}
              </div>

              <p className="mt-0.5 line-clamp-1 break-words [overflow-wrap:anywhere] text-sm font-medium text-ink-muted">
                {profile.headline || profile.category}
              </p>

              {displayedAreas.length > 0 ? (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                  <MapPin
                    className="size-3.5 shrink-0 text-brand-navy/70"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {displayedAreas.join(", ")}
                    {extraAreas > 0 ? ` +${extraAreas}` : ""}
                  </span>
                </div>
              ) : null}

              {profile.recommendation_count > 0 ? (
                <div
                  aria-label={`Rated ${formattedRating} out of 5 from ${profile.recommendation_count} ${profile.recommendation_count === 1 ? "rating" : "ratings"}`}
                  className="mt-1 flex min-w-0 items-center gap-1 text-xs font-semibold text-brand-navy tabular-nums"
                >
                  <Star
                    className="size-3.5 shrink-0 fill-brand-gold text-brand-gold"
                    aria-hidden="true"
                  />
                  <span>{formattedRating}</span>
                  <span className="font-medium text-ink-muted">
                    ({profile.recommendation_count})
                  </span>
                </div>
              ) : (
                <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-brand-navy/85">
                  <CategoryIcon
                    category={profile.category}
                    className="size-3.5 shrink-0 text-brand-navy/75"
                  />
                  <span className="truncate">{profile.category}</span>
                  {profile.years_experience > 0 ? (
                    <span className="shrink-0 text-ink-muted tabular-nums">
                      · {profile.years_experience}{" "}
                      {profile.years_experience === 1 ? "yr" : "yrs"}
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </Link>

          {onToggleSave ? (
            <button
              type="button"
              aria-pressed={isSaved}
              aria-label={
                isSaved ? "Remove from shortlist" : "Save to shortlist"
              }
              title={isSaved ? "Saved to shortlist" : "Save to shortlist"}
              onClick={() => onToggleSave(profile.id)}
              className={`-mt-1 -mr-1 flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-xl border transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] ${
                isSaved
                  ? "border-brand-gold-border bg-brand-gold-soft text-brand-navy"
                  : "border-transparent text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy"
              }`}
            >
              <Bookmark
                className={`size-4 ${
                  isSaved ? "fill-brand-gold text-brand-navy" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>

        {/* Optional Compact Skills Row */}
        {displayedSkills.length > 0 ? (
          <div className="mt-3 flex flex-nowrap items-center gap-1.5 overflow-hidden">
            {displayedSkills.map((skill) => (
              <span
                key={skill}
                className="min-w-0 truncate rounded-md bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-brand-navy/85"
              >
                {skill}
              </span>
            ))}
            {extraSkills > 0 ? (
              <span className="shrink-0 text-[11px] font-medium text-ink-muted tabular-nums">
                +{extraSkills}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Bottom Action Row */}
      <div
        className={`mt-4 min-w-0 border-t border-border-hairline/70 pt-3 ${
          onQuickView ? "flex items-center gap-2" : "grid grid-cols-2 gap-2.5"
        }`}
      >
        <Link
          href={`/member/${profile.slug}`}
          className={`inline-flex min-h-[42px] min-w-0 items-center justify-center rounded-xl border border-brand-navy/35 bg-white px-2 text-xs font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy sm:px-3 sm:text-sm [@media(hover:hover)_and_(pointer:fine)]:hover:bg-brand-primary-soft active:scale-[0.97] ${
            onQuickView ? "flex-1" : ""
          }`}
        >
          <span className="truncate">View profile</span>
        </Link>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-[42px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-2 text-xs font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy sm:px-3 sm:text-sm [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97] ${
            onQuickView ? "flex-1" : ""
          }`}
        >
          <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Message</span>
        </a>
        {onQuickView ? (
          <button
            type="button"
            onClick={() => onQuickView(profile)}
            aria-label={`Quick preview ${profile.full_name}`}
            title="Quick preview"
            className="inline-flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-border-hairline bg-bg-surface text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/35 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle"
          >
            <Eye className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
