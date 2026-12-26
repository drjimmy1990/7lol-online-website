import type { Metadata } from "next";
import { HomeJourney } from "@/components/home/home-journey";
import { homeMarkup } from "@/components/home/home-markup";
import { panelsHTML, workItems } from "@/components/home/work-panels";
import { FEATURED_PROJECTS } from "@/data/projects";
import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { LAB_SITE_MAP, pickLabCards, pickLatest } from "@/lib/lab";
import { whatsappHref } from "@/lib/contact";
import { buildPageMetadata } from "@/lib/seo/config";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  locale: "ar",
  arPath: "/",
  title: "حلول أونلاين — مكتب AI، ودليل أدوات مجانية، وسيستمات على المقاس",
  description:
    "المكتب: شركة موظفينها AI وناقصها المدير. والدليل: 406 أداة مجانية مشروحة خطوة خطوة. وشروحات بالعربي من شغل حقيقي، وسيستمات ومواقع وأتمتة على المقاس.",
  absoluteTitle: true,
});

export default async function HomePage() {
  const posts = await listPosts();
  const now = new Date();
  const html = homeMarkup({
    whatsappHref: whatsappHref(),
    year: now.getFullYear(),
    latest: pickLatest(withFilmPages(posts), now.getTime()),
    panels: panelsHTML(workItems(FEATURED_PROJECTS)),
  });
  return (
    <HomeJourney
      html={html}
      data={{ work: FEATURED_PROJECTS, lab: pickLabCards(posts), labSite: LAB_SITE_MAP }}
    />
  );
}
