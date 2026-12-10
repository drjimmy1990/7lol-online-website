/**
 * «العدّة»: the six layers of tools we build with, bottom to top. Every tool here runs in a real project.
 * Shared by the server markup (the screen-reader list) and the board animation (stack-board.js).
 */
export interface StackLayer {
  en: string;
  ar: string;
  title: string;
  use: string;
  /** [tool name, fallback colour when the tool has no icon] */
  tools: [string, string][];
}

export const LAYERS: StackLayer[] = [
  { en: "INFRA", ar: "البنية", title: "سيرفر إنت مالكه", use: "المشروع بيتقفل في Docker وبيتنشر على سيرفر، فينتقل أو يكبر من غير ما يتعاد من الأول.",
    tools: [["Docker", "#2496ED"], ["Nginx", "#22a559"], ["PM2", "#9b7bff"], ["GitHub Actions", "#2088FF"], ["Turborepo", "#ef4444"], ["Caddy", "#1f88c0"]] },
  { en: "DATA", ar: "البيانات", title: "داتا مترتبة ومحمية", use: "PostgreSQL بصلاحيات لكل دور، وبحث بالمعنى بـ pgvector في عشرات الآلاف من المستندات.",
    tools: [["PostgreSQL", "#4169E1"], ["Supabase", "#3ECF8E"], ["pgvector", "#ff8a4c"], ["Redis", "#DC382D"], ["Prisma", "#7c8cf8"], ["Drizzle", "#C5F74F"]] },
  { en: "BACKEND", ar: "الباك إند", title: "منطق الشغل نفسه", use: "Node.js وTypeScript في كل مشروع، والطلبات اللي داخلة بتتراجع قبل ما تلمس الداتا.",
    tools: [["Node.js", "#5FA04E"], ["TypeScript", "#3178C6"], ["Fastify", "#e6e6e6"], ["Express", "#b9b9b9"], ["Zod", "#3E67B1"], ["BullMQ", "#e8453c"]] },
  { en: "AI", ar: "الذكاء الاصطناعي", title: "ذكاء بيقرا من شغلك", use: "بنختار الموديل على حسب المهمة، وكلهم بيجاوبوا من بياناتك إنت ومعاهم المصدر، مش من دماغهم.",
    tools: [["Gemini", "#8E75B2"], ["OpenAI", "#e8e8e8"], ["Claude", "#D97757"], ["ElevenLabs", "#f2f2f2"], ["MCP", "#ff8a4c"], ["OpenRouter", "#94a3b8"]] },
  { en: "AUTOMATION", ar: "الأتمتة والربط", title: "الشغل اللي بيمشي لوحده", use: "مسارات n8n بتربط الواتساب والماسنجر وبوابات الدفع بالسيستم، من غير ما حد ينقل حاجة بإيده.",
    tools: [["n8n", "#EA4B71"], ["WhatsApp", "#25D366"], ["Meta Graph", "#0866FF"], ["Telegram", "#26A5E4"], ["LiveKit", "#ff6352"], ["Stripe", "#635BFF"]] },
  { en: "INTERFACE", ar: "الواجهات", title: "اللي عميلك بيشوفه", use: "مواقع Next.js سريعة، ولوحات تحكم، وتطبيق أندرويد بـ Kotlin لما الشغل يحتاجه.",
    tools: [["Next.js", "#f4ece2"], ["React", "#61DAFB"], ["Tailwind", "#38BDF8"], ["Kotlin", "#7F52FF"], ["GSAP", "#88CE02"], ["Motion", "#ff4d9d"]] }
];

/** A booking request's path through the board: [layer index, what happened, tools]. */
export const TRIP: [number, string, string][] = [
  [5, "العميلة كتبت في الموقع: «ينفع بكرة الساعة ٥؟»", "Next.js"],
  [0, "الطلب وصل السيرفر", "Nginx · Docker"],
  [2, "الباك إند استلمه واتأكد منه", "Node.js · Zod"],
  [3, "الذكاء الاصطناعي فهم إنها عايزة معاد", "Gemini"],
  [1, "لقى معاد فاضي وحجزه", "PostgreSQL"],
  [4, "وبعتلها التأكيد على الواتساب", "n8n · WhatsApp"],
];

/** No free icon for these: they get a letter badge. */
export const MONO: Record<string, string> = { pgvector: "pg", BullMQ: "MQ", OpenAI: "AI", Motion: "M" };

export const TOOL_COUNT = LAYERS.reduce((n, L) => n + L.tools.length, 0);

/* Timeline, in timeline seconds: intro, then each layer, then the request's trip, then the last line. */
const ZT0 = 3, ZD = 2.4, LEG = 1.15, DWELL = 0.3;
const TRIP0 = ZT0 + LAYERS.length * ZD + 1.3;
const OUT0 = TRIP0 + 0.5 + (TRIP.length - 1) * (LEG + DWELL) + 0.5;
export const T = { ZT0, ZD, LEG, DWELL, TRIP0, OUT0, END: OUT0 + 2.2, STILL: TRIP0 - 0.35 };
