import Link from "next/link";
import { BadgeCheck, MapPin, MessageCircle, ThumbsUp } from "lucide-react";
import type { ProfileRow } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/phone";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { CategoryIcon } from "@/components/CategoryIcon";

interface MemberCardProps {
  profile: ProfileRow;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberCard({ profile }: MemberCardProps) {
  const displayedAreas = profile.service_areas.slice(0, 3);
  const extraAreas = profile.service_areas.length - displayedAreas.length;
  const displayedSkills = (profile.skills ?? []).slice(0, 3);
  const extraSkills = (profile.skills ?? []).length - displayedSkills.length;
  const firstAvailability = profile.availability?.[0] ?? null;
  const coverPhoto = optimizeImageUrl(profile.work_photos[0], "card");
  const avatarPhoto = optimizeImageUrl(profile.avatar_url, "avatar");
  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const whatsappMessage =
    profile.track === "corporate"
      ? `Hi ${firstName}, I saw your profile on KingdomLink and would like to connect about a role or project.`
      : `Hi ${firstName}, I found your business on KingdomLink and would like to ask about your services.`;
  const whatsappUrl = buildWhatsAppUrl(profile.phone_whatsapp, whatsappMessage);

  return (
    <article className="group liquid-glass-card flex flex-col justify-between overflow-hidden rounded-2xl transition-[transform,box-shadow] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-[0_0_0_1px_rgba(6,78,41,0.14),inset_0_1px_0_rgba(255,255,255,0.98),0_16px_32px_-14px_rgba(6,78,41,0.18)]">
      <Link
        href={`/member/${profile.slug}`}
        className="flex flex-1 flex-col justify-between"
      >
        <div className="flex-1">
          {coverPhoto ? (
            <div className="relative overflow-hidden outline-1 -outline-offset-1 outline-black/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPhoto}
                alt={`${profile.full_name} work preview`}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] h-36 w-full object-cover transition-transform duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
              />
            </div>
          ) : null}

          <div className="space-y-3 p-5">
            {/* Header: Avatar + Name & Headline */}
            <div className="flex items-start gap-3">
              {avatarPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarPhoto}
                  alt={profile.full_name}
                  loading="lazy"
                  decoding="async"
                  className="size-12 shrink-0 rounded-full object-cover outline-1 -outline-offset-1 outline-black/10"
                />
              ) : (
                <div
                  className={`flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold outline-1 -outline-offset-1 outline-black/10 ${
                    profile.track === "corporate"
                      ? "bg-brand-indigo-soft text-brand-indigo"
                      : "bg-brand-primary-soft text-brand-primary"
                  }`}
                >
                  {getInitials(profile.full_name)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h3 className="truncate text-base font-semibold text-ink-primary">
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
                <p className="line-clamp-1 text-pretty text-sm text-ink-muted">
                  {profile.headline}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1 font-medium text-ink-primary">
                    <CategoryIcon
                      category={profile.category}
                      className="size-3.5 shrink-0 text-brand-primary"
                    />
                    <span>{profile.category}</span>
                  </span>
                  {profile.years_experience > 0 ? (
                    <span className="text-ink-muted tabular-nums">
                      · {profile.years_experience}{" "}
                      {profile.years_experience === 1 ? "yr" : "yrs"}
                    </span>
                  ) : null}
                  {firstAvailability ? (
                    <span className="font-medium text-brand-primary">
                      · {firstAvailability}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            {/* Top Skills */}
            {displayedSkills.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {displayedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center rounded-md border border-border-hairline/90 bg-white/75 px-2 py-0.5 text-xs font-medium text-ink-primary"
                  >
                    {skill}
                  </span>
                ))}
                {extraSkills > 0 ? (
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    +{extraSkills}
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Service Areas */}
            {displayedAreas.length > 0 ? (
              <div className="flex items-start gap-1.5 text-xs text-ink-muted">
                <MapPin
                  className="mt-0.5 size-3.5 shrink-0 text-ink-muted/75"
                  aria-hidden="true"
                />
                <span className="line-clamp-1 text-pretty">
                  {displayedAreas.join(", ")}
                  {extraAreas > 0 ? ` +${extraAreas} more` : ""}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Vouch Signal */}
        {profile.recommendation_count > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 px-5 pb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary-soft px-2.5 py-1 text-xs font-semibold text-brand-primary tabular-nums">
              <ThumbsUp className="size-3.5" aria-hidden="true" />
              <span>Vouched by {profile.recommendation_count}</span>
            </span>
          </div>
        ) : null}
      </Link>

      {/* Footer Action Row */}
      <div className="flex items-center gap-2 border-t border-border-hairline/80 px-4 py-3">
        <Link
          href={`/member/${profile.slug}`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-hairline bg-white/80 px-4 text-sm font-semibold text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white active:scale-[0.97]"
        >
          View profile
        </Link>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white liquid-cta-sheen transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </article>
  );
}
