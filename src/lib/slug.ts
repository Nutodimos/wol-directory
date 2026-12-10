const SLUG_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

function randomSuffix(length = 4): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += SLUG_CHARS[bytes[i] % SLUG_CHARS.length];
  }
  return result;
}

export function generateProfileSlug(fullName: string): string {
  const base = fullName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  const prefix = base || "member";
  return `${prefix}-${randomSuffix(4)}`;
}
