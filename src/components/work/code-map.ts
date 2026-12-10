import { FEATURED_PROJECTS } from "@/data/projects";

const fmt = (n: number) => n.toLocaleString("en-US");

/** The label over a project's hero drawing: it says the dots are the project's real code. */
export function codeMapHTML(slug: string): string {
  const p = FEATURED_PROJECTS.find((x) => x.slug === slug);
  if (!p) return "";
  const { parts, files, flows } = p.code;
  return `<div class="w-cmap"><b><i></i>خريطة الكود الحقيقي</b><span><em>${fmt(parts)}</em> جزء في الكود</span><span><em>${fmt(files)}</em> ملف</span><span><em>${fmt(flows)}</em> مسار تشغيل</span></div>`;
}
