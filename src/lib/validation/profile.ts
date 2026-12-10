import { z } from "zod";
import { normalizeNigerianWhatsApp } from "@/lib/phone";
import { isAllowedCvUrl, isAllowedImageUrl } from "@/lib/validation/assetUrl";

function normalizePortfolioUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const pastJobSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(100, "Title must be under 100 characters."),
  description: z
    .string()
    .trim()
    .min(5, "Add a short note on what you built or delivered (at least 5 characters).")
    .max(400, "Description must be under 400 characters."),
});

export const profileSubmissionSchema = z.object({
  track: z.enum(["corporate", "trade"]).default("trade"),
  full_name: z
    .string()
    .trim()
    .min(2, "Enter your name or business name.")
    .max(100, "Name must be under 100 characters."),
  phone_whatsapp: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = normalizeNigerianWhatsApp(val);
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: "Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567)." },
    ),
  category: z
    .string()
    .trim()
    .min(2, "Choose or type your category.")
    .max(80, "Category must be under 80 characters."),
  headline: z
    .string()
    .trim()
    .min(3, "Tell people what you do or the role you want (at least 3 characters).")
    .max(120, "Keep this under 120 characters."),
  years_experience: z.coerce
    .number()
    .int("Enter a whole number of years.")
    .min(0, "Years of experience cannot be negative.")
    .max(60, "Enter 60 or fewer years."),
  service_areas: z
    .array(z.string().trim().min(2).max(60))
    .min(1, "Select at least one location or Remote.")
    .max(12, "Select up to 12 locations."),
  bio: z
    .string()
    .trim()
    .min(10, "Write a short summary of your work or skills (at least 10 characters).")
    .max(1000, "Keep this under 1,000 characters."),
  past_jobs: z.array(pastJobSchema).max(5).default([]),
  avatar_url: z
    .string()
    .url()
    .refine((val) => isAllowedImageUrl(val), {
      message: "Invalid profile photo URL.",
    })
    .nullable()
    .optional()
    .default(null),
  work_photos: z
    .array(
      z.string().url().refine((val) => isAllowedImageUrl(val), {
        message: "Invalid work photo URL.",
      }),
    )
    .max(3)
    .default([]),
  cv_url: z
    .string()
    .url()
    .refine((val) => isAllowedCvUrl(val), {
      message: "Invalid CV file URL.",
    })
    .nullable()
    .optional()
    .default(null),
  email: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { message: "Enter a valid email address." },
    )
    .optional()
    .default(""),
  portfolio_url: z
    .string()
    .trim()
    .transform((val) => normalizePortfolioUrl(val))
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      },
      { message: "Enter a valid link (e.g. github.com/yourname)." },
    )
    .optional()
    .default(""),
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(15, "Add up to 15 skills.")
    .default([]),
  education: z
    .string()
    .trim()
    .max(300, "Keep education under 300 characters.")
    .optional()
    .default(""),
  availability: z
    .array(z.string().trim().min(2).max(40))
    .max(6)
    .default([]),
  claims_church_member: z.boolean().optional().default(false),
  website: z.string().optional().default(""),
});

export type ProfileSubmissionInput = z.infer<typeof profileSubmissionSchema>;
