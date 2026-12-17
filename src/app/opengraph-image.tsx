import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/constants";

export const runtime = "nodejs";
export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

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

export default async function OpenGraphImage() {
  const brandMark = await getBrandMarkDataUri();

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
          padding: "56px 64px",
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

        {/* Header: Brand Mark + Name */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            {brandMark ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={brandMark}
                alt=""
                width={64}
                height={64}
                style={{
                  width: "64px",
                  height: "64px",
                  objectFit: "contain",
                }}
              />
            ) : (
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "16px",
                  backgroundColor: "#0B2444",
                  color: "#F2B729",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "28px",
                  fontWeight: 800,
                }}
              >
                KL
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontSize: "28px",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                }}
              >
                <span style={{ color: "#0B2444" }}>Kingdom</span>
                <span style={{ color: "#E2A116" }}>Link</span>
              </div>
              <span
                style={{
                  fontSize: "16px",
                  color: "#526075",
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
              backgroundColor: "#FDF5E2",
              border: "1px solid #F2E2BE",
              color: "#855806",
              borderRadius: "999px",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            Church Business & Talent Directory
          </div>
        </div>

        {/* Center Hero Copy */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              fontSize: "60px",
              fontWeight: 800,
              color: "#0B2444",
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Find trusted businesses & talent in the Kingdom community
          </div>
          <div
            style={{
              fontSize: "25px",
              color: "#526075",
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
            borderTop: "2px solid #E2E8F0",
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
                    border: "1px solid #E2E8F0",
                    borderRadius: "999px",
                    padding: "8px 18px",
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#0B2444",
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
              backgroundColor: "#16A34A",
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
