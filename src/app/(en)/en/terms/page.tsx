import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/terms",
  title: "Terms of Service",
  description: "Terms of service, technical guide usage, and custom software ownership terms for 7lol.online.",
});

export default function TermsPageEn() {
  return <LegalDocumentView locale="en" kind="terms" />;
}
