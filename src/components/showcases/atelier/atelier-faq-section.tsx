"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  Bot,
  Clock3,
  Code2,
  HelpCircle,
  Lock,
  Minus,
  Plus,
  Server,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/* ============================================================================
 * PORT OF 21ST.DEV #46653 (FAQ Component 21 by clevision)
 * Editorial Objection-Killer & Scopes Accordion on Warm Paper (#F8F7F3)
 * Features rotating Ember +/- circles, scope & stack tags, and a spring-physics
 * cursor-following miniature Carbon Obsidian spec card (zero external stock URLs).
 * ============================================================================ */

interface FaqSpecItem {
  id: string;
  questionAr: string;
  questionEn: string;
  scopeAr: string;
  scopeEn: string;
  tags: string[];
  answerAr: string;
  answerEn: string;
  previewBadgeAr: string;
  previewBadgeEn: string;
  previewMetric: string;
  previewCaptionAr: string;
  previewCaptionEn: string;
  icon: "clock" | "code" | "bot" | "lock" | "server" | "sla";
}

const FAQ_ITEMS: FaqSpecItem[] = [
  {
    id: "timeline",
    questionAr: "كم يستغرق بناء وتشغيل النظام الفعلي لشغلي؟",
    questionEn: "How fast can we take a custom system from kickoff to live production?",
    scopeAr: "٢ إلى ٤ أسابيع · معاينات أسبوعية حيّة",
    scopeEn: "2 to 4 Weeks · Weekly Live Staging Links",
    tags: ["Sprint Milestones", "Live Staging URL", "Zero Surprise Delays"],
    answerAr:
      "الأنظمة المركّزة (مثل موقع مخصص أو بوت واتساب ذكي أو نظام كاشير ومطبخ) تنطلق خلال ٢ إلى ٤ أسابيع. المنصات متعددة البوابات والتطبيقات تُسلَّم على مراحل أسبوعية قابلة للاختبار من اليوم السابع حتى ترى التقدم بنفسك خطوة بخطوة.",
    answerEn:
      "Focused systems (flagship storefront, Egyptian-dialect WhatsApp AI bot, or POS + Kitchen OS) ship in 2–4 weeks. Multi-portal platforms deliver clickable weekly staging milestones starting week one so you validate real screens early.",
    previewBadgeAr: "جدول زمني واضح",
    previewBadgeEn: "Predictable Delivery",
    previewMetric: "14–28 Days",
    previewCaptionAr: "نسخة معاينة حيّة كل أسبوع",
    previewCaptionEn: "Live staging drop every week",
    icon: "clock",
  },
  {
    id: "ownership",
    questionAr: "هل أمتلك الكود المصدري وقاعدة البيانات بالكامل بعد التسليم؟",
    questionEn: "Do we own 100% of the source code, database, and intellectual property?",
    scopeAr: "ملكية فكرية 100% · بدون أي احتكار أو اشتراك قسري",
    scopeEn: "100% Full IP Ownership · Zero Vendor Lock-In",
    tags: ["Private Git Repo", "PostgreSQL Schema", "Docker Compose"],
    answerAr:
      "نعم بالكامل. تستلم مستودع Git الخاص بك وقاعدة البيانات وملفات Docker وبيانات الخادم باسم شركتك 100%—بدون أي رسوم شهرية خفية لبقاء الموقع شغال وبدون ربطك بمنصة خارجية مغلقة.",
    answerEn:
      "Yes—100%. Upon final milestone handover, you receive your private Git repository, PostgreSQL schema, Docker deployment stack, and full server credentials under your company's name with zero proprietary lock-in.",
    previewBadgeAr: "ملكية كاملة 100%",
    previewBadgeEn: "100% IP Ownership",
    previewMetric: "FULL REPO",
    previewCaptionAr: "كود نظيف + قاعدة بيانات باسمك",
    previewCaptionEn: "Clean codebase & DB in your name",
    icon: "code",
  },
  {
    id: "whatsapp-ai",
    questionAr: "هل بوت واتساب يفهم اللهجة المصرية فعلاً بدون أن يؤلّف أسعاراً من عنده؟",
    questionEn: "Does the WhatsApp AI bot reliably handle Egyptian Arabic without hallucinating prices?",
    scopeAr: "ذكاء اصطناعي مرتبط مباشرة بقاعدة البيانات · دقة تسعير 100%",
    scopeEn: "Deterministic Tool-Calling · 100% Grounded Pricing",
    tags: ["WhatsApp Cloud API", "Egyptian Dialect", "Live DB Pricing"],
    answerAr:
      "نحن لا نترك الذكاء الاصطناعي يخترع الأسعار أو يجمع الفواتير نصياً. البوت يفهم طلب العميل بالعامية المصرية الطبيعية، ثم ينادي أدوات برمجية (Tool Calls) تقرأ الأسعار والمخزون وتحسب الإجمالي من قاعدة بياناتك الفعلية بدقة حسابية 100%.",
    answerEn:
      "We never let an LLM guess prices or invent stock. The conversational layer understands natural Egyptian Arabic, then executes deterministic database tool calls to verify SKUs, calculate totals, and write verified orders straight to your backend.",
    previewBadgeAr: "بدون هلوسة أسعار",
    previewBadgeEn: "Zero Price Hallucination",
    previewMetric: "100% DB",
    previewCaptionAr: "استعلام فوري للمخزون والأسعار",
    previewCaptionEn: "Deterministic live SQL pricing",
    icon: "bot",
  },
  {
    id: "rbac",
    questionAr: "كيف نضمن عدم رؤية الموظفين أو الكاشير لأرقام الأرباح والتقارير المالية؟",
    questionEn: "Can you isolate staff dashboards so operators never see owner profit figures?",
    scopeAr: "عزل صلاحيات متعدد المستويات (RBAC) على مستوى السيرفر",
    scopeEn: "Server-Enforced Multi-Role RBAC & Audit Logs",
    tags: ["Owner P&L Vault", "Staff Permissions", "Action Audit Trail"],
    answerAr:
      "الصلاحيات تُفرض من السيرفر وقاعدة البيانات وليس مجرد إخفاء أزرار في الواجهة: الكاشير يرى شاشة الطلبات، المطبخ يرى شاشة التحضير، المحاسب يرى الفواتير، وأنت وحدك كمالك ترى صافي الأرباح وسجل كل عملية.",
    answerEn:
      "Permissions are enforced at the API and database layer, never just hidden in UI buttons: cashiers only access order intake, kitchen staff see prep tickets, and only owner accounts unlock net margins and full audit trails.",
    previewBadgeAr: "أمان وصلاحيات دقيقة",
    previewBadgeEn: "Strict Role Isolation",
    previewMetric: "RBAC L3",
    previewCaptionAr: "فصل كامل لتقارير صافي الربح",
    previewCaptionEn: "Isolated executive profit views",
    icon: "lock",
  },
  {
    id: "hosting",
    questionAr: "أين يتم استضافة النظام وماذا عن النسخ الاحتياطي والسرعة تحت الضغط؟",
    questionEn: "Where is the system hosted, and how are backups and traffic spikes handled?",
    scopeAr: "استضافة VPS / Docker معزولة · نسخ احتياطي يومي مشفّر",
    scopeEn: "Hardened VPS / Docker · Automated Daily Backups",
    tags: ["SSL / HTTPS", "Daily DB Snapshots", "PM2 / Docker"],
    answerAr:
      "نجهّز لك بيئة تشغيل إنتاجية سريعة على VPS خاص بك مع شهادات SSL أوتوماتيكية، ضغط وكاش ذكي، ونسخ احتياطي يومي تلقائي لقاعدة البيانات حتى تضمن استقراراً دائماً وتكلفة تشغيل اقتصادية جداً.",
    answerEn:
      "We provision a hardened Docker or PM2 production environment on your VPS/cloud with automatic SSL, edge caching, health alerts, and encrypted daily PostgreSQL backups for maximum uptime at lean monthly cost.",
    previewBadgeAr: "تشغيل إنتاجي مستقر",
    previewBadgeEn: "Hardened Production Ops",
    previewMetric: "99.9% SLA",
    previewCaptionAr: "نسخ احتياطي يومي + SSL تلقائي",
    previewCaptionEn: "Automated backups & zero-downtime",
    icon: "server",
  },
  {
    id: "sla",
    questionAr: "ماذا يحدث بعد الإطلاق إذا احتجنا إضافة فرع جديد أو ميزة إضافية؟",
    questionEn: "What happens after go-live when we expand branches or want new features?",
    scopeAr: "متابعة ما بعد الإطلاق · شريك تقني ينمو معك",
    scopeEn: "Post-Launch Support & Iterative Feature Scaling",
    tags: ["Uptime Monitoring", "Team Onboarding", "Modular Architecture"],
    answerAr:
      "لأن النظام مبني بمعمارية نظيفة ومعيارية من اليوم الأول، إضافة فرع جديد أو بوابة دفع أو تطبيق موبايل لاحقاً يتم بسلاسة دون إعادة بناء. نبدأ بفترة متابعة وضمان بعد التشغيل، ويمكنك الاستمرار معنا بباقة تطوير وصيانة مرنة حسب احتياجك.",
    answerEn:
      "Because every module is cleanly architected from day one, adding branches, payment gateways, or companion mobile apps requires zero rewrites. Every delivery includes post-launch stabilization plus optional ongoing SLA growth sprints.",
    previewBadgeAr: "شراكة ما بعد الإطلاق",
    previewBadgeEn: "Post-Launch Partner",
    previewMetric: "24/7 OPS",
    previewCaptionAr: "توسّع سلس بدون إعادة بناء",
    previewCaptionEn: "Scale modules without rewrites",
    icon: "sla",
  },
];

const FAQ_ICONS = {
  clock: Clock3,
  code: Code2,
  bot: Bot,
  lock: Lock,
  server: Server,
  sla: ShieldCheck,
};

export function AtelierFaqSection() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduce = useReducedMotion() ?? false;
  const headingId = React.useId();

  const headerRef = React.useRef<HTMLDivElement>(null);
  const headerInView = useInView(headerRef, { once: true, margin: "-60px" });

  const [openIndex, setOpenIndex] = React.useState<number | null>(0);
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  const [displayedIndex, setDisplayedIndex] = React.useState<number>(0);

  const mouseY = useMotionValue(0);
  const springY = useSpring(mouseY, { stiffness: 300, damping: 28, mass: 0.45 });

  // Track cursor Y smoothly while anchoring preview near the clear trailing edge so reading stays unobstructed
  const offsetY = useTransform(springY, (v) => v - 46);
  const showPreview = hoveredIndex !== null && hoveredIndex !== openIndex;

  const rawTilt = useMotionValue(-5);
  const tilt = useSpring(rawTilt, { stiffness: 280, damping: 20 });

  React.useEffect(() => {
    rawTilt.set(hoveredIndex !== null && hoveredIndex % 2 === 1 ? 5 : -5);
  }, [hoveredIndex, rawTilt]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    mouseY.set(event.clientY - bounds.top);
  };

  const activePreview = FAQ_ITEMS[displayedIndex] ?? FAQ_ITEMS[0];
  const PreviewIcon = FAQ_ICONS[activePreview.icon];

  return (
    <section
      id="atelier-faq"
      dir={dir}
      aria-labelledby={headingId}
      className="relative border-t border-[#D9D6D0] bg-[#F8F7F3] py-20 text-[#171717] sm:py-28"
      style={{ overflowX: "clip" }}
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <motion.div
          ref={headerRef}
          initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(6px)" }}
          animate={headerInView ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
          transition={{ duration: 0.55 }}
          className="mb-10 max-w-2xl space-y-3 sm:mb-14"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9D6D0] bg-white px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-[#FF7A2F]">
            <HelpCircle className="size-3.5" />
            {isAr ? "// إجابات صريحة قبل أن نبدأ" : "// STRAIGHT ANSWERS BEFORE WE BUILD"}
          </span>
          <h2
            id={headingId}
            className="font-heading text-3xl font-extrabold tracking-tight text-[#171717] sm:text-5xl"
          >
            {isAr
              ? "كل التفاصيل التي يسأل عنها أصحاب المشاريع قبل التعاقد."
              : "Everything founders verify before commissioning a production build."}
          </h2>
        </motion.div>

        <div
          className="relative"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <div className="flex flex-col border-y border-[#D9D6D0]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => {
                    setHoveredIndex(idx);
                    setDisplayedIndex(idx);
                  }}
                  className={cn(
                    "transition-colors duration-200",
                    idx < FAQ_ITEMS.length - 1 && "border-b border-[#D9D6D0]",
                    isOpen ? "bg-white/75" : "hover:bg-white/45"
                  )}
                >
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`atelier-faq-panel-${item.id}`}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-4 px-3 py-5 text-start outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A2F] sm:px-5 sm:py-6"
                    >
                      <span className="flex items-baseline gap-3 sm:gap-4">
                        <span className="font-mono text-xs font-bold text-[#FF7A2F] sm:text-sm" dir="ltr">
                          0{idx + 1}.
                        </span>
                        <span className="font-heading text-lg font-extrabold tracking-tight text-[#171717] transition-colors group-hover:text-[#FF7A2F] sm:text-2xl">
                          {isAr ? item.questionAr : item.questionEn}
                        </span>
                      </span>

                      <span
                        aria-hidden="true"
                        className={cn(
                          "relative flex size-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                          isOpen
                            ? "border-[#FF7A2F] bg-[#FF7A2F] text-white"
                            : "border-[#D9D6D0] bg-white text-[#171717] group-hover:border-[#FF7A2F] group-hover:text-[#FF7A2F]"
                        )}
                      >
                        <Plus
                          className={cn(
                            "absolute size-4 transition-all duration-300",
                            isOpen ? "rotate-90 opacity-0" : "rotate-0 opacity-100"
                          )}
                        />
                        <Minus
                          className={cn(
                            "absolute size-4 transition-all duration-300",
                            isOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
                          )}
                        />
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`atelier-faq-panel-${item.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-3.5 px-3 pb-6 ps-9 sm:px-5 sm:pb-7 sm:ps-14">
                          <p className="font-mono text-xs font-bold tracking-wide text-[#10B981] uppercase">
                            {isAr ? item.scopeAr : item.scopeEn}
                          </p>

                          <ul className="flex flex-wrap items-center gap-2.5 font-mono text-xs font-semibold text-[#6B6862]">
                            {item.tags.map((tag, tIdx) => (
                              <li key={tag} className="flex items-center gap-2.5">
                                <span>{tag}</span>
                                {tIdx < item.tags.length - 1 && (
                                  <span aria-hidden="true" className="text-[#FF7A2F]">
                                    ✦
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>

                          <p className="max-w-3xl text-sm leading-[1.75] text-[#4E4B45] sm:text-base">
                            {isAr ? item.answerAr : item.answerEn}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Trailing-edge spring-tracking Carbon Obsidian spec card (only on closed rows so open answer text is 100% unobstructed) */}
          {!reduce && (
            <motion.div
              aria-hidden="true"
              style={{
                y: offsetY,
                rotate: tilt,
                opacity: showPreview ? 1 : 0,
                scale: showPreview ? 1 : 0.92,
              }}
              className={cn(
                "pointer-events-none absolute top-0 z-20 hidden w-[205px] rounded-2xl border border-white/15 bg-[#0D0E12]/95 p-3.5 text-white shadow-[0_24px_54px_-16px_rgba(13,14,18,0.65)] backdrop-blur-md transition-opacity duration-200 lg:block",
                isAr ? "left-16" : "right-16"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-[#FF7A2F]/18 text-[#FF7A2F]">
                  <PreviewIcon className="size-4" />
                </span>
                <span dir="ltr" className="font-mono text-xs font-extrabold text-[#10B981]">
                  {activePreview.previewMetric}
                </span>
              </div>
              <p className="mt-2.5 text-xs font-extrabold text-white">
                {isAr ? activePreview.previewBadgeAr : activePreview.previewBadgeEn}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                {isAr ? activePreview.previewCaptionAr : activePreview.previewCaptionEn}
              </p>
              <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#FF7A2F] to-[#10B981]" />
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
