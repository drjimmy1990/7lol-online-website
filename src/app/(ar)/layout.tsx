import type { Metadata } from "next";
import { LocaleRootLayout } from "@/components/layout/locale-root-layout";
import { buildRootMetadata } from "@/lib/seo/root-metadata";

export const metadata: Metadata = buildRootMetadata("ar");

export default function ArabicRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <LocaleRootLayout locale="ar">{children}</LocaleRootLayout>;
}
