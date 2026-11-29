import type { Metadata } from "next";
import { listPosts } from "@/lib/cms/repository";
import { HomeView } from "@/components/home/home-view";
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

export default async function HomePageAr() {
  const posts = await listPosts();
  return <HomeView latestPosts={posts.slice(0, 3)} />;
}
