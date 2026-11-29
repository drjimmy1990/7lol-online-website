import type { Metadata } from "next";
import { LocaleRootLayout, buildRootMetadata } from "@/components/layout/locale-root-layout";

export const metadata: Metadata = buildRootMetadata("en");

export default function EnglishRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <LocaleRootLayout locale="en">{children}</LocaleRootLayout>;
}
