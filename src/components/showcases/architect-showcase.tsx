"use client";

import * as React from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowUpRight,
  Layers,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import {
  CaliperBentoGrid,
  StudioCurtainBand,
  VelocityScrollBanner,
} from "@/components/showcases/shared/motion-primitives";
import { HeroCommandFold } from "@/components/showcases/shared/scroll-heroes";
import {
  CaseStudyDevicePreview,
  CellLedgerPerformanceVisual,
  GroundedAIAgentVisual,
  MerchantMobileAppVisual,
  SpeedGaugeCheckoutVisual,
  WhatsAppChatMockupVisual,
} from "@/components/showcases/shared/showcase-visuals";
import { SmoothScrollShell } from "@/components/showcases/shared/smooth-scroll-shell";
import {
  ENGINEERING_PILLARS,
  SOLUTIONS_CATALOG,
  type PillarDefinition,
  type SolutionCaseStudy,
} from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

const BEATS = [
  { id: "hero-stage", labelAr: "غرفة القيادة 3D", labelEn: "3D COMMAND FOLD" },
  { id: "arch-pillars", labelAr: "الطبقات الخمس", labelEn: "STICKY STACK" },
  { id: "arch-deck", labelAr: "بطاقات المشاريع", labelEn: "3D DECK" },
  { id: "arch-bento", labelAr: "القياس والأداء", labelEn: "TELEMETRY" },
  { id: "arch-close", labelAr: "ابدأ مشروعك", labelEn: "CURTAIN CTA" },
];

/* Solid high-contrast alternating surfaces for the 5 sticky layers — STRICTLY ZERO GRADIENTS */
const STICKY_PILLAR_SURFACES = [
  "bg-card text-foreground border-border",
  "bg-[#080B12] text-[#F8FAFC] border-white/15",
  "bg-[#EEF2FF] text-[#05070B] border-[#93C5FD] dark:bg-[#0D1529] dark:text-[#F8FAFC] dark:border-[#3B82F6]/35",
  "bg-[#07130F] text-[#F8FAFC] border-[#10B981]/30",
  "bg-[#05070B] text-[#FFFFFF] border-amber-500/35",
] as const;

function PillarMicroPreview({
  pillarId,
  inverted,
  locale,
}: {
  pillarId: PillarDefinition["id"];
  inverted: boolean;
  locale: "ar" | "en";
}) {
  switch (pillarId) {
    case "websites":
      return <SpeedGaugeCheckoutVisual locale={locale} inverted={inverted} />;
    case "mobile":
      return <MerchantMobileAppVisual locale={locale} inverted={inverted} />;
    case "systems":
      return <CellLedgerPerformanceVisual locale={locale} inverted={inverted} />;
    case "bots":
      return <WhatsAppChatMockupVisual locale={locale} inverted={inverted} />;
    default:
      return <GroundedAIAgentVisual locale={locale} inverted={inverted} />;
  }
}

function StickyPillarRow({
  pillar,
  index,
  total,
  locale,
  reduced,
}: {
  pillar: PillarDefinition;
  index: number;
  total: number;
  locale: "ar" | "en";
  reduced: boolean;
}) {
  const rowRef = React.useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start start", "end start"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 150, damping: 26, mass: 0.25 });
  const isLast = index === total - 1;
  const shouldDim = !reduced && !isLast;

  const scale = useTransform(smooth, [0.1, 0.9], shouldDim ? [1, 0.965] : [1, 1]);
  const y = useTransform(smooth, [0.1, 0.9], shouldDim ? [0, -14] : [0, 0]);
  const overlayOpacity = useTransform(smooth, [0.1, 0.9], shouldDim ? [0, 0.28] : [0, 0]);
  const numParallax = useTransform(smooth, [0, 1], reduced ? [0, 0] : [0, -24]);
  const inverted = index === 1 || index === 3 || index === 4;

  return (
    <li ref={rowRef} className="sticky top-16 list-none" style={{ zIndex: index + 1 }}>
      <motion.article
        style={{ scale, y, transformOrigin: "top center" }}
        className={cn(
          "relative w-full overflow-hidden border-t will-change-transform",
          STICKY_PILLAR_SURFACES[index % STICKY_PILLAR_SURFACES.length],
        )}
      >
        <motion.div
          aria-hidden="true"
          style={{ opacity: overlayOpacity }}
          className="pointer-events-none absolute inset-0 z-20 bg-black"
        />

        {/* Generous bottom padding so floating bottom dock never overlaps card previews */}
        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 px-6 pt-10 pb-20 sm:gap-8 sm:pt-14 sm:pb-24 md:grid-cols-12">
          <div className="md:col-span-3">
            <motion.span
              style={{ y: numParallax }}
              className={cn(
                "font-heading block font-mono text-6xl font-extrabold tracking-tighter tabular-nums sm:text-8xl",
                inverted ? "text-white/90" : "text-foreground/90",
              )}
            >
              {pillar.number}
            </motion.span>
          </div>

          <div className="md:col-span-3">
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold",
                inverted
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-primary/40 bg-primary/10 text-primary",
              )}
            >
              <span className="size-1.5 rounded-full bg-[#3B82F6]" />
              {pillar.discipline[locale]}
            </span>
            <ul className="mt-5 space-y-2">
              {pillar.shortItems[locale].map((item) => (
                <li
                  key={item}
                  className={cn(
                    "flex items-center gap-2 text-xs font-semibold sm:text-sm",
                    inverted ? "text-white/85" : "text-foreground/85",
                  )}
                >
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 md:col-span-6">
            <h3 className="font-heading text-2xl font-extrabold tracking-tight sm:text-4xl">
              {pillar.title[locale]}
            </h3>
            <p
              className={cn(
                "text-sm leading-relaxed sm:text-base",
                inverted ? "text-white/80" : "text-muted-foreground",
              )}
            >
              {pillar.description[locale]}
            </p>
            <PillarMicroPreview pillarId={pillar.id} inverted={inverted} locale={locale} />
          </div>
        </div>
      </motion.article>
    </li>
  );
}

/**
 * Sticky 5-Layer Engineering Stack adapted from 21st.dev #46692 (Sticky Services Stack).
 */
export function StickyEngineeringStack({ id = "arch-pillars" }: { id?: string }) {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());

  return (
    <section
      id={id}
      data-scroll-beat
      dir={dir}
      className="relative w-full border-b border-border bg-background"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 px-6 py-10">
        <div className="space-y-2">
          <span className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "(الركائز الهندسية الخمس)" : "(05 CORE ENGINEERING STACKS)"}
          </span>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {locale === "ar"
              ? "كل طبقة تتثبت وتتدرّج في العمق أثناء السكرول."
              : "Five architectural tracks pinning into layered depth on scroll."}
          </h2>
        </div>
        <Link
          href={localeHref("/solutions", locale)}
          className="inline-flex items-center gap-1.5 border-b border-foreground pb-1 text-sm font-medium text-foreground transition-opacity hover:opacity-75"
        >
          <span>{locale === "ar" ? "عرض جميع الحلول" : "View All Solutions"}</span>
          <ArrowUpRight className="size-4" />
        </Link>
      </div>

      <ol className="relative m-0 flex flex-col p-0">
        {ENGINEERING_PILLARS.map((pillar, idx) => (
          <StickyPillarRow
            key={pillar.id}
            pillar={pillar}
            index={idx}
            total={ENGINEERING_PILLARS.length}
            locale={locale}
            reduced={reduced}
          />
        ))}
      </ol>
    </section>
  );
}

function deckArrived(i: number, v: number, count: number) {
  if (i === 0) return 1;
  const span = 1 / Math.max(1, count - 1);
  return Math.min(1, Math.max(0, (v - (i - 1) * span) / span));
}

function ProjectDeckCard({
  study,
  index,
  count,
  progress,
  locale,
  reduced,
}: {
  study: SolutionCaseStudy;
  index: number;
  count: number;
  progress: MotionValue<number>;
  locale: "ar" | "en";
  reduced: boolean;
}) {
  const above = (v: number) => {
    let n = 0;
    for (let j = index + 1; j < count; j++) n += deckArrived(j, v, count);
    return Math.min(3, n);
  };

  const y = useTransform(
    progress,
    (v) => `${(1 - deckArrived(index, v, count)) * 105 - above(v) * 4.2}svh`,
  );
  const rotateX = useTransform(
    progress,
    (v) => -(1 - deckArrived(index, v, count)) * 26 + above(v) * 3.5,
  );
  const scale = useTransform(
    progress,
    (v) => 0.91 + 0.09 * deckArrived(index, v, count) - above(v) * 0.045,
  );
  const filter = useTransform(
    progress,
    (v) =>
      `blur(${((1 - deckArrived(index, v, count)) ** 2 * 9 + above(v) * 1.1).toFixed(2)}px)`,
  );
  const dim = useTransform(progress, (v) => above(v) * 0.14);

  return (
    <motion.article
      className="col-start-1 row-start-1 w-[min(100%,1060px)] origin-[50%_25%] will-change-[transform,filter]"
      style={
        reduced
          ? { zIndex: index + 1 }
          : { zIndex: index + 1, y, rotateX, scale, filter }
      }
    >
      {/* Compact horizontal md+ split so 100% of card + bottom button fits cleanly on laptop screens */}
      <div className="relative overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_36px_80px_-28px_rgba(9,11,16,0.45)]">
        <div className="grid grid-cols-1 gap-5 p-5 sm:p-7 md:grid-cols-12 md:items-stretch">
          <div className="flex flex-col justify-between space-y-4 md:col-span-7">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                  0{index + 1} · {study.badge[locale]}
                </span>
                <span dir="ltr" className="font-mono text-xs text-muted-foreground">
                  {study.previewUrl.replace("https://", "")}
                </span>
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                {study.title[locale]}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {study.summary[locale]}
              </p>
            </div>

            <div className="space-y-1.5 border-t border-border pt-3">
              {study.outcomes[locale].slice(0, 2).map((out) => (
                <p
                  key={out}
                  className="flex items-center gap-2 text-xs font-medium text-foreground"
                >
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{out}</span>
                </p>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 md:col-span-5">
            <CaseStudyDevicePreview study={study} locale={locale} />

            <div className="flex items-center justify-end">
              <Link
                href={localeHref(`/solutions/${study.slug}`, locale)}
                className="group inline-flex items-center gap-2.5 rounded-full border-2 border-border bg-background py-1.5 ps-4 pe-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary"
              >
                <span>{locale === "ar" ? "استعرض دراسة الحالة" : "Inspect Solution"}</span>
                <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:rotate-45">
                  <ArrowUpRight className="size-4" />
                </span>
              </Link>
            </div>
          </div>
        </div>

        <motion.div
          aria-hidden="true"
          style={{ opacity: reduced ? 0 : dim }}
          className="pointer-events-none absolute inset-0 bg-foreground"
        />
      </div>
    </motion.article>
  );
}

/**
 * Sticky 3D Scroll Stacking Project Deck adapted from 21st.dev #44928.
 */
export function ProjectStackingDeckSection({ id = "arch-deck" }: { id?: string }) {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const wrapRef = React.useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 200, damping: 28, mass: 0.25 });

  return (
    <section
      id={id}
      data-scroll-beat
      dir={dir}
      className="relative w-full border-b border-border bg-background pt-12"
    >
      <div className="mx-auto max-w-6xl px-6 pb-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            <Layers className="size-3.5" />
            {locale === "ar" ? "بطاقات الأنظمة ثلاثية الأبعاد" : "3D SCROLL-DEALT PORTFOLIO DECK"}
          </span>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {locale === "ar"
              ? "مشاريع فعلية بتتوزّع أمامك كملف هندسي حي."
              : "Real production systems dealt forward as you scroll."}
          </h2>
        </div>
      </div>

      {reduced ? (
        <div className="mx-auto grid max-w-6xl gap-6 px-6 pb-20">
          {SOLUTIONS_CATALOG.map((study, idx) => (
            <ProjectDeckCard
              key={study.slug}
              study={study}
              index={idx}
              count={SOLUTIONS_CATALOG.length}
              progress={smooth}
              locale={locale}
              reduced
            />
          ))}
        </div>
      ) : (
        <div ref={wrapRef} className="relative h-[400vh] w-full">
          {/* Bottom safe padding (pb-20) guarantees cards + dock never collide */}
          <div className="sticky top-16 flex h-[calc(100vh-4rem)] w-full items-center justify-center overflow-hidden px-4 pb-20 sm:px-8">
            <div
              className="grid w-full max-w-[1060px] place-items-center"
              style={{ perspective: "1400px" }}
            >
              {SOLUTIONS_CATALOG.map((study, idx) => (
                <ProjectDeckCard
                  key={study.slug}
                  study={study}
                  index={idx}
                  count={SOLUTIONS_CATALOG.length}
                  progress={smooth}
                  locale={locale}
                  reduced={false}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export function KineticArchitectShowcase() {
  return (
    <SmoothScrollShell conceptId="architect" beats={BEATS}>
      <HeroCommandFold conceptParam="architect" />
      <VelocityScrollBanner />
      <StickyEngineeringStack />
      <ProjectStackingDeckSection />
      <CaliperBentoGrid id="arch-bento" />
      <StudioCurtainBand id="arch-close" conceptId="architect" />
    </SmoothScrollShell>
  );
}
