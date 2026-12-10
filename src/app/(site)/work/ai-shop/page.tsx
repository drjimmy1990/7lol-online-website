import type { Metadata } from "next";
import { AiShopWork } from "@/components/work/ai-shop-work";
import { aiShopMarkup } from "@/components/work/ai-shop-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildProjectPageJsonLd } from "@/lib/seo/json-ld";

const TITLE = "مساعد مبيعات بيفهم العميل";
const DESCRIPTION =
  "مساعد مبيعات على الواتساب والماسنجر والإنستجرام، بيفهم السؤال حتى لو فويس نوت، ويرشّح من المنتجات الموجودة فعلاً، وياخد الأوردر ويبعت لينك الدفع.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/ai-shop",
  title: TITLE,
  description: DESCRIPTION,
  image: "/og/work-ai-shop.jpg",
});

export default function AiShopPage() {
  return (
    <>
      <JsonLd data={buildProjectPageJsonLd({ path: "/work/ai-shop", title: TITLE, description: DESCRIPTION })} />
      <AiShopWork html={aiShopMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}
