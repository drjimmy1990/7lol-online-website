import type { LocalizedText } from "@/lib/i18n/types";
import { CONTACT_EMAIL, WHATSAPP_PHONE, getVerifiedSocials } from "@/lib/seo/config";

export type PillarId = "websites" | "mobile" | "systems" | "bots" | "deeptech";

export interface PillarDefinition {
  id: PillarId;
  number: string;
  title: LocalizedText;
  discipline: LocalizedText;
  shortItems: { ar: string[]; en: string[] };
  description: LocalizedText;
  deliverables: { ar: string[]; en: string[] };
  stack: string[];
  isCore?: boolean;
}

export interface SolutionCaseStudy {
  slug: string;
  pillar: PillarId;
  badge: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  architecture: LocalizedText;
  outcomes: { ar: string[]; en: string[] };
  stack: string[];
  previewUrl: string;
  previewType: "web" | "mobile" | "bot" | "ai";
  metrics: { label: LocalizedText; value: string }[];
}

export interface GuideSection {
  heading: LocalizedText;
  paragraphs: LocalizedText[];
  codeBlock?: {
    filename: string;
    language: string;
    code: string;
  };
  callout?: LocalizedText;
}

export interface GuideArticle {
  slug: string;
  category: "ai-bots" | "systems" | "web-mobile" | "deep-tech";
  categoryLabel: LocalizedText;
  track: "business" | "engineering";
  trackLabel: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  date: LocalizedText;
  readTime: LocalizedText;
  author: LocalizedText;
  authorRole: LocalizedText;
  diagramKind: "whatsapp-flow" | "system-architecture" | "mobile-sync" | "rag-pipeline" | "rbac-shield" | "n8n-webhooks";
  keyTakeaways: { ar: string[]; en: string[] };
  sections: GuideSection[];
}

export const SITE_BRAND = {
  domain: "7lol.online",
  nameAr: "حلول أونلاين",
  nameEn: "7lol.online",
  tagline: {
    ar: "استوديو هندسة البرمجيات والأنظمة والذكاء الاصطناعي",
    en: "Software, Systems & AI Engineering Studio",
  },
  location: {
    ar: "القاهرة · بتوقيت مصر",
    en: "CAIRO · EET",
  },
  whatsappPhone: WHATSAPP_PHONE,
  email: CONTACT_EMAIL,
  socials: getVerifiedSocials(),
};

export const NAV_ITEMS = [
  { href: "/", label: { ar: "الرئيسية", en: "Home" } },
  { href: "/solutions", label: { ar: "الحلول والأنظمة", en: "Solutions" } },
  { href: "/guides", label: { ar: "الشروحات", en: "Guides" } },
  { href: "/start", label: { ar: "ابدأ مشروعك", en: "Start a Project" } },
] as const;

export const HERO_CONTENT = {
  eyebrow: {
    ar: "حلول أونلاين · استوديو هندسة برمجيات وأنظمة متكاملة",
    en: "7lol.online · Full-Spectrum Engineering Studio",
  },
  headlineLines: {
    ar: ["نبني أنظمة، تطبيقات،", "مواقع وبوتات ذكاء", "اصطناعي تشتغل"],
    en: ["We engineer systems,", "apps, websites & AI", "that run in"],
  },
  accentWord: {
    ar: "فعلياً.",
    en: "production.",
  },
  body: {
    ar: "من مواقع الشركات والمتاجر الذكية وتطبيقات الموبايل، لأنظمة الإدارة المخصصة وبوتات واتساب والأتمتة، وحتى أعقد تحديات الذكاء الاصطناعي والهندسة التقنية — كله بكود نظيف ومعمارية مبنية لتكبر مع شغلك.",
    en: "From high-converting websites and mobile apps to bespoke ERP/POS systems, WhatsApp AI bots, and hard custom AI engineering — built with clean architecture designed to scale your business.",
  },
  primaryCta: {
    ar: "حدّد مشروعك الآن",
    en: "Scope Your Project",
  },
  secondaryCta: {
    ar: "استكشف الشروحات والأنظمة",
    en: "Explore Guides & Systems",
  },
  hoverHintDesktop: {
    ar: "مرّر على النواة الهندسية لاكتشاف الطبقات الخمس",
    en: "Hover the core stack to inspect all 5 engineering layers",
  },
  hoverHintTouch: {
    ar: "اضغط على النواة الهندسية لاكتشاف الطبقات الخمس",
    en: "Tap the core stack to inspect all 5 engineering layers",
  },
  metrics: [
    {
      value: "05",
      label: { ar: "مسارات هندسية متكاملة", en: "Core Engineering Tracks" },
    },
    {
      value: "AR / EN",
      label: { ar: "دعم أصلي للعربية و RTL", en: "Native Bilingual & RTL" },
    },
    {
      value: "100%",
      label: { ar: "ملكية كاملة للكود والبيانات", en: "Full Code & Data Ownership" },
    },
  ],
};

export const ENGINEERING_PILLARS: PillarDefinition[] = [
  {
    id: "websites",
    number: "01",
    title: { ar: "المواقع والمنصات الإلكترونية", en: "Websites & Web Platforms" },
    discipline: { ar: "سرعة فائقة، SEO، وتجربة تحويل حقيقية", en: "Speed, SEO & conversion-grade craft" },
    shortItems: {
      ar: ["مواقع شركات", "متاجر ذكية", "منصات SaaS"],
      en: ["Company Sites", "Smart E-Commerce", "SaaS Portals"],
    },
    description: {
      ar: "نصمم ونبرمج جميع أنواع المواقع: مواقع شركات احترافية، متاجر إلكترونية سريعة ببحث ذكي ودفع إلكتروني، صفحات هبوط للحملات الإعلانية، وبوابات ويب مخصصة بأحدث تقنيات Next.js و Tailwind CSS بدون قوالب مكررة.",
      en: "We design and build every type of web experience: authoritative company websites, lightning-fast smart e-commerce stores, campaign landing pages, and full SaaS web portals using modern Next.js & TypeScript.",
    },
    deliverables: {
      ar: ["مواقع ثنائية اللغة (عربي RTL / إنجليزي)", "متاجر إلكترونية بربط شحن ودفع", "أداء عالي وتهيئة كاملة لمحركات البحث SEO"],
      en: ["Native AR (RTL) & EN websites", "Custom e-commerce with checkout & logistics", "Technical SEO & sub-second page loads"],
    },
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL"],
  },
  {
    id: "mobile",
    number: "02",
    title: { ar: "تطبيقات الموبايل (iOS و Android)", en: "Mobile Applications (iOS & Android)" },
    discipline: { ar: "تطبيقات عملاء وتشغيل متصلة لحظياً بالسيستم", en: "Customer & operations apps synced live" },
    shortItems: {
      ar: ["تطبيقات طلبات وحجز", "تطبيقات دفع وتجار", "ربط لحظي بالسيرفر"],
      en: ["Booking & Delivery", "Merchant & Payments", "Real-Time Sync"],
    },
    description: {
      ar: "نبني تطبيقات موبايل سلسة ومستقرة للعملاء أو لفرق العمل الميدانية — من تطبيقات الطلبات والحجوزات والتوصيل، إلى تطبيقات التجار ومتابعة المدفوعات والشات اللحظي مع ربط كامل بلوحة التحكم والويب.",
      en: "We ship responsive, dependable mobile apps for end-customers and field teams — from ordering, booking, and delivery tracking to merchant payment companions and real-time chat synced directly to your web backend.",
    },
    deliverables: {
      ar: ["تجربة أصلية سريعة على Android و iOS", "إشعارات لحظية وتتبع مباشر للطلبات", "تزامن فوري مع لوحة الإدارة والويب"],
      en: ["Smooth iOS & Android experiences", "Live push notifications & order tracking", "Unified API shared with web & POS"],
    },
    stack: ["React Native", "Android", "REST / WebSockets", "Push Notifications"],
  },
  {
    id: "systems",
    number: "03",
    title: { ar: "أنظمة إدارة الأعمال المخصصة", en: "Custom Business Systems (OS)" },
    discipline: { ar: "صلاحيات دقيقة، تقارير لحظية، وتشغيل بدون فوضى", en: "RBAC security, real-time ops, zero chaos" },
    shortItems: {
      ar: ["مطاعم وكافيهات", "عيادات ومحاماة", "لوجستيات وعقارات"],
      en: ["Restaurant POS", "Clinics & Legal", "Fleet & Real Estate"],
    },
    description: {
      ar: "القلب التشغيلي لشغلك: أنظمة إدارة متكاملة مصممة على مقاس قطاعك — كاشير ومطبخ مطاعم، إدارة عيادات ومراكز طبية، بوابات مكاتب المحاماة، تتبع شحن وأساطيل نقل، وأنظمة حجز عقاري بصلاحيات موظفين محكمة وعزل كامل للبيانات.",
      en: "The operational core of your business: tailored management systems built for your exact industry — restaurant POS & kitchen Kanban, clinic & legal firm portals, fleet proof-of-delivery, and real-estate operations with strict role-based security.",
    },
    deliverables: {
      ar: ["صلاحيات موظفين RBAC وعزل كامل للأرقام", "لوحات متابعة وتقارير أرباح لحظية", "طباعة فواتير، إشعارات، وسجل تدقيق كامل"],
      en: ["Strict RBAC & tenant data isolation", "Real-time revenue & operations dashboards", "Thermal receipts, alerts & full audit logs"],
    },
    stack: ["Next.js", "Node.js", "PostgreSQL", "Docker"],
    isCore: true,
  },
  {
    id: "bots",
    number: "04",
    title: { ar: "بوتات الذكاء الاصطناعي والأتمتة", en: "AI Bots & Workflow Automation" },
    discipline: { ar: "رد فوري باللهجة المصرية وربط كامل مع شغلك", en: "Egyptian-dialect AI agents wired to your CRM" },
    shortItems: {
      ar: ["بوتات واتساب وتليجرام", "مسارات n8n و APIs", "تأكيد طلبات تلقائي"],
      en: ["WhatsApp & Telegram", "n8n & Webhooks", "Automated Orders"],
    },
    description: {
      ar: "بوتات ذكية تشتغل 24/7 على واتساب، ماسنجر، تليجرام، والموقع: تفهم كلام العميل باللهجة المصرية والعربية، ترد على الاستفسارات، تستقبل الطلبات والحجوزات، وتبعتها مباشرة للسيستم أو المطبخ أو الـ CRM بدون تدخل بشري.",
      en: "Always-on intelligent bots across WhatsApp, Messenger, Telegram, and web: understanding natural Arabic & English inquiries, capturing orders and bookings, and pushing structured data directly into your POS, CRM, or n8n workflows.",
    },
    deliverables: {
      ar: ["فهم طبيعي للعامية المصرية والعربية", "لوحة تحكم متعددة القنوات لإدارة البوتات", "أتمتة الفواتير، المتابعة، والتحقق من التحويلات"],
      en: ["Natural Egyptian Arabic & English understanding", "Multi-channel bot control dashboard", "Automated invoicing, follow-ups & payment checks"],
    },
    stack: ["WhatsApp API", "n8n", "LLMs", "Webhooks"],
  },
  {
    id: "deeptech",
    number: "05",
    title: { ar: "هندسة الـ AI والحلول التقنية المعقدة", en: "Deep Tech & Custom AI Engineering" },
    discipline: { ar: "المشاكل الهندسية الصعبة التي تتطلب بناءً مخصصاً", en: "Hard technical builds beyond standard templates" },
    shortItems: {
      ar: ["أنظمة RAG و Tool-Calling", "تكاملات APIs معقدة", "معالجة بيانات وصوت/فيديو"],
      en: ["RAG & Tool Agents", "Complex APIs & Scraping", "Voice / Media & R&D"],
    },
    description: {
      ar: "للمشاريع التقنية العميقة خارج الصندوق: بناء أنظمة RAG للبحث الدقيق في مستنداتك، وكلاء ذكاء اصطناعي يستدعون أدوات حقيقية، خطوط معالجة بيانات وتنفيذ لحظي عالي السرعة، أتمتة صوت وفيديو برمجياً، وإنقاذ أو إعادة هيكلة أنظمة قائمة.",
      en: "For deeply technical challenges outside standard agency scope: production RAG search over private knowledge bases, multi-step tool-calling AI agents, low-latency data & execution pipelines, programmatic media pipelines, and architecture rescue.",
    },
    deliverables: {
      ar: ["وكلاء AI بدقة عالية بدون هلوسة مع اختبارات", "تصميم معماري قابل للتوسع وواجهات APIs خاصة", "نماذج R&D أولية سريعة تتحول لمنتج فعلي"],
      en: ["Evaluated, low-hallucination AI tool pipelines", "Scalable backend & custom API engineering", "Rapid R&D prototypes built for production"],
    },
    stack: ["Python", "TypeScript", "pgvector", "MCP / Agents"],
  },
];

export const SOLUTIONS_CATALOG: SolutionCaseStudy[] = [
  {
    slug: "restaurant-pos-kitchen-os",
    pillar: "systems",
    badge: { ar: "نظام مطاعم متكامل", en: "Restaurant OS" },
    title: { ar: "نظام كاشير ومطبخ وتوصيل للمطاعم والكافيهات", en: "Restaurant POS, Kitchen Kanban & Delivery OS" },
    summary: {
      ar: "منظومة تشغيل كاملة تربط الطلبات من الموقع وواتساب مباشرة بشاشة المطبخ وطابعة الفواتير وحسابات الدليفري بدون ضياع ولا طلب.",
      en: "End-to-end restaurant operating system connecting web and WhatsApp orders straight to kitchen Kanban screens, thermal printers, and delivery settlement.",
    },
    architecture: {
      ar: "لوحة إدارة متعددة الفروع بصلاحيات RBAC، طابور مطبخ لحظي، ربط مع بوت الطلبات، وسجل حركة مالية محمي.",
      en: "Multi-branch RBAC dashboard, real-time kitchen ticket queue, direct WhatsApp order bot sync, and immutable financial audit log.",
    },
    outcomes: {
      ar: ["تصفير أخطاء نقل الطلبات اليدوية بين الكاشير والمطبخ", "فصل صلاحيات الموظفين عن تقارير الإيرادات والأرباح", "متابعة حالة كل طلب من لحظة التأكيد حتى التسليم"],
      en: ["Eliminates manual order handoff mistakes between cashier and kitchen", "Locks financial revenue views behind strict owner-only RBAC", "Tracks every ticket live from confirmation to doorstep delivery"],
    },
    stack: ["Next.js", "PostgreSQL", "WhatsApp Bot", "Thermal Print"],
    previewUrl: "https://pos.7lol.online/kitchen-board",
    previewType: "web",
    metrics: [
      { label: { ar: "زمن وصول الطلب للمطبخ", en: "Kitchen sync latency" }, value: "< 350ms" },
      { label: { ar: "بوابات التشغيل", en: "Dedicated portals" }, value: "4 Roles" },
    ],
  },
  {
    slug: "whatsapp-dialect-order-bot",
    pillar: "bots",
    badge: { ar: "بوت واتساب ذكي", en: "WhatsApp AI Bot" },
    title: { ar: "بوت مبيعات وطلبات واتساب يفهم اللهجة المصرية", en: "Egyptian-Dialect WhatsApp Sales & Order AI Bot" },
    summary: {
      ar: "مساعد ذكي يرد على عملائك في ثوانٍ بالعامية المصرية، يعرض المنيو أو المنتجات، يحسب الفاتورة، ويتحقق من العنوان قبل تسجيل الطلب تلقائياً.",
      en: "Conversational AI agent replying in natural Egyptian Arabic within seconds, guiding product selection, calculating totals, and validating addresses directly into your system.",
    },
    architecture: {
      ar: "محرك محادثة سياقي مع استدعاء أدوات (Tool-Calling) لقاعدة المنتجات، تسليم سلس لموظف بشري عند الحاجة، ولوحة تحكم مركزية.",
      en: "Stateful tool-calling LLM router querying live catalog stock, seamless human-agent handoff, and unified multi-channel inbox dashboard.",
    },
    outcomes: {
      ar: ["رد فوري 24/7 بدون انتظار حتى في أوقات الذروة", "تحويل الرسائل العشوائية لطلبات منظمة داخل السيستم", "تقليل ضغط خدمة العملاء بأكثر من 70%"],
      en: ["Instant 24/7 replies even during peak rush hours", "Converts unstructured chat messages into validated orders", "Cuts repetitive support workload dramatically"],
    },
    stack: ["WhatsApp Cloud API", "LLM Tool-Calling", "Node.js", "PostgreSQL"],
    previewUrl: "https://bots.7lol.online/whatsapp-demo",
    previewType: "bot",
    metrics: [
      { label: { ar: "متوسط سرعة الرد", en: "Median reply speed" }, value: "1.4s" },
      { label: { ar: "تشغيل مستمر", en: "Availability" }, value: "24/7" },
    ],
  },
  {
    slug: "smart-ai-ecommerce-storefront",
    pillar: "websites",
    badge: { ar: "متجر إلكتروني ذكي", en: "Smart E-Commerce" },
    title: { ar: "متجر إلكتروني مخصص ببحث دلالي وتصفح فائق السرعة", en: "Custom High-Speed E-Commerce With Semantic AI Search" },
    summary: {
      ar: "بديل حقيقي للمتاجر البطيئة المليئة بالإضافات: واجهة مصممة خصيصاً للتحويل، بحث يفهم قصد العميل حتى مع الأخطاء الإملائية، وسلة شراء سلسة على الموبايل.",
      en: "Built for businesses outgrowing bloated store templates: sub-second mobile storefront, typo-tolerant semantic search, and frictionless localized checkout.",
    },
    architecture: {
      ar: "Next.js App Router مع كاش ذكي للكتالوج، بحث متجهي للمنتجات، وربط مباشر ببوابات الدفع وشركات الشحن.",
      en: "Next.js App Router with edge catalog caching, vector-powered product search, and clean payment/shipping webhooks.",
    },
    outcomes: {
      ar: ["تجربة تصفح سريعة جداً على باقات الموبايل", "بحث يفهم وصف العميل العربي والإنجليزي", "لوحة تحكم نظيفة لإدارة المخزون والعروض"],
      en: ["Snappy mobile shopping experience even on cellular networks", "Understands natural Arabic & English product queries", "Clean inventory, coupon, and order management panel"],
    },
    stack: ["Next.js", "Tailwind CSS", "pgvector", "Stripe / Paymob"],
    previewUrl: "https://store.7lol.online/catalog",
    previewType: "web",
    metrics: [
      { label: { ar: "أداء الجوال", en: "Mobile LCP target" }, value: "< 1.2s" },
      { label: { ar: "اللغات المدعومة", en: "Storefront locales" }, value: "AR + EN" },
    ],
  },
  {
    slug: "merchant-companion-mobile-app",
    pillar: "mobile",
    badge: { ar: "تطبيق موبايل للتجار", en: "Mobile Companion App" },
    title: { ar: "تطبيق موبايل لمتابعة المدفوعات والطلبات لحظياً", en: "Android & iOS Merchant Payment & Operations App" },
    summary: {
      ar: "تطبيق جوال مصمم لأصحاب الأعمال وفرق التشغيل: متابعة فورية للمدفوعات والتحويلات، استقبال إشعارات الطلبات الجديدة، والتواصل اللحظي مع الفريق.",
      en: "Purpose-built mobile app for owners and field operators: instant payment confirmation alerts, order dispatch controls, and real-time operational messaging.",
    },
    architecture: {
      ar: "تطبيق موبايل متصل بـ API مؤمّن مع مزامنة فورية، تشفير للجلسات، وتصميم مريح للاستخدام بيد واحدة.",
      en: "Authenticated mobile client backed by real-time WebSocket events, encrypted sessions, and thumb-friendly Arabic RTL UX.",
    },
    outcomes: {
      ar: ["التحقق من التحويلات والمدفوعات من الموبايل في ثوانٍ", "إشعارات فورية تمنع تأخر أي طلب أو عميل", "عمل متكامل مع موقع الويب ولوحة التحكم"],
      en: ["Verify incoming payments and transfers directly from mobile", "Instant push alerts prevent missed orders or SLAs", "Seamless sync with web dashboard and backend database"],
    },
    stack: ["Android / Mobile", "TypeScript API", "WebSockets", "FCM Push"],
    previewUrl: "https://mobile.7lol.online/merchant",
    previewType: "mobile",
    metrics: [
      { label: { ar: "المزامنة اللحظية", en: "Live sync" }, value: "Real-Time" },
      { label: { ar: "المنصات", en: "Platforms" }, value: "iOS & Android" },
    ],
  },
  {
    slug: "multi-portal-legal-clinic-os",
    pillar: "systems",
    badge: { ar: "بوابات إدارية متعددة", en: "Multi-Portal Enterprise" },
    title: { ar: "أنظمة إدارة العيادات ومكاتب المحاماة متعددة البوابات", en: "Multi-Portal Legal Firm & Medical Clinic Management OS" },
    summary: {
      ar: "نظام يجمع بوابة الإدارة، وبوابة الفريق/الأطباء/المحامين، وبوابة العملاء في منصة واحدة مؤمّنة بملفات منظمة وتنبيهات مواعيد وجلسات.",
      en: "Unified multi-portal system separating executive admin, staff/specialists, and client portals with structured case/patient records and automated reminders.",
    },
    architecture: {
      ar: "عزل بيانات على مستوى الصفوف (Row-Level Security)، أرشفة مستندات مشفرة، وتذكيرات واتساب آلية قبل المواعيد.",
      en: "Row-level tenant security, structured document vaulting, and automated WhatsApp appointment/session reminders.",
    },
    outcomes: {
      ar: ["أرشفة فورية لكل ملفات العملاء أو المرضى بدون أوراق ضائعة", "تذكير تلقائي بالمواعيد يقلل الغياب والتأخير", "صلاحيات دقيقة لكل دور وظيفي داخل المكتب أو العيادة"],
      en: ["Zero lost files with structured case/patient timelines", "Automated reminders reduce missed appointments", "Granular permissions for every staff role"],
    },
    stack: ["Next.js", "PostgreSQL RLS", "RBAC", "WhatsApp Reminders"],
    previewUrl: "https://portal.7lol.online/workspace",
    previewType: "web",
    metrics: [
      { label: { ar: "البوابات المنفصلة", en: "Role portals" }, value: "4 Portals" },
      { label: { ar: "حماية البيانات", en: "Data isolation" }, value: "Row-Level" },
    ],
  },
  {
    slug: "production-ai-agent-pipeline",
    pillar: "deeptech",
    badge: { ar: "هندسة AI متقدمة", en: "Deep-Tech AI Pipeline" },
    title: { ar: "محرك وكلاء ذكاء اصطناعي باستدعاء أدوات وذاكرة RAG محققة", en: "Production RAG & Tool-Calling AI Agent Architecture" },
    summary: {
      ar: "هندسة متقدمة لأنظمة الذكاء الاصطناعي الإنتاجية: بحث هجين في المستندات، تنفيذ أدوات API مع إعادة محاولة ذكية، ومراقبة زمن الاستجابة والتكلفة.",
      en: "Production-grade AI engineering featuring hybrid vector + keyword retrieval, deterministic API tool execution with automatic fallback retries, and strict latency telemetry.",
    },
    architecture: {
      ar: "خط أنابيب RAG هجين مع فحص مخرجات صارم (Structured Outputs)، سجل تتبع كامل لكل خطوة، وحماية ضد الهلوسة.",
      en: "Hybrid RAG pipeline with schema-validated structured outputs, full tool-call observability traces, and deterministic guardrails.",
    },
    outcomes: {
      ar: ["إجابات موثقة من بيانات شركتك الفعلية بدون تخمين", "تعافٍ تلقائي عند فشل أي API خارجي مع تسجيل الأخطاء", "تحكم كامل في التكلفة وسرعة التنفيذ"],
      en: ["Grounded answers cited from your actual business records", "Automatic retry & fallback handling on flaky external APIs", "Full control over token cost and p95 latency"],
    },
    stack: ["TypeScript", "Python", "pgvector", "Tool-Calling / MCP"],
    previewUrl: "https://ai.7lol.online/agent-trace",
    previewType: "ai",
    metrics: [
      { label: { ar: "دقة الاسترجاع", en: "Grounded checks" }, value: "Verified" },
      { label: { ar: "التعافي التلقائي", en: "Retry resilience" }, value: "Built-In" },
    ],
  },
];

export const GUIDES_CATALOG: GuideArticle[] = [
  {
    slug: "whatsapp-ai-bot-egyptian-arabic-blueprint",
    category: "ai-bots",
    categoryLabel: { ar: "الذكاء الاصطناعي والبوتات", en: "AI & Bots" },
    track: "business",
    trackLabel: { ar: "شرح عملي لأصحاب الأعمال", en: "Business Blueprint" },
    title: {
      ar: "كيف تبني بوت واتساب بالذكاء الاصطناعي يفهم اللهجة المصرية ويسجل الطلبات تلقائياً؟",
      en: "How to Build a WhatsApp AI Order Bot That Understands Egyptian Arabic",
    },
    description: {
      ar: "الفرق بين البوتات التقليدية المزعجة (اضغط 1، اضغط 2) وبين وكيل ذكي يقرأ طلب العميل بالعامية المصرية ويحوّله مباشرة لطلب مؤكد في السيستم.",
      en: "Why rigid 'Press 1, Press 2' WhatsApp trees lose buyers — and how a tool-calling AI agent turns natural Egyptian Arabic chats into validated POS/CRM orders.",
    },
    date: { ar: "24 نوفمبر 2026", en: "Nov 24, 2026" },
    readTime: { ar: "6 دقائق قراءة", en: "6 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "whatsapp-flow",
    keyTakeaways: {
      ar: [
        "افصل بين فهم اللغة (LLM) وبين حساب الأسعار (كود قاعدة بيانات حتمي) لتفادي أخطاء الحساب نهائياً.",
        "استخدم Tool-Calling لجلب المنيو/المخزون الحي بدلاً من حشو الأسعار داخل البرومبت.",
        "جهّز مسار تحويل سلس لموظف بشري عند الشكاوى أو الطلبات الخاصة.",
      ],
      en: [
        "Separate language understanding (LLM) from price math (deterministic database code) so totals are never hallucinated.",
        "Use tool-calling to fetch live menu/stock instead of hardcoding prices inside prompts.",
        "Always include clean human-handoff triggers for edge cases and complaints.",
      ],
    },
    sections: [
      {
        heading: { ar: "لماذا تفشل بوتات القوائم الرقمية مع العميل المصري؟", en: "Why 'Press 1 / Press 2' Bots Fail Real Customers" },
        paragraphs: [
          {
            ar: "العميل على واتساب لا يحب الانتظار ولا قراءة 7 رسائل متتالية ليختار رقماً. هو يكتب ببساطة: «عايز اتنين وجبة كريسبي سبايسي وواحد بطاطس كبير على مدينة نصر». البوت التقليدي يقف عاجزاً أمام هذه الرسالة، بينما الوكيل الذكي يستخرج الأصناف، الكميات، الإضافات، والمنطقة في ثانية واحدة.",
            en: "Customers on WhatsApp don't want to tap through 7 nested menus. They write naturally in one message: '2 spicy crispy meals and large fries to Nasr City.' Rigid menu bots break immediately, whereas a tool-calling AI agent parses items, modifiers, and delivery zone in under two seconds.",
          },
        ],
      },
      {
        heading: { ar: "القاعدة الذهبية: الـ AI يفهم، والكود يحسب", en: "The Golden Rule: AI Understands, Deterministic Code Calculates" },
        paragraphs: [
          {
            ar: "أخطر خطأ نراه في البوتات الهواة هو ترك نموذج الذكاء الاصطناعي يجمع الفاتورة بنفسه أو يخمن سعر التوصيل. في أنظمة حلول أونلاين، يقتصر دور النموذج على استخراج معرّفات المنتجات واستدعاء دالة `calculateOrderTotal` من السيرفر ليعود بسعر 100% مطابق لقاعدة البيانات.",
            en: "The #1 failure mode in amateur bots is letting the LLM add up prices or guess delivery fees. In production, the LLM only selects verified product IDs and calls a deterministic server tool (`calculateOrderTotal`) that computes exact totals from PostgreSQL.",
          },
        ],
        codeBlock: {
          filename: "order-tools.ts",
          language: "typescript",
          code: `export async function calculateOrderTotal(items: { sku: string; qty: number }[], zoneId: string) {
  const catalog = await db.products.findMany({ where: { sku: { in: items.map(i => i.sku) } } });
  const zone = await db.deliveryZones.findUniqueOrThrow({ where: { id: zoneId } });
  const subtotal = items.reduce((sum, item) => {
    const product = catalog.find(p => p.sku === item.sku);
    return sum + (product ? product.priceCents * item.qty : 0);
  }, 0);
  return { subtotal, deliveryFee: zone.feeCents, total: subtotal + zone.feeCents };
}`,
        },
        callout: {
          ar: "نتيجة هذا الفصل: صفر أخطاء في الفواتير، وتحديث أي سعر في لوحة التحكم ينعكس فوراً على البوت بدون تعديل حرف واحد في البرومبت.",
          en: "Result: zero pricing mistakes, and updating any price in your admin panel reflects instantly inside WhatsApp without touching a single prompt.",
        },
      },
      {
        heading: { ar: "الخطوة التالية: الربط المباشر مع المطبخ أو الـ CRM", en: "Closing the Loop: Direct Kitchen & CRM Sync" },
        paragraphs: [
          {
            ar: "بمجرد أن يؤكد العميل الطلب، يُطلق النظام Webhook يطبع التذكرة في المطبخ أو يُنشئ صفقة جديدة في الـ CRM ويرسل للعميل رقم الطلب ورابط التتبع تلقائياً.",
            en: "The moment the buyer confirms, a verified webhook dispatches the ticket straight to your kitchen Kanban/printer or creates a structured CRM lead — sending the customer an instant confirmation number.",
          },
        ],
      },
    ],
  },
  {
    slug: "custom-system-vs-saas-spreadsheets",
    category: "systems",
    categoryLabel: { ar: "أنظمة إدارة الأعمال", en: "Business Systems" },
    track: "business",
    trackLabel: { ar: "دليل اتخاذ القرار", en: "Decision Guide" },
    title: {
      ar: "متى تترك الإكسل والأنظمة الجاهزة وتبني سيستم مخصص على مقاس شغلك؟",
      en: "Custom Business System vs. Ready-Made SaaS: When Spreadsheets Cost More Than Software",
    },
    description: {
      ar: "تحليل صريح ومباشر: متى يكون الاشتراك الشهري في أداة جاهزة كافياً، ومتى يصبح بناء نظام خاص بك استثماراً يضاعف أرباحك ويحمي بياناتك.",
      en: "An honest engineering breakdown of when off-the-shelf SaaS is enough — and the exact inflection point where a custom system pays for itself.",
    },
    date: { ar: "20 نوفمبر 2026", en: "Nov 20, 2026" },
    readTime: { ar: "5 دقائق قراءة", en: "5 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "system-architecture",
    keyTakeaways: {
      ar: [
        "إذا كان فريقك ينسخ نفس البيانات بين 3 أدوات يومياً، فأنت تدفع ثمن سيستم مخصص بالفعل في هيئة وقت ضائع وأخطاء.",
        "الأنظمة المخصصة تمنحك ملكية 100% لبيانات عملائك بدون قيود اشتراكات بالدولار تتصاعد مع كل موظف.",
        "ابدأ بنواة تشغيلية مركزة (MVP خلال أسابيع) ثم توسّع بوحدات إضافية حسب النمو الفعلي.",
      ],
      en: [
        "If staff manually copy data between 3 tools daily, you are already paying for custom software in wasted hours and leaks.",
        "Owning your codebase eliminates escalating per-seat SaaS fees and locks customer data under your control.",
        "Ship a focused operational core first, then iterate modules strictly around real bottlenecks.",
      ],
    },
    sections: [
      {
        heading: { ar: "إشارات واضحة أن الأدوات الجاهزة أصبحت تعطل نموك", en: "Clear Signs Off-the-Shelf Tools Are Slowing You Down" },
        paragraphs: [
          {
            ar: "ننصح عملاءنا دائماً بالشفافية: إذا كنت في أول شهر لك ولديك 5 طلبات يومياً، ابدأ بأبسط أداة متاحة. لكن بمجرد أن تبدأ الفروع في التوسع، أو تظهر صلاحيات حساسة للموظفين، أو تحتاج ربطاً مباشراً بين واتساب والمخزون والمحاسبة — تتحول الأدوات الجاهزة إلى قيد يومي مكلف.",
            en: "We are always honest with founders: if you process 5 orders a day, use simple off-the-shelf tools. The moment you add branches, strict staff permissions, localized Arabic workflows, or direct WhatsApp + inventory sync, generic SaaS starts costing more in workarounds than building it right.",
          },
        ],
      },
      {
        heading: { ar: "كيف نبني النظام بدون تعقيد أو تعطيل للعمل؟", en: "Phased Rollout Without Disrupting Operations" },
        paragraphs: [
          {
            ar: "نقسّم التنفيذ لمراحل واضحة: المرحلة الأولى تغطي أهم دورة مالية وتشغيلية في عملك وتنطلق خلال أسابيع قليلة مع تدريب الفريق، ثم تُضاف التقارير المتقدمة وتطبيق الموبايل والأتمتة بسلاسة على نفس القاعدة المتينة.",
            en: "We ship in disciplined phases: Phase 1 launches your core revenue & operations loop quickly with team onboarding, followed by mobile companions, advanced analytics, and AI automation on the exact same unified database.",
          },
        ],
        callout: {
          ar: "القاعدة: سيستمك يجب أن يخدم طريقة عملك المميزة، لا أن تجبر فريقك على تغيير طريقة شغله ليرضي قالباً جاهزاً.",
          en: "Principle: software should amplify your competitive workflow — never force your team into clunky workarounds.",
        },
      },
    ],
  },
  {
    slug: "sync-mobile-web-pos-realtime",
    category: "web-mobile",
    categoryLabel: { ar: "الويب وتطبيقات الموبايل", en: "Web & Mobile" },
    track: "engineering",
    trackLabel: { ar: "شرح تقني عميق", en: "Engineering Deep Dive" },
    title: {
      ar: "كيف توحّد قاعدة بيانات واحدة بين الموقع وتطبيق الموبايل والكاشير في الزمن الحقيقي؟",
      en: "Syncing a Mobile App, Web Storefront, and POS Dashboard in Real Time",
    },
    description: {
      ar: "المعمارية النظيفة لبناء API موحد يخدم Next.js وتطبيق الموبايل ولوحة التشغيل لحظياً بدون تضارب في المخزون أو الطلبات المكررة.",
      en: "How to architect a single source-of-truth API powering Next.js, iOS/Android mobile apps, and live ops dashboards without race conditions or overselling.",
    },
    date: { ar: "16 نوفمبر 2026", en: "Nov 16, 2026" },
    readTime: { ar: "8 دقائق قراءة", en: "8 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "mobile-sync",
    keyTakeaways: {
      ar: [
        "استخدم مفاتيح Idempotency لكل عملية إنشاء طلب أو دفع لمنع التكرار عند ضعف شبكة الموبايل.",
        "طبّق معاملات قاعدة بيانات ذرية (Atomic Transactions) عند خصم المخزون.",
        "ادفع التحديثات اللحظية للوحات التحكم عبر WebSockets / SSE بدلاً من الـ Polling المكلف.",
      ],
      en: [
        "Enforce idempotency keys on every order & payment request so shaky mobile networks never double-charge.",
        "Use atomic SQL transactions for inventory decrements to prevent overselling.",
        "Push live order state via SSE/WebSockets instead of hammering your API with polling.",
      ],
    },
    sections: [
      {
        heading: { ar: "المشكلة: ثلاث واجهات وحقيقة واحدة", en: "The Challenge: Three Surfaces, One Source of Truth" },
        paragraphs: [
          {
            ar: "عندما تطلب عميلة منتجاً من تطبيق الموبايل في نفس اللحظة التي يبيعه فيها الكاشير في الفرع، أي تصميم سطحي سيسمح ببيع آخر قطعة مرتين. الحل يبدأ بتوحيد منطق الأعمال داخل طبقة خدمات واحدة مع قفل صفوف ذكي في PostgreSQL.",
            en: "When a customer orders the last unit on mobile at the exact second a cashier scans it in-store, naive architectures oversell. The fix is centralizing business rules in one transactional service layer with atomic row updates in PostgreSQL.",
          },
        ],
        codeBlock: {
          filename: "atomic-order.sql",
          language: "sql",
          code: `UPDATE inventory_items
SET stock_qty = stock_qty - $1
WHERE sku = $2 AND stock_qty >= $1
RETURNING sku, stock_qty;
-- Returns 0 rows if concurrent checkout already claimed the last item.`,
        },
      },
      {
        heading: { ar: "منع الطلبات المكررة على شبكات الموبايل", en: "Preventing Duplicate Mobile Submissions" },
        paragraphs: [
          {
            ar: "كل شاشة دفع أو تأكيد طلب في تطبيقاتنا تُولّد `Idempotency-Key` فريداً قبل الإرسال؛ فلو ضغط المستخدم مرتين أو انقطع الإنترنت وأعاد التطبيق المحاولة، يتعرف السيرفر على الطلب فوراً ويعيد نفس النتيجة بأمان تام.",
            en: "Every checkout button generates a unique `Idempotency-Key` client-side. If connectivity drops mid-request and retries, the API returns the original confirmed order safely with zero duplicates.",
          },
        ],
      },
    ],
  },
  {
    slug: "production-rag-tool-calling-architecture",
    category: "deep-tech",
    categoryLabel: { ar: "هندسة AI وتقنية عميقة", en: "Deep Tech AI" },
    track: "engineering",
    trackLabel: { ar: "شرح تقني عميق", en: "Engineering Deep Dive" },
    title: {
      ar: "بناء أنظمة RAG ووكلاء AI إنتاجية بدون هلوسة: الدليل الهندسي الكامل",
      en: "Production RAG & Tool-Calling Architecture: Eliminating Hallucinations in Business Agents",
    },
    description: {
      ar: "لماذا تفشل أغلب تجارب الـ RAG بعد أسبوع من الإطلاق؟ وكيف نجمع البحث الهجين، فحص المخرجات، وإعادة المحاولة الذكية لبناء وكيل يمكن الاعتماد عليه فعلاً.",
      en: "Why most RAG prototypes break in week one — and how hybrid search, strict schemas, and tool-call fallback retries produce dependable AI agents.",
    },
    date: { ar: "11 نوفمبر 2026", en: "Nov 11, 2026" },
    readTime: { ar: "9 دقائق قراءة", en: "9 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "rag-pipeline",
    keyTakeaways: {
      ar: [
        "البحث المتجهي وحده يخطئ في الأكواد وأرقام المنتجات؛ اجمع بين BM25 والـ Vector Search (Hybrid Retrieval).",
        "توثيق كل إجابة بمصدرها الحقيقي ورفض التخمين عند انخفاض درجة الثقة يحمي سمعة شركتك.",
        "قِس أداء الوكيل بمجموعة اختبارات حقيقية (Eval Set) قبل وبعد كل تعديل.",
      ],
      en: [
        "Pure vector search misses SKUs, phone numbers, and exact Arabic legal terms — always pair it with full-text search (Hybrid RAG).",
        "Force source citations and low-confidence abstention so the agent never fabricates policies.",
        "Maintain an automated evaluation dataset covering real Egyptian/Arabic edge cases.",
      ],
    },
    sections: [
      {
        heading: { ar: "ما وراء الـ Demo السريع: هندسة الموثوقية", en: "Beyond the Demo: Engineering Real Reliability" },
        paragraphs: [
          {
            ar: "بناء شات بوت يرد على 3 أسئلة تجريبية يستغرق ساعة، لكن بناء وكيل يتعامل مع آلاف الأسئلة العربية الحقيقية ويتصل بقواعد بيانات حية ويتعافى تلقائياً عند تعطل خدمة خارجية يتطلب هندسة برمجية منضبطة: تقسيم دلالي للمستندات، بحث هجين، وتحقق صارم من شكل البيانات.",
            en: "Wiring a chatbot demo takes an hour. Engineering a production agent that handles Arabic dialects, executes live API tools, retries transient errors, and never fabricates pricing requires disciplined systems engineering.",
          },
        ],
        codeBlock: {
          filename: "hybrid-search.ts",
          language: "typescript",
          code: `// Reciprocal Rank Fusion (RRF) combining exact keyword + semantic vector ranks
export function fuseHybridRanks(vectorIds: string[], keywordIds: string[], k = 60) {
  const scores = new Map<string, number>();
  vectorIds.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1)));
  keywordIds.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1)));
  return [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}`,
        },
      },
    ],
  },
  {
    slug: "rbac-and-data-isolation-for-multi-branch-systems",
    category: "systems",
    categoryLabel: { ar: "أنظمة إدارة الأعمال", en: "Business Systems" },
    track: "engineering",
    trackLabel: { ar: "أمان وحوكمة الأنظمة", en: "Security & Governance" },
    title: {
      ar: "كيف تحمي أرقام شركتك وتمنع تسرب بيانات الفروع عبر صلاحيات RBAC وعزل الصفوف؟",
      en: "Securing Multi-Branch Business Systems With RBAC & Row-Level Isolation",
    },
    description: {
      ar: "إخفاء الزر في الواجهة الأمامية ليس حماية! تعرف على كيفية تطبيق الصلاحيات الحقيقية على مستوى السيرفر وقاعدة البيانات وسجل التدقيق.",
      en: "Hiding a button in the UI is not security. Learn how real server-side RBAC, row-level isolation, and audit trails protect business financials.",
    },
    date: { ar: "06 نوفمبر 2026", en: "Nov 06, 2026" },
    readTime: { ar: "6 دقائق قراءة", en: "6 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "rbac-shield",
    keyTakeaways: {
      ar: [
        "تحقّق من الصلاحيات داخل كل Route و Query في الخادم، لا تعتمد أبداً على إخفاء عناصر الواجهة.",
        "سجّل كل عملية تعديل أو حذف أو تصدير في Audit Log غير قابل للتعديل.",
        "اعزل بيانات كل فرع أو عميل عبر سياق Tenant واضح في كل استعلام.",
      ],
      en: [
        "Enforce authorization in every server action and database query — never rely on hidden UI buttons.",
        "Log every sensitive edit, refund, or export to an append-only audit trail.",
        "Scope every query by explicit branch/tenant context to eliminate cross-branch leaks.",
      ],
    },
    sections: [
      {
        heading: { ar: "الفرق بين الإخفاء الشكلي والحماية الهندسية", en: "UI Hiding vs. True Server-Side Enforcement" },
        paragraphs: [
          {
            ar: "كثير من الأنظمة الضعيفة تكتفي بإخفاء تبويب «الأرباح» عن الكاشير في المتصفح، بينما رابط الـ API نفسه يظل مفتوحاً. نحن نفرض التحقق من الدور والفرع داخل كل Endpoint وعلى مستوى استعلامات قاعدة البيانات نفسها.",
            en: "Weak systems merely hide the 'Revenue' tab in the browser while leaving the underlying API endpoint exposed. We enforce role and branch policies inside every server boundary and database query.",
          },
        ],
      },
    ],
  },
  {
    slug: "automating-orders-invoices-n8n-webhooks",
    category: "ai-bots",
    categoryLabel: { ar: "الذكاء الاصطناعي والبوتات", en: "AI & Bots" },
    track: "business",
    trackLabel: { ar: "أتمتة عملية", en: "Automation Playbook" },
    title: {
      ar: "أتمتة الفواتير والمتابعة وتقارير اليومية عبر n8n و Webhooks بدون إدخال يدوي",
      en: "Automating Orders, Invoices & Daily Reports With n8n and Verified Webhooks",
    },
    description: {
      ar: "كيف تربط موقعك، واتساب، جداول المحاسبة، وبريدك الإلكتروني في مسار آلي يعمل بصمت ويوفر على فريقك ساعات عمل كل يوم.",
      en: "Connect your website, WhatsApp, invoicing, and daily owner digests into a silent automated workflow with signature verification and retry safety.",
    },
    date: { ar: "01 نوفمبر 2026", en: "Nov 01, 2026" },
    readTime: { ar: "5 دقائق قراءة", en: "5 min read" },
    author: { ar: "فريق هندسة حلول أونلاين", en: "7lol.online Engineering" },
    authorRole: { ar: "هندسة الأنظمة والذكاء الاصطناعي", en: "Systems & AI Architecture" },
    diagramKind: "n8n-webhooks",
    keyTakeaways: {
      ar: [
        "وقّع كل Webhook بـ HMAC لمنع أي طلبات مزيفة من الدخول لنظام الأتمتة.",
        "أرسل ملخصاً يومياً تلقائياً على واتساب المالك بأهم أرقام المبيعات والطلبات المعلقة.",
        "جهّز قناة تنبيه فورية عند فشل أي خطوة حتى لا تتوقف الأتمتة بصمت.",
      ],
      en: [
        "Sign every webhook with HMAC so forged payloads can never trigger workflows.",
        "Deliver an automated daily owner summary straight to WhatsApp with sales & pending alerts.",
        "Add dead-letter error alerts so silent workflow failures never go unnoticed.",
      ],
    },
    sections: [
      {
        heading: { ar: "مسار عملي من 4 خطوات يوفر 15 ساعة أسبوعياً", en: "A 4-Step Pipeline That Saves 15+ Hours Every Week" },
        paragraphs: [
          {
            ar: "عند استلام طلب جديد على الموقع أو البوت: (1) يتحقق الـ Webhook من التوقيع الرقمي، (2) يُصدر فاتورة PDF منظمة، (3) يرسل تحديثاً فورياً للعميل على واتساب، و(4) يجمع أرقام اليوم في تقرير واضح يصلك مساءً دون أن تطلب من أحد تجهيز شيت إكسل.",
            en: "On every new web or bot order: (1) verify HMAC signature, (2) generate a clean PDF invoice, (3) notify the buyer on WhatsApp, and (4) roll daily totals into an automated evening summary for the owner.",
          },
        ],
      },
    ],
  },
];

export const TECH_STACK_ITEMS = [
  "Next.js",
  "TypeScript",
  "Tailwind CSS",
  "React Native",
  "PostgreSQL",
  "Node.js",
  "Python AI",
  "WhatsApp API",
  "n8n",
  "Docker",
] as const;
