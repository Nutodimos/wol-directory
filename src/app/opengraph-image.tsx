import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export const runtime = "nodejs";
export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function KingdomLinkMark({ sizePx }: { sizePx: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={sizePx}
      height={sizePx}
      fill="none"
    >
      <rect width="64" height="64" rx="16" fill="#064E29" />
      <circle cx="32" cy="12.5" r="2.6" fill="#D82020" />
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
        stroke="#064E29"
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
        stroke="#064E29"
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

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F6F9F7",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Header: Brand Mark + Name */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <KingdomLinkMark sizePx={68} />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "24px",
                  fontWeight: 700,
                  color: "#064E29",
                  letterSpacing: "-0.01em",
                }}
              >
                {SITE_NAME}
              </span>
              <span
                style={{
                  fontSize: "16px",
                  color: "#4B5951",
                  marginTop: "2px",
                }}
              >
                {SITE_TAGLINE}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#E7F5EC",
              color: "#064E29",
              borderRadius: "999px",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Business & Talent Directory
          </div>
        </div>

        {/* Center Hero Copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              color: "#111814",
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Find trusted businesses & talent in the Kingdom community
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#4B5951",
              lineHeight: 1.4,
            }}
          >
            Book a caterer, plumber, designer, or full-time hire across Lagos
            and nationwide. Message members directly on WhatsApp.
          </div>
        </div>

        {/* Footer: Category Pills + WhatsApp Signal */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #DCE5DF",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "12px" }}>
            {["Catering", "Tech & Design", "Trades", "Fashion", "Services"].map(
              (label) => (
                <div
                  key={label}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #DCE5DF",
                    borderRadius: "999px",
                    padding: "8px 18px",
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#4B5951",
                  }}
                >
                  {label}
                </div>
              ),
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#15803D",
              color: "#FFFFFF",
              borderRadius: "14px",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Direct on WhatsApp
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
