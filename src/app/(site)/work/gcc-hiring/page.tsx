import type { Metadata } from "next";
import { GccHiringWork } from "@/components/work/gcc-hiring-work";
import { gccMarkup } from "@/components/work/gcc-hiring-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildProjectPageJsonLd } from "@/lib/seo/json-ld";

const TITLE = "خدمة بتوصّل السي في للشركات";
const DESCRIPTION =
  "الباحث عن شغل في الخليج بيرفع السي في ويدفع مرة واحدة، والسي في بيوصل لإيميلات التوظيف في لحد 500 شركة، وهو متابع من صفحة تتبّع. وجنبه بورد وظايف بيتحدّث لوحده.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/gcc-hiring",
  title: TITLE,
  description: DESCRIPTION,
  image: "/og/work-gcc-hiring.jpg",
});

export default function GccHiringPage() {
  return (
    <>
      <JsonLd data={buildProjectPageJsonLd({ path: "/work/gcc-hiring", title: TITLE, description: DESCRIPTION })} />
      <GccHiringWork html={gccMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}
