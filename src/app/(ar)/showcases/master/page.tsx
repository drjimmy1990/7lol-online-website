import type { Metadata } from "next";
import { MasterDreamShowcase } from "@/components/showcases/master-showcase";

export const metadata: Metadata = {
  title: "★ التركيبة المختارة — Dream Mix | حلول أونلاين",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicMasterShowcasePage() {
  return <MasterDreamShowcase />;
}
