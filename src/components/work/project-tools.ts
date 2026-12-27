import { createHash } from "node:crypto";
import { LAYERS, MONO } from "@/components/journey/stack-layers";
import { ICONS } from "@/components/journey/stack-icons";

/**
 * The tools from «العدّة» behind each project page, one entry per layer in LAYERS order,
 * with what they do in that project. Read from each project's own code; a tool only goes here if the project runs it.
 * Server only. The logos come from one cached file, /tools.svg (spriteSVG below), so they stay out of the page's HTML.
 */
type LayerUse = { tools: string[]; use: string };

const PROJECT_TOOLS: Record<string, LayerUse[]> = {
  "legal-tech": [
    { tools: ["Nginx", "PM2", "GitHub Actions"], use: "على سيرفر خاص، وأي تعديل بيعدّي على فحص واختبارات أوتوماتيك." },
    { tools: ["PostgreSQL", "Supabase", "pgvector"], use: "المكتبة كلها وجراف الروابط بين نصوصها، والبحث بالمعنى." },
    { tools: ["Node.js", "TypeScript", "Zod"], use: "القضايا والجلسات والفواتير والدفع أونلاين، وصلاحيات كل مكتب وكل فرع." },
    { tools: ["Gemini", "Claude", "MCP"], use: "Gemini هو الأساسي، والمنصة تقدر تشتغل بـ Claude. وفيه خادم MCP بيوصّل المكتبة بـ Claude." },
    { tools: ["n8n", "WhatsApp"], use: "أدوات المساعد شغالة كمسارات n8n، والرسايل بتوصل على الواتساب." },
    { tools: ["Next.js", "React", "Tailwind", "Motion"], use: "واجهة عربية للمكاتب والمحامين والعملا، على الكمبيوتر والموبايل." },
  ],
  "salon-os": [
    { tools: ["Nginx", "PM2"], use: "الموقع واللوحة شغالين على سيرفر واحد." },
    { tools: ["PostgreSQL", "Supabase"], use: "جدول مواعيد واحد بيقرا منه الموقع والبوت واللوحة." },
    { tools: ["Node.js", "TypeScript", "Zod"], use: "الحجز والطلبات، والعربون بالريال عن طريق Paymob." },
    { tools: ["OpenRouter", "Gemini"], use: "موديل للمحادثة عن طريق OpenRouter، وGemini بيسمع الفويس نوت." },
    { tools: ["n8n", "WhatsApp"], use: "البوت كله مسار n8n: بيرد على الواتساب والإنستجرام، وبيبعت تأكيد الحجز." },
    { tools: ["Next.js", "React", "Tailwind", "Motion"], use: "موقع للعميلات، ولوحة للصالون بكل فروعه." },
  ],
  "ai-shop": [
    { tools: ["Docker", "Nginx"], use: "كل خدمة في Docker لوحدها على سيرفر واحد: المساعد والبحث والربط مع المتجر." },
    { tools: ["PostgreSQL", "Supabase", "pgvector"], use: "المنتجات والمحادثات والعملا، والبحث بالمعنى بـ pgvector جنب البحث بالكلمة." },
    { tools: ["Node.js", "TypeScript", "Express", "Zod"], use: "خدمة للبحث، وخدمة بتكلّم المتجر: بتعمل الأوردر وبتسحب أي تعديل في المنتجات." },
    { tools: ["Gemini", "OpenAI", "OpenRouter"], use: "OpenAI بيحوّل المنتجات والأسئلة لمعنى، وGemini بيسمع الفويس، والمساعد نفسه شغال عن طريق OpenRouter." },
    { tools: ["n8n", "WhatsApp"], use: "المساعد كله مسارات n8n، واحد لكل قناة: واتساب وماسنجر وإنستجرام." },
    { tools: ["Next.js", "React"], use: "لوحة للفريق فيها المحادثات والعملا والتقارير." },
  ],
  "gcc-hiring": [
    { tools: ["Docker", "Nginx"], use: "الموقع في Docker على سيرفر خاص، وبيفحص نفسه لوحده." },
    { tools: ["PostgreSQL", "Supabase"], use: "دليل الشركات والحملات والوظايف، والسي في محفوظ في مكان خاص بلينك مؤقت." },
    { tools: ["Node.js", "TypeScript"], use: "الإرسال نفسه: إيميل ورا إيميل على أكتر من حساب، ولو السيرفر وقف بيكمل من مكانه." },
    { tools: ["Gemini"], use: "Gemini بيقرا السي في ويظبط البيانات اللي اتطلعت منه، وبيرد في شات الدعم." },
    { tools: ["n8n", "Meta Graph"], use: "مسارات n8n بتسحب الوظايف كل 4 ساعات والشركات كل 12 ساعة، وبتنشر الوظايف فيديوهات على فيسبوك وإنستجرام." },
    { tools: ["Next.js", "React", "Tailwind"], use: "موقع بالعربي والإنجليزي، وصفحة لكل دولة بعملتها." },
  ],
  dropship: [
    { tools: ["Nginx", "PM2"], use: "على سيرفر خاص، وأي تحديث في الكود بيتنشر لوحده." },
    { tools: ["PostgreSQL", "Supabase"], use: "المتاجر والمنتجات والطلبات والمحفظة، وكل تاجر شايف بياناته هو بس." },
    { tools: ["Node.js", "TypeScript"], use: "بيكلّم سلة وزد وAliExpress وCJ، وبيتأكد إن كل طلب جاي من سلة حقيقي ومش متكرر." },
    { tools: [], use: "" },
    { tools: [], use: "" },
    { tools: ["Next.js", "React", "Tailwind"], use: "لوحة للتاجر ولوحة للإدارة، وصفحات عامة للأسعار والأسئلة." },
  ],
};

/** Arabic counts: 3 to 10 take the plural. */
const toolsWord = (n: number) => (n >= 3 && n <= 10 ? "أدوات" : "أداة");
const LAYER_COUNT = ["", "طبقة واحدة", "طبقتين", "تلات طبقات", "أربع طبقات", "خمس طبقات", "ست طبقات"];

const IC = ICONS as Record<string, { hex: string; path: string }>;
const FALLBACK = new Map(LAYERS.flatMap((L) => L.tools));

const lum = (h: string) => {
  const n = parseInt(h, 16);
  return 0.2126 * (n >> 16) / 255 + 0.7152 * ((n >> 8) & 255) / 255 + 0.0722 * (n & 255) / 255;
};

/** Same colour rule as the board: the logo's own colour, or bone when it is too dark for the page. */
function toolColor(name: string): string {
  const hex = IC[name] && !MONO[name] ? IC[name].hex : (FALLBACK.get(name) ?? "#DDF77A").replace("#", "");
  return lum(hex) < 0.14 ? "#F2F4EC" : "#" + hex;
}

const hasLogo = (name: string) => Boolean(IC[name]) && !MONO[name];
const symbolId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Every logo the project pages and /about show (all of «العدّة»), as <symbol>s; served at /tools.svg. */
export function spriteSVG(): string {
  const used = Object.values(PROJECT_TOOLS).flatMap((rows) => rows.flatMap((r) => r.tools));
  const names = [...new Set([...used, ...LAYERS.flatMap((L) => L.tools.map(([n]) => n))])].filter(hasLogo);
  return `<svg xmlns="http://www.w3.org/2000/svg">${names.map((n) => `<symbol id="${symbolId(n)}" viewBox="0 0 24 24"><path d="${IC[n].path}"/></symbol>`).join("")}</svg>`;
}

/** The file's address changes with its contents, so browsers can keep it for good. */
const SPRITE = `/tools.svg?v=${createHash("sha256").update(spriteSVG()).digest("hex").slice(0, 10)}`;

function chip(name: string): string {
  const c = toolColor(name);
  const mark = hasLogo(name)
    ? `<svg aria-hidden="true" style="fill:${c}"><use href="${SPRITE}#${symbolId(name)}"/></svg>`
    : `<i class="mono" style="--c:${c}" aria-hidden="true">${MONO[name] ?? name[0]}</i>`;
  return `<li>${mark}${name}</li>`;
}

/** /about: all of «العدّة» as two rows of chips that slide past each other on scroll; each row is doubled so it never runs out. */
export function kitStripHTML(): string {
  const row = (ks: number[]) => {
    const items = ks.flatMap((k) => LAYERS[k].tools.map(([n]) => chip(n))).join("");
    return `<ul class="fd-row" aria-hidden="true">${items}${items}</ul>`;
  };
  const names = LAYERS.flatMap((L) => L.tools.map(([n]) => n)).join("، ");
  return `<div class="fd-strip"><p class="sr-only">${names}</p>${row([0, 1, 2])}${row([3, 4, 5])}</div>`;
}

/** One layer of the 3D stack: the board's six sockets for that layer, with this project's tools plugged in. */
function plate(k: number, used: string[]): string {
  const cells = LAYERS[k].tools.map(([name]) => {
    if (!used.includes(name)) return `<span class="cell"><i class="sock"></i></span>`;
    const c = toolColor(name);
    const mark = hasLogo(name)
      ? `<svg style="fill:${c}"><use href="${SPRITE}#${symbolId(name)}"/></svg>`
      : `<i class="mono" style="--c:${c}">${MONO[name] ?? name[0]}</i>`;
    return `<span class="cell"><i class="sock"></i><i class="chip" style="--c:${c}">${mark}</i></span>`;
  }).join("");
  return `<div class="tl-plate"><i class="glow"></i><span class="lbl">${String(k + 1).padStart(2, "0")} · ${LAYERS[k].en}</span>${cells}</div>`;
}

/**
 * The project's tools as their own section: a card per layer (what the tools do here), and beside them a 3D stack
 * of the six layers that the page animates on scroll (work-kit toolsScene). Without the animation, the cards stand alone.
 */
export function toolsHTML(slug: string): string {
  const rows = PROJECT_TOOLS[slug];
  if (!rows) return "";
  const n = rows.reduce((s, r) => s + r.tools.length, 0), layers = rows.filter((r) => r.tools.length).length;
  const cards = rows
    .map((r, k) => r.tools.length === 0 ? "" : `<div class="tl" data-k="${k}">
      <div class="tl-h"><span class="num">${String(k + 1).padStart(2, "0")}</span><h3>${LAYERS[k].ar}</h3><span class="en">${LAYERS[k].en}</span></div>
      <ul>${r.tools.map(chip).join("")}</ul>
      <p>${r.use}</p>
    </div>`)
    .join("");
  return `<section class="w-sec w-tools" id="tools" aria-label="الأدوات">
  <div class="tl-copy">
    <div class="tl-head rv"><span class="k">الأدوات، من العدّة</span><a href="/work#act-stack">شوف العدّة كلها <span aria-hidden="true">←</span></a></div>
    <h2 class="rv">${n} ${toolsWord(n)} من العدّة، <em>في ${LAYER_COUNT[layers]}.</em></h2>
    <div class="tl-grid rv-list">${cards}</div>
    <div class="tl-count" aria-hidden="true"><b>0</b><span>/ ${n} ${toolsWord(n)} اتركّبت</span></div>
  </div>
  <div class="tl-3d" aria-hidden="true"><div class="tl-rig">${rows.map((r, k) => plate(k, r.tools)).join("")}</div></div>
</section>`;
}

/** For the check script: every tool named here must sit on the board, in the same layer. */
export function unknownTools(): string[] {
  return Object.entries(PROJECT_TOOLS).flatMap(([slug, rows]) =>
    rows.flatMap((r, k) => r.tools.filter((t) => !LAYERS[k].tools.some(([n]) => n === t)).map((t) => `${slug}: ${t}`)));
}
