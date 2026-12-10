import type { PastJob } from "@/types/database";
import { formatDisplayPhone } from "@/lib/phone";
import { CHURCH_LOCATION } from "@/lib/constants";

export interface TradespersonCvData {
  fullName: string;
  headline: string;
  category: string;
  phoneWhatsapp: string;
  yearsExperience: number;
  serviceAreas: string[];
  bio?: string;
  pastJobs: PastJob[];
  email?: string | null;
  portfolioUrl?: string | null;
  skills?: string[];
  education?: string | null;
  availability?: string[];
}

export type MemberCvData = TradespersonCvData;

function formatExperience(years: number): string {
  if (years <= 0) return "Entry-level";
  if (years === 1) return "1 year";
  return `${years} years`;
}

function cleanDisplayUrl(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
}

/**
 * Sanitizes text for jsPDF's standard WinAnsi Helvetica encoding so symbols
 * like Naira (₦), smart quotes, non-breaking spaces, or emojis never garble.
 */
function sanitizePdfText(raw: string): string {
  return raw
    .replace(/₦/g, "NGN ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2011]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    // Strip surrogate-pair emojis and unsupported non-Latin-1 symbols
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Generates a clean, ATS-friendly single-column A4 PDF profile/CV (no photo)
 * strictly on the client side using dynamically imported jsPDF.
 */
export async function downloadTradespersonCv(
  data: TradespersonCvData,
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
    orientation: "portrait",
  });

  const pageWidth = 210;
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;
  const maxContentY = 274;
  const generatedDate = new Date().toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  let y = 20;

  function drawFooter() {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, 280, pageWidth - marginX, 280);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(
        `Well of Life Business & Talent Directory · ${CHURCH_LOCATION}`,
      ),
      marginX,
      285.5,
    );
    doc.text(generatedDate, pageWidth - marginX, 285.5, { align: "right" });
  }

  function ensureSpace(neededMm: number) {
    if (y + neededMm > maxContentY) {
      drawFooter();
      doc.addPage();
      y = 20;
    }
  }

  function drawSectionHeading(title: string) {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(19, 6, 86);
    doc.text(sanitizePdfText(title).toUpperCase(), marginX, y);
    y += 1.8;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5.2;
  }

  function drawWrappedText(
    text: string,
    x: number,
    width: number,
    lineHeight: number,
  ) {
    const lines = doc.splitTextToSize(sanitizePdfText(text), width) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
  }

  function drawLabeledRow(label: string, value: string, labelOffsetMm: number) {
    const cleanValue = sanitizePdfText(value);
    if (!cleanValue) return;

    const valueWidth = contentWidth - labelOffsetMm;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const valueLines = doc.splitTextToSize(cleanValue, valueWidth) as string[];
    const totalHeight = Math.max(5, valueLines.length * 4.6);
    ensureSpace(totalHeight);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(label, marginX, y);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    for (const line of valueLines) {
      ensureSpace(4.6);
      doc.text(line, marginX + labelOffsetMm, y);
      y += 4.6;
    }
    y += 0.6;
  }

  // --- HEADER (ATS-friendly white background, crisp dark typography) ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(15, 23, 42);
  drawWrappedText(
    data.fullName.trim() || "Member Profile",
    marginX,
    contentWidth,
    7.2,
  );

  if (data.headline.trim()) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11.5);
    doc.setTextColor(19, 6, 86);
    drawWrappedText(data.headline.trim(), marginX, contentWidth, 5.4);
  }

  // Contact & Links bar
  const contactItems: string[] = [];
  if (data.phoneWhatsapp.trim()) {
    contactItems.push(formatDisplayPhone(data.phoneWhatsapp));
  }
  if (data.email?.trim()) {
    contactItems.push(data.email.trim());
  }
  if (data.serviceAreas.length > 0) {
    contactItems.push(data.serviceAreas.slice(0, 3).join(", "));
  }
  if (data.portfolioUrl?.trim()) {
    contactItems.push(cleanDisplayUrl(data.portfolioUrl));
  }

  if (contactItems.length > 0) {
    y += 0.8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(71, 85, 105);
    drawWrappedText(contactItems.join("  |  "), marginX, contentWidth, 4.5);
  }

  // Primary header rule
  y += 1.5;
  doc.setDrawColor(19, 6, 86);
  doc.setLineWidth(0.6);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 8;

  // --- SUMMARY ---
  const cleanBio = data.bio?.trim();
  if (cleanBio) {
    drawSectionHeading("Summary");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.8);
    doc.setTextColor(30, 41, 59);
    const paragraphs = cleanBio.split(/\n+/).filter((p) => p.trim().length > 0);
    for (const para of paragraphs) {
      drawWrappedText(para, marginX, contentWidth, 4.6);
      y += 1.5;
    }
    y += 2.5;
  }

  // --- CORE SKILLS & PROFILE ---
  const skillsList = (data.skills ?? []).map((s) => s.trim()).filter(Boolean);
  const availList = (data.availability ?? [])
    .map((a) => a.trim())
    .filter(Boolean);

  drawSectionHeading("Core Skills & Profile");
  drawLabeledRow(
    "Field & Experience:",
    `${data.category} · ${formatExperience(data.yearsExperience)}`,
    36,
  );

  if (skillsList.length > 0) {
    drawLabeledRow("Skills & Tools:", skillsList.join(", "), 29);
  }

  if (availList.length > 0) {
    drawLabeledRow("Availability:", availList.join(", "), 25);
  }
  y += 3;

  // --- PROJECTS & EXPERIENCE ---
  if (data.pastJobs.length > 0) {
    drawSectionHeading("Projects & Experience");
    for (const job of data.pastJobs) {
      ensureSpace(12);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.2);
      doc.setTextColor(15, 23, 42);
      drawWrappedText(job.title.trim(), marginX, contentWidth, 4.8);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      drawWrappedText(
        `-  ${job.description.trim()}`,
        marginX + 1.5,
        contentWidth - 2,
        4.5,
      );
      y += 3;
    }
    y += 1.5;
  }

  // --- EDUCATION & CERTIFICATIONS ---
  const cleanEducation = data.education?.trim();
  if (cleanEducation) {
    drawSectionHeading("Education & Certifications");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.8);
    doc.setTextColor(30, 41, 59);
    const eduParagraphs = cleanEducation
      .split(/\n+/)
      .filter((p) => p.trim().length > 0);
    for (const para of eduParagraphs) {
      drawWrappedText(para, marginX, contentWidth, 4.7);
      y += 1;
    }
    y += 3;
  }

  // --- LOCATION / SERVICE AREAS ---
  if (data.serviceAreas.length > 0) {
    drawSectionHeading("Location & Service Areas");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    drawWrappedText(data.serviceAreas.join(", "), marginX, contentWidth, 4.6);
  }

  drawFooter();

  const safeName =
    data.fullName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "member";

  doc.save(`${safeName}-cv.pdf`);
}

export const downloadMemberCv = downloadTradespersonCv;
