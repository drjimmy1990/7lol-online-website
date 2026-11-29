import type { Metadata } from "next";
import { listPosts } from "@/lib/cms/repository";
import { HomeView } from "@/components/home/home-view";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "en",
  arPath: "/",
  title: "7lol.online | Websites, Systems, Apps & AI Bots",
  description:
    "7lol.online engineering studio: custom websites, iOS & Android apps, ERP/POS business systems, WhatsApp AI bots, and deep-tech automation.",
  absoluteTitle: true,
});

export default async function HomePageEn() {
  const posts = await listPosts();
  return <HomeView latestPosts={posts.slice(0, 3)} />;
}
