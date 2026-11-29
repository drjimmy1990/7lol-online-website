import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { buildPageMetadata } from "@/lib/seo/config";

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/privacy",
  title: "Privacy Policy",
  description: "Privacy policy and client project inquiry data protection standards for 7lol.online.",
});

export default function PrivacyPageEn() {
  return <LegalDocumentView locale="en" kind="privacy" />;
}
