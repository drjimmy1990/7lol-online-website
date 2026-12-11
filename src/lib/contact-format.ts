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

/**
 * A mobile number for the contact form: Egypt, Saudi Arabia or the UAE, written any common way
 * (spaces, dashes, 00 or +, Arabic digits). Returns it in full international form, so the
 * «كلّمه على واتساب» link always works. A Saudi and an Emirati local number look the same
 * (05 and 8 digits), so a bare one asks for the country code instead of guessing.
 */
export function normalizePhone(raw: string): { phone: string } | { error: "format" | "country" } {
  let s = toLatinDigits(raw.trim()).replace(/[\s\-().]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  const digits = s.replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return { error: "format" };
  if (/^201[0125]\d{8}$/.test(digits)) return { phone: "+" + digits };
  if (/^01[0125]\d{8}$/.test(digits)) return { phone: "+2" + digits };
  if (/^(966|971)5\d{8}$/.test(digits)) return { phone: "+" + digits };
  if (/^0?5\d{8}$/.test(digits)) return { error: "country" };
  return { error: "format" };
}

/** An optional email: "" when left empty, null when it is not an address. */
export function normalizeEmail(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (!s) return "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 160 ? s : null;
}

/** The shortest question /api/ask accepts; the widget checks it before sending. */
export const QUESTION_MIN = 3;
