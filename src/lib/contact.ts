import { WHATSAPP_PHONE } from "@/lib/seo/config";

/** wa.me link for the studio's WhatsApp, or null when no number is configured. */
export function whatsappHref(): string | null {
  const phone = WHATSAPP_PHONE.replace(/\D/g, "");
  return phone ? `https://wa.me/${phone}` : null;
}
