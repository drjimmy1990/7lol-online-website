import type { Metadata } from "next";
import { HomePage } from "@/components/home/home-page";
import { homeMarkup } from "@/components/home/home-markup";
import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { pickLatest } from "@/lib/lab";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/",
  title: "حلول أونلاين — مكتب AI، ودليل أدوات مجانية، وسيستمات على المقاس",
  description:
    "المكتب: فريق موظفين AI على جهازك، وإنت المدير. والدليل: 406 أداة مجانية مشروحة خطوة خطوة. وشروحات بالعربي من شغل حقيقي، وسيستمات ومواقع وأتمتة على المقاس.",
  absoluteTitle: true,
});

export default async function Page() {
  const posts = await listPosts();
  const now = new Date();
  return (
    <HomePage
      html={homeMarkup({
        whatsappHref: whatsappHref(),
        year: now.getFullYear(),
        latest: pickLatest(withFilmPages(posts), now.getTime()),
      })}
    />
  );
}
