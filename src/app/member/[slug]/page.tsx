import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ThumbsUp,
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
  const firstName = profile.full_name.trim().split(/\s+/)[0] || "there";
  const whatsappMessage =
    profile.track === "corporate"
      ? `Hi ${firstName}, I saw your profile on the Well of Life Directory and would like to connect about a role or project.`
      : `Hi ${firstName}, I found your business on the Well of Life Business Directory and would like to ask about your services.`;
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
          className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97] ${
            fullWidth ? "" : "md:w-auto"
          }`}
        >
          <FileText className="h-4 w-4 text-brand-primary" aria-hidden="true" />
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
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10 md:pb-12">
      {/* Top Bar */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <BackToDirectoryLink />

        <ShareProfileButton
          fullName={profile.full_name}
          headline={profile.headline}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        {/* Left Column */}
        <div className="min-w-0 space-y-6">
          {/* Main Profile Header Card */}
          <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              {profile.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={
                    optimizeImageUrl(profile.avatar_url, "avatar") ??
                    profile.avatar_url
                  }
                  alt={profile.full_name}
                  className="h-24 w-24 shrink-0 rounded-full object-cover ring-1 ring-inset ring-black/5"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-2xl font-bold text-brand-primary">
                  {getInitials(profile.full_name)}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {profile.full_name}
                  </h1>
                  <p className="mt-1 text-pretty text-base font-medium text-slate-700 sm:text-lg">
                    {profile.headline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800">
                    <CategoryIcon
                      category={profile.category}
                      className="h-3.5 w-3.5 text-brand-primary"
                    />
                    <span>{profile.category}</span>
                  </span>

                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 tabular-nums">
                    {profile.years_experience <= 0
                      ? "Under 1 yr experience"
                      : `${profile.years_experience} ${
                          profile.years_experience === 1 ? "yr" : "yrs"
                        } experience`}
                  </span>

                  {profile.is_verified ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary/10 px-2.5 py-1 font-semibold text-brand-primary">
                      <BadgeCheck
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Verified WOL Member</span>
                    </span>
                  ) : null}

                  {profile.recommendation_count > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 tabular-nums">
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Vouched by {profile.recommendation_count}{" "}
                        {profile.recommendation_count === 1
                          ? "member"
                          : "members"}
                      </span>
                    </span>
                  ) : null}

                  {(profile.availability ?? []).map((item) => (
                    <span
                      key={item}
                      className="rounded-lg border border-brand-primary/15 bg-brand-primary/5 px-2.5 py-1 text-brand-primary"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                {profile.service_areas.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 lg:hidden">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    {profile.service_areas.map((area) => (
                      <span
                        key={area}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                ) : null}

                {cleanEmail || safePortfolioUrl ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1 lg:hidden">
                    {cleanEmail ? (
                      <a
                        href={`mailto:${cleanEmail}`}
                        className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97]"
                      >
                        <Mail
                          className="h-3.5 w-3.5 shrink-0 text-brand-primary"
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
                        className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97]"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 text-brand-primary"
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
            <div className="mt-6 hidden border-t border-slate-100 pt-6 md:flex md:flex-wrap md:items-center md:gap-3 lg:hidden">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-whatsapp px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </a>

              <a
                href={telUrl}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
              >
                <Phone className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>Call</span>
              </a>

              {renderCvAction()}
            </div>

            {/* Mobile CV Action inside Profile Card (< md) */}
            <div className="mt-5 border-t border-slate-100 pt-4 md:hidden">
              {renderCvAction()}
            </div>
          </section>

          {/* About / Summary Section */}
          {profile.bio.trim() ? (
            <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                {profile.track === "corporate"
                  ? "Summary"
                  : "About this business"}
              </h2>
              <p className="mt-3 whitespace-pre-line text-pretty text-sm leading-relaxed text-slate-700 sm:text-base">
                {profile.bio}
              </p>
            </section>
          ) : null}

          {/* Skills & Tools */}
          {(profile.skills ?? []).length > 0 ? (
            <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                Skills &amp; Tools
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {/* Recent Jobs / Projects & Experience */}
          {profile.past_jobs.length > 0 ? (
            <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                {profile.track === "corporate"
                  ? "Projects & Experience"
                  : "Recent jobs"}
              </h2>
              <div className="mt-4 space-y-4">
                {profile.past_jobs.map((job, idx) => (
                  <div
                    key={`${job.title}-${idx}`}
                    className="border-l-2 border-brand-primary pl-4"
                  >
                    <h3 className="text-balance text-base font-semibold text-slate-900">
                      {job.title}
                    </h3>
                    <p className="mt-1 text-pretty text-sm leading-relaxed text-slate-600">
                      {job.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Education & Certifications */}
          {profile.education?.trim() ? (
            <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
              <h2 className="flex items-center gap-2 text-balance text-lg font-semibold text-slate-900">
                <GraduationCap
                  className="h-5 w-5 text-brand-primary"
                  aria-hidden="true"
                />
                <span>Education &amp; Certifications</span>
              </h2>
              <p className="mt-3 whitespace-pre-line text-pretty text-sm leading-relaxed text-slate-700 sm:text-base">
                {profile.education.trim()}
              </p>
            </section>
          ) : null}

          {/* Work Photo Gallery */}
          {profile.work_photos.length > 0 ? (
            <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
              <h2 className="mb-4 text-balance text-lg font-semibold text-slate-900">
                Work photos
              </h2>
              <WorkPhotoGallery
                photos={profile.work_photos}
                memberName={profile.full_name}
              />
            </section>
          ) : null}

          {/* Vouched by Members */}
          <section className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)] sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-balance text-lg font-semibold text-slate-900">
                Vouched by members{" "}
                <span className="text-sm font-medium text-slate-500 tabular-nums">
                  ({recommendations.length})
                </span>
              </h2>
              <RecommendModal
                profileId={profile.id}
                memberName={profile.full_name}
              />
            </div>

            {recommendations.length === 0 ? (
              <p className="mt-3 text-pretty text-sm text-slate-600">
                Worked with {firstName}? Be the first member to vouch for their
                work.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {rec.recommender_name}
                      </p>
                      <span className="text-xs text-slate-500">
                        {new Date(rec.created_at).toLocaleDateString("en-NG", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    {rec.note ? (
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-slate-700">
                        {rec.note}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Contact & Actions Column (Desktop lg+) */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <div className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/[0.06] shadow-[0_1px_2px_rgba(20,20,24,0.04)]">
            <h2 className="text-balance text-base font-semibold text-slate-900">
              Connect with {firstName}
            </h2>

            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </a>

              <a
                href={telUrl}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
              >
                <Phone className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>Call</span>
              </a>

              {renderCvAction(true)}
            </div>

            {profile.service_areas.length > 0 ? (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Service areas
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <MapPin
                    className="h-4 w-4 shrink-0 text-slate-400"
                    aria-hidden="true"
                  />
                  {profile.service_areas.map((area) => (
                    <span
                      key={area}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {cleanEmail || safePortfolioUrl ? (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Links &amp; Email
                </p>
                <div className="mt-2.5 flex flex-col gap-2">
                  {cleanEmail ? (
                    <a
                      href={`mailto:${cleanEmail}`}
                      className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97]"
                    >
                      <Mail
                        className="h-3.5 w-3.5 shrink-0 text-brand-primary"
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
                      className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97]"
                    >
                      <ExternalLink
                        className="h-3.5 w-3.5 shrink-0 text-brand-primary"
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

      <p className="mt-8 text-pretty text-center text-xs text-slate-500">
        Is this your listing? Use your saved private edit link to update or
        pause it, or contact Youth Church executives if you lost your link.
      </p>

      {/* Sticky Bottom Contact Bar (Mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-whatsapp px-5 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-whatsapp-hover active:scale-[0.97]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={telUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-900 transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] hover:bg-slate-50 active:scale-[0.97]"
          >
            <Phone className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Call</span>
          </a>
        </div>
      </div>
    </div>
  );
}
