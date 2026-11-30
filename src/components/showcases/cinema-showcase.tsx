"use client";

import * as React from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { HeroSlatShutter } from "@/components/showcases/shared/scroll-heroes";
import { ScrollTextRevealBand } from "@/components/showcases/shared/scroll-text-reveal";
import {
  ScrollTimelineSection,
  StudioCurtainBand,
  VelocityScrollBanner,
} from "@/components/showcases/shared/motion-primitives";
import { SmoothScrollShell } from "@/components/showcases/shared/smooth-scroll-shell";
import { ENGINEERING_PILLARS, SOLUTIONS_CATALOG } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

const BEATS = [
  { id: "hero-stage", labelAr: "ستائر السكرول", labelEn: "SLAT SHUTTER" },
  { id: "cine-manifesto", labelAr: "البيان الهندسي", labelEn: "MANIFESTO" },
  { id: "cine-horizontal", labelAr: "المسار الأفقي", labelEn: "HORIZONTAL REEL" },
  { id: "cine-timeline", labelAr: "رحلة التسليم", labelEn: "TIMELINE" },
  { id: "cine-close", labelAr: "الستار الختامي", labelEn: "CURTAIN ACT" },
];

/**
 * Pinned Vertical-to-Horizontal 5-Track Gallery (adapted from 21st.dev #26062 Horizontal Feature Reveal).
 * Translates smoothly across horizontal chapters as the user scrolls vertically — 100% RTL/LTR aware.
 */
function HorizontalFeatureReel() {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const trackWrapperRef = React.useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: trackWrapperRef,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 180, damping: 28, mass: 0.28 });

  const totalSlides = ENGINEERING_PILLARS.length;
  const maxShiftPct = ((totalSlides - 1) / totalSlides) * 100;
  const x = useTransform(
    smooth,
    [0.05, 0.95],
    dir === "rtl" ? ["0%", `${maxShiftPct}%`] : ["0%", `-${maxShiftPct}%`],
  );
  const progressBarScale = useTransform(smooth, [0, 1], [0.08, 1]);

  return (
    <section
      id="cine-horizontal"
      data-scroll-beat
      className="relative w-full border-b border-border bg-background"
    >
      {/* Mobile Clean Vertical Stack */}
      <div className="space-y-6 px-6 py-16 lg:hidden">
        <div className="space-y-2">
          <span className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "الركائز الخمس" : "FIVE ENGINEERING REELS"}
          </span>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            {locale === "ar"
              ? "مسار سينمائي يستعرض كل تخصص هندسي."
              : "Every discipline staged with live deliverables."}
          </h2>
        </div>

        <div className="space-y-6">
          {ENGINEERING_PILLARS.map((pillar, i) => (
            <div key={pillar.id} className="rounded-3xl border border-border bg-card p-6">
              <span className="font-mono text-4xl font-bold text-primary">{pillar.number}</span>
              <h3 className="mt-2 text-2xl font-semibold text-foreground">
                {pillar.title[locale]}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {pillar.description[locale]}
              </p>
              <div className="mt-4 space-y-1.5 border-t border-border pt-4">
                {pillar.deliverables[locale].map((d) => (
                  <p key={d} className="flex items-center gap-2 text-xs text-foreground">
                    <CheckCircle2 className="size-3.5 shrink-0 text-primary" /> {d}
                  </p>
                ))}
              </div>
              {SOLUTIONS_CATALOG[i] ? (
                <Link
                  href={localeHref(`/solutions/${SOLUTIONS_CATALOG[i].slug}`, locale)}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
                >
                  {locale === "ar" ? "مشاهدة مثال حي ←" : "View live blueprint →"}
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Desktop Sticky Vertical-to-Horizontal Track */}
      <div
        ref={trackWrapperRef}
        className={cn("relative hidden lg:block", reduced ? "h-auto py-16" : "h-[360vh]")}
      >
        <div
          className={cn(
            "w-full overflow-hidden",
            reduced ? "" : "sticky top-16 flex h-[calc(100vh-4rem)] flex-col justify-between pt-8 pb-20",
          )}
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6">
            <div>
              <span className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                {locale === "ar"
                  ? "السكرول يحرّك المسار أفقياً ⟷"
                  : "SCROLL DRIVES HORIZONTAL TRACK ⟷"}
              </span>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                {locale === "ar"
                  ? "٥ تخصصات هندسية مبنية للإنتاج الفعلي"
                  : "05 Engineering Specialties Built for Production"}
              </h2>
            </div>

            <div dir="ltr" className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted-foreground">01 — 05</span>
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-border">
                <motion.div
                  style={{ scaleX: reduced ? 1 : progressBarScale }}
                  className="h-full origin-left bg-primary"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-1 items-center overflow-hidden">
            <motion.div
              style={{ x: reduced ? 0 : x, width: `${totalSlides * 78}vw` }}
              className="flex items-stretch gap-8 px-[6vw] will-change-transform"
            >
              {ENGINEERING_PILLARS.map((pillar, idx) => {
                const linkedStudy = SOLUTIONS_CATALOG[idx];
                return (
                  <article
                    key={pillar.id}
                    className="grid w-[72vw] shrink-0 grid-cols-12 items-stretch overflow-hidden rounded-[26px] border border-border bg-card shadow-sm"
                  >
                    <div className="col-span-7 flex flex-col justify-between p-8 xl:p-10">
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-xs font-semibold text-primary">
                            TRACK {pillar.number}
                          </span>
                          <span className="text-xs font-medium text-muted-foreground">
                            {pillar.discipline[locale]}
                          </span>
                        </div>
                        <h3 className="text-2xl font-semibold tracking-tight text-foreground xl:text-4xl">
                          {pillar.title[locale]}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground xl:text-base">
                          {pillar.description[locale]}
                        </p>
                      </div>

                      <div className="mt-5 space-y-2 border-t border-border pt-4">
                        {pillar.deliverables[locale].map((d) => (
                          <p key={d} className="flex items-center gap-2 text-xs text-foreground xl:text-sm">
                            <CheckCircle2 className="size-4 shrink-0 text-primary" />
                            <span>{d}</span>
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="col-span-5 flex flex-col justify-between border-s border-border bg-surface-subtle p-8 xl:p-10">
                      <div className="font-mono text-[6.5rem] leading-none font-bold tracking-tighter text-foreground/10 select-none tabular-nums xl:text-[8rem]">
                        {pillar.number}
                      </div>

                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-1.5" dir="ltr">
                          {pillar.stack.map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-border bg-card px-2.5 py-1 font-mono text-xs font-medium text-foreground"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>

                        {linkedStudy ? (
                          <Link
                            href={localeHref(`/solutions/${linkedStudy.slug}`, locale)}
                            className="inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-5 text-xs font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                          >
                            <span>{linkedStudy.badge[locale]}</span>
                            <ArrowRight className="size-3.5 rtl:rotate-180" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function EditorialCinemaShowcase() {
  const { locale } = useLanguage();

  return (
    <SmoothScrollShell conceptId="cinema" beats={BEATS}>
      <HeroSlatShutter conceptParam="cinema" />
      <VelocityScrollBanner />
      <ScrollTextRevealBand
        id="cine-manifesto"
        eyebrow={locale === "ar" ? "البيان المعماري لـ 7lol.online" : "7LOL ARCHITECTURE MANIFESTO"}
        text={
          locale === "ar"
            ? "نحن لا نبيع قوالب جاهزة ولا شاشات بطيئة بل نهندس أنظمة برمجية ومواقع وتطبيقات ووكلاء ذكاء اصطناعي تعمل بدقة في الإنتاج الحقيقي وتكبر مع شغلك."
            : "We do not ship generic templates or brittle demos. We engineer production systems, fast web platforms, mobile apps, and grounded AI agents built to scale your operations."
        }
        accentWords={
          locale === "ar"
            ? ["نهندس", "الإنتاج", "الحقيقي"]
            : ["production", "engineer", "grounded", "scale"]
        }
        subtext={
          locale === "ar"
            ? "كل كلمة تُكشف مع حركة السكرول — تماماً كما يتحرك مشروعك من الفكرة حتى النظام المتكامل."
            : "Scroll velocity drives editorial clarity — bringing every layer of your system out of ambiguity."
        }
      />
      <HorizontalFeatureReel />
      <ScrollTimelineSection id="cine-timeline" />
      <StudioCurtainBand id="cine-close" conceptId="cinema" />
    </SmoothScrollShell>
  );
}
