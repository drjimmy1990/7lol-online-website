import { CATEGORY_LABELS, FEATURED_PROJECTS, type ProjectStatus } from "@/data/projects";

/**
 * What the assistants know about the studio's work, built from the site's own data so it never says
 * more than the site does: each project's problem and what was built, and the four kinds of work.
 * No client names (the site has none), no prices, no dates. The voice assistant gets it in its
 * instructions at sync time.
 */

const STATUS: Record<ProjectStatus, string> = {
  live: "شغال عند العميل",
  beta: "في التجربة",
  demo: "نموذج تجريبي",
};

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

export function buildKnowledge(): string {
  const projects = FEATURED_PROJECTS.map(
    (p) =>
      `- «${p.title}» (${CATEGORY_LABELS[p.category]} · ${p.sector} · ${STATUS[p.status]}): ` +
      `المشكلة: ${oneLine(p.problem)} اللي اتعمل: ${oneLine(p.built)}`,
  );
  const kinds = Object.values(CATEGORY_LABELS).join("، ");
  return [`أنواع الشغل: ${kinds}.`, "", "مشاريع حقيقية عملناها (من غير أسامي العملا):", ...projects].join("\n");
}
