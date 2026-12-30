import { FEATURED_PROJECTS, projectPath } from "@/data/projects";
import { listPosts } from "@/lib/cms/repository";
import { withFilmPages } from "@/lib/film-pages";
import { PRODUCTS } from "@/data/products";
import { absoluteUrl } from "@/lib/seo/config";

export const revalidate = 3600;

/** llms.txt (llmstxt.org): a short map of the site for AI assistants and answer engines. */
export async function GET() {
  const posts = withFilmPages(await listPosts());
  const projects = FEATURED_PROJECTS.filter((p) => p.hasPage);
  const line = (title: string, path: string, note?: string) =>
    `- [${title}](${absoluteUrl(path)})${note ? `: ${note.replace(/\s+/g, " ").trim()}` : ""}`;

  const body = [
    "# حلول أونلاين (7lol.online)",
    "",
    "> استوديو بيبني سيستمات على المقاس ومواقع وتطبيقات وذكاء اصطناعي وأتمتة لأصحاب البيزنس في مصر والسعودية والإمارات. أسامي العملا مستخبية، والشغل حقيقي.",
    "",
    "## الشغل",
    line("شغلنا كله", "/work"),
    ...projects.map((p) => line(p.title, projectPath(p.slug), p.problem)),
    "",
    "## المنتجات",
    ...PRODUCTS.map((p) => line(p.name, p.href, p.short)),
    "",
    "## الشروحات",
    line("كل المقالات", "/lab"),
    ...posts.map((p) => line(p.titleAr, `/lab/${p.slug}`, p.descriptionAr)),
    "",
    "## الاستوديو",
    line("عننا", "/about"),
    line("ابدأ مشروعك", "/start", "فورم قصير بيحدد نوع المشروع ونطاقه"),
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
