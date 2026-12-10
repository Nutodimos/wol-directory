import { z } from "zod";
import { normalizeNigerianWhatsApp } from "@/lib/phone";

const SPAM_URL_PATTERN = /(https?:\/\/|www\.|bit\.ly\/|t\.me\/|wa\.me\/)/i;

export const serviceRequestSchema = z.object({
  need_description: z
    .string()
    .trim()
    .min(10, "Please describe what you need (at least 10 characters).")
    .max(1000, "Description must be under 1,000 characters.")
    .refine((val) => !SPAM_URL_PATTERN.test(val), {
      message: "Please describe what you need without web links.",
    }),
  location: z
    .string()
    .trim()
    .min(2, "Enter your location or area.")
    .max(100, "Location must be under 100 characters."),
  budget_or_urgency: z
    .string()
    .trim()
    .max(160, "Keep budget or urgency under 160 characters.")
    .optional()
    .default(""),
  requester_name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(100, "Name must be under 100 characters."),
  requester_whatsapp: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = normalizeNigerianWhatsApp(val);
        return digits.length >= 10 && digits.length <= 15;
      },
      {
        message:
          "Enter a valid Nigerian WhatsApp number (e.g. 0803 123 4567).",
      },
    ),
  is_public: z.boolean().optional().default(true),
  website: z.string().optional().default(""),
});

export type ServiceRequestInput = z.infer<typeof serviceRequestSchema>;

export const pitchRequestSchema = z.object({
  profile_id: z.string().uuid("Select your listed business."),
  pitch_note: z
    .string()
    .trim()
    .max(300, "Keep your pitch note under 300 characters.")
    .optional()
    .default(""),
  website: z.string().optional().default(""),
});

export type PitchRequestInput = z.infer<typeof pitchRequestSchema>;
