import type { Metadata } from "next";
import { MasterDreamShowcase } from "@/components/showcases/master-showcase";

export const metadata: Metadata = {
  title: "★ Dream Mix Flagship Composition | 7lol.online",
  robots: { index: false, follow: false, nocache: true },
};

export default function EnglishMasterShowcasePage() {
  return <MasterDreamShowcase />;
}
