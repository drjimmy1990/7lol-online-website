import type { Metadata } from "next";
import { LocaleRootLayout, buildRootMetadata } from "@/components/layout/locale-root-layout";

export const metadata: Metadata = buildRootMetadata("ar");

export default function ArabicRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <LocaleRootLayout locale="ar">{children}</LocaleRootLayout>;
}
