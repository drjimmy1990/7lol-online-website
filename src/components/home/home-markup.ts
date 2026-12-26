/**
 * Homepage markup. First «الجديد عندنا»: the products and the newest topics, plain HTML that needs no script.
 * Under it «بنبني على المقاس»: the scroll journey, ported from the approved prototype (scroll-journey-v2.html).
 * Rendered on the server as one HTML block: journey.js pins and animates the journey's nodes,
 * so React must not own them.
 */
import { PRODUCTS, STATE_LABEL, type Product, from, mainAction, secondAction } from "@/data/products";
import type { LatestTopic } from "@/lib/lab";
import { LAYERS, TOOL_COUNT } from "./stack-layers";
import { siteHeaderHTML } from "../site-nav";

/** A product's card in the first section. The first one (the office) is the wide card with its picture behind the words. */
function productHTML(p: Product, lead: boolean): string {
  const i = p.image, main = mainAction(p, "home"), second = secondAction(p, "home");
  const state = p.state === "available" ? "open" : p.state === "paused" ? "paused" : "book";
  const img = `<img src="${i.large}" srcset="${i.small} ${i.smallWidth}w, ${i.large} ${i.largeWidth}w" sizes="${lead ? "(max-width: 900px) 94vw, 58vw" : "(max-width: 900px) 94vw, 40vw"}" alt="${i.alt}" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return `<article class="new-prod ${lead ? "lead" : "side"}">
      ${lead ? img : `<a class="pic" href="${from(p.href, "home")}" tabindex="-1" aria-hidden="true">${img}</a>`}
      <div class="body">
        <div class="kind"><b>${p.name}</b><span class="pz-state ${state}">${STATE_LABEL[p.state]}</span></div>
        <h3>${p.title}</h3>
        <p>${p.line}</p>
        <div class="pz-acts"><a class="pz-go" href="${main.href}">${main.label}</a>${second ? `<a class="${lead ? "pz-go ghost" : "pz-more"}" href="${second.href}">${second.label}</a>` : ""}</div>
      </div>
    </article>`;
}

/** An address inside an attribute: its `&` written as HTML wants it. */
const attr = (url: string) => url.replace(/&/g, "&amp;");

const topicHTML = (t: LatestTopic) => `<a class="new-topic" href="${t.href}">
      <img src="${attr(t.image)}"${t.imageSmall !== t.image ? ` srcset="${attr(t.imageSmall)} 320w, ${attr(t.image)} 640w" sizes="(max-width: 900px) 118px, 30vw"` : ""} alt="" width="1200" height="630" loading="lazy" decoding="async">
      <div class="tb"><div class="meta">${t.fresh ? '<span class="fresh">جديد</span>' : ""}<span>${t.date}</span><span class="tag">${t.label}</span></div>
      <h4>${t.title}</h4><div class="meta">${t.readTime}</div></div>
    </a>`;

/** «الجديد عندنا»: what the site sells, then the newest topics. */
function newHTML(latest: LatestTopic[]): string {
  return `<section class="new pz" id="top" aria-label="الجديد عندنا">
  <svg class="new-deco" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="150" fill="none" stroke="var(--mauve)" stroke-width="44"/><circle cx="52" cy="352" r="14" fill="var(--mauve)"/></svg>
  <h1 class="new-eyebrow">حلول أونلاين: مكتب AI، ودليل أدوات مجانية، وسيستمات على المقاس</h1>
  <h2 class="new-title">الجديد <em>عندنا</em><i></i></h2>
  <p class="new-sub">المكتب، والدليل، وآخر المواضيع اللي نزلت.</p>
  <div class="new-products">
    ${PRODUCTS.map((p, n) => productHTML(p, n === 0)).join("\n    ")}
  </div>
  ${latest.length ? `<div class="new-latest">
    <div class="new-latest-head"><h3>آخر المواضيع</h3><a class="pz-more" href="/lab">كل الشروحات <span aria-hidden="true">←</span></a></div>
    <div class="new-topics">
    ${latest.map(topicHTML).join("\n    ")}
    </div>
  </div>` : ""}
</section>

<section class="custom" id="custom" aria-label="بنبني على المقاس">
  <span class="new-eyebrow">شغل على المقاس</span>
  <h2>بنبني على <em>المقاس</em></h2>
  <p>سيستمات ومواقع وأتمتة لشغلك إنت. انزل وشوف الرحلة: من الفوضى للحل، وشغلنا، والعدّة.</p>
</section>`;
}

/** «العدّة» as plain text: the board is drawn by script and hidden from screen readers, so this list carries it. */
const stackList = () =>
  LAYERS.map((L) => `<li>${L.ar}، ${L.title}: ${L.use} الأدوات: ${L.tools.map((t) => t[0]).join("، ")}.</li>`).join("");

/** `panels` is the work act's project markup (work-panels.js), so crawlers read every project. */
export function homeMarkup({ whatsappHref, year, panels, latest }: { whatsappHref: string | null; year: number; panels: string; latest: LatestTopic[] }): string {
  return `
<div class="progress"><i id="prog"></i></div>

${siteHeaderHTML("home")}

${newHTML(latest)}

<noscript><style>.journey :is(.act-chaos,.act-work,.act-stack,.act-lab,.act-start){display:block!important}</style></noscript>
<div class="chapter" aria-hidden="true"><b id="chN">01</b><span id="chT">الفوضى</span></div>

<!-- ACT 1 -->
<section class="act-chaos" id="act-chaos" aria-label="الفوضى دي ليها حل">
  <div class="stage" id="stage">
    <div class="pile" id="pile"></div>
    <svg class="wires" id="wires" aria-hidden="true"></svg>
    <div class="node" id="nodeSrc"><i class="dot"></i><b>سيستم حلول</b><small>بيستلم من كل مكان · شغال ٢٤ ساعة</small><div class="chips"><span>واتساب</span><span>ماسنجر</span><span>مكالمات</span><span>تحويلات</span></div></div>
    <div class="node" id="nodeOut"><b>لوحة التشغيل</b><small>المطبخ · الحسابات · التقارير</small><div class="chips"><span>لحظي</span><span>من الموبايل</span></div></div>
    <div class="scrim" id="scrim"></div>
    <div class="hero" id="hero">
      <p class="eyebrow">حلول أونلاين — سيستمات على المقاس · مواقع وتطبيقات · ذكاء اصطناعي وأتمتة</p>
      <h2><span>الفوضى دي</span> <span>ليها <em>حل.</em></span></h2>
      <p class="lede">الرسايل والحجوزات والتحويلات والشيتات… بنبنيلك السيستم اللي يرتّبهم ويخلّص الشغل لوحده، وإنت تتابع الأرقام من موبايلك.</p>
    </div>
    <div class="counter" id="counter"><b id="cnt">0000</b><span id="cntL">رسالة مستنية رد</span></div>
    <div class="cue" id="cue"><span>اسحب لتحت — وشوفها بتترتب</span><i></i></div>
    <p class="cap" id="cap1">رسالة، مكالمة، تحويل، شيت… <em>كل حاجة بتروح مكانها</em> — ومن غير ما حد يلمس موبايل.</p>
    <p class="cap" id="cap2">رسالة واتساب <span class="arr">←</span> السيستم فهمها <span class="arr">←</span> أوردر متسجّل <span class="arr">←</span> <em>المطبخ شايفه.</em></p>
    <div class="finale" id="finale"><h2><span>ده مثال واحد.</span> <span>تعالى شوف <em>الباقي.</em></span></h2></div>
  </div>
</section>

<!-- ACT 2 -->
<section class="act-work" id="act-work" aria-label="الشغل">
  <canvas id="field" aria-hidden="true"></canvas>
  <div class="work-cue" id="workCue" aria-hidden="true"><span class="k">02 — الشغل</span><b>كمّل نزول… <em>الشغل جاي.</em></b><i class="rail"><i></i></i></div>
  <div class="work-ui">
    <div class="codemap" id="codemap"><div class="cm-k"><i></i>خريطة الكود الحقيقي للمشروع ده</div><div class="cm-n"><div><b id="cmP">0</b><span>جزء في الكود</span></div><div><b id="cmF">0</b><span>ملف</span></div><div><b id="cmR">0</b><span>مسار تشغيل</span></div></div><p class="cm-l"><span><i class="c"></i>نقطة منوّرة = أجزاء بتشتغل سوا</span><span><i class="l"></i>خط = أجزاء بتكلّم بعض</span></p></div>
    <div class="panels" id="panels">${panels}</div>
    <div class="readout"><b id="readN">0</b><span id="readL"></span></div>
    <ol class="ticks" id="ticks"></ol>
  </div>
</section>

<!-- ACT 3 -->
<section class="act-stack" id="act-stack" aria-label="العدّة">
  <div class="st-stage">
    <svg class="st-board" id="stBoard" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    <div class="st-scrim" id="stScrim"></div>
    <div class="st-intro" id="stIntro">
      <div class="k">03 — العدّة</div>
      <h2>دي العدّة اللي<br>بنشتغل <em>بيها.</em></h2>
      <p>كل شريحة على البوردة دي أداة بنستخدمها فعلاً في مشاريع شغالة. انزل، والبوردة هتشتغل قدامك طبقة طبقة.</p>
      <div class="go" aria-hidden="true">↓ انزل</div>
    </div>
    <div class="st-cap right" id="stCap" aria-hidden="true">
      <div class="k"><span id="stCapN">01 / 06</span><i></i><span id="stCapEn">INFRA</span></div>
      <b class="h" id="stCapAr"></b>
      <p class="t" id="stCapT"></p>
      <p class="u" id="stCapU"></p>
      <ul id="stCapL"></ul>
    </div>
    <div class="st-hud" id="stHud" aria-hidden="true">
      <div class="top"><span>طلب حجز ماشي جوه السيستم · <b id="stHudN">1/6</b></span><span class="steps" id="stHudS"></span></div>
      <p class="msg" id="stHudM"></p>
      <div class="tool" id="stHudT"></div>
    </div>
    <div class="st-meter" id="stMeter" aria-hidden="true"><span>أدوات شغالة</span><b id="stMeterN">0 / ${TOOL_COUNT}</b><span class="bar"><i id="stMeterB"></i></span></div>
    <div class="st-outro" id="stOutro">
      <div class="k">العدّة</div>
      <p class="big">ست طبقات، وفريق واحد بيبنيها <em>من أولها لآخرها.</em></p>
      <p class="sub"><b>${TOOL_COUNT}</b> أداة · وكلها من مشاريع حقيقية</p>
    </div>
    <ul class="sr-only">${stackList()}</ul>
  </div>
</section>

<!-- ACT 4 -->
<section class="act-lab" id="act-lab" aria-label="الشروحات">
  <div class="lab-stage">
    <div class="lab-head">
      <div class="k">04 — الشروحات</div>
      <h2>الشروحات.</h2>
      <p>بنشرح اللي بنبنيه، بالعربي ومن شغل حقيقي: سيستمات، ومواقع، وذكاء اصطناعي. لأصحاب البيزنس وللمطورين.</p>
      <div class="lab-nav"><div class="lab-count" aria-hidden="true"><b id="labI">01</b><i id="labBar"></i><span id="labT">05</span></div><a class="lab-all" href="/lab">كل المقالات <span aria-hidden="true">←</span></a></div>
    </div>
    <div class="lab-vp" id="labVp"><div class="lab-track" id="labTrack"></div></div>
  </div>
</section>

<!-- ACT 5 -->
<section class="act-start" id="act-start" aria-label="ابدأ">
  <div class="arc-fallback"></div>
  <canvas id="arc" aria-hidden="true"></canvas>
  <div class="start-ui">
    <div class="k">05 — ابدأ</div>
    <h2><span>عندك فوضى؟</span> <span>ابعتهالنا<em>.</em></span></h2>
    <p>احكيلنا شغلك ماشي إزاي النهارده — من أول رسالة العميل لحد ما الفلوس توصل. وإحنا نرسملك السيستم اللي يشيل الحمل ده عنك.</p>
    <div class="btns"><a class="btn p" href="/start">ابدأ مشروعك <span class="ar">←</span></a>${whatsappHref ? `<a class="btn g" href="${whatsappHref}" target="_blank" rel="noopener">كلّمنا واتساب</a>` : ''}</div>
  </div>
</section>

<footer>
  <div>© ${year} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
  <nav><a href="/office">المكتب</a><a href="/guide">الدليل</a><a href="/lab">الشروحات</a><a href="#act-work" data-go="#act-work">شغلنا</a><a href="/about">عننا</a><a href="/start">ابدأ</a><a href="#call">كلّمنا</a><a href="/privacy">الخصوصية</a><a href="/terms">الشروط</a></nav>
</footer>
`;
}
