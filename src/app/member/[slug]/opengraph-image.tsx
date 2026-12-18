import { readFile } from "node:fs/promises";
import path from "node:path";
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

async function getBrandMarkDataUri(): Promise<string | null> {
  try {
    const filePath = path.join(
      process.cwd(),
      "public",
      "brand",
      "wol-official-mark.png",
    );
    const buffer = await readFile(filePath);
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

interface MemberOgProps {
  params: Promise<{ slug: string }>;
}

export default async function MemberOpenGraphImage({ params }: MemberOgProps) {
  const { slug } = await params;
  const [profile, brandMark] = await Promise.all([
    getApprovedProfileBySlug(slug),
    getBrandMarkDataUri(),
  ]);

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
            backgroundColor: "#F8F9FB",
            fontFamily: "sans-serif",
            gap: "16px",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "8px",
              backgroundColor: "#F2B729",
            }}
          />
          {brandMark ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={brandMark}
              alt=""
              width={72}
              height={72}
              style={{
                width: "72px",
                height: "72px",
                objectFit: "contain",
              }}
            />
          ) : null}
          <div
            style={{
              display: "flex",
              fontSize: "48px",
              fontWeight: 800,
              letterSpacing: "-0.02em",
            }}
          >
            <span style={{ color: "#0B2444" }}>Kingdom</span>
            <span style={{ color: "#E2A116" }}>Link</span>
          </div>
          <div style={{ fontSize: "24px", color: "#526075" }}>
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
          backgroundColor: "#F8F9FB",
          padding: "52px 64px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Warm Gold Accent Bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "8px",
            backgroundColor: "#F2B729",
          }}
        />

        {/* Top Bar: Directory Brand */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {brandMark ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brandMark}
                alt=""
                width={48}
                height={48}
                style={{
                  width: "48px",
                  height: "48px",
                  objectFit: "contain",
                }}
              />
            ) : null}
            <div
              style={{
                display: "flex",
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "-0.02em",
              }}
            >
              <span style={{ color: "#0B2444" }}>Kingdom</span>
              <span style={{ color: "#E2A116" }}>Link</span>
            </div>
          </div>

          {profile.is_verified ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: "#ECFDF3",
                border: "1px solid #BBF7D0",
                color: "#15803D",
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
            border: "1px solid #E2E8F0",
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
                border: "3px solid #E2E8F0",
              }}
            />
          ) : (
            <div
              style={{
                width: "168px",
                height: "168px",
                borderRadius: "999px",
                backgroundColor: "#0B2444",
                color: "#F6C445",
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
                color: "#0B2444",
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
                color: "#526075",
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
                  backgroundColor: "#EEF3F9",
                  color: "#0B2444",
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
                    backgroundColor: "#FDF5E2",
                    color: "#855806",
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
                    backgroundColor: "#FDF5E2",
                    border: "1px solid #F2E2BE",
                    color: "#855806",
                    borderRadius: "10px",
                    padding: "8px 16px",
                    fontSize: "19px",
                    fontWeight: 700,
                  }}
                >
                  ★ {Number(profile.average_rating || 5).toFixed(1)} (
                  {profile.recommendation_count}{" "}
                  {profile.recommendation_count === 1 ? "rating" : "ratings"})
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
              color: "#526075",
              fontWeight: 500,
            }}
          >
            {areas ? `Serving ${areas}` : SITE_TAGLINE}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#16A34A",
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
