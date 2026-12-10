import { FEATURED_PROJECTS, PROJECT_PAGE_SLUGS, projectPath } from "@/data/projects";
import { codeMapHTML } from "./code-map";
import { toolsHTML } from "./project-tools";

/**
 * The frame every project page shares (header, hero, problem, the signature scene's shell, «بيعمل إيه»,
 * under the hood, the tools, the next project, footer). A page passes its words and its scene's stage;
 * the kit (work-kit.js) animates the shared sections, and the page's own script animates the scene.
 */

/** What sits above each project's title, and in the "next project" link. */
export const EYEBROW: Record<string, string> = {
  "legal-tech": "سيستمات على المقاس · ذكاء اصطناعي — السعودية",
  "salon-os": "مواقع · سيستمات — السعودية",
  "ai-shop": "ذكاء اصطناعي · أتمتة — السعودية",
  "gcc-hiring": "مواقع · أتمتة — الخليج",
  dropship: "سيستمات على المقاس — السعودية",
};

/** The site header; `on` marks the page the reader is on. */
export function headerHTML(on: "work" | "about" = "work"): string {
  const cur = (k: string) => (k === on ? ' class="on" aria-current="page"' : "");
  return `<div class="progress" aria-hidden="true"><i id="prog"></i></div>
<header class="hdr">
  <a class="brand" href="/" aria-label="حلول أونلاين — الرئيسية">
    <svg viewBox="270 270 505 510" aria-hidden="true"><polygon points="291,292 570,292 505,423 402,423 402,482 291,482" fill="#f4ece2"/><polygon points="622,292 753,292 505,761 372,761" fill="#ff5a1f"/><polygon points="616,292 624,292 376,761 368,761" fill="#7a2c10"/></svg>
    <span>حلول أونلاين</span>
  </a>
  <nav class="nav">
    <a${cur("work")} href="/#act-work">الشغل</a>
    <a href="/#act-stack">العدّة</a>
    <a href="/lab">المعمل</a>
    <a${cur("about")} href="/about">عننا</a>
    <a href="/#act-start">تواصل</a>
  </nav>
  <div class="hdr-cta"><a class="pill" href="/start">ابدأ مشروعك</a></div>
</header>`;
}

export function footerHTML(year: number): string {
  return `<footer>
  <div>© ${year} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
  <nav><a href="/#act-work">الشغل</a><a href="/lab">المعمل</a><a href="/about">عننا</a><a href="/start">ابدأ</a><a href="/privacy">الخصوصية</a><a href="/terms">الشروط</a></nav>
</footer>`;
}

/** The last section: the next project with a page (in list order, wrapping round), and the two ways to start. */
export function nextHTML(slug: string, whatsappHref: string | null): string {
  const i = PROJECT_PAGE_SLUGS.indexOf(slug);
  const next = FEATURED_PROJECTS.find((p) => p.slug === PROJECT_PAGE_SLUGS[(i + 1) % PROJECT_PAGE_SLUGS.length]);
  const link = next && next.slug !== slug
    ? `<a class="next-link rv" href="${projectPath(next.slug)}"><small>المشروع اللي بعده</small><b>${next.title}&nbsp;←</b><span>${EYEBROW[next.slug] ?? next.sector}</span></a>`
    : "";
  return `<section class="w-sec w-next" aria-label="المشروع اللي بعده">
  ${link}
  <div class="btns rv"><a class="btn p" href="/start">ابدأ مشروعك <span aria-hidden="true">←</span></a>${whatsappHref ? `<a class="btn g" href="${whatsappHref}" target="_blank" rel="noopener">كلّمنا واتساب</a>` : ""}</div>
</section>`;
}

export interface WorkPage {
  slug: string;
  /** the headline's two lines; the second is the ember one */
  h1: [string, string];
  lede: string;
  /** the problem, one paragraph; may hold <em> */
  problem: string;
  scene: { label: string; title: string; stage: string; steps: [string, string?][] };
  does: { title: string; feats: [title: string, body: string[] | string][] };
  hood: { title: string; nums: [value: number, label: string, pre?: string][]; note: string };
}

const AR_DIGITS = ["١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/** A whole project page from its words and its scene's stage. */
export function workPageHTML(page: WorkPage, { whatsappHref, year }: { whatsappHref: string | null; year: number }): string {
  const p = FEATURED_PROJECTS.find((x) => x.slug === page.slug);
  if (!p) return "";
  const [fv, fc] = p.fact;
  const st = p.statusLabel ? ` <span class="st">${p.statusLabel}</span>` : "";
  const feats = page.does.feats
    .map(([t, body], i) => `<div class="feat"><div class="ic">${String(i + 1).padStart(2, "0")}</div><h3>${t}</h3>${
      Array.isArray(body) ? `<ul>${body.map((b) => `<li>${b}</li>`).join("")}</ul>` : `<p>${body}</p>`}</div>`)
    .join("\n    ");
  const steps = page.scene.steps
    .map(([t, small], i) => `<li><b>${AR_DIGITS[i]}</b><span>${t}${small ? `<small>${small}</small>` : ""}</span></li>`)
    .join("\n      ");
  const nums = page.hood.nums
    .map(([v, label, pre]) => `<div><b data-count="${v}"${pre ? ` data-pre="${pre}"` : ""}>${pre ?? ""}${v.toLocaleString("en-US")}</b><span>${label}</span></div>`)
    .join("");
  return `
${headerHTML()}

<main>
<!-- 1. hero -->
<section class="w-hero" aria-label="${p.title}">
  <canvas id="field" aria-hidden="true"></canvas>
  ${codeMapHTML(page.slug)}
  <div class="w-hero-ui">
    <a class="back" href="/#act-work"><span aria-hidden="true">→</span> كل الشغل</a>
    <p class="eyebrow">${EYEBROW[page.slug] ?? p.sector}${st}</p>
    <h1><span class="ln"><span>${page.h1[0]}</span></span> <span class="ln"><span><em>${page.h1[1]}</em></span></span></h1>
    <p class="lede">${page.lede}</p>
    <div class="fact"><b>${fv}</b><span>${fc}</span></div>
    ${p.hasClient ? `<div class="lock">اسم العميل مخفي، والشغل حقيقي.</div>` : ""}
  </div>
  <div class="hint" aria-hidden="true"><i></i></div>
</section>

<!-- 2. the problem -->
<section class="w-sec" aria-label="المشكلة">
  <div class="k rv">المشكلة</div>
  <p class="big rv">${page.problem}</p>
</section>

<!-- 3. signature scene -->
<section class="w-scene" id="scene" aria-label="${page.scene.label}">
  ${page.scene.stage}
  <div class="scene-head">
    <span class="k">المشهد</span>
    <h2>${page.scene.title}</h2>
    <ol class="steps" id="steps">
      ${steps}
    </ol>
  </div>
  <span class="scene-tag">مثال للتوضيح</span>
  <div class="scene-bar" aria-hidden="true"><i></i></div>
</section>

<!-- 4. what it does -->
<section class="w-sec w-does" aria-label="بيعمل إيه">
  <div class="k rv">بيعمل إيه</div>
  <h2 class="rv">${page.does.title}</h2>
  <div class="feat-grid rv-list">
    ${feats}
  </div>
</section>

<!-- 5. under the hood -->
<section class="w-sec" aria-label="تحت الغطا">
  <div class="k rv">تحت الغطا</div>
  <h2 class="rv">${page.hood.title}</h2>
  <div class="hood-nums rv-list">${nums}</div>
  <p class="hood-note rv">${page.hood.note}</p>
</section>

<!-- 6. the tools, from «العدّة» -->
${toolsHTML(page.slug)}

<!-- 7. next -->
${nextHTML(page.slug, whatsappHref)}
</main>

${footerHTML(year)}
`;
}
