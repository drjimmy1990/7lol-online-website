import type { Metadata } from "next";
import { SalonWork } from "@/components/work/salon-work";
import { salonMarkup } from "@/components/work/salon-markup";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/salon-os",
  title: "صالون بيحجز لوحده",
  description:
    "موقع العميلة بتحجز منه وتدفع العربون، ومساعد على الواتساب والإنستجرام بيحجز في نفس المواعيد، ولوحة واحدة للصالون بكل فروعه.",
});

export default function SalonOsPage() {
  return <SalonWork html={salonMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />;
}
