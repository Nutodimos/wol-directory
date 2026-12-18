import { z } from "zod";
import { normalizeNigerianWhatsApp } from "@/lib/phone";

export const recommendationSchema = z.object({
  profile_id: z.string().uuid("Invalid member profile."),
  recommender_name: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(100, "Name must be under 100 characters."),
  recommender_phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = normalizeNigerianWhatsApp(val);
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: "Enter a valid Nigerian phone number (e.g. 0803 123 4567)." },
    ),
  rating: z.coerce
    .number()
    .int("Please select a star rating from 1 to 5.")
    .min(1, "Please select a star rating from 1 to 5.")
    .max(5, "Rating must be between 1 and 5."),
  note: z
    .string()
    .trim()
    .max(500, "Review must be under 500 characters.")
    .optional()
    .default(""),
  website: z.string().optional().default(""),
});

export type RecommendationInput = z.infer<typeof recommendationSchema>;
