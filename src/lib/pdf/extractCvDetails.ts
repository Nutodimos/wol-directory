import { LAGOS_SERVICE_AREAS } from "@/lib/constants";

export interface ExtractedCvFields {
  fullName?: string;
  phoneWhatsapp?: string;
  email?: string;
  portfolioUrl?: string;
  headline?: string;
  yearsExperience?: number;
  serviceAreas?: string[];
  bio?: string;
  skills?: string[];
  education?: string;
}

export interface ExtractedCvResult {
  hasText: boolean;
  fields: ExtractedCvFields;
}

const PHONE_REGEX =
  /(?:\+?234[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{4}|0[789][01]\d[\s-]?\d{3}[\s-]?\d{4})/;

const EMAIL_REGEX = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

const PORTFOLIO_REGEX =
  /(?:https?:\/\/)?(?:www\.)?(?:github\.com\/[A-Za-z0-9_.-]+|linkedin\.com\/in\/[A-Za-z0-9_.-]+|behance\.net\/[A-Za-z0-9_.-]+|dribbble\.com\/[A-Za-z0-9_.-]+|[a-z0-9-]+\.(?:dev|io|vercel\.app|netlify\.app|com|ng)\/[A-Za-z0-9_./-]*)/i;

const EXPERIENCE_REGEX =
  /(\d{1,2})\+?\s+years?\s+(?:of\s+)?experience/i;

const NON_NAME_LINE_REGEX =
  /(?:curriculum\s+vitae|\bresume\b|\bcv\b|\bprofile\b|\bsummary\b|\bobjective\b|\babout\b|\bcontact\b|\baddress\b|\bphone\b|\bemail\b|\blinkedin\b|\bportfolio\b|\bexperience\b|\beducation\b|\bskills\b|https?:\/\/|www\.)/i;

const BIO_HEADING_REGEX =
  /^(?:professional\s+)?(?:summary|profile|about(?:\s+me)?|career\s+objective|objective)\s*:?\s*(.*)$/i;

const SKILLS_HEADING_REGEX =
  /^(?:technical\s+|core\s+|key\s+)?(?:skills|technologies|tools|competencies)(?:\s*&\s*tools)?\s*:?\s*(.*)$/i;

const EDUCATION_HEADING_REGEX =
  /^(?:education|academic\s+background|education\s*&\s*certifications?)\s*:?\s*(.*)$/i;

const SECTION_HEADING_REGEX =
  /^(?:work\s+experience|experience|employment(?:\s+history)?|education|academic(?:\s+background)?|skills|technical\s+skills|key\s+skills|core\s+skills|core\s+competencies|certifications?|projects?|references?|awards?|languages?|hobbies|interests?|contact)\s*:?$/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isLikelyName(line: string): boolean {
  if (line.length < 4 || line.length > 60) return false;
  if (/@|\d|,|\/|:/.test(line)) return false;
  if (NON_NAME_LINE_REGEX.test(line)) return false;
  if (!/^[A-Za-z][A-Za-z.\-\s]*[A-Za-z.]$/.test(line)) return false;

  const words = line.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 4) return false;
  return words.every((w) => /[A-Za-z]{2,}/.test(w));
}

function isLikelyHeadline(line: string): boolean {
  if (line.length < 3 || line.length > 60) return false;
  if (line.includes("@")) return false;
  if (PHONE_REGEX.test(line) || /\d{3,}/.test(line)) return false;
  if (/https?:\/\/|www\./i.test(line)) return false;
  if (SECTION_HEADING_REGEX.test(line)) return false;
  if (BIO_HEADING_REGEX.test(line) && line.split(/\s+/).length <= 2) return false;
  return /[A-Za-z]{2,}/.test(line);
}

function extractLinesFromItems(
  items: Array<{ str?: string; hasEOL?: boolean; transform?: number[] }>,
): string[] {
  const lines: string[] = [];
  let current = "";
  let lastY: number | null = null;

  for (const item of items) {
    if (typeof item.str !== "string") continue;
    const text = item.str.replace(/\s+/g, " ");
    const y = Array.isArray(item.transform) ? item.transform[5] : null;

    if (
      lastY !== null &&
      y !== null &&
      Math.abs(y - lastY) > 4 &&
      current.trim().length > 0
    ) {
      lines.push(current.trim());
      current = "";
    }

    if (text.trim().length > 0) {
      if (current.length > 0 && !current.endsWith(" ") && !text.startsWith(" ")) {
        current += " ";
      }
      current += text;
    }

    if (item.hasEOL && current.trim().length > 0) {
      lines.push(current.trim());
      current = "";
    }

    if (y !== null) {
      lastY = y;
    }
  }

  if (current.trim().length > 0) {
    lines.push(current.trim());
  }

  return lines.map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
}

function extractSectionBlock(
  lines: string[],
  headingRegex: RegExp,
  maxChars: number,
  maxLines = 4,
): string | undefined {
  for (let i = 0; i < lines.length; i += 1) {
    const match = lines[i].match(headingRegex);
    if (!match) continue;

    const chunks: string[] = [];
    const inlineRemainder = match[1]?.trim();
    if (inlineRemainder) {
      chunks.push(inlineRemainder);
    }

    let totalLen = chunks.join(" ").length;
    let added = 0;
    for (
      let j = i + 1;
      j < lines.length && totalLen < maxChars && added < maxLines;
      j += 1
    ) {
      const nextLine = lines[j];
      if (SECTION_HEADING_REGEX.test(nextLine)) break;
      chunks.push(nextLine);
      totalLen += nextLine.length + 1;
      added += 1;
    }

    const joined = chunks.join(" ").replace(/\s+/g, " ").trim();
    if (joined.length < 4) continue;
    if (joined.length <= maxChars) return joined;

    const sliced = joined.slice(0, maxChars);
    const lastSpace = sliced.lastIndexOf(" ");
    return (lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim();
  }

  return undefined;
}

function extractSkills(lines: string[]): string[] | undefined {
  const block = extractSectionBlock(lines, SKILLS_HEADING_REGEX, 260, 4);
  if (!block) return undefined;

  const rawTokens = block
    .split(/[,|•·;/]/)
    .map((s) => s.replace(/^[-–—*]\s*/, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 32 && !/\d{5,}/.test(s));

  const unique: string[] = [];
  for (const token of rawTokens) {
    if (!unique.some((u) => u.toLowerCase() === token.toLowerCase())) {
      unique.push(token);
    }
    if (unique.length >= 10) break;
  }

  return unique.length > 0 ? unique : undefined;
}

export async function extractCvDetails(
  file: File,
): Promise<ExtractedCvResult> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    try {
      const pageCount = Math.min(2, pdf.numPages);
      const allLines: string[] = [];

      for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();
        const pageLines = extractLinesFromItems(
          content.items as Array<{
            str?: string;
            hasEOL?: boolean;
            transform?: number[];
          }>,
        );
        allLines.push(...pageLines);
      }

      const fullText = allLines.join("\n").trim();
      if (fullText.length < 10) {
        return { hasText: false, fields: {} };
      }

      const fields: ExtractedCvFields = {};

      // 1. Nigerian WhatsApp / phone number
      const phoneMatch = fullText.match(PHONE_REGEX);
      if (phoneMatch) {
        fields.phoneWhatsapp = phoneMatch[0].replace(/\s+/g, " ").trim();
      }

      // 2. Email
      const emailMatch = fullText.match(EMAIL_REGEX);
      if (emailMatch) {
        fields.email = emailMatch[0].trim();
      }

      // 3. Portfolio / GitHub / LinkedIn URL
      const portfolioMatch = fullText.match(PORTFOLIO_REGEX);
      if (portfolioMatch) {
        const rawUrl = portfolioMatch[0].trim();
        fields.portfolioUrl = /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : `https://${rawUrl}`;
      }

      // 4. Full name & headline near top of page 1
      const topLines = allLines.slice(0, 12);
      const nameIndex = topLines.findIndex((line) => isLikelyName(line));
      if (nameIndex !== -1) {
        fields.fullName = topLines[nameIndex];
        const nextLine = topLines[nameIndex + 1];
        if (nextLine && isLikelyHeadline(nextLine)) {
          fields.headline = nextLine;
        }
      }

      // 5. Years of experience
      const expMatch = fullText.match(EXPERIENCE_REGEX);
      if (expMatch?.[1]) {
        const parsedYears = Number.parseInt(expMatch[1], 10);
        if (!Number.isNaN(parsedYears)) {
          fields.yearsExperience = Math.min(40, Math.max(0, parsedYears));
        }
      }

      // 6. Service areas
      const matchedAreas = LAGOS_SERVICE_AREAS.filter((area) => {
        const pattern = new RegExp(`\\b${escapeRegExp(area)}\\b`, "i");
        return pattern.test(fullText);
      });
      if (matchedAreas.length > 0) {
        fields.serviceAreas = matchedAreas;
      }

      // 7. Summary / Bio
      const bio = extractSectionBlock(allLines, BIO_HEADING_REGEX, 400, 6);
      if (bio && bio.length >= 15) {
        fields.bio = bio;
      }

      // 8. Skills
      const skills = extractSkills(allLines);
      if (skills) {
        fields.skills = skills;
      }

      // 9. Education
      const education = extractSectionBlock(
        allLines,
        EDUCATION_HEADING_REGEX,
        240,
        3,
      );
      if (education && education.length >= 6) {
        fields.education = education;
      }

      return { hasText: true, fields };
    } finally {
      await loadingTask.destroy();
    }
  } catch {
    return { hasText: false, fields: {} };
  }
}
