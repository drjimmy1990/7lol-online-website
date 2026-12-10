import type { Metadata } from "next";
import { SalonWork } from "@/components/work/salon-work";
import { salonMarkup } from "@/components/work/salon-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildProjectPageJsonLd } from "@/lib/seo/json-ld";

const TITLE = "صالون بيحجز لوحده";
const DESCRIPTION =
  "موقع العميلة بتحجز منه وتدفع العربون، ومساعد على الواتساب والإنستجرام بيحجز في نفس المواعيد، ولوحة واحدة للصالون بكل فروعه.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/salon-os",
  title: TITLE,
  description: DESCRIPTION,
  image: "/og/work-salon-os.jpg",
});

export default function SalonOsPage() {
  return (
    <>
      <JsonLd data={buildProjectPageJsonLd({ path: "/work/salon-os", title: TITLE, description: DESCRIPTION })} />
      <SalonWork html={salonMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}
