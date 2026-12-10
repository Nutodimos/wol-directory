/**
 * Normalize Nigerian phone numbers into digits-only E.164 format (e.g. 2348012345678).
 * Accepts formats such as:
 * - 08012345678
 * - +2348012345678
 * - 2348012345678
 * - 002348012345678
 * - 8012345678 (10 digits without leading 0)
 */
export function normalizeNigerianWhatsApp(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("00234") && digits.length >= 15) {
    return `234${digits.slice(5)}`;
  }
  if (digits.startsWith("234") && digits.length >= 13) {
    return digits;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[789][01]\d{8}$/.test(digits)) {
    return `234${digits}`;
  }

  return digits;
}

export function formatDisplayPhone(input: string): string {
  const digits = normalizeNigerianWhatsApp(input);
  if (digits.startsWith("234") && digits.length === 13) {
    const local = digits.slice(3);
    return `+234 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
  }
  return input.trim();
}

export function buildWhatsAppUrl(phone: string, text?: string): string {
  const normalized = normalizeNigerianWhatsApp(phone);
  const base = `https://wa.me/${normalized}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function buildTelUrl(phone: string): string {
  const normalized = normalizeNigerianWhatsApp(phone);
  return normalized ? `tel:+${normalized}` : "tel:";
}
