import { z } from "zod";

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

/** What the chat widget sends to /api/ask. `website` is a honeypot: people never fill it. */
export const askSchema = z.object({
  question: z.string().trim().min(3).max(1500),
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(5).max(120),
  page: z.string().trim().max(200).default("/"),
  website: z.string().max(200).optional(),
});
