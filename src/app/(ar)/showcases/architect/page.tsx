import type { Metadata } from "next";
import { KineticArchitectShowcase } from "@/components/showcases/architect-showcase";

export const metadata: Metadata = {
  title: "01 المعماري الحركي — Kinetic Architect | حلول أونلاين",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicArchitectShowcasePage() {
  return <KineticArchitectShowcase />;
}
