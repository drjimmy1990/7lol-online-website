import type { Metadata } from "next";
import { AtelierShowcase } from "@/components/showcases/atelier-showcase";

export const metadata: Metadata = {
  title: "✦ Brand-New Atelier 2.0",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishAtelierShowcasePage() {
  return <AtelierShowcase mode="showcase" />;
}
