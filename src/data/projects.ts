/**
 * Featured projects: the page «شغلنا» (/work) shows them all, the home page three of them, and /work/[slug] one each.
 *
 * The shape follows the planned `projects` table (see the redesign spec, §10),
 * so the admin screen can take over this list later without changing the pages.
 * Client names and logos are intentionally absent: they come from the CMS.
 */

export type ProjectCategory = "bots" | "sites" | "systems" | "ai";
export type ProjectStatus = "live" | "beta" | "demo";

export interface Project {
  slug: string;
  category: ProjectCategory;
  /** sector · market, shown above the title */
  sector: string;
  title: string;
  problem: string;
  built: string;
  /** the one number that sums the project up, with its caption */
  fact: [value: string, caption: string];
  /** real code counts from the project's GitNexus index: functions, methods, classes and
   *  interfaces (no tests, scripts or data), the files they live in, and traced execution flows */
  code: { parts: number; files: number; flows: number };
  status: ProjectStatus;
  /** shown as a small badge when set, e.g. "قيد التطوير" */
  statusLabel?: string;
  /** a real client the CMS will name later */
  hasClient: boolean;
  /** true when /work/[slug] exists */
  hasPage: boolean;
}

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  systems: "سيستمات على المقاس",
  sites: "مواقع",
  ai: "ذكاء اصطناعي",
  bots: "أتمتة",
};

export const FEATURED_PROJECTS: Project[] = [
  {
    slug: "legal-tech",
    category: "systems",
    sector: "قانون · السعودية",
    title: "منصة قانونية بتفهم الأنظمة",
    problem: "المكاتب شغالة بين الورق والإيميل والواتساب، والبحث عن مادة واحدة في الأنظمة بياخد ساعات.",
    built:
      "منصة للمكاتب والمحامين والعملا فيها القضايا والجلسات والفواتير، ومكتبة أنظمة متوصّلة ببعضها، ومساعد بيجاوب ومعاه المادة اللي اعتمد عليها.",
    fact: ["+40,000", "مادة نظامية في مكتبة المنصة، متوصّلة ببعضها"],
    code: { parts: 17060, files: 2878, flows: 1079 },
    status: "live",
    hasClient: true,
    hasPage: true,
  },
  {
    slug: "salon-os",
    category: "sites",
    sector: "صالونات · السعودية",
    title: "صالون بيحجز لوحده",
    problem: "الحجوزات كانت على الواتساب والدفتر: رسايل بتتنسي، ومعاد بيتحجز مرتين.",
    built:
      "موقع العميلة بتحجز منه وتدفع العربون، ومساعد على الواتساب والإنستجرام بيحجز في نفس المواعيد، ولوحة واحدة للصالون بكل فروعه.",
    fact: ["3", "طرق حجز في جدول واحد: الموقع والواتساب والإنستجرام"],
    code: { parts: 921, files: 231, flows: 211 },
    status: "live",
    hasClient: true,
    hasPage: true,
  },
  {
    slug: "ai-shop",
    category: "ai",
    sector: "تجارة إلكترونية · السعودية",
    title: "مساعد مبيعات بيفهم العميل",
    problem: "العميل بيسأل عن منتج ومحدش بيرد بسرعة، فبيقفل الصفحة ويشتري من حد تاني.",
    built:
      "مساعد على الواتساب والماسنجر والإنستجرام بيفهم السؤال حتى لو فويس نوت، ويرشّح من المنتجات الموجودة فعلاً، وياخد الأوردر ويبعت لينك الدفع. والفريق شايف كل محادثة ويقدر يوقف المساعد مع أي عميل.",
    fact: ["+700", "منتج المساعد بيدوّر فيهم بالمعنى وبالكلمة مع بعض"],
    code: { parts: 646, files: 127, flows: 114 },
    status: "live",
    hasClient: true,
    hasPage: true,
  },
  {
    slug: "gcc-hiring",
    category: "sites",
    sector: "توظيف · الخليج",
    title: "خدمة بتوصّل السي في للشركات",
    problem: "اللي بيدوّر على شغل في الخليج بيبعت السي في لشركة شركة، ومايعرفش حد فتحه ولا لأ.",
    built:
      "موقع بيدفع فيه الباحث عن شغل مرة واحدة، والسي في بيوصل لإيميلات التوظيف في لحد 500 شركة، ويتابع اللي اتبعت واتفتح من صفحة تتبّع. وجنبه بورد وظايف بيتحدّث لوحده كل 4 ساعات.",
    fact: ["+2,800", "إيميل توظيف في الدليل، في الإمارات والسعودية وقطر والكويت"],
    code: { parts: 611, files: 135, flows: 134 },
    status: "live",
    hasClient: false,
    hasPage: true,
  },
  {
    slug: "dropship",
    category: "systems",
    sector: "تجارة إلكترونية · السعودية",
    title: "متجر بيبيع من غير مخزن",
    problem:
      "التاجر عايز يبيع من غير ما يشيل مخزون، بس كل منتج من المورّد بيتنقل لمتجره بإيده: الصور والمقاسات والسعر، وحساب المكسب على الورقة.",
    built:
      "منصة بتوصل متجر سلة أو زد بمنتجات AliExpress وCJ: التاجر بيدوّر ويشوف التكلفة بالريال، ويحط مكسبه، والمنتج ينزل في متجره بضغطة. وطلبات سلة بتوصله في لوحة واحدة.",
    fact: ["1", "ضغطة والمنتج ينزل في متجر سلة أو زد بصوره وخياراته وسعره"],
    code: { parts: 460, files: 102, flows: 108 },
    status: "beta",
    statusLabel: "تجريبي",
    hasClient: true,
    hasPage: true,
  },
  {
    slug: "cloud-call",
    category: "systems",
    sector: "كول سنتر · مصر والخليج",
    title: "خط ساخن من غير رقم",
    problem:
      "العميل شاف الإعلان وعايز يتصل: محتاج رقم ورصيد، والخط مشغول، والمكالمة اللي بتضيع بيضيع معاها العميل.",
    built:
      "نموذج شغّال: زرار \"كلّمنا\" في موقعك أو تطبيقك أو إعلانك، والعميل يتصل من المتصفح بضغطة. المكالمة بترن عند الفريق كله وأول واحد فاضي يرد، ولو محدش فاضي مساعد صوتي بيرد ويحوّل لموظف لما يلزم.",
    fact: ["1", "ضغطة من موقعك أو تطبيقك، والمكالمة ترن عند الفريق كله"],
    code: { parts: 172, files: 42, flows: 22 },
    status: "demo",
    statusLabel: "قيد التطوير",
    hasClient: false,
    hasPage: false,
  },
  {
    slug: "resto-bots",
    category: "bots",
    sector: "مطاعم · مصر",
    title: "بوت أوردرات لسلسلة مطاعم",
    problem: "وقت الذروة الرسايل والكومنتات بتبقى بالمئات، والرد اليدوي بيوقّع أوردرات.",
    built:
      "بوت على الماسنجر والكومنتات بيفهم المصري، حتى الفويس نوت، وبياخد الأوردر كامل. والمطبخ بيشوفه على لوحة بتنبّه بصوت وبتطبع الفاتورة.",
    fact: ["24/7", "بيرد على الرسايل والكومنتات ويسجّل الأوردر، من غير ما حد يمسك الموبايل"],
    code: { parts: 446, files: 96, flows: 92 },
    status: "live",
    hasClient: true,
    hasPage: false,
  },
];

/** Slugs that have their own page, in the order the "next project" links cycle. */
export const PROJECT_PAGE_SLUGS = FEATURED_PROJECTS.filter((p) => p.hasPage).map((p) => p.slug);

export function projectPath(slug: string): string {
  return `/work/${slug}`;
}
