import type { Metadata } from "next";
import { EditorialCinemaShowcase } from "@/components/showcases/cinema-showcase";

export const metadata: Metadata = {
  title: "02 السينما التحريرية — Editorial Cinema | حلول أونلاين",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicCinemaShowcasePage() {
  return <EditorialCinemaShowcase />;
}
