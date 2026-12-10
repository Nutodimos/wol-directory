import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/constants";

export const runtime = "nodejs";
export const alt = `${SITE_NAME} — Trusted businesses & talent from RCCG Well of Life Youth Church`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

async function loadMarkDataUri(): Promise<string | null> {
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
  const markSrc = await loadMarkDataUri();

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
          padding: "56px 64px",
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
          <div style={{ width: "160px", backgroundColor: "#C80815" }} />
          <div style={{ width: "90px", backgroundColor: "#F59E0B" }} />
          <div style={{ width: "90px", backgroundColor: "#2BB60E" }} />
        </div>

        {/* Header: Brand Mark + Church Name */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            {markSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={markSrc}
                alt=""
                width={68}
                height={68}
                style={{ objectFit: "contain" }}
              />
            ) : null}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: "#130656",
                  letterSpacing: "-0.01em",
                }}
              >
                RCCG Well of Life Youth Church
              </span>
              <span
                style={{
                  fontSize: "16px",
                  color: "#52525B",
                  marginTop: "2px",
                }}
              >
                Lekki-Epe, Lagos
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#ECEBF8",
              color: "#130656",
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
              color: "#141418",
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Find trusted businesses & talent in Well of Life
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#52525B",
              lineHeight: 1.4,
            }}
          >
            Book a caterer, plumber, designer, or full-time hire across Lekki,
            Ajah, and Lagos. Message members directly on WhatsApp.
          </div>
        </div>

        {/* Footer: Category Pills + WhatsApp Signal */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #E4E4E7",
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
                    border: "1px solid #E4E4E7",
                    borderRadius: "999px",
                    padding: "8px 18px",
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#3F3F46",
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
