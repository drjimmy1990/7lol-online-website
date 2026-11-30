"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Film, Layers, Maximize2, Pause, Play } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { ImageLightbox } from "@/components/guides/markdown-renderer";
import { getSolutionDemoMedia } from "@/lib/hyperframes-media";
import { localeHref } from "@/lib/seo/config";
import type { CmsSolution } from "@/lib/cms/types";

export function SolutionDetailView({
  solution,
  related,
}: {
  solution: CmsSolution;
  related: CmsSolution[];
}) {
  const { locale, dir } = useLanguage();
  const [lightbox, setLightbox] = React.useState<{ src: string; alt: string } | null>(null);
  const demoMedia = getSolutionDemoMedia(solution.slug);
  const demoVideoRef = React.useRef<HTMLVideoElement>(null);
  const [demoPlaying, setDemoPlaying] = React.useState(true);

  const toggleDemoPlayback = () => {
    const vid = demoVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setDemoPlaying(true);
    } else {
      vid.pause();
      setDemoPlaying(false);
    }
  };

  const title = locale === "ar" ? solution.titleAr : solution.titleEn;
  const badge = locale === "ar" ? solution.badgeAr : solution.badgeEn;
  const summary = locale === "ar" ? solution.summaryAr : solution.summaryEn;
  const architecture = locale === "ar" ? solution.architectureAr : solution.architectureEn;
  const outcomes = locale === "ar" ? solution.outcomesAr : solution.outcomesEn;

  return (
    <section dir={dir} className="w-full bg-background py-12 text-foreground sm:py-16">
      <div className="mx-auto max-w-6xl space-y-10 px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href={localeHref("/", locale)} className="hover:text-foreground">
            {locale === "ar" ? "الرئيسية" : "Home"}
          </Link>
          <span>/</span>
          <Link
            href={localeHref("/solutions", locale)}
            className="inline-flex items-center gap-1.5 font-medium hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            <span>{locale === "ar" ? "جميع الحلول والأنظمة" : "All Solutions"}</span>
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_20rem]">
          <article className="min-w-0 space-y-8">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-border bg-muted px-3 py-1 text-xs font-medium text-primary">
                  {badge}
                </span>
                <span className="rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground uppercase" dir="ltr">
                  {solution.pillar}
                </span>
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                {title}
              </h1>

              <p className="text-base leading-relaxed text-muted-foreground">{summary}</p>
            </header>

            {demoMedia && (
              <div className="overflow-hidden rounded-2xl border border-border bg-[#0D0E12] shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-2 font-mono font-semibold text-zinc-200">
                    <Film className="size-3.5 text-[#FF7A2F]" />
                    <span>
                      {locale === "ar"
                        ? "عرض حيّ لآلية عمل النظام · HYPERFRAMES"
                        : "LIVE SYSTEM WORKFLOW DEMO · HYPERFRAMES"}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={toggleDemoPlayback}
                    aria-label={demoPlaying ? "Pause demo" : "Play demo"}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 font-mono text-[11px] font-semibold text-zinc-200 transition-colors hover:border-[#FF7A2F] hover:text-white"
                  >
                    {demoPlaying ? <Pause className="size-3" /> : <Play className="size-3 fill-current" />}
                    <span>{demoPlaying ? (locale === "ar" ? "إيقاف" : "Pause") : locale === "ar" ? "تشغيل" : "Play"}</span>
                  </button>
                </div>
                <div className="aspect-video w-full bg-[#090B10]">
                  <video
                    ref={demoVideoRef}
                    src={demoMedia.videoUrl}
                    poster={demoMedia.posterUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}

            {solution.coverImageUrl && (
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <button
                  type="button"
                  onClick={() => setLightbox({ src: solution.coverImageUrl!, alt: title })}
                  className="group relative block aspect-[1200/630] w-full cursor-zoom-in overflow-hidden bg-surface-subtle"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={solution.coverImageUrl}
                    alt={title}
                    width={1200}
                    height={630}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="size-3.5" />
                    <span>{locale === "ar" ? "تكبير المخطط" : "Zoom"}</span>
                  </span>
                </button>
              </div>
            )}

            {solution.galleryUrls.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {locale === "ar" ? "لقطات من النظام" : "SYSTEM SCREENSHOTS"}
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {solution.galleryUrls.map((url, idx) => (
                    <button
                      key={`${solution.id}-g-${idx}`}
                      type="button"
                      onClick={() => setLightbox({ src: url, alt: `${title} — ${idx + 1}` })}
                      className="aspect-video cursor-zoom-in overflow-hidden rounded-xl border border-border bg-surface-subtle transition-colors hover:border-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${title} view ${idx + 1}`}
                        width={480}
                        height={270}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Architecture Breakdown */}
            <div className="rounded-2xl border border-border bg-card p-6 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-primary uppercase">
                <Layers className="size-4" />
                <span>{locale === "ar" ? "البنية المعمارية والتنفيذ" : "TECHNICAL ARCHITECTURE"}</span>
              </div>
              <p className="text-sm leading-7 text-foreground sm:text-base">{architecture}</p>
            </div>

            {/* Outcomes */}
            {outcomes.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {locale === "ar" ? "النتائج التشغيلية التي يحققها النظام" : "Operational Outcomes & Deliverables"}
                </h2>
                <ul className="grid gap-3 sm:grid-cols-1">
                  {outcomes.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-foreground"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>

          {/* Sticky Sidebar */}
          <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
              <h2 className="font-mono text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {locale === "ar" ? "مؤشرات الأداء والمعمارية" : "BENCHMARKS & STACK"}
              </h2>

              {solution.metrics.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {solution.metrics.map((m) => (
                    <div
                      key={`${m.value}-${m.labelEn}`}
                      className="rounded-lg border border-border bg-background p-3"
                    >
                      <p className="text-[11px] text-muted-foreground">
                        {locale === "ar" ? m.labelAr : m.labelEn}
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-foreground" dir="ltr">
                        {m.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 border-t border-border pt-3">
                <p className="font-mono text-[11px] text-muted-foreground uppercase">
                  {locale === "ar" ? "التقنيات المستخدمة" : "STACK"}
                </p>
                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {solution.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href={localeHref(`/start?track=${solution.pillar}`, locale)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <span>{locale === "ar" ? "اطلب بناء نظام مشابه" : "Request a Similar System"}</span>
                  <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
                {solution.previewUrl && (
                  <a
                    href={solution.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <span>{locale === "ar" ? "فتح المعاينة الحية" : "Open Live Preview"}</span>
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </div>

            {related.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {locale === "ar" ? "حلول أخرى من الاستوديو" : "OTHER PRODUCTION SYSTEMS"}
                </h3>
                <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                  {related.map((item) => (
                    <li key={item.slug} className="p-3.5">
                      <Link
                        href={localeHref(`/solutions/${item.slug}`, locale)}
                        className="group flex flex-col gap-1"
                      >
                        <span className="text-xs font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                          {locale === "ar" ? item.titleAr : item.titleEn}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {locale === "ar" ? item.badgeAr : item.badgeEn}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  );
}
