import type { Metadata } from "next";
import { DropshipWork } from "@/components/work/dropship-work";
import { dropshipMarkup } from "@/components/work/dropship-markup";
import { whatsappHref } from "@/lib/contact";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/config";
import { buildProjectPageJsonLd } from "@/lib/seo/json-ld";

const TITLE = "متجر بيبيع من غير مخزن";
const DESCRIPTION =
  "منصة للتجار على سلة وزد: بيدوّروا في منتجات AliExpress وCJ، ويحطوا مكسبهم، والمنتج ينزل في متجرهم بضغطة. وطلبات سلة بتوصل لوحة واحدة.";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/work/dropship",
  title: TITLE,
  description: DESCRIPTION,
  image: "/og/work-dropship.jpg",
});

export default function DropshipPage() {
  return (
    <>
      <JsonLd data={buildProjectPageJsonLd({ path: "/work/dropship", title: TITLE, description: DESCRIPTION })} />
      <DropshipWork html={dropshipMarkup({ whatsappHref: whatsappHref(), year: new Date().getFullYear() })} />
    </>
  );
}
