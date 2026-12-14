import { ImageResponse } from "next/og";
import { getApprovedProfileBySlug } from "@/lib/data/directory";
import { optimizeImageUrl } from "@/lib/cloudinary";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { isAllowedImageUrl } from "@/lib/validation/assetUrl";

export const runtime = "nodejs";
export const alt = `${SITE_NAME} member profile`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function KingdomLinkMark({ sizePx }: { sizePx: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={sizePx}
      height={sizePx}
      fill="none"
    >
      <rect width="64" height="64" rx="16" fill="#130656" />
      <circle cx="32" cy="12.5" r="2.6" fill="#F59E0B" />
      <path
        d="M16.5 22L24 28.5L32 19.5L40 28.5L47.5 22L45 32.5H19L16.5 22Z"
        stroke="#FFFFFF"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="15.5"
        y="37"
        width="19.5"
        height="13"
        rx="6.5"
        stroke="#FFFFFF"
        strokeWidth="3.8"
      />
      <path
        d="M29 43.5A6.5 6.5 0 0 1 35.5 37"
        stroke="#130656"
        strokeWidth="7.2"
        strokeLinecap="round"
      />
      <rect
        x="29"
        y="37"
        width="19.5"
        height="13"
        rx="6.5"
        stroke="#FFFFFF"
        strokeWidth="3.8"
      />
      <path
        d="M35 43.5A6.5 6.5 0 0 1 28.5 50"
        stroke="#130656"
        strokeWidth="7.2"
        strokeLinecap="round"
      />
      <path
        d="M35 43.5A6.5 6.5 0 0 1 28.5 50"
        stroke="#FFFFFF"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface MemberOgProps {
  params: Promise<{ slug: string }>;
}

export default async function MemberOpenGraphImage({ params }: MemberOgProps) {
  const { slug } = await params;
  const profile = await getApprovedProfileBySlug(slug);

  if (!profile) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#FAFAF9",
            fontFamily: "sans-serif",
            gap: "16px",
          }}
        >
          <KingdomLinkMark sizePx={72} />
          <div style={{ fontSize: "48px", fontWeight: 800, color: "#130656" }}>
            {SITE_NAME}
          </div>
          <div style={{ fontSize: "24px", color: "#52525B" }}>
            {SITE_TAGLINE}
          </div>
        </div>
      ),
      { ...size },
    );
  }

  const safeAvatarSource = isAllowedImageUrl(profile.avatar_url)
    ? profile.avatar_url
    : null;
  const avatarUrl = optimizeImageUrl(safeAvatarSource, "og");
  const areas = profile.service_areas.slice(0, 3).join(" · ");
  const expText =
    profile.years_experience > 0
      ? `${profile.years_experience} ${profile.years_experience === 1 ? "yr" : "yrs"} exp`
      : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAFAF9",
          padding: "52px 64px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Brand Accent Strip */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "12px",
            display: "flex",
          }}
        >
          <div style={{ flex: 1, backgroundColor: "#130656" }} />
          <div style={{ width: "220px", backgroundColor: "#F59E0B" }} />
        </div>

        {/* Top Bar: Directory Brand */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <KingdomLinkMark sizePx={48} />
            <span
              style={{
                fontSize: "22px",
                fontWeight: 700,
                color: "#130656",
              }}
            >
              {SITE_NAME}
            </span>
          </div>

          {profile.is_verified ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#ECEBF8",
                color: "#130656",
                borderRadius: "999px",
                padding: "9px 20px",
                fontSize: "18px",
                fontWeight: 700,
              }}
            >
              ✓ Verified Member
            </div>
          ) : null}
        </div>

        {/* Center Member Card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "40px",
            backgroundColor: "#FFFFFF",
            border: "1px solid #E4E4E7",
            borderRadius: "28px",
            padding: "40px 44px",
          }}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt=""
              width={168}
              height={168}
              style={{
                width: "168px",
                height: "168px",
                borderRadius: "999px",
                objectFit: "cover",
                border: "3px solid #E4E4E7",
              }}
            />
          ) : (
            <div
              style={{
                width: "168px",
                height: "168px",
                borderRadius: "999px",
                backgroundColor: "#ECEBF8",
                color: "#130656",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "58px",
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {getInitials(profile.full_name)}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              flex: 1,
            }}
          >
            <div
              style={{
                fontSize: "48px",
                fontWeight: 800,
                color: "#141418",
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
              }}
            >
              {profile.full_name}
            </div>

            <div
              style={{
                fontSize: "26px",
                fontWeight: 500,
                color: "#3F3F46",
                lineHeight: 1.3,
              }}
            >
              {profile.headline}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: "12px",
                marginTop: "6px",
              }}
            >
              <div
                style={{
                  backgroundColor: "#F4F4F5",
                  color: "#141418",
                  borderRadius: "10px",
                  padding: "8px 16px",
                  fontSize: "19px",
                  fontWeight: 700,
                }}
              >
                {profile.category}
              </div>

              {expText ? (
                <div
                  style={{
                    backgroundColor: "#F4F4F5",
                    color: "#52525B",
                    borderRadius: "10px",
                    padding: "8px 16px",
                    fontSize: "19px",
                    fontWeight: 600,
                  }}
                >
                  {expText}
                </div>
              ) : null}

              {profile.recommendation_count > 0 ? (
                <div
                  style={{
                    backgroundColor: "#ECFDF5",
                    color: "#065F46",
                    borderRadius: "10px",
                    padding: "8px 16px",
                    fontSize: "19px",
                    fontWeight: 700,
                  }}
                >
                  Vouched by {profile.recommendation_count}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Footer Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontSize: "20px",
              color: "#52525B",
              fontWeight: 500,
            }}
          >
            {areas ? `Serving ${areas}` : SITE_TAGLINE}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#15803D",
              color: "#FFFFFF",
              borderRadius: "14px",
              padding: "10px 24px",
              fontSize: "19px",
              fontWeight: 700,
            }}
          >
            Connect on WhatsApp
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
