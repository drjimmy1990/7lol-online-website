"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Code2,
  Compass,
  MessageCircle,
  MessageSquareText,
  Rocket,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { ArcLight } from "@/components/showcases/atelier/arc-light-webgl";
import { SITE_BRAND } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/* ============================================================================
 * PORT OF 21ST.DEV #46669 (Scroll-Animated Build Timeline)
 * Warm Paper Alabaster (#F8F7F3) · Growing Ember Spine (#FF7A2F)
 * ============================================================================ */

interface LifecycleStep {
  index: string;
  phaseAr: string;
  phaseEn: string;
  titleAr: string;
  titleEn: string;
  timingAr: string;
  timingEn: string;
  deliverableAr: string;
  deliverableEn: string;
  tags: string[];
  descriptionAr: string;
  descriptionEn: string;
  icon: "listen" | "blueprint" | "build" | "ai" | "launch" | "sla";
  highlight?: boolean;
}

const LIFECYCLE_STEPS: LifecycleStep[] = [
  {
    index: "01",
    phaseAr: "مرحلة الاكتشاف",
    phaseEn: "Discovery Session",
    titleAr: "نسمع تفاصيل شغلك ومشكلتك الفعلية",
    titleEn: "Deep Business Discovery & Bottleneck Audit",
    timingAr: "الأيام ١ – ٢ · بدون أي التزام مسبق",
    timingEn: "Days 1–2 · Zero Obligation",
    deliverableAr: "تحديد المسار الأسرع للعائد وتوفير وقت الفريق",
    deliverableEn: "Clear ROI map identifying where automation pays back fastest",
    tags: ["Business Flow", "Pain Points", "Scope Map"],
    descriptionAr:
      "نجلس معك ونفهم دورة عملك اليومية كما تحدث فعلياً: من أين تأتي الطلبات، أين يتأخر الفريق، وما الصلاحيات والتقارير التي تحتاجها كل صباح.",
    descriptionEn:
      "We map your real daily workflow from first customer inquiry to final accounting settlement, pinpointing bottlenecks and permission boundaries.",
    icon: "listen",
  },
  {
    index: "02",
    phaseAr: "التصميم والمعمارية",
    phaseEn: "Architecture & UI",
    titleAr: "تصميم الشاشات ومسار البيانات والصلاحيات",
    titleEn: "Interface Design & Database Schema Freeze",
    timingAr: "الأيام ٣–٥ · معاينة حيّة",
    timingEn: "Days 3–5 · Interactive Review",
    deliverableAr: "مخطط الشاشات وهيكلة RBAC قبل كتابة سطر كود",
    deliverableEn: "Signed-off UI screens, user roles & PostgreSQL schema",
    tags: ["UX Flows", "PostgreSQL", "RBAC Security"],
    descriptionAr:
      "تشاهد واجهات المستخدم بالكامل قبل البرمجة للتأكد أنها مريحة لموظفيك وعملائك بالعربي والإنجليزي وتمنع أي تسريب لأرقام الأرباح.",
    descriptionEn:
      "You review clickable screens and confirm the exact Arabic/English workflows and role-isolation rules before full engineering kicks off.",
    icon: "blueprint",
  },
  {
    index: "03",
    phaseAr: "التطوير الأساسي",
    phaseEn: "Core Engineering",
    titleAr: "بناء الموقع، اللوحة الإدارية، أو تطبيق الموبايل",
    titleEn: "Production Web, Mobile & Business OS Build",
    timingAr: "الأسبوعان ٢ – ٣ · نسخ أسبوعية حيّة",
    timingEn: "Weeks 2–3 · Weekly Live Staging Links",
    deliverableAr: "منصة سريعة بالكامل جاهزة للاختبار على رابط معاينة",
    deliverableEn: "Sub-second Next.js storefront or multi-portal business system",
    tags: ["Next.js SSR", "React Native", "REST / WebSockets"],
    descriptionAr:
      "كود هندسي نظيف يشتغل بسرعة عالية على الموبايل والكمبيوتر مع فصل كامل بين صلاحيات الإدارة والموظفين والعملاء.",
    descriptionEn:
      "Clean, strongly typed production code delivering sub-second loads on mobile data and strict multi-portal isolation.",
    icon: "build",
  },
  {
    index: "04",
    phaseAr: "الربط والأتمتة",
    phaseEn: "AI & Automation Wiring",
    titleAr: "توصيل بوت واتساب والـ AI وبوابات الدفع والشحن",
    titleEn: "WhatsApp AI Dialect Agent & Webhook Integrations",
    timingAr: "الأسبوع ٣ – ٤ · اختبارات واقعية",
    timingEn: "Weeks 3–4 · End-to-End Dry Runs",
    deliverableAr: "تنفيذ الطلبات والفواتير تلقائياً 24/7 بدون هلوسة",
    deliverableEn: "Autonomous order parsing wired to Paymob, couriers & POS",
    tags: ["WhatsApp Cloud API", "n8n", "RAG / Tool-Calling"],
    descriptionAr:
      "نربط النظام بالذكاء الاصطناعي وقنوات التواصل ليقرأ الطلبات بالعامية المصرية ويحسب الإجمالي برمجياً بدقة 100%.",
    descriptionEn:
      "We wire conversational AI with deterministic database tool calls so orders, prices, and follow-ups stay 100% grounded.",
    icon: "ai",
  },
  {
    index: "05",
    phaseAr: "النشر والتدريب",
    phaseEn: "Launch & Onboarding",
    titleAr: "تشغيل السيرفرات وتدريب الفريق على الشغل الفعلي",
    titleEn: "VPS / Docker Go-Live & Team Training",
    timingAr: "الإطلاق الكامل · SSL & Backups",
    timingEn: "Production Launch · SSL & Automated Backups",
    deliverableAr: "تسليم كامل للسورس كود والبيانات وتشغيل مباشر",
    deliverableEn: "Zero-downtime deployment + recorded video guides for staff",
    tags: ["Docker", "VPS Production", "Live Staff Training"],
    descriptionAr:
      "ننشر المنظومة على سيرفرك أو Docker بضمان النسخ الاحتياطي، وندرب الموظفين خطوة بخطوة حتى يعمل النظام بسلاسة من اليوم الأول.",
    descriptionEn:
      "We deploy safely on your VPS/cloud with SSL and automated backups, and walk your staff through every screen on launch day.",
    icon: "launch",
    highlight: true,
  },
  {
    index: "06",
    phaseAr: "ما بعد الإطلاق",
    phaseEn: "Post-Launch SLA",
    titleAr: "متابعة الأداء، التحديثات، ودعم نمو أعمالك",
    titleEn: "Continuous Monitoring, Backups & Growth Iterations",
    timingAr: "بعد التشغيل · متابعة ومرافقة مستمرة",
    timingEn: "Ongoing SLA · Uptime & Feature Scaling",
    deliverableAr: "شريك تقني معك يطوّر السيستم كلما توسّع مشروعك",
    deliverableEn: "Proactive health telemetry + fast feature rollouts as you scale",
    tags: ["Monitoring", "Optimization", "Dedicated SLA"],
    descriptionAr:
      "نحن لا نختفي بعد التسليم: نراقب الأداء والأخطاء، ونظل معك لإضافة فروع جديدة، تقارير إضافية، أو تطوير مزايا ذكية باستمرار.",
    descriptionEn:
      "We stay beside your team post-launch—monitoring latency, maintaining integrations, and shipping new capabilities as your business expands.",
    icon: "sla",
  },
];

const STAGE_ICONS = {
  listen: MessageSquareText,
  blueprint: Compass,
  build: Code2,
  ai: Workflow,
  launch: Rocket,
  sla: ShieldCheck,
};

const CONTENT_LIFT = 8;
const LINE_GAP = 26;

type Segment = { start: number; end: number };

function TimelineAnimateRow({
  index,
  content,
  isLast,
  rowRef,
  indexRef,
}: {
  index: string;
  content: ReactNode;
  isLast: boolean;
  rowRef: (node: HTMLLIElement | null) => void;
  indexRef: (node: HTMLDivElement | null) => void;
}) {
  const localRowRef = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({
    target: localRowRef,
    offset: ["start 80%", "start 50%"],
  });

  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 22, mass: 0.5 });
  const opacity = useTransform(progress, [0, 1], [0.22, 1]);
  const y = useTransform(progress, [0, 1], [24, 0]);
  const contentY = useTransform(progress, [0, 1], [24 - CONTENT_LIFT, -CONTENT_LIFT]);

  return (
    <li
      ref={(node) => {
        localRowRef.current = node;
        rowRef(node);
      }}
      className={cn("relative", !isLast && "pb-12 sm:pb-16")}
    >
      <motion.div
        ref={indexRef}
        style={{ opacity, y }}
        aria-hidden="true"
        className="absolute start-7 flex size-10 -translate-x-1/2 items-center justify-center rounded-full border border-[#D9D6D0] bg-white font-mono text-sm font-extrabold text-[#171717] shadow-xs rtl:translate-x-1/2 sm:start-9 sm:size-12 sm:text-base"
      >
        {index}
      </motion.div>
      <motion.div style={{ opacity, y: contentY }} className="min-w-0 ps-16 sm:ps-22">
        {content}
      </motion.div>
    </li>
  );
}

function TimelineAnimateSegment({
  start,
  end,
  revealed,
}: {
  start: number;
  end: number;
  revealed: MotionValue<number>;
}) {
  const height = useTransform(revealed, (value) =>
    Math.min(Math.max(value - start, 0), Math.max(0, end - start))
  );
  const totalHeight = Math.max(0, end - start);

  return (
    <div
      aria-hidden="true"
      style={{ top: start, height: totalHeight }}
      className="absolute start-7 w-0.5 -translate-x-1/2 overflow-hidden bg-[#D9D6D0]/70 rtl:translate-x-1/2 sm:start-9"
    >
      <motion.div
        style={{ height }}
        className="absolute inset-x-0 top-0 w-0.5 rounded-full bg-gradient-to-b from-[#FF7A2F] to-[#10B981]"
      />
    </div>
  );
}

export function AtelierProcessTimeline() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";

  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLOListElement>(null);
  const rowNodes = useRef<Array<HTMLLIElement | null>>([]);
  const indexNodes = useRef<Array<HTMLDivElement | null>>([]);
  const [segments, setSegments] = useState<Segment[]>([]);

  useEffect(() => {
    const contentNode = contentRef.current;
    if (!contentNode) return;

    const measure = () => {
      const containerTop = contentNode.getBoundingClientRect().top;
      const bounds = rowNodes.current
        .map((rowNode, nodeIndex) =>
          rowNode ? { rowNode, indexNode: indexNodes.current[nodeIndex] } : null
        )
        .filter((entry): entry is { rowNode: HTMLLIElement; indexNode: HTMLDivElement } =>
          Boolean(entry?.indexNode)
        )
        .map(({ rowNode, indexNode }) => {
          const top = rowNode.getBoundingClientRect().top - containerTop;
          const height = indexNode.getBoundingClientRect().height;
          return { top, bottom: top + height };
        });

      if (!bounds.length) return;
      let cursor = 0;
      const nextSegments: Segment[] = [];
      bounds.forEach((bound) => {
        nextSegments.push({
          start: cursor,
          end: Math.max(cursor, bound.top - LINE_GAP),
        });
        cursor = bound.bottom + LINE_GAP;
      });
      setSegments(nextSegments);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(contentNode);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80%", "end 60%"],
  });
  const totalHeight = segments.at(-1)?.end ?? 0;
  const revealed = useTransform(scrollYProgress, [0, 1], [0, totalHeight]);

  return (
    <section
      id="atelier-process"
      dir={dir}
      className="bg-[#F8F7F3] py-20 text-[#171717] sm:py-28"
      style={{ overflowX: "clip" }}
    >
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="mb-10 max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9D6D0] bg-white px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-[#FF7A2F]">
            <CalendarClock className="size-3.5" />
            {isAr ? "من الفكرة للتشغيل وما بعده" : "6-STAGE ENGINEERING LIFECYCLE"}
          </span>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-[#171717] sm:text-5xl">
            {isAr
              ? "رحلة واضحة من أول جلسة معك إلى التشغيل ومتابعة ما بعد الإنتاج."
              : "A predictable build pipeline from first call to production & post-launch SLA."}
          </h2>
        </div>

        <div ref={containerRef} className="relative w-full">
          <ol ref={contentRef} className="relative m-0 list-none p-0">
            <li aria-hidden="true" className="h-8 sm:h-12" />

            {LIFECYCLE_STEPS.map((step, itemIndex) => {
              const Icon = STAGE_ICONS[step.icon];
              return (
                <TimelineAnimateRow
                  key={step.index}
                  index={step.index}
                  isLast={itemIndex === LIFECYCLE_STEPS.length - 1}
                  rowRef={(node) => {
                    rowNodes.current[itemIndex] = node;
                  }}
                  indexRef={(node) => {
                    indexNodes.current[itemIndex] = node;
                  }}
                  content={
                    <div
                      className={cn(
                        "rounded-3xl border p-6 transition-shadow sm:p-8",
                        step.highlight
                          ? "border-[#FF7A2F]/40 bg-white shadow-[0_20px_50px_-22px_rgba(255,122,47,0.3)]"
                          : "border-[#D9D6D0] bg-white/85 shadow-xs"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 sm:flex-nowrap">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={cn(
                              "flex size-12 shrink-0 items-center justify-center rounded-2xl border",
                              step.highlight
                                ? "border-[#FF7A2F] bg-[#FF7A2F] text-white"
                                : "border-[#D9D6D0] bg-[#F8F7F3] text-[#171717]"
                            )}
                          >
                            <Icon className="size-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold text-[#FF7A2F]">
                              {isAr ? step.phaseAr : step.phaseEn}
                            </p>
                            <h3 className="font-heading text-xl font-extrabold text-[#171717] sm:text-2xl">
                              {isAr ? step.titleAr : step.titleEn}
                            </h3>
                          </div>
                        </div>

                        <span className="shrink-0 whitespace-nowrap rounded-full border border-[#D9D6D0] bg-[#F8F7F3] px-3 py-1 font-mono text-xs font-semibold text-[#6B6862]">
                          {isAr ? step.timingAr : step.timingEn}
                        </span>
                      </div>

                      <p className="mt-4 flex items-center gap-2 text-sm font-bold text-[#10B981]">
                        <CheckCircle2 className="size-4 shrink-0" />
                        <span>{isAr ? step.deliverableAr : step.deliverableEn}</span>
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-[#6B6862] sm:text-base">
                        {isAr ? step.descriptionAr : step.descriptionEn}
                      </p>

                      <ul className="mt-4 flex flex-wrap gap-2">
                        {step.tags.map((tech) => (
                          <li
                            key={tech}
                            className="rounded-full border border-[#D9D6D0] bg-[#F8F7F3] px-3 py-1 font-mono text-[11px] font-semibold text-[#171717]"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    </div>
                  }
                />
              );
            })}

            {segments.map((segment, segmentIndex) => (
              <TimelineAnimateSegment
                key={segmentIndex}
                start={segment.start}
                end={segment.end}
                revealed={revealed}
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function AtelierPortalClosing({
  mode = "production",
}: {
  mode?: "production" | "showcase";
}) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const isShowcase = mode === "showcase";
  const whatsappUrl = `https://wa.me/${SITE_BRAND.whatsappPhone.replace(/\D/g, "")}`;
  const portalRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: portalRef,
    offset: ["start end", "end end"],
  });

  // Expanding circular portal: 18% radius orb -> 108% full-bleed Carbon Obsidian canvas (seamless handoff to Motion Footer)
  const circlePct = useTransform(scrollYProgress, [0.14, 0.76], [18, 108]);
  const portalClip = useMotionTemplate`circle(${circlePct}% at 50% 50%)`;
  const innerScale = useTransform(scrollYProgress, [0.14, 0.76], [0.88, 1]);

  return (
    <section
      id="atelier-close"
      ref={portalRef}
      dir={dir}
      className="relative bg-[#F8F7F3] lg:min-h-[165vh]"
      style={{ overflowX: "clip" }}
    >
      <div className="relative flex min-h-screen items-center justify-center px-4 py-20 lg:sticky lg:top-0 lg:p-0">
        {/* Expanding Warm Paper Prompt underneath */}
        <div className="pointer-events-none absolute inset-0 hidden flex-col items-center justify-center text-center lg:flex">
          <p className="font-mono text-xs font-bold tracking-[0.25em] text-[#FF7A2F] uppercase">
            {isAr ? "استمر بالسكرول لفتح البوابة ↓" : "KEEP SCROLLING TO OPEN PORTAL ↓"}
          </p>
        </div>

        {/* Expanding Carbon Obsidian Portal Layer with Pointer-Stirred Molten Ember WebGL2 (#44683) */}
        <motion.div
          style={reduce ? undefined : { clipPath: portalClip }}
          className="relative flex w-full items-center justify-center overflow-hidden rounded-[32px] bg-[#0D0E12] px-6 py-16 text-white shadow-[0_32px_90px_-28px_rgba(13,14,18,0.55)] sm:px-14 sm:py-24 lg:min-h-screen lg:rounded-none"
        >
          {/* Live ArcLight Molten Ember WebGL2 Backdrop */}
          <div className="pointer-events-none absolute inset-0 z-0 opacity-90">
            <ArcLight
              backgroundColor="#0D0E12"
              color="#FF7A2F"
              intensity={0.94}
              softness={1.08}
              grain={0.05}
              speed={0.85}
              flow={0.9}
              interactive
            />
          </div>

          {/* Subtle readability vignette so headline & CTAs stay razor-sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1]"
            style={{
              background:
                "radial-gradient(ellipse 64% 58% at 50% 48%, rgba(13,14,18,0.52) 0%, rgba(13,14,18,0.22) 70%, rgba(13,14,18,0.68) 100%)",
            }}
          />

          <motion.div
            style={reduce ? undefined : { scale: innerScale }}
            className="relative z-10 mx-auto flex max-w-3xl flex-col items-center space-y-7 text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7A2F]/45 bg-[#0D0E12]/65 px-4 py-1.5 font-mono text-xs font-bold tracking-widest text-[#FF9A5C] uppercase backdrop-blur-md">
              <Sparkles className="size-3.5" />
              {isAr ? "حرّك الماوس على الضوء · جاهز للانطلاق؟" : "STIR THE LIGHT · READY TO SHIP?"}
            </span>

            <h2 className="font-heading text-3xl leading-[1.15] font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)] sm:text-5xl">
              {isAr ? (
                <>
                  خلّينا نبدأ ببناء منظومتك <span className="text-[#FF7A2F]">بالجودة دي لشغلك.</span>
                </>
              ) : (
                <>
                  Let&apos;s engineer a flagship system{" "}
                  <span className="text-[#FF7A2F]">tailored to your operations.</span>
                </>
              )}
            </h2>

            <p className="max-w-xl text-base leading-relaxed text-zinc-200">
              {isAr
                ? "شاركنا فكرتك أو التحدي الحالي في شغلك، وسنرد عليك خلال ساعات بخطة عملية، مدة التنفيذ، والتكلفة الواضحة."
                : "Share your current bottleneck or roadmap and receive a concrete architecture breakdown, timeline, and transparent quote within hours."}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                href={localeHref(isShowcase ? "/start?concept=atelier" : "/start", locale)}
                className="inline-flex h-13 items-center gap-2.5 rounded-full bg-[#FF7A2F] px-8 text-sm font-extrabold text-white shadow-[0_14px_34px_-10px_rgba(255,122,47,0.85)] transition-transform hover:scale-[1.03] sm:text-base"
              >
                <span>{isAr ? "ابدأ مشروعك الآن" : "Start Your Project"}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-13 items-center gap-2 rounded-full border border-white/20 bg-[#0D0E12]/60 px-6 text-sm font-bold text-white backdrop-blur-md transition-colors hover:border-[#10B981] hover:bg-[#10B981]/20"
              >
                <MessageCircle className="size-4 text-[#10B981]" />
                <span>{isAr ? "تواصل واتساب مباشر" : "Direct WhatsApp Chat"}</span>
              </a>

              <Link
                href={localeHref(isShowcase ? "/showcases/master" : "/solutions", locale)}
                className="inline-flex h-13 items-center gap-2 rounded-full border border-white/20 bg-[#0D0E12]/45 px-6 text-sm font-semibold text-zinc-200 backdrop-blur-md transition-colors hover:border-white hover:text-white"
              >
                {isShowcase
                  ? isAr
                    ? "قارن مع الماستر المحفوظة"
                    : "Compare Saved Master"
                  : isAr
                    ? "تصفح جميع الأنظمة"
                    : "Explore All Solutions"}
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

export function AtelierProcessAndClosing() {
  return (
    <>
      <AtelierProcessTimeline />
      <AtelierPortalClosing />
    </>
  );
}
