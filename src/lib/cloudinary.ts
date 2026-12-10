export type ImageVariant = "avatar" | "card" | "gallery" | "full" | "og";

const VARIANT_TRANSFORMS: Record<ImageVariant, string> = {
  avatar: "c_fill,g_face,w_240,h_240,f_auto,q_auto",
  card: "c_fill,g_auto,w_640,h_400,f_auto,q_auto",
  gallery: "c_fill,g_auto,w_720,h_540,f_auto,q_auto",
  full: "c_limit,w_1400,f_auto,q_auto",
  og: "c_fill,g_face,w_800,h_800,f_jpg,q_auto",
};

export function getCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const uploadPreset =
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() ?? "";
  return { cloudName, uploadPreset };
}

export function isCloudinaryConfigured(): boolean {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  return Boolean(cloudName && uploadPreset);
}

/**
 * Injects Cloudinary delivery transforms for `res.cloudinary.com` URLs.
 * Non-Cloudinary URLs (e.g. existing Supabase Storage URLs) are returned unchanged.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  variant: ImageVariant,
): string | null {
  if (!url) return null;
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) {
    return url;
  }

  const marker = "/image/upload/";
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);

  // Skip only if a Cloudinary transform segment (e.g. c_fill,w_400) is already present.
  const firstSegment = rest.split("/")[0] ?? "";
  if (
    firstSegment.includes(",") ||
    /^(?:c|w|h|f|q|g|e|t|ar|dpr)_/.test(firstSegment)
  ) {
    return url;
  }

  return `${prefix}${VARIANT_TRANSFORMS[variant]}/${rest}`;
}
