/**
 * The home page's markup: who we are in one line, then the doors (the office, the guide, the encyclopedia, a system of your own), the
 * newest topics, three projects, and how to start. Plain HTML that needs no script, in the look of the office's page.
 * The scroll journey that used to sit here is the page «شغلنا» (components/journey).
 */
import { BUNDLE_HREF, PRODUCTS, STATE_LABEL, STORE_HREF, type Product, from, mainAction, secondAction } from "@/data/products";
import { FEATURED_PROJECTS, projectPath } from "@/data/projects";
import type { LatestTopic } from "@/lib/lab";
import { siteFooterHTML, siteHeaderHTML } from "../site-nav";

/** The projects on the home page, in this order: real clients, each with a page of its own. */
const HOME_PROJECTS = ["salon-os", "legal-tech", "ai-shop"];

interface Door {
  key: string;
  ask: string;
  name: string;
  line: string;
  state?: string;
  pic: string;
  main: { label: string; href: string };
  second?: { label: string; href: string } | null;
}

const doorHTML = (d: Door) => `<article class="door ${d.key}">
      ${d.pic}
      <div class="b">
        <span class="ask-line">${d.ask}</span>
        <h2>${d.name}</h2>
        <p>${d.line}</p>
        ${d.state ?? ""}
        <div class="pz-acts"><a class="pz-go sm" href="${d.main.href}">${d.main.label}</a>${d.second ? `<a class="pz-more" href="${d.second.href}">${d.second.label}</a>` : ""}</div>
      </div>
    </article>`;

function productDoor(p: Product, n: number): Door {
  const i = p.image;
  const state = p.state === "available" ? "open" : p.state === "paused" ? "paused" : "book";
  return {
    key: p.key,
    ask: p.ask,
    name: p.name,
    line: p.short,
    state: `<span class="pz-state ${state}">${STATE_LABEL[p.state]}</span>`,
    // on a phone the picture is a narrow strip cut from the middle of a wide one, so it is asked for by its height
    pic: `<a class="pic" href="${from(p.href, "home")}" tabindex="-1" aria-hidden="true"><img src="${i.large}" srcset="${i.small} ${i.smallWidth}w, ${i.large} ${i.largeWidth}w" sizes="(max-width: 900px) 420px, 31vw" alt="${i.alt}" width="1280" height="720" ${n === 0 ? 'fetchpriority="high"' : ""} decoding="async"></a>`,
    main: mainAction(p, "home"),
    second: secondAction(p, "home"),
  };
}

/** The last door has no picture of its own: a few of the messages a system sorts out, drawn in CSS. */
const CUSTOM_DOOR: Door = {
  key: "custom",
  ask: "عايز سيستم لشغلك إنت؟",
  name: "على المقاس",
  line: "سيستمات ومواقع وأتمتة تتبني على طريقة شغلك.",
  pic: `<div class="pic chaos" aria-hidden="true"><span>فيه معاد بكرة؟</span><span>مكالمة فايتة ×3</span><span>الأوردر فين؟</span><span>الشيت الأخير.xlsx</span><i>السيستم بيرتّبها</i></div>`,
  main: { label: "ابدأ مشروعك", href: from("/start", "home") },
  second: { label: "شوف شغلنا", href: from("/work", "home") },
};

/** An address inside an attribute: its `&` written as HTML wants it. */
const attr = (url: string) => url.replace(/&/g, "&amp;");

const topicHTML = (t: LatestTopic) => `<a class="topic" href="${t.href}">
      <img src="${attr(t.image)}"${t.imageSmall !== t.image ? ` srcset="${attr(t.imageSmall)} 320w, ${attr(t.image)} 640w" sizes="(max-width: 900px) 118px, 30vw"` : ""} alt="" width="1200" height="630" loading="lazy" decoding="async">
      <div class="tb"><div class="meta">${t.fresh ? '<span class="fresh">جديد</span>' : ""}<span>${t.date}</span><span class="tag">${t.label}</span></div>
      <h3>${t.title}</h3><div class="meta">${t.readTime}</div></div>
    </a>`;

const projectHTML = (slug: string) => {
  const p = FEATURED_PROJECTS.find((x) => x.slug === slug);
  return p ? `<a class="wk" href="${projectPath(p.slug)}"><span class="sec">${p.sector}</span><h3>${p.title}</h3><p>${p.problem}</p><span class="pz-more">شوف المشروع</span></a>` : "";
};

export function homeMarkup({ whatsappHref, year, latest }: { whatsappHref: string | null; year: number; latest: LatestTopic[] }): string {
  return `${siteHeaderHTML()}

<main class="home pz">
<section class="hero-top wrap" aria-label="حلول أونلاين">
  <h1>الفوضى دي ليها <em>حل.</em></h1>
  <p class="lede">إحنا حلول أونلاين. بنعمل موظفين AI، وسيستمات ومواقع على مقاس شغلك، وبنشرح كل ده بالعربي ومجانًا.</p>
  <div class="doors">
    ${[...PRODUCTS.map(productDoor), CUSTOM_DOOR].map(doorHTML).join("\n    ")}
  </div>
  <div class="both">
    <p><b>الدليل والموسوعة مع بعض</b> أوفر من إنك تاخد كل واحد لوحده.</p>
    <div class="pz-acts"><a class="pz-go sm" href="${from(BUNDLE_HREF, "home-both")}">شوف الباكدج</a><a class="pz-more" href="${STORE_HREF}" target="_blank" rel="noopener">كل المنتجات والأسعار <span aria-hidden="true">←</span></a></div>
  </div>
</section>
${latest.length ? `
<section class="row wrap" aria-label="آخر الشروحات">
  <div class="row-h"><h2>آخر الشروحات</h2><a class="pz-more" href="/lab">كل الشروحات <span aria-hidden="true">←</span></a></div>
  <div class="topics">
    ${latest.map(topicHTML).join("\n    ")}
  </div>
</section>` : ""}

<section class="row wrap" aria-label="شغلنا">
  <div class="row-h"><h2>شغلنا</h2><a class="pz-more" href="${from("/work", "home-end")}">شوف الرحلة كاملة <span aria-hidden="true">←</span></a></div>
  <div class="wks">
    ${HOME_PROJECTS.map(projectHTML).join("\n    ")}
  </div>
</section>

<section class="end" aria-label="ابدأ مشروعك">
  <div class="wrap">
    <div>
      <h2>عندك فوضى؟ ابعتهالنا.</h2>
      <p>احكيلنا شغلك ماشي إزاي النهارده، وإحنا نرسملك السيستم اللي يشيل الحمل ده عنك.</p>
    </div>
    <div class="end-acts"><a class="on-lime" href="${from("/start", "home-end")}">ابدأ مشروعك</a>${whatsappHref ? `<a class="on-lime ghost" href="${whatsappHref}" target="_blank" rel="noopener">كلّمنا واتساب</a>` : ""}</div>
  </div>
</section>
</main>

${siteFooterHTML(year)}`;
}
