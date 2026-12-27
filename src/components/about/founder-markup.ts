import { FEATURED_PROJECTS, PROJECT_PAGE_SLUGS, projectPath } from "@/data/projects";
import { LAYERS } from "@/components/journey/stack-layers";
import { siteFooterHTML } from "@/components/site-nav";
import { EYEBROW, headerHTML } from "@/components/work/work-shell";
import { kitStripHTML } from "@/components/work/project-tools";
import { productStripHTML } from "@/components/products/product-html";

const fmt = (n: number) => n.toLocaleString("en-US");

/** /about: the founder's page; rendered on the server. The dots portrait and the «أنا مين» squares are both drawn
 *  from public/about/founder-dots.webp (the photo as it is, cut out on a transparent background). */
export function founderMarkup({ whatsappHref, year }: { whatsappHref: string | null; year: number }): string {
  const withPage = PROJECT_PAGE_SLUGS.map((s) => FEATURED_PROJECTS.find((p) => p.slug === s)!).filter(Boolean);
  const sum = (k: "parts" | "files" | "flows") => FEATURED_PROJECTS.reduce((s, p) => s + p.code[k], 0);
  const tools = LAYERS.reduce((s, L) => s + L.tools.length, 0);
  const caps = withPage
    .map((p, i) => `<a class="fd-cap" data-key="${p.slug}" data-parts="${p.code.parts}" href="${projectPath(p.slug)}">
        <span class="k">${String(i + 1).padStart(2, "0")} · ${EYEBROW[p.slug] ?? p.sector}</span>
        <h3>${p.title}</h3>
        <span class="fd-meta"><span><b>${fmt(p.code.parts)}</b> جزء في الكود</span><span><b>${fmt(p.code.files)}</b> ملف</span>${p.statusLabel ? `<span class="st">${p.statusLabel}</span>` : ""}</span>
        <span class="fd-go">شوف المشروع <span aria-hidden="true">←</span></span>
      </a>`)
    .join("\n      ");
  const how: [string, string][] = [
    ["بفهم الشغل قبل ما أكتب سطر.", "بقعد مع اللي هيستخدم السيستم، وبشوف الشغل ماشي إزاي النهارده، وبعدين نقرر هنبني إيه."],
    ["سيستم واحد، مش عشر أدوات.", "الحجز والرسايل والفلوس والتقارير على قاعدة واحدة، فمحدش بينقل بيانات بإيده من مكان لمكان."],
    ["اللي بيتكرر، يشتغل لوحده.", "الرد على الرسايل، والتأكيدات، والتقارير. أي حاجة بتتعمل كل يوم بنفس الطريقة، بتبقى مسار أتمتة."],
    ["بسلّم حاجة شغالة.", "مش عرض ولا صور: سيستم على سيرفر، بيستخدمه ناس حقيقيين، والكود بتاعه ملكك."],
  ];
  return `
${headerHTML("about")}

<main>
<!-- 1. the portrait, then the work, drawn in the same dots -->
<section class="w-hero fd-hero" id="scene" data-portrait="/about/founder-dots.webp" aria-label="محمد جمال">
  <canvas id="field" aria-hidden="true"></canvas>
  <div class="w-hero-ui fd-ui">
    <div class="fd-intro" id="fdIntro">
      <p class="eyebrow">المؤسس — حلول أونلاين</p>
      <h1><span class="ln"><span>محمد</span></span> <span class="ln"><span><em>جمال.</em></span></span></h1>
      <p class="fd-role">مطور أنظمة وبرامج وأوتوميشن.</p>
      <p class="lede">ببني سيستمات ومواقع ومساعدين أذكيا بيشيلوا الشغل المتكرر من على الناس، عشان الشركة تكبر من غير ما تتلخبط.</p>
    </div>
    <div class="fd-caps">
      <div class="fd-cap"><span class="k">الشغل</span><h2>النقط اللي رسمتني، <em>بترسم الشغل كمان.</em></h2><p>كل نقطة جاية جزء حقيقي في كود مشروع من المشاريع دي.</p></div>
      ${caps}
      <div class="fd-cap fd-end"><span class="k">الجاي</span><h2>والنقط الجاية، <em>لمشروعك.</em></h2><div class="btns"><a class="btn p" href="/start">ابدأ مشروعك <span aria-hidden="true">←</span></a></div></div>
    </div>
  </div>
  <div class="fd-total" id="fdTotalBox" aria-hidden="true"><b id="fdTotal">0</b><span>جزء في الكود لحد دلوقتي</span></div>
  <div class="hint" aria-hidden="true"><i></i></div>
  <div class="scene-bar" aria-hidden="true"><i></i></div>
</section>

<!-- 2. who -->
<section class="w-sec fd-me" aria-label="أنا مين">
  <div class="fd-me-t">
    <div class="k rv">أنا مين</div>
    <h2 class="rv">ببني الحاجة <em>من أولها لآخرها.</em></h2>
    <div class="fd-lines rv-list">
      <p>أنا محمد جمال، مطور أنظمة وبرامج وأوتوميشن، ومؤسس حلول أونلاين.</p>
      <p>بشتغل على السيستم من أوله لآخره: قاعدة البيانات، والسيرفر، والواجهة، والمساعد الذكي، ومسارات الأتمتة اللي بتربطهم ببعض.</p>
      <p>وبحب الشغل اللي بيشيل حمل حقيقي: الحجز اللي كان على الدفتر، والرد اللي كان بيستنى للصبح، والمادة اللي كان بيتدوّر عليها ساعة.</p>
      <p>وبشتغل مع عملا في مصر والسعودية والإمارات.</p>
    </div>
  </div>
  <figure class="fd-photo rv"><img src="/about/founder-dots.webp" alt="محمد جمال" width="430" height="446" loading="lazy" decoding="async"><figcaption><b>محمد جمال</b><span>المؤسس، حلول أونلاين</span></figcaption></figure>
</section>

<!-- 3. the work, counted -->
<section class="w-sec" aria-label="الشغل بالأرقام">
  <div class="k rv">بالأرقام</div>
  <h2 class="rv">الشغل اللي على الموقع، <em>من جوه.</em></h2>
  <div class="hood-nums rv-list">
    <div><b data-count="${sum("parts")}">${fmt(sum("parts"))}</b><span>جزء في الكود</span></div>
    <div><b data-count="${sum("files")}">${fmt(sum("files"))}</b><span>ملف</span></div>
    <div><b data-count="${sum("flows")}">${fmt(sum("flows"))}</b><span>مسار تشغيل</span></div>
  </div>
  <p class="hood-note rv">من كود ${FEATURED_PROJECTS.length} مشاريع على الموقع، من غير التستات والتوثيق والمكتبات الخارجية.</p>
</section>

<!-- 4. how I work -->
<section class="w-sec fd-how" aria-label="إزاي بشتغل">
  <div class="k rv">إزاي بشتغل</div>
  <h2 class="rv">أربع حاجات <em>مبتنازلش عنها.</em></h2>
  <div class="fd-stack">
    ${how.map(([t, d], i) => `<article class="fd-card" style="--i:${i}"><span class="n" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><div><h3>${t}</h3><p>${d}</p></div></article>`).join("\n    ")}
  </div>
</section>

<!-- 5. the toolbox -->
<section class="w-sec fd-kit" aria-label="العدّة">
  <div class="k rv">العدّة</div>
  <h2 class="rv">${tools} أداة في ست طبقات، <em>وباختار منها اللي المشروع محتاجه.</em></h2>
  ${kitStripHTML()}
  <a class="fd-go rv" href="/work#act-stack">شوف العدّة كلها <span aria-hidden="true">←</span></a>
</section>

<!-- 6. talk -->
<section class="w-sec fd-cta" aria-label="تواصل">
  <h2 class="rv">عندك شغل <em>محتاج سيستم؟</em></h2>
  <p class="big rv">احكيلي الشغل ماشي إزاي النهارده، وأنا أقولك ممكن يتبني إزاي.</p>
  <div class="btns rv"><a class="btn p" href="/start">ابدأ مشروعك <span aria-hidden="true">←</span></a>${whatsappHref ? `<a class="btn g" href="${whatsappHref}" target="_blank" rel="noopener">كلّمني واتساب</a>` : ""}</div>
</section>

<!-- 7. the office and the guide -->
<div class="pz-wrap">${productStripHTML("about")}</div>
</main>

${siteFooterHTML(year)}
`;
}
