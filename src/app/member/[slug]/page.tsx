import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  GraduationCap,
  Images,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import {
  getApprovedProfileBySlug,
  getPublicRecommendationsForProfile,
} from "@/lib/data/directory";
import { buildTelUrl, buildWhatsAppUrl } from "@/lib/phone";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { SITE_NAME } from "@/lib/constants";
import { isAllowedCvUrl } from "@/lib/validation/assetUrl";
import { GeneratedCvButton } from "@/components/member/GeneratedCvButton";
import { WorkPhotoGallery } from "@/components/member/WorkPhotoGallery";
import { ProfileSaveButton } from "@/components/member/ProfileSaveButton";
import { ShareProfileButton } from "@/components/member/ShareProfileButton";
import { RecommendModal } from "@/components/member/RecommendModal";
import { BackToDirectoryLink } from "@/components/member/BackToDirectoryLink";

export const revalidate = 60;

interface MemberPageProps {
  params: Promise<{ slug: string }>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSafePortfolioUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function formatDisplayUrl(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

export async function generateMetadata({
  params,
}: MemberPageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getApprovedProfileBySlug(slug);

  if (!profile) {
    return {
      title: "Profile Not Found",
    };
  }

  const title = `${profile.full_name} — ${profile.headline}`;
  const areasText =
    profile.service_areas.length > 0
      ? `Serving ${profile.service_areas.slice(0, 3).join(", ")}.`
      : "";
  const description = `${profile.category} · ${
    profile.years_experience > 0
      ? `${profile.years_experience} yrs experience. `
      : ""
  }${areasText} Connect directly via ${SITE_NAME}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      url: `/member/${profile.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function MemberProfilePage({ params }: MemberPageProps) {
  const { slug } = await params;
  const profile = await getApprovedProfileBySlug(slug);

  if (!profile) {
    notFound();
  }

  const recommendations = await getPublicRecommendationsForProfile(profile.id);
  const rawAverage = Number(profile.average_rating ?? 0);
  const averageRating =
    rawAverage > 0
      ? rawAverage
      : recommendations.length > 0
        ? recommendations.reduce((sum, r) => sum + Number(r.rating ?? 5), 0) /
          recommendations.length
        : 0;
  const avgFormatted = averageRating.toFixed(1);
  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const whatsappMessage =
    profile.track === "corporate"
      ? `Hi ${firstName}, I saw your profile on KingdomLink and would like to connect about a role or project.`
      : `Hi ${firstName}, I found your business on KingdomLink and would like to ask about your services.`;
  const whatsappUrl = buildWhatsAppUrl(profile.phone_whatsapp, whatsappMessage);
  const telUrl = buildTelUrl(profile.phone_whatsapp);
  const safePortfolioUrl = getSafePortfolioUrl(profile.portfolio_url);
  const cleanEmail = profile.email?.trim() || null;

  const cvData = {
    fullName: profile.full_name,
    headline: profile.headline,
    category: profile.category,
    phoneWhatsapp: profile.phone_whatsapp,
    yearsExperience: profile.years_experience,
    serviceAreas: profile.service_areas,
    bio: profile.bio,
    pastJobs: profile.past_jobs,
    email: profile.email,
    portfolioUrl: profile.portfolio_url,
    skills: profile.skills,
    education: profile.education,
    availability: profile.availability,
  };

  const cvUrl = isAllowedCvUrl(profile.cv_url) ? profile.cv_url : null;

  function renderCvAction(fullWidth = false) {
    if (cvUrl) {
      return (
        <a
          href={cvUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-5 text-sm font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97] ${
            fullWidth ? "" : "md:w-auto"
          }`}
        >
          <FileText className="h-4 w-4 text-brand-navy" aria-hidden="true" />
          <span>Download CV (PDF)</span>
        </a>
      );
    }

    return (
      <div className={fullWidth ? "w-full [&_button]:w-full" : undefined}>
        <GeneratedCvButton cvData={cvData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 pb-28 sm:px-6 sm:pt-10 md:pb-12">
      {/* Top Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5 sm:gap-3">
        <BackToDirectoryLink />

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ProfileSaveButton
            profileId={profile.id}
            fullName={profile.full_name}
          />
          <ShareProfileButton
            fullName={profile.full_name}
            headline={profile.headline}
            slug={profile.slug}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* Left Column */}
        <div className="min-w-0 space-y-5 sm:space-y-6">
          {/* Main Profile Header Card */}
          <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl">
            {/* Signature Royal Navy Editorial Cover Band */}
            <div className="relative h-20 overflow-hidden border-b border-brand-gold/25 bg-gradient-to-r from-[#0B2444] via-[#103059] to-[#081C36] sm:h-24">
              <svg
                aria-hidden="true"
                viewBox="0 0 480 480"
                fill="none"
                className="pointer-events-none absolute -right-16 -bottom-24 h-[210px] w-[210px] text-brand-gold-light opacity-25 sm:-right-10 sm:-bottom-28 sm:h-[270px] sm:w-[270px]"
              >
                <circle
                  cx="240"
                  cy="240"
                  r="228"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
                <circle
                  cx="240"
                  cy="240"
                  r="172"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
                <circle
                  cx="240"
                  cy="240"
                  r="116"
                  stroke="currentColor"
                  strokeWidth="1.25"
                />
              </svg>
            </div>

            <div className="px-4 pb-5 sm:px-8 sm:pb-8">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:gap-x-5">
                <div className="relative z-[1] -mt-9 sm:row-span-2 sm:-mt-12">
                  {profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={
                        optimizeImageUrl(profile.avatar_url, "avatar") ??
                        profile.avatar_url
                      }
                      alt={profile.full_name}
                      className="size-[72px] shrink-0 rounded-full bg-bg-surface object-cover object-top shadow-sm ring-4 ring-white sm:size-24"
                    />
                  ) : (
                    <div
                      className={`flex size-[72px] shrink-0 items-center justify-center rounded-full text-lg font-bold shadow-sm ring-4 ring-white sm:size-24 sm:text-2xl ${
                        profile.track === "corporate"
                          ? "bg-brand-gold-soft text-brand-gold-text"
                          : "bg-brand-primary-soft text-brand-navy"
                      }`}
                    >
                      {getInitials(profile.full_name)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 pt-2.5 sm:pt-3.5">
                  <h1 className="break-words [overflow-wrap:anywhere] text-balance text-xl font-bold tracking-tight text-brand-navy sm:text-3xl">
                    {profile.full_name}
                  </h1>
                  <p className="mt-0.5 break-words [overflow-wrap:anywhere] text-pretty text-sm font-medium text-ink-primary/85 sm:mt-1 sm:text-lg">
                    {profile.headline}
                  </p>
                </div>

                <div className="col-span-2 min-w-0 space-y-2.5 sm:col-span-1 sm:col-start-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
                  <span className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-bg-subtle px-2.5 py-1 text-brand-navy">
                    <CategoryIcon
                      category={profile.category}
                      className="h-3.5 w-3.5 shrink-0 text-brand-navy"
                    />
                    <span className="min-w-0 break-words">{profile.category}</span>
                  </span>

                  <span className="max-w-full break-words rounded-lg bg-bg-subtle px-2.5 py-1 text-ink-muted tabular-nums">
                    {profile.years_experience <= 0
                      ? "Under 1 yr experience"
                      : `${profile.years_experience} ${
                          profile.years_experience === 1 ? "yr" : "yrs"
                        } experience`}
                  </span>

                  {profile.is_verified ? (
                    <span className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg bg-brand-lime-soft px-2.5 py-1 font-semibold text-brand-lime-text">
                      <BadgeCheck
                        className="h-3.5 w-3.5 shrink-0 text-brand-signal"
                        aria-hidden="true"
                      />
                      <span>Verified Member</span>
                    </span>
                  ) : null}

                  {profile.recommendation_count > 0 ? (
                    <span className="inline-flex max-w-full items-center gap-1.5 break-words rounded-lg border border-brand-gold-border bg-brand-gold-soft px-2.5 py-1 font-semibold text-brand-gold-text tabular-nums">
                      <Star
                        className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                      <span>
                        {avgFormatted} ({profile.recommendation_count}{" "}
                        {profile.recommendation_count === 1
                          ? "rating"
                          : "ratings"}
                        )
                      </span>
                    </span>
                  ) : null}

                  {(profile.availability ?? []).map((item) => (
                    <span
                      key={item}
                      className="max-w-full break-words rounded-lg border border-brand-navy/15 bg-brand-primary-soft px-2.5 py-1 text-brand-navy"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                {profile.service_areas.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 lg:hidden">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    {profile.service_areas.map((area) => (
                      <span
                        key={area}
                        className="max-w-full break-words rounded-md border border-border-hairline bg-bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-primary"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                ) : null}

                {cleanEmail || safePortfolioUrl ? (
                  <div className="flex flex-wrap items-center gap-2 lg:hidden">
                    {cleanEmail ? (
                      <a
                        href={`mailto:${cleanEmail}`}
                        className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-lg border border-border-hairline bg-bg-subtle px-3 text-xs font-medium text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                      >
                        <Mail
                          className="h-3.5 w-3.5 shrink-0 text-brand-navy"
                          aria-hidden="true"
                        />
                        <span className="truncate">{cleanEmail}</span>
                      </a>
                    ) : null}

                    {safePortfolioUrl ? (
                      <a
                        href={safePortfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-lg border border-border-hairline bg-bg-subtle px-3 text-xs font-medium text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 text-brand-navy"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {formatDisplayUrl(safePortfolioUrl)}
                        </span>
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Tablet Contact & CV Action Bar (< lg, >= md) */}
            <div className="mt-6 hidden border-t border-border-hairline pt-6 md:flex md:flex-wrap md:items-center md:gap-3 lg:hidden">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-cta-sheen inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-whatsapp px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </a>

              <a
                href={telUrl}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-5 text-base font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
              >
                <Phone className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                <span>Call</span>
              </a>

              {renderCvAction()}
            </div>

            {/* Mobile CV Action inside Profile Card (< md) — corporate track only */}
            {profile.track === "corporate" ? (
              <div className="mt-4 border-t border-border-hairline pt-4 md:hidden">
                {renderCvAction()}
              </div>
            ) : null}
            </div>
          </section>

          {/* About / Summary Section */}
          {profile.bio.trim() ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                <Building2
                  className="h-5 w-5 shrink-0 text-brand-navy/80"
                  aria-hidden="true"
                />
                <span>
                  {profile.track === "corporate"
                    ? "Summary"
                    : "About this business"}
                </span>
              </h2>
              <p className="mt-3 break-words [overflow-wrap:anywhere] whitespace-pre-line text-pretty text-sm leading-relaxed text-ink-primary sm:text-base">
                {profile.bio}
              </p>
            </section>
          ) : null}

          {/* Skills & Tools */}
          {(profile.skills ?? []).length > 0 ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                <Layers
                  className="h-5 w-5 shrink-0 text-brand-navy/80"
                  aria-hidden="true"
                />
                <span>Skills &amp; Tools</span>
              </h2>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="max-w-full break-words rounded-lg border border-border-hairline bg-bg-subtle/80 px-3 py-1.5 text-sm font-medium text-brand-navy"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {/* Recent Jobs / Projects & Experience */}
          {profile.past_jobs.length > 0 ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                <Briefcase
                  className="h-5 w-5 shrink-0 text-brand-navy/80"
                  aria-hidden="true"
                />
                <span>
                  {profile.track === "corporate"
                    ? "Projects & Experience"
                    : "Recent jobs"}
                </span>
              </h2>
              <div className="mt-4 space-y-4">
                {profile.past_jobs.map((job, idx) => (
                  <div
                    key={`${job.title}-${idx}`}
                    className="min-w-0 border-l-2 border-brand-gold pl-4"
                  >
                    <h3 className="break-words [overflow-wrap:anywhere] text-balance text-base font-semibold text-brand-navy">
                      {job.title}
                    </h3>
                    <p className="mt-1 break-words [overflow-wrap:anywhere] text-pretty text-sm leading-relaxed text-ink-muted">
                      {job.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Education & Certifications */}
          {profile.education?.trim() ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                <GraduationCap
                  className="h-5 w-5 shrink-0 text-brand-navy/80"
                  aria-hidden="true"
                />
                <span>Education &amp; Certifications</span>
              </h2>
              <p className="mt-3 break-words [overflow-wrap:anywhere] whitespace-pre-line text-pretty text-sm leading-relaxed text-ink-primary sm:text-base">
                {profile.education.trim()}
              </p>
            </section>
          ) : null}

          {/* Work Photo Gallery */}
          {profile.work_photos.length > 0 ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6 sm:p-8">
              <h2 className="mb-4 flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                <Images
                  className="h-5 w-5 shrink-0 text-brand-navy/80"
                  aria-hidden="true"
                />
                <span>Work photos</span>
              </h2>
              <WorkPhotoGallery
                photos={profile.work_photos}
                memberName={profile.full_name}
              />
            </section>
          ) : null}

          {/* Mobile PDF Profile Action Card (< md) — trade track */}
          {profile.track !== "corporate" ? (
            <section className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-4 md:hidden">
              {renderCvAction(true)}
            </section>
          ) : null}

          {/* Ratings */}
          <section
            id="vouch-section"
            className="liquid-glass-card min-w-0 scroll-mt-24 overflow-hidden rounded-2xl p-6 sm:p-8"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-brand-navy">
                  <Star
                    className="h-5 w-5 shrink-0 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                  <span>Ratings</span>
                </h2>
                {recommendations.length > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-brand-gold-border bg-brand-gold-soft px-2.5 py-0.5 text-xs font-semibold text-brand-gold-text tabular-nums">
                    {avgFormatted} · {recommendations.length}{" "}
                    {recommendations.length === 1 ? "rating" : "ratings"}
                  </span>
                ) : null}
              </div>
              <RecommendModal
                profileId={profile.id}
                memberName={profile.full_name}
              />
            </div>

            {recommendations.length === 0 ? (
              <p className="mt-3 text-pretty text-sm text-ink-muted">
                Worked with {firstName}? Be the first to leave a rating.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {recommendations.map((rec) => {
                  const recRating = Math.min(
                    5,
                    Math.max(1, Number(rec.rating ?? 5)),
                  );
                  return (
                    <div
                      key={rec.id}
                      className="min-w-0 rounded-xl border border-border-hairline bg-bg-subtle/60 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <div
                            className="inline-flex shrink-0 items-center gap-0.5"
                            aria-label={`${recRating} out of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= recRating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-ink-muted/30"
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                            <span className="ml-1 text-xs font-semibold text-brand-navy tabular-nums">
                              {recRating}.0
                            </span>
                          </div>
                          <p className="min-w-0 break-words [overflow-wrap:anywhere] text-sm font-semibold text-brand-navy">
                            {rec.recommender_name}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                          {new Date(rec.created_at).toLocaleDateString(
                            "en-NG",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            },
                          )}
                        </span>
                      </div>
                      {rec.note ? (
                        <p className="mt-1.5 break-words [overflow-wrap:anywhere] text-pretty text-sm leading-relaxed text-ink-primary">
                          {rec.note}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Contact & Actions Column (Desktop lg+) */}
        <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:block">
          <div className="liquid-glass-card min-w-0 overflow-hidden rounded-2xl p-6">
            <h2 className="text-balance text-base font-semibold text-brand-navy">
              Connect with {firstName}
            </h2>

            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-cta-sheen inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </a>

              <a
                href={telUrl}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-5 text-base font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
              >
                <Phone className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                <span>Call</span>
              </a>

              {renderCvAction(true)}
            </div>

            {/* Community Trust Note + Quick Vouch Jump */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-brand-gold-border bg-brand-gold-soft/80 px-3.5 py-2.5">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold-text"
                aria-hidden="true"
              />
              <p className="text-xs font-medium leading-snug text-brand-navy">
                Direct WhatsApp &amp; phone — no middleman fees
              </p>
            </div>

            <a
              href="#vouch-section"
              className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-bg-subtle/60 px-3 text-xs font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
            >
              <Star
                className="h-3.5 w-3.5 text-brand-navy/80"
                aria-hidden="true"
              />
              <span>Rate {firstName}</span>
            </a>

            {profile.service_areas.length > 0 ? (
              <div className="mt-5 border-t border-border-hairline pt-5">
                <p className="text-xs font-semibold text-ink-muted">
                  Service areas
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                  {profile.service_areas.map((area) => (
                    <span
                      key={area}
                      className="max-w-full break-words rounded-md border border-border-hairline bg-bg-subtle px-2.5 py-0.5 text-xs font-medium text-ink-primary"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {cleanEmail || safePortfolioUrl ? (
              <div className="mt-5 border-t border-border-hairline pt-5">
                <p className="text-xs font-semibold text-ink-muted">
                  Links &amp; email
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  {cleanEmail ? (
                    <a
                      href={`mailto:${cleanEmail}`}
                      className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-border-hairline bg-bg-subtle px-3 text-xs font-medium text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                    >
                      <Mail
                        className="h-3.5 w-3.5 shrink-0 text-brand-navy"
                        aria-hidden="true"
                      />
                      <span className="truncate">{cleanEmail}</span>
                    </a>
                  ) : null}

                  {safePortfolioUrl ? (
                    <a
                      href={safePortfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-border-hairline bg-bg-subtle px-3 text-xs font-medium text-ink-primary transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:border-brand-navy/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-brand-navy active:scale-[0.97]"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-brand-navy"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {formatDisplayUrl(safePortfolioUrl)}
                      </span>
                    </a>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      <p className="mt-8 text-pretty text-center text-xs text-ink-muted">
        Is this your listing? Use your saved private edit link to update or
        pause it, or contact the KingdomLink team if you lost your link.
      </p>

      {/* Floating Liquid Glass Action Dock (Mobile) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="pointer-events-auto liquid-glass-chrome mx-auto flex max-w-md items-center gap-2 rounded-2xl p-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="liquid-cta-sheen inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-whatsapp-hover active:scale-[0.97]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={telUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border-hairline bg-bg-surface px-5 text-base font-semibold text-brand-navy transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy [@media(hover:hover)_and_(pointer:fine)]:hover:bg-bg-subtle active:scale-[0.97]"
          >
            <Phone className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            <span>Call</span>
          </a>
        </div>
      </div>
    </div>
  );
}
