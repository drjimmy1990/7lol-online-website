/**
 * The markup of «شغلنا» (/work): every project one tap away, then the scroll journey, ported from the approved
 * prototype (scroll-journey-v2.html). Rendered on the server as one HTML block: journey.js pins and animates the
 * journey's nodes, so React must not own them.
 */
import { FEATURED_PROJECTS, projectPath } from "@/data/projects";
import { siteFooterHTML, siteHeaderHTML } from "../site-nav";
import { LAYERS, TOOL_COUNT } from "./stack-layers";

const worksHTML = () => `<section class="works" id="works" aria-label="شغلنا">
  <h1>شغلنا<em>.</em></h1>
  <p>سيستمات ومواقع وأتمتة اتبنت على مقاس أصحابها. ادخل على المشروع اللي يهمك، أو انزل وشوف الرحلة: من الفوضى للحل، والشغل، والعدّة.</p>
  <ul>
    ${FEATURED_PROJECTS.filter((p) => p.hasPage).map((p) => `<li><a href="${projectPath(p.slug)}"><span>${p.sector}</span><b>${p.title}</b></a></li>`).join("\n    ")}
  </ul>
</section>`;

/** «العدّة» as plain text: the board is drawn by script and hidden from screen readers, so this list carries it. */
const stackList = () =>
  LAYERS.map((L) => `<li>${L.ar}، ${L.title}: ${L.use} الأدوات: ${L.tools.map((t) => t[0]).join("، ")}.</li>`).join("");

/** `panels` is the work act's project markup (work-panels.js), so crawlers read every project. */
export function journeyMarkup({ whatsappHref, year, panels }: { whatsappHref: string | null; year: number; panels: string }): string {
  return `
<div class="progress"><i id="prog"></i></div>

${siteHeaderHTML({ on: "work", line: "/work" })}

${worksHTML()}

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

${siteFooterHTML(year)}
`;
}
