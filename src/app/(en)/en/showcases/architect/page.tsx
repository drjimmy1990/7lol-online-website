import type { Metadata } from "next";
import { KineticArchitectShowcase } from "@/components/showcases/architect-showcase";

export const metadata: Metadata = {
  title: "01 Kinetic Architect Showcase | 7lol.online",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishArchitectShowcasePage() {
  return <KineticArchitectShowcase />;
}
