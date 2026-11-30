import type { Metadata } from "next";
import { ShowcasesHubView } from "@/components/showcases/showcases-hub-view";

export const metadata: Metadata = {
  title: "مختبر عروض التصميم التفاعلية | حلول أونلاين",
  description: "استكشف وقارن بين 3 تجارب تفاعلية بالسكرول لاختيار واجهة حلول أونلاين الرئيسية.",
  robots: { index: false, follow: false, nocache: true },
};

export default function ArabicShowcasesHubPage() {
  return <ShowcasesHubView />;
}
