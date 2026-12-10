function getConfiguredSupabaseHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function getConfiguredCloudinaryCloud(): string | null {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  return cloud ? cloud.toLowerCase() : null;
}

function isSupabaseStoragePath(
  parsed: URL,
  allowedBuckets: readonly string[],
): boolean {
  const configuredHost = getConfiguredSupabaseHost();
  const host = parsed.hostname.toLowerCase();

  const hostMatches = configuredHost
    ? host === configuredHost
    : host.endsWith(".supabase.co");

  if (!hostMatches) return false;

  return allowedBuckets.some((bucket) =>
    parsed.pathname.startsWith(`/storage/v1/object/public/${bucket}/`),
  );
}

function isCloudinaryImageUrl(parsed: URL): boolean {
  if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") return false;
  const cloud = getConfiguredCloudinaryCloud();
  if (cloud) {
    return parsed.pathname.toLowerCase().startsWith(`/${cloud}/image/upload/`);
  }
  return parsed.pathname.includes("/image/upload/");
}

/**
 * Validates that an image URL (avatar or work photo) is strictly HTTPS
 * and hosted on our trusted Cloudinary account or Supabase Storage buckets.
 */
export function isAllowedImageUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return false;
    return (
      isCloudinaryImageUrl(parsed) ||
      isSupabaseStoragePath(parsed, ["avatars", "work-photos"])
    );
  } catch {
    return false;
  }
}

/**
 * Validates that a CV URL is strictly HTTPS and hosted in our Supabase `cvs` bucket.
 */
export function isAllowedCvUrl(raw: string | null | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return false;
    return isSupabaseStoragePath(parsed, ["cvs"]);
  } catch {
    return false;
  }
}
