import type { Metadata } from "next";
import { AtelierShowcase } from "@/components/showcases/atelier-showcase";

export const metadata: Metadata = {
  title: "✦ التصميم الجديد كلياً — Atelier 2.0",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicAtelierShowcasePage() {
  return <AtelierShowcase mode="showcase" />;
}
