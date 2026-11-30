import type { Metadata } from "next";
import { AtelierShowcase } from "@/components/showcases/atelier-showcase";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/",
  title: "حلول أونلاين | بناء المواقع والأنظمة وبوتات AI",
  description:
    "استوديو حلول أونلاين (7lol.online): نصمم ونبرمج المواقع، تطبيقات الموبايل، أنظمة إدارة الأعمال المخصصة، وبوتات واتساب بالذكاء الاصطناعي.",
  absoluteTitle: true,
});

export default function HomePageAr() {
  return <AtelierShowcase mode="production" />;
}
