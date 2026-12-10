// No zod here: the chat widget imports this, and it ships to every public page.

const toLatinDigits = (s: string) =>
  s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

/** A WhatsApp/phone number (8 to 15 digits) or an email address. Arabic digits are accepted. */
export function normalizeContact(raw: string): string | null {
  const s = toLatinDigits(raw.trim());
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return s.toLowerCase();
  const digits = s.replace(/[\s\-().]/g, "");
  if (/^\+?\d{8,15}$/.test(digits)) return digits;
  return null;
}

/** The shortest question /api/ask accepts; the widget checks it before sending. */
export const QUESTION_MIN = 3;
