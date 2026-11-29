import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/privacy",
  title: "سياسة الخصوصية وحماية البيانات",
  description: "سياسة الخصوصية وحماية بيانات العملاء والمشاريع في موقع حلول أونلاين (7lol.online).",
});

export default function PrivacyPageAr() {
  return <LegalDocumentView locale="ar" kind="privacy" />;
}
