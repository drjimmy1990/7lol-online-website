import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/terms",
  title: "الشروط والأحكام",
  description: "شروط استخدام موقع حلول أونلاين (7lol.online) واتفاقيات التطوير المخصص وملكية الكود.",
});

export default function TermsPageAr() {
  return <LegalDocumentView locale="ar" kind="terms" />;
}
