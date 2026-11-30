"use client";

import * as React from "react";
import Link from "next/link";
import {
  AnimatePresence,
  cubicBezier,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Globe,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import {
  GroundedAIAgentVisual,
  SpeedGaugeCheckoutVisual,
  WhatsAppChatMockupVisual,
} from "@/components/showcases/shared/showcase-visuals";
import { HERO_CONTENT } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

const SHUTTER_EASE = cubicBezier(0.42, 0, 0, 1);

/* ============================================================================
 * HERO 01 V2 — ARCHITECTURAL OBSIDIAN & IVORY 3D COMMAND FOLD
 * High-contrast editorial Cairo/Jakarta display typography + architectural
 * crosshair grid + dark Obsidian Command OS hardware viewport unfolding from
 * 22deg 3D perspective tilt to flat center-screen with 4 docked telemetry cards.
 * ============================================================================ */
export function HeroCommandFold({ conceptParam = "master" }: { conceptParam?: string }) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduced = Boolean(useReducedMotion());
  const trackRef = React.useRef<HTMLDivElement>(null);
  const gridId = React.useId();

  const [activeTab, setActiveTab] = React.useState<"pos" | "wa" | "mob" | "rag">("pos");
  const [scrolledStage, setScrolledStage] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 155, damping: 26, mass: 0.28 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setScrolledStage(v > 0.26);
  });

  // Scroll choreography transforms
  const headY = useTransform(smooth, [0, 0.42], reduced ? [0, 0] : [0, -64]);
  const headOpacity = useTransform(smooth, [0.04, 0.32], reduced ? [1, 1] : [1, 0]);
  const headScale = useTransform(smooth, [0, 0.42], reduced ? [1, 1] : [1, 0.94]);

  const chapterTwoOpacity = useTransform(smooth, [0.26, 0.48], reduced ? [1, 1] : [0, 1]);
  const chapterTwoY = useTransform(smooth, [0.26, 0.48], reduced ? [0, 0] : [20, 0]);

  const deckRotateX = useTransform(smooth, [0, 0.65], reduced ? [0, 0] : [22, 0]);
  const deckScale = useTransform(smooth, [0, 0.68], reduced ? [1, 1] : [0.9, 1.03]);
  const deckY = useTransform(smooth, [0, 0.68], reduced ? [0, 0] : [12, -32]);

  const satLeftX = useTransform(smooth, [0.1, 0.65], reduced ? [0, 0] : [-68, 0]);
  const satRightX = useTransform(smooth, [0.1, 0.65], reduced ? [0, 0] : [68, 0]);
  const satOpacity = useTransform(smooth, [0.06, 0.42], reduced ? [1, 1] : [0.15, 1]);

  const tabs = [
    { id: "pos" as const, code: "01", label: isAr ? "إدارة المبيعات والفروع" : "Sales & Branch OS", icon: <UtensilsCrossed className="size-3.5" /> },
    { id: "wa" as const, code: "02", label: isAr ? "موظف واتساب الذكي" : "WhatsApp Sales AI", icon: <Bot className="size-3.5" /> },
    { id: "mob" as const, code: "03", label: isAr ? "المتجر السريع" : "Fast Smart Store", icon: <Smartphone className="size-3.5" /> },
    { id: "rag" as const, code: "04", label: isAr ? "مساعد بيانات الشركة" : "Company Data AI", icon: <Cpu className="size-3.5" /> },
  ];

  const barHeights = [34, 52, 46, 72, 64, 88, 76, 94, 82, 100];

  return (
    <section
      id="hero-stage"
      data-scroll-beat
      ref={trackRef}
      dir={dir}
      className={cn(
        "relative w-full border-b-2 border-border bg-background",
        reduced ? "py-14" : "h-[205vh]",
      )}
    >
      <div
        className={cn(
          "relative flex w-full flex-col justify-between overflow-hidden px-4 sm:px-6",
          reduced ? "" : "sticky top-16 h-[calc(100vh-4rem)] pt-4 pb-20",
        )}
      >
        {/* High-Contrast Architectural Hairline Grid + Crosshair Pin Geometry (Zero Gradients) */}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-border/75">
          <defs>
            <pattern id={gridId} width="64" height="64" patternUnits="userSpaceOnUse">
              <path d="M 64 0 L 0 0 0 64" fill="none" stroke="currentColor" strokeWidth="1" />
              <path d="M 61 0 H 67 M 64 -3 V 3" fill="none" stroke="currentColor" strokeWidth="1.25" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${gridId})`} />
        </svg>

        {/* Clean Bilingual Studio Coordinates Strip */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-border/80 pb-2.5">
          <div className="inline-flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-bold text-foreground">
              {HERO_CONTENT.eyebrow[locale]}
            </span>
          </div>
          <span className="hidden text-xs font-semibold text-muted-foreground sm:inline">
            {isAr
              ? "القاهرة · أنظمة مصممة خصيصاً لنجاح عملك"
              : "Cairo · Bespoke Systems Built Around Your Business"}
          </span>
        </div>

        {/* Phase 1 Heavyweight Display Typography -> Morphs cleanly into Phase 2 Header on Scroll */}
        <div className="relative mx-auto mt-2 w-full max-w-5xl text-center">
          <motion.div
            style={{ y: headY, opacity: headOpacity, scale: headScale }}
            className="space-y-3.5"
          >
            <h1 className="font-heading text-4xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
              {HERO_CONTENT.headlineLines[locale].join(" ")}{" "}
              <span className="mt-1 inline-block rounded-xl bg-primary px-3.5 py-0.5 text-primary-foreground shadow-sm">
                {HERO_CONTENT.accentWord[locale]}
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-sm font-medium leading-relaxed text-muted-foreground sm:text-base">
              {isAr
                ? "مواقع فائقة السرعة، تطبيقات جوال، أنظمة تشغيل وإدارة فروع، وبوتات واتساب بالعامية المصرية — بهندسة برمجية صلبة وملكية كود كاملة."
                : "High-speed Next.js web systems, native-feel mobile apps, multi-branch POS/CRM platforms, and Egyptian-dialect WhatsApp AI built with full source ownership."}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href={localeHref(`/start?concept=${conceptParam}`, locale)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-6 text-xs font-bold text-background transition-colors hover:bg-primary hover:text-primary-foreground sm:text-sm"
              >
                <span>{HERO_CONTENT.primaryCta[locale]}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
              <Link
                href={localeHref("/solutions", locale)}
                className="inline-flex h-11 items-center rounded-xl border-2 border-border bg-card px-5 text-xs font-bold text-foreground transition-colors hover:border-foreground sm:text-sm"
              >
                {HERO_CONTENT.secondaryCta[locale]}
              </Link>
              <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-primary md:inline-flex">
                {isAr ? "مرّر للأسفل لاستعراض الأنظمة الحية ↓" : "Scroll to Explore Live Systems ↓"}
              </span>
            </div>
          </motion.div>

          {/* Phase 2 crisp header appearing at center during Hero scroll scrub */}
          {!reduced && (
            <motion.div
              style={{ opacity: chapterTwoOpacity, y: chapterTwoY }}
              className="pointer-events-none absolute inset-x-0 top-1 flex flex-col items-center justify-center text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-foreground px-3.5 py-1 text-xs font-bold text-background">
                <Sparkles className="size-3.5 text-primary" />
                {isAr ? "نظام واحد يجمع كل أدوات شغلك" : "ONE UNIFIED BUSINESS OPERATING SYSTEM"}
              </span>
              <h2 className="font-heading mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {isAr
                  ? "لوحة قيادة واحدة تربط شغلك، عملائك، والذكاء الاصطناعي لحظياً."
                  : "One hardened command architecture uniting UI, WhatsApp AI & live data."}
              </h2>
            </motion.div>
          )}
        </div>

        {/* 3D Perspective Stage + 2 Clean Breathable Outcome Pills */}
        <div
          className="relative mx-auto mt-2 flex w-full max-w-6xl flex-1 items-center justify-center"
          style={{ perspective: "1350px" }}
        >
          {/* Floating Outcome Pill — Start Side */}
          <motion.div
            style={{ x: satLeftX, opacity: satOpacity }}
            className="absolute top-6 start-0 z-20 hidden rounded-2xl border-2 border-foreground/15 bg-card px-4 py-3 shadow-lg xl:block"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
              {isAr ? "ملكية 100% للكود" : "100% Code Ownership"}
            </div>
            <div className="mt-1 text-sm font-extrabold text-foreground">
              {isAr ? "بدون اشتراكات شهرية مقيّدة" : "Zero Vendor Lock-In"}
            </div>
          </motion.div>

          {/* Floating Outcome Pill — End Side */}
          <motion.div
            style={{ x: satRightX, opacity: satOpacity }}
            className="absolute top-6 end-0 z-20 hidden rounded-2xl border-2 border-foreground/15 bg-card px-4 py-3 shadow-lg xl:block"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-primary">
              <Bot className="size-4" />
              {isAr ? "رد فوري بالعامية المصرية" : "Natural Dialect Replies"}
            </div>
            <div className="mt-1 text-sm font-extrabold text-foreground">
              {isAr ? "متوسط استجابة 1.4 ثانية" : "1.4s Reply Speed"}
            </div>
          </motion.div>

          {/* Central Dark Obsidian 3D Unfolding Workspace (Clear Business UI) */}
          <motion.div
            style={{
              rotateX: deckRotateX,
              scale: deckScale,
              y: deckY,
              transformStyle: "preserve-3d",
            }}
            className="relative z-10 w-full max-w-4xl origin-top will-change-transform"
          >
            <div className="overflow-hidden rounded-[22px] border-2 border-foreground/25 bg-[#070A11] text-[#F8FAFC] shadow-[0_40px_100px_-24px_rgba(5,7,11,0.55)] dark:border-white/20">
              {/* Executive Workspace Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#0C111C] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-white/25" />
                  <span className="size-2.5 rounded-full bg-white/25" />
                  <span className="size-2.5 rounded-full bg-emerald-400" />
                  <span className="ms-1 text-xs font-bold text-white/85">
                    {isAr
                      ? scrolledStage
                        ? "غرفة إدارة الأعمال الحية — حلول أونلاين"
                        : "نموذج حي لنظام شركتك المستقبلي"
                      : scrolledStage
                        ? "Live Business Control Workspace"
                        : "Interactive System Preview"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {tabs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                        activeTab === t.id
                          ? "bg-[#3B82F6] text-white"
                          : "border border-white/15 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      {t.icon}
                      <span className="hidden sm:inline">{t.label}</span>
                      <span className="font-mono sm:hidden">{t.code}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* High-Contrast Dark Control Plane Body */}
              <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-12">
                {/* Executive Summary Growth Rail */}
                <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0C111C] p-4 md:col-span-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-white/75">
                        {isAr ? "مؤشر نمو المبيعات" : "Order Growth"}
                      </span>
                      <span className="text-emerald-400">+38%</span>
                    </div>
                    <div dir="ltr" className="flex h-12 items-end gap-1.5">
                      {barHeights.map((h, i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex-1 rounded-xs",
                            i >= 7 ? "bg-[#3B82F6]" : "bg-white/25",
                          )}
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs">
                    <div className="flex justify-between text-white/80">
                      <span>{isAr ? "مبيعات اليوم" : "Today Sales"}</span>
                      <span className="font-extrabold text-white">
                        {isAr ? "24,850 ج.م" : "24,850 EGP"}
                      </span>
                    </div>
                    <div className="flex justify-between text-white/80">
                      <span>{isAr ? "حالة التشغيل" : "System Status"}</span>
                      <span className="font-bold text-emerald-400">
                        {isAr ? "يعمل بكفاءة ✓" : "Online ✓"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Dynamic Tab Screen — Human Business Clarity */}
                <div className="md:col-span-8">
                  {activeTab === "pos" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#60A5FA]">
                          {isAr ? "شاشة الكاشير والمطبخ اللحظية" : "Live Cashier & Kitchen Screen"}
                        </span>
                        <span className="text-emerald-400">
                          {isAr ? "ربط فوري بدون تأخير" : "Instant Live Sync"}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {[
                          { code: "#914", item: isAr ? "2 برجر + بطاطس" : "2x Burger Meal", st: isAr ? "جاري التحضير" : "Preparing" },
                          { code: "#915", item: isAr ? "وجبة عائلة" : "Family Combo", st: isAr ? "طلب جديد" : "New Order" },
                          { code: "#916", item: isAr ? "2 بيتزا + مشروب" : "2x Pizza Pack", st: isAr ? "خرج للتوصيل ✓" : "Dispatched ✓" },
                        ].map((ord, idx) => (
                          <div key={ord.code} className="rounded-xl border border-white/15 bg-[#0E1422] p-3">
                            <div className="text-xs font-bold text-[#60A5FA]">{ord.code}</div>
                            <div className="mt-1 text-xs font-bold text-white sm:text-sm">{ord.item}</div>
                            <span
                              className={cn(
                                "mt-2 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                                idx === 2 ? "bg-emerald-500/20 text-emerald-300" : "bg-[#3B82F6]/20 text-[#93C5FD]",
                              )}
                            >
                              {ord.st}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#0E1422] px-4 py-2.5 text-xs">
                        <span className="font-semibold text-white/80">
                          {isAr ? "أرقام الأرباح متاحة لصاحب العمل فقط" : "Revenue Reports Locked to Owner Only"}
                        </span>
                        <span className="font-bold text-emerald-400">
                          {isAr ? "✓ طابعة الفواتير متصلة" : "✓ Thermal Printer Ready"}
                        </span>
                      </div>
                    </div>
                  )}

                  {activeTab === "wa" && <WhatsAppChatMockupVisual locale={locale} inverted />}

                  {activeTab === "mob" && <SpeedGaugeCheckoutVisual locale={locale} inverted compact />}

                  {activeTab === "rag" && <GroundedAIAgentVisual locale={locale} inverted />}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * HERO 02 — ARCHITECTURAL SLAT SHUTTER REVEAL
 * Adapted directly from 21st.dev #46728 (Slat Shutter Hero by sajad) — ZERO GRADIENTS!
 * 8 full-height optical architectural slats part symmetrically from center outward
 * on scroll (up/down alternating) to unveil Act II bright live systems stage!
 * ============================================================================ */
function ArchitecturalSlat({
  index,
  count,
  progress,
}: {
  index: number;
  count: number;
  progress: MotionValue<number>;
}) {
  const mid = (count - 1) / 2;
  const order = Math.abs(index - mid) / Math.max(mid, 1);
  const start = 0.08 + order * 0.16;
  const end = start + 0.44;
  const dir = index % 2 === 0 ? -1 : 1;
  const y = useTransform(progress, [start, end], ["0%", `${dir * 105}%`], { ease: SHUTTER_EASE });
  const scaleX = useTransform(progress, [start, end], [1, 0.85], { ease: SHUTTER_EASE });

  return (
    <motion.div
      aria-hidden="true"
      className="relative h-full border-e border-background/10 bg-foreground will-change-transform last:border-e-0"
      style={{ y, scaleX, width: `${100 / count}%` }}
    >
      {/* Crisp vertical technical coordinates etched inside each slat */}
      <div
        dir="ltr"
        className="flex h-full flex-col justify-between px-2 py-8 font-mono text-[10px] text-background/25 select-none"
      >
        <span>0{index + 1}</span>
        <span className="hidden sm:inline">7LOL // SYS</span>
        <span>{index % 2 === 0 ? "▲" : "▼"}</span>
      </div>
    </motion.div>
  );
}

export function HeroSlatShutter({ conceptParam = "cinema" }: { conceptParam?: string }) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduced = Boolean(useReducedMotion());
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 145, damping: 28, mass: 0.35 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setRevealed(v > 0.38);
  });

  const revealScale = useTransform(progress, [0.06, 0.85], [1.14, 1], { ease: SHUTTER_EASE });
  const coverTitle = isAr
    ? ["قوالب الويب الجاهزة", "تُقيّد نمو شغلك..."]
    : ["Generic templates", "cap real growth..."];
  const revealTitle = isAr
    ? ["نبني أنظمة برمجية", "تشغّل إنتاجك فعلياً."]
    : ["We engineer systems", "built to scale live."];

  const slats = 8;

  if (reduced) {
    return (
      <section
        id="hero-stage"
        data-scroll-beat
        dir={dir}
        className="relative flex min-h-[calc(100vh-4rem)] items-center border-b border-border bg-background px-6 py-20"
      >
        <div className="mx-auto max-w-5xl space-y-5">
          <span className="font-mono text-xs font-semibold text-primary uppercase">
            {HERO_CONTENT.eyebrow[locale]}
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            {revealTitle.join(" ")}
          </h1>
          <Link
            href={localeHref(`/start?concept=${conceptParam}`, locale)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground"
          >
            {HERO_CONTENT.primaryCta[locale]}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      id="hero-stage"
      data-scroll-beat
      ref={wrapRef}
      dir={dir}
      className="relative h-[230vh] w-full border-b border-border bg-background"
    >
      <div className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden">
        {/* Background Layer B: Revealed Bright Living Systems Canvas */}
        <motion.div
          style={{ scale: revealScale }}
          className="absolute inset-0 flex flex-col justify-between bg-background px-6 py-10 pb-24 sm:px-12"
        >
          {/* Architectural Wireframe Backdrop Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4" dir="ltr">
            {[
              { tag: "01 WEB", metric: "0.8s LCP", title: "Next.js 16 Storefront" },
              { tag: "02 POS", metric: "< 350ms", title: "Restaurant KDS Sync" },
              { tag: "03 BOT", metric: "1.4s Reply", title: "Egyptian WhatsApp AI" },
              { tag: "04 RAG", metric: "100% Owned", title: "Hybrid AI Tool Engine" },
            ].map((card) => (
              <div
                key={card.tag}
                className="rounded-2xl border border-border bg-surface-subtle p-4"
              >
                <div className="flex items-center justify-between font-mono text-[10px] text-primary">
                  <span>{card.tag}</span>
                  <span>{card.metric}</span>
                </div>
                <div className="mt-2 text-sm font-semibold text-foreground">{card.title}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Foreground Slats Layer A: Obsidian Optical Shutters Parting from Center Outward */}
        <div dir="ltr" className="pointer-events-none absolute inset-0 z-10 flex">
          {Array.from({ length: slats }).map((_, i) => (
            <ArchitecturalSlat key={i} index={i} count={slats} progress={progress} />
          ))}
        </div>

        {/* Synchronized Contrast Copy Layer */}
        <div className="relative z-20 mx-auto flex h-full w-full max-w-6xl flex-col justify-end px-6 pb-24 sm:px-12">
          <div className="max-w-4xl">
            <span
              className={cn(
                "mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors duration-300",
                revealed
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-background/25 bg-background/10 text-background",
              )}
            >
              <Sparkles className="size-3.5" />
              {HERO_CONTENT.eyebrow[locale]}
            </span>

            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={revealed ? "reveal" : "cover"}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -24 }}
                transition={{ duration: 0.42, ease: [0.42, 0, 0, 1] }}
                className={cn(
                  "text-4xl font-semibold leading-[1.06] tracking-tight transition-colors duration-300 sm:text-6xl lg:text-7xl",
                  revealed ? "text-foreground" : "text-background",
                )}
              >
                {(revealed ? revealTitle : coverTitle).map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
              </motion.h1>
            </AnimatePresence>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={localeHref(`/start?concept=${conceptParam}`, locale)}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <span>{HERO_CONTENT.primaryCta[locale]}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
              <span
                className={cn(
                  "rounded-xl border px-4 py-3 font-mono text-xs transition-colors duration-300",
                  revealed
                    ? "border-border bg-card text-muted-foreground"
                    : "border-background/25 bg-background/10 text-background/85",
                )}
              >
                {revealed
                  ? isAr
                    ? "المنظومة مكشوفة بالكامل — واصل السكرول ↓"
                    : "SYSTEMS REVEALED — CONTINUE SCROLL ↓"
                  : isAr
                    ? "اسكرول لفتح الستائر المعمارية ↓"
                    : "SCROLL TO PART ARCHITECTURAL SHUTTERS ↓"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
 * HERO 03 — BENTO 5-PILLAR ZOOM APERTURE
 * Adapted cleanly from 21st.dev #1849 (Hero Gallery Scroll Animation by youcefbnm).
 * Above the fold: Clean center headline + peripheral zoomed-out 5-pillar bento cells.
 * On scroll (210vh): Headline cleanly dissolves toward center while all 5 live UI
 * cells zoom symmetrically inward and dock into a crisp fullscreen systems wall.
 * ============================================================================ */
export function HeroBentoZoom({ conceptParam = "lab" }: { conceptParam?: string }) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduced = Boolean(useReducedMotion());
  const containerRef = React.useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 150, damping: 26, mass: 0.3 });

  const centerScale = useTransform(smooth, [0, 0.46], reduced ? [1, 1] : [1, 0.72]);
  const centerOpacity = useTransform(smooth, [0, 0.42], reduced ? [1, 1] : [1, 0]);
  const cellScale = useTransform(smooth, [0, 0.75], reduced ? [1, 1] : [0.78, 1]);
  const cellTranslate = useTransform(smooth, [0, 0.75], reduced ? ["0%", "0%"] : ["-18%", "0%"]);
  const cellOpacity = useTransform(smooth, [0, 0.4], reduced ? [1, 1] : [0.32, 1]);

  const cells = [
    {
      id: "pos",
      span: "md:col-span-6 md:row-span-2 col-span-6",
      icon: <Layers className="size-4 text-primary" />,
      tag: "01 · SYSTEMS OS",
      title: isAr ? "أنظمة إدارة الفروع والمطاعم والعيادات" : "Multi-Branch POS, Kitchen & Clinic OS",
      stat: "< 350ms Sync",
      preview: isAr ? "صلاحيات RBAC + فواتير حرارية + عزل كامل" : "Server RBAC · Thermal Print · Row-Level Security",
    },
    {
      id: "wa",
      span: "md:col-span-6 col-span-6",
      icon: <Bot className="size-4 text-primary" />,
      tag: "02 · WHATSAPP AI",
      title: isAr ? "بوت مبيعات يفهم اللهجة المصرية 24/7" : "Egyptian-Dialect WhatsApp Agent",
      stat: "1.4s Reply",
      preview: isAr ? "استقبال الطلبات وحساب الإجمالي تلقائياً" : "Live Stock Tool-Calling · Auto Orders",
    },
    {
      id: "web",
      span: "md:col-span-4 col-span-6",
      icon: <Globe className="size-4 text-primary" />,
      tag: "03 · WEBSITES",
      title: isAr ? "مواقع ومتاجر سريعة ببحث ذكي" : "Sub-Second Next.js Websites",
      stat: "99 Perf",
      preview: "AR RTL + EN LTR · Technical SEO",
    },
    {
      id: "mob",
      span: "md:col-span-4 col-span-6",
      icon: <Smartphone className="size-4 text-primary" />,
      tag: "04 · MOBILE APPS",
      title: isAr ? "تطبيقات iOS & Android متزامنة" : "Customer & Merchant Apps",
      stat: "Live Push",
      preview: "Idempotent Checkout · Live Tracking",
    },
    {
      id: "ai",
      span: "md:col-span-4 col-span-12",
      icon: <ShieldCheck className="size-4 text-primary" />,
      tag: "05 · DEEP TECH RAG",
      title: isAr ? "وكلاء ذكاء اصطناعي بدون هلوسة" : "Production Hybrid RAG",
      stat: "Audited",
      preview: "pgvector + BM25 + Strict Eval Gates",
    },
  ];

  return (
    <section
      id="hero-stage"
      data-scroll-beat
      ref={containerRef}
      dir={dir}
      className={cn(
        "relative w-full border-b border-border bg-surface-subtle",
        reduced ? "py-16" : "h-[210vh]",
      )}
    >
      <div
        className={cn(
          "relative mx-auto flex w-full max-w-6xl items-center justify-center overflow-hidden px-4 sm:px-6",
          reduced ? "" : "sticky top-16 h-[calc(100vh-4rem)] py-6 pb-20",
        )}
      >
        {/* Expanding 5-Cell Bento Wall */}
        <motion.div
          style={{
            scale: cellScale,
            y: cellTranslate,
            opacity: cellOpacity,
          }}
          className="grid w-full grid-cols-12 gap-3 will-change-transform sm:gap-4"
        >
          {cells.map((c) => (
            <div
              key={c.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm",
                c.span,
              )}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-primary">
                  {c.icon} {c.tag}
                </span>
                <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {c.stat}
                </span>
              </div>
              <div className="mt-4">
                <h3 className="text-base font-semibold text-foreground sm:text-lg">{c.title}</h3>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">{c.preview}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Centered Headline Dissolving on Scroll to Unveil Full Bento Grid */}
        {!reduced && (
          <motion.div
            style={{ scale: centerScale, opacity: centerOpacity }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-background/90 px-6 text-center backdrop-blur-sm"
          >
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 font-mono text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" />
              {HERO_CONTENT.eyebrow[locale]}
            </span>

            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-6xl">
              {HERO_CONTENT.headlineLines[locale].join(" ")}{" "}
              <span className="text-primary">{HERO_CONTENT.accentWord[locale]}</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {HERO_CONTENT.body[locale]}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={localeHref(`/start?concept=${conceptParam}`, locale)}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <span>{HERO_CONTENT.primaryCta[locale]}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
              <span className="rounded-xl border border-border bg-card px-4 py-3 font-mono text-xs text-muted-foreground">
                {isAr ? "اسكرول لتفتح منظومات حلول أونلاين ↓" : "SCROLL TO ZOOM INTO SYSTEMS BENTO ↓"}
              </span>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
