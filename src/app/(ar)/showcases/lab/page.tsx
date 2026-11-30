import type { Metadata } from "next";
import { InteractiveLabShowcase } from "@/components/showcases/lab-showcase";

export const metadata: Metadata = {
  title: "03 مختبر الأنظمة الحي — Interactive Systems Lab | حلول أونلاين",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicLabShowcasePage() {
  return <InteractiveLabShowcase />;
}
