"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { HeroBentoZoom } from "@/components/showcases/shared/scroll-heroes";
import { SmoothScrollShell } from "@/components/showcases/shared/smooth-scroll-shell";
import { StudioCurtainBand } from "@/components/showcases/shared/motion-primitives";
import { WebPreviewShowcase } from "@/components/ui/web-preview";
import { WhatsAppBotMockup } from "@/components/ui/whatsapp-mobile-mockup";
import { PhoneAppsCarousel } from "@/components/ui/phone-carousel";
import { AgentToolTimelineShowcase } from "@/components/ui/agent-tool-timeline";
import { SOLUTIONS_CATALOG } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

const BEATS = [
  { id: "hero-stage", labelAr: "زووم المعمارية", labelEn: "BENTO ZOOM" },
  { id: "lab-sticky-split", labelAr: "تجربة الأنظمة", labelEn: "LIVE SPLIT" },
  { id: "lab-isostack", labelAr: "المكدس المجسم", labelEn: "ISO STACK" },
  { id: "lab-portal", labelAr: "بوابة التحول", labelEn: "INVERSION PORTAL" },
  { id: "lab-close", labelAr: "اعتماد التصميم", labelEn: "CURTAIN CTA" },
];

/**
 * Sticky Split-Screen Live Product Story (adapted from 21st.dev #26064 Sticky Content Wrapper).
 * Scrolling switches pinned live working 7lol React demos with clip-path wipe & scale flow.
 */
function StickySplitProductStory() {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = React.useState(0);

  const stages = React.useMemo(
    () => [
      {
        num: "01",
        tag: locale === "ar" ? "الويب وأنظمة POS" : "WEB SYSTEMS & POS",
        title:
          locale === "ar"
            ? "واجهة كاشير ومطبخ فورية مربوطة بكل فروعك"
            : "Real-time storefront & kitchen Kanban synced to your branches",
        desc:
          locale === "ar"
            ? "جرّب التبديل بين الموبايل والديسكتوب داخل الإطار الحي — كود سريع وبنية معزولة لكل فرع."
            : "Toggle live responsive viewports right inside the pinned frame — sub-second Next.js craft with isolated PostgreSQL records.",
        bullets:
          locale === "ar"
            ? ["صلاحيات RBAC محكمة على الخادم", "زمن مزامنة للمطبخ أقل من 350ms"]
            : ["Server-enforced RBAC roles", "Under 350ms ticket propagation"],
        href: `/solutions/${SOLUTIONS_CATALOG[0]?.slug ?? ""}`,
      },
      {
        num: "02",
        tag: locale === "ar" ? "بوتات واتساب بالعامية المصرية" : "EGYPTIAN WHATSAPP AI",
        title:
          locale === "ar"
            ? "بوت يفهم كلام عملائك الطبيعي ويحوله لطلب مؤكد"
            : "Natural dialect AI conversations turning chats into validated orders",
        desc:
          locale === "ar"
            ? "بدون قوائم مملة — يقرأ الطلب بالعامية، يستدعي المنيو الحي، ويحسب الفاتورة بدقة من قاعدة البيانات."
            : "Zero rigid press-1 menus — parses colloquial Arabic requests, validates stock, and issues confirmed tickets.",
        bullets:
          locale === "ar"
            ? ["حساب أسعار حتمي بدون هلوسة", "تسليم سلس لموظف بشري عند الحاجة"]
            : ["Deterministic math separated from LLM", "Instant human handoff escalation"],
        href: `/solutions/${SOLUTIONS_CATALOG[1]?.slug ?? ""}`,
      },
      {
        num: "03",
        tag: locale === "ar" ? "تطبيقات الجوال iOS & Android" : "MOBILE COMPANION APPS",
        title:
          locale === "ar"
            ? "تطبيقات طلبات وتجار ودليفري سريعة ومتزامنة لحظياً"
            : "Native-feel mobile ordering, merchant verification & delivery tracking",
        desc:
          locale === "ar"
            ? "تنقل بين الشاشات الحية: تطبيق المطاعم، مراقب مدفوعات التجار، وبوابة العمليات الميدانية."
            : "Swipe live mobile experiences connected to the exact same backend APIs and live push alert channels.",
        bullets:
          locale === "ar"
            ? ["Idempotency Keys لمنع تكرار الدفع", "تصميم عربي RTL مريح لليد الواحدة"]
            : ["Idempotency protection on spotty networks", "Thumb-friendly RTL UX"],
        href: `/solutions/${SOLUTIONS_CATALOG[3]?.slug ?? ""}`,
      },
      {
        num: "04",
        tag: locale === "ar" ? "هندسة Deep-Tech AI & RAG" : "DEEP TECH RAG & AGENTS",
        title:
          locale === "ar"
            ? "وكلاء AI بأدوات حقيقية، استرجاع هجين، ومراقبة كاملة"
            : "Auditable AI agents executing tools with citation & retry resilience",
        desc:
          locale === "ar"
            ? "شاهد خطوات استرجاع المعرفة الهجينة RRF وتحليل المخرجات المقيدة بـ Zod بدقة تامة."
            : "Inspect multi-step tool invocations, hybrid vector + keyword retrieval, and structured output validation.",
        bullets:
          locale === "ar"
            ? ["بحث هجين pgvector + BM25", "تعافٍ تلقائي وإعادة محاولة ذكية"]
            : ["pgvector + keyword Reciprocal Rank Fusion", "Observable execution & fallback logic"],
        href: `/solutions/${SOLUTIONS_CATALOG[5]?.slug ?? SOLUTIONS_CATALOG[0]?.slug ?? ""}`,
      },
    ],
    [locale],
  );

  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.min(0.999, Math.max(0, -rect.top / total));
      const idx = Math.min(stages.length - 1, Math.floor(raw * stages.length));
      setActiveStep(idx);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [stages.length]);

  const demoViews = [
    <WebPreviewShowcase key="web" />,
    <div key="wa" className="rounded-3xl border border-border bg-card p-4 sm:p-6">
      <WhatsAppBotMockup />
    </div>,
    <PhoneAppsCarousel key="mob" />,
    <AgentToolTimelineShowcase key="ai" />,
  ];

  return (
    <section
      id="lab-sticky-split"
      data-scroll-beat
      ref={wrapRef}
      dir={dir}
      className="relative w-full border-b border-border bg-surface-subtle"
    >
      {/* Mobile Clean Vertical Progression */}
      <div className="space-y-12 px-6 py-16 lg:hidden">
        {stages.map((st, idx) => (
          <div key={st.num} className="space-y-5">
            <div className="space-y-2">
              <span className="font-mono text-xs font-semibold text-primary">
                {st.num} · {st.tag}
              </span>
              <h3 className="text-2xl font-semibold text-foreground">{st.title}</h3>
              <p className="text-sm text-muted-foreground">{st.desc}</p>
            </div>
            <div>{demoViews[idx]}</div>
          </div>
        ))}
      </div>

      {/* Desktop Pinned Split-Screen Choreography */}
      <div className="relative hidden min-h-[340vh] lg:block">
        <div className="sticky top-16 mx-auto grid h-[calc(100vh-4rem)] max-w-6xl grid-cols-12 items-center gap-10 px-6">
          {/* Left Sticky Story Progress */}
          <div className="col-span-5 space-y-6">
            <div className="flex items-center gap-2">
              {stages.map((st, idx) => (
                <div
                  key={st.num}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors duration-300",
                    idx === activeStep ? "bg-primary" : idx < activeStep ? "bg-primary/40" : "bg-border",
                  )}
                />
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={stages[activeStep].num}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -14 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-xs font-semibold text-primary">
                  {stages[activeStep].num} · {stages[activeStep].tag}
                </span>
                <h2 className="text-3xl font-semibold tracking-tight text-foreground xl:text-4xl">
                  {stages[activeStep].title}
                </h2>
                <p className="text-base leading-relaxed text-muted-foreground">
                  {stages[activeStep].desc}
                </p>

                <ul className="space-y-2 border-t border-border pt-4">
                  {stages[activeStep].bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Check className="size-4 shrink-0 text-emerald-500" /> {b}
                    </li>
                  ))}
                </ul>

                <Link
                  href={localeHref(stages[activeStep].href, locale)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-5 text-xs font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <span>{locale === "ar" ? "تفاصيل المعمارية الكاملة" : "Inspect Full Blueprint"}</span>
                  <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Pinned Interactive Component Stage */}
          <div className="col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={`demo-${activeStep}`}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, clipPath: "inset(8% 0% 0% 0%)", scale: 0.96 }
                }
                animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                exit={
                  reduced
                    ? undefined
                    : { opacity: 0, clipPath: "inset(0% 0% 10% 0%)", scale: 0.98 }
                }
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                {demoViews[activeStep]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * 7-Layer 3D Isometric Surface Stack (adapted from 21st.dev #47836 Isometric Card Stack — ZERO gradients).
 */
export function IsometricArchitecturalStack({ id = "lab-isostack" }: { id?: string }) {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const stageRef = React.useRef<HTMLDivElement>(null);

  const cards = React.useMemo(
    () =>
      locale === "ar"
        ? [
            { id: "01", cat: "RTL Core", title: "هوية وبنية عربية كاملة", sub: "IBM Plex Arabic + WCAG Contrast", metric: "100%" },
            { id: "02", cat: "Frontend", title: "واجهات Next.js 16 Edge", sub: "Server Components + 0.8s LCP", metric: "99 Score" },
            { id: "03", cat: "Data", title: "قاعدة بيانات PostgreSQL + RLS", sub: "عزل فروع وصلاحيات RBAC", metric: "Isolated" },
            { id: "04", cat: "AI Agent", title: "وكلاء واتساب بالعامية المصرية", sub: "Tool-Calling + حجز تلقائي", metric: "1.4s" },
            { id: "05", cat: "Mobile", title: "مزامنة تطبيقات iOS و Android", sub: "WebSockets + Push Alerts", metric: "Live Sync" },
            { id: "06", cat: "Deep Tech", title: "محرك RAG هجين بدون هلوسة", sub: "pgvector + BM25 + Eval Gates", metric: "Verified" },
            { id: "07", cat: "DevOps", title: "حاويات Docker على سيرفرك", sub: "ملكية كود كاملة بدون قفل SaaS", metric: "Owned" },
          ]
        : [
            { id: "01", cat: "RTL Core", title: "Bilingual AR / EN Design System", sub: "IBM Arabic + Jakarta Typography", metric: "100% Native" },
            { id: "02", cat: "Frontend", title: "Next.js 16 Edge Storefronts", sub: "Server Components + Sub-1s Loads", metric: "99 Perf" },
            { id: "03", cat: "Database", title: "PostgreSQL + Row-Level Security", sub: "Strict RBAC Branch Isolation", metric: "Audited" },
            { id: "04", cat: "WhatsApp AI", title: "Egyptian-Dialect Order Agent", sub: "Live Catalog Tools + Handoff", metric: "1.4s Reply" },
            { id: "05", cat: "Mobile Apps", title: "iOS & Android Merchant Apps", sub: "Real-Time WebSocket Events", metric: "Live Sync" },
            { id: "06", cat: "Deep Tech", title: "Hybrid Vector + Keyword RAG", sub: "Grounded Citations & Retry Logic", metric: "Zero Hallucination" },
            { id: "07", cat: "Deployment", title: "Self-Hosted Docker Production", sub: "Full Source Ownership · No Lock-In", metric: "100% Owned" },
          ],
    [locale],
  );

  const [focusedIndex, setFocusedIndex] = React.useState(2);
  const [autoPlay, setAutoPlay] = React.useState(false);

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 200, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 200, damping: 24 });

  React.useEffect(() => {
    if (!autoPlay || reduced) return;
    const t = window.setInterval(() => {
      setFocusedIndex((prev) => (prev + 1) % cards.length);
    }, 2200);
    return () => window.clearInterval(t);
  }, [autoPlay, reduced, cards.length]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    rawTiltX.set(-ny * 12);
    rawTiltY.set(nx * 14);
  };

  const resetTilt = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const active = cards[focusedIndex];

  return (
    <MotionConfig reducedMotion="user">
      <section
        id={id}
        data-scroll-beat
        dir={dir}
        className="relative w-full overflow-hidden border-b border-border bg-background py-20 sm:py-28"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                <Layers className="size-3.5" />
                {locale === "ar" ? "طبقات المكدس السبعة" : "7-LAYER ISOMETRIC STACK"}
              </span>
              <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
                {locale === "ar"
                  ? "تصفح المعمارية من القاعدة للسيرفر بنقرة أو تمريرة."
                  : "Inspect every architectural layer in isometric depth."}
              </h2>
            </div>

            <div dir="ltr" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFocusedIndex((i) => (i - 1 + cards.length) % cards.length)}
                aria-label="Previous layer"
                className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setFocusedIndex((i) => (i + 1) % cards.length)}
                aria-label="Next layer"
                className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-muted"
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                aria-label={autoPlay ? "Pause auto-cycle" : "Play auto-cycle"}
                className="grid size-9 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {autoPlay ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              </button>
            </div>
          </div>

          {/* 3D Isometric Stage */}
          <div
            ref={stageRef}
            dir="ltr"
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            className="relative flex h-[400px] items-center justify-center overflow-hidden rounded-3xl border border-border bg-surface-subtle sm:h-[440px]"
            style={{ perspective: "1300px" }}
          >
            <motion.div
              style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: "preserve-3d" }}
              className="relative flex h-64 w-full items-center justify-center"
            >
              {cards.map((card, i) => {
                const diff = i - focusedIndex;
                const isSelected = diff === 0;
                const xOffset = diff * 54 + (diff > 0 ? 34 : diff < 0 ? -34 : 0);
                const zOffset = -Math.abs(diff) * 48;
                const yOffset = diff * -8;

                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setFocusedIndex(i);
                    }}
                    whileHover={{ y: yOffset - 14 }}
                    animate={{
                      x: xOffset,
                      y: isSelected ? -18 : yOffset,
                      z: zOffset,
                      rotateY: -22,
                      rotateX: 12,
                      scale: isSelected ? 1.06 : 0.94,
                      opacity: Math.abs(diff) > 3 ? 0.35 : 1,
                    }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    style={{ zIndex: isSelected ? 40 : 20 - Math.abs(diff) }}
                    className={cn(
                      "absolute flex h-64 w-56 flex-col justify-between rounded-2xl border p-5 text-left shadow-xl transition-colors",
                      isSelected
                        ? "border-primary bg-foreground text-background"
                        : "border-border bg-card text-foreground",
                    )}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className={isSelected ? "text-primary" : "text-muted-foreground"}>
                        LAYER {card.id}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-semibold",
                          isSelected ? "bg-background/15 text-background" : "bg-muted text-foreground",
                        )}
                      >
                        {card.cat}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold leading-snug">{card.title}</h3>
                      <p className={cn("mt-1.5 text-xs", isSelected ? "text-background/75" : "text-muted-foreground")}>
                        {card.sub}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-current/15 pt-3 font-mono text-xs font-bold">
                      <span>{card.metric}</span>
                      <span className="text-primary">→</span>
                    </div>
                  </motion.button>
                );
              })}
            </motion.div>

            {/* Bottom Active Layer Metadata Pill */}
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/95 px-4 py-1.5 text-xs shadow-sm backdrop-blur-md">
                <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                  {active.cat}
                </span>
                <span className="font-semibold text-foreground">{active.title}</span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {focusedIndex + 1}/{cards.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

/**
 * Scroll-Driven Color-Inversion Aperture (adapted from 21st.dev #25479 Inversion Circle Scroll Animation).
 * As the visitor scrolls through the track, a sharp obsidian circle rises & expands across the viewport while CSS clip-path inverts headline color.
 */
export function InversionCirclePortalSection({ id = "lab-portal" }: { id?: string }) {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [phase, setPhase] = React.useState({ radiusPct: 0, cyPct: 120 });

  React.useEffect(() => {
    if (reduced) return;
    const onScroll = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const t = Math.min(1, Math.max(0, -rect.top / total));

      // Phase 1 (0 -> 0.45): Circle rises from bottom (125% Y) to dead center (50% Y) with 14% radius
      const p1 = Math.min(1, t / 0.45);
      const p1Ease = 1 - Math.pow(1 - p1, 3);
      const cyPct = 122 - p1Ease * 72;

      // Phase 2 (0.45 -> 1.0): Circle expands from center to 130% radius covering full viewport
      const p2 = Math.min(1, Math.max(0, (t - 0.45) / 0.55));
      const p2Ease = p2 * p2;
      const radiusPct = 12 + p2Ease * 120;

      setPhase({ radiusPct, cyPct });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  return (
    <section
      id={id}
      data-scroll-beat
      ref={trackRef}
      dir={dir}
      className={cn(
        "relative w-full border-b border-border bg-background",
        reduced ? "py-24" : "h-[220vh]",
      )}
    >
      <div
        className={cn(
          "relative flex w-full items-center justify-center overflow-hidden px-6 text-center",
          reduced ? "" : "sticky top-16 h-[calc(100vh-4rem)]",
        )}
      >
        {/* Base Layer: dark ink on bright canvas */}
        <div className="relative z-10 mx-auto max-w-3xl space-y-6">
          <span className="inline-block rounded-full border border-border bg-card px-4 py-1 text-xs font-bold text-primary">
            {locale === "ar" ? "جاهز نبدأ؟" : "READY TO BUILD?"}
          </span>
          <h2 className="font-heading text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl">
            {locale === "ar"
              ? "حول فكرتك الآن إلى سيستم متكامل يشتغل بجد."
              : "Switch from scattered tools to one unified engine."}
          </h2>
          <p className="mx-auto max-w-xl text-base font-medium text-muted-foreground">
            {locale === "ar"
              ? "ملكية كاملة للكود — أداء فائق — وتصميم مخصص لطبيعة شغلك."
              : "Full code ownership, sub-second UX, and bespoke engineering built around your workflow."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href={localeHref("/start", locale)}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-7 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <span>{locale === "ar" ? "حدّد مشروعك الآن" : "Start Your Project"}</span>
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
            <Link
              href={localeHref("/solutions", locale)}
              className="inline-flex h-12 items-center rounded-xl border-2 border-border bg-card px-6 text-sm font-bold text-foreground transition-colors hover:border-foreground"
            >
              {locale === "ar" ? "تصفح جميع الحلول" : "Browse All Solutions"}
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs font-bold text-foreground/80">
            <span>{locale === "ar" ? "✓ ملكية 100% للكود والسيرفر" : "✓ 100% Source Code Ownership"}</span>
            <span>{locale === "ar" ? "✓ متابعة وتطوير بعد التشغيل" : "✓ Post-Launch Monitoring & Care"}</span>
            <span>{locale === "ar" ? "✓ بدون قوالب جاهزة" : "✓ Tailored Custom Architecture"}</span>
          </div>
        </div>

        {/* Inverted Clip-Path Layer expanding smoothly over the viewport with interactive CTA */}
        {!reduced && (
          <div
            aria-hidden={phase.radiusPct < 30}
            className={cn(
              "absolute inset-0 z-20 flex items-center justify-center bg-[#06080D] px-6 text-center text-[#F8FAFC]",
              phase.radiusPct >= 30 ? "pointer-events-auto" : "pointer-events-none",
            )}
            style={{
              clipPath: `circle(${phase.radiusPct}% at 50% ${phase.cyPct}%)`,
            }}
          >
            <div className="mx-auto max-w-3xl space-y-6">
              <span className="inline-block rounded-full border border-white/25 bg-white/10 px-4 py-1 text-xs font-bold text-[#60A5FA]">
                {locale === "ar" ? "ابدأ التنفيذ مع حلول أونلاين" : "START BUILDING WITH 7LOL.ONLINE"}
              </span>
              <h2 className="font-heading text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
                {locale === "ar"
                  ? "حول فكرتك الآن إلى سيستم متكامل يشتغل بجد."
                  : "Switch from scattered tools to one unified engine."}
              </h2>
              <p className="mx-auto max-w-xl text-base font-medium text-white/75">
                {locale === "ar"
                  ? "ملكية كاملة للكود — أداء فائق — وتصميم مخصص لطبيعة شغلك."
                  : "Full code ownership, sub-second UX, and bespoke engineering built around your workflow."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href={localeHref("/start", locale)}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#3B82F6] px-7 text-sm font-bold text-white transition-colors hover:bg-[#2563EB]"
                >
                  <span>{locale === "ar" ? "حدّد مشروعك الآن" : "Start Your Project"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
                <Link
                  href={localeHref("/solutions", locale)}
                  className="inline-flex h-12 items-center rounded-xl border-2 border-white/25 bg-white/5 px-6 text-sm font-bold text-white transition-colors hover:bg-white/15"
                >
                  {locale === "ar" ? "تصفح جميع الحلول" : "Browse All Solutions"}
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs font-bold text-white/80">
                <span>{locale === "ar" ? "✓ ملكية 100% للكود والسيرفر" : "✓ 100% Source Code Ownership"}</span>
                <span>{locale === "ar" ? "✓ متابعة وتطوير بعد التشغيل" : "✓ Post-Launch Monitoring & Care"}</span>
                <span>{locale === "ar" ? "✓ بدون قوالب جاهزة" : "✓ Tailored Custom Architecture"}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function InteractiveLabShowcase() {
  return (
    <SmoothScrollShell conceptId="lab" beats={BEATS}>
      <HeroBentoZoom conceptParam="lab" />
      <StickySplitProductStory />
      <IsometricArchitecturalStack />
      <InversionCirclePortalSection />
      <StudioCurtainBand id="lab-close" conceptId="lab" />
    </SmoothScrollShell>
  );
}
