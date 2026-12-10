import { createHash } from "node:crypto";
import { LAYERS, MONO } from "@/components/home/stack-layers";
import { ICONS } from "@/components/home/stack-icons";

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
};

const IC = ICONS as Record<string, { hex: string; path: string }>;
const FALLBACK = new Map(LAYERS.flatMap((L) => L.tools));

const lum = (h: string) => {
  const n = parseInt(h, 16);
  return 0.2126 * (n >> 16) / 255 + 0.7152 * ((n >> 8) & 255) / 255 + 0.0722 * (n & 255) / 255;
};

/** Same colour rule as the board: the logo's own colour, or bone when it is too dark for the page. */
function toolColor(name: string): string {
  const hex = IC[name] && !MONO[name] ? IC[name].hex : (FALLBACK.get(name) ?? "#ff8a4c").replace("#", "");
  return lum(hex) < 0.14 ? "#f4ece2" : "#" + hex;
}

const hasLogo = (name: string) => Boolean(IC[name]) && !MONO[name];
const symbolId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Every logo the project pages show, as <symbol>s; served at /tools.svg. */
export function spriteSVG(): string {
  const names = [...new Set(Object.values(PROJECT_TOOLS).flatMap((rows) => rows.flatMap((r) => r.tools)))].filter(hasLogo);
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

/** The project's tools, layer by layer, with a link to the whole board on the homepage. */
export function toolsHTML(slug: string): string {
  const rows = PROJECT_TOOLS[slug];
  if (!rows) return "";
  const cards = rows
    .map((r, k) => r.tools.length === 0 ? "" : `<div class="tl">
      <div class="tl-h"><span class="num">${String(k + 1).padStart(2, "0")}</span><h3>${LAYERS[k].ar}</h3><span class="en">${LAYERS[k].en}</span></div>
      <ul>${r.tools.map(chip).join("")}</ul>
      <p>${r.use}</p>
    </div>`)
    .join("");
  return `<div class="tl-head rv"><span class="k">الأدوات، من العدّة</span><a href="/#act-stack">شوف العدّة كلها <span aria-hidden="true">←</span></a></div>
  <div class="tl-grid rv-list">${cards}</div>`;
}

/** For the check script: every tool named here must sit on the board, in the same layer. */
export function unknownTools(): string[] {
  return Object.entries(PROJECT_TOOLS).flatMap(([slug, rows]) =>
    rows.flatMap((r, k) => r.tools.filter((t) => !LAYERS[k].tools.some(([n]) => n === t)).map((t) => `${slug}: ${t}`)));
}
