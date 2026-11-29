"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ExternalLink, Maximize2 } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { ENGINEERING_PILLARS, type PillarId } from "@/data/site-content";
import { pickText } from "@/lib/i18n/types";
import { WebPreviewShowcase } from "@/components/ui/web-preview";
import { ImageLightbox } from "@/components/guides/markdown-renderer";
import { localeHref } from "@/lib/seo/config";
import { useClientQueryParam } from "@/lib/use-query-param";
import type { CmsSolution } from "@/lib/cms/types";
import { cn } from "@/lib/utils";

export function SolutionsCatalogView({ solutions }: { solutions: CmsSolution[] }) {
  const { locale, dir } = useLanguage();
  const rawParam = useClientQueryParam("pillar") || null;
  const paramPillar: "all" | PillarId =
    rawParam && ENGINEERING_PILLARS.some((p) => p.id === rawParam)
      ? (rawParam as PillarId)
      : "all";

  const [override, setOverride] = React.useState<{
    param: string | null;
    value: "all" | PillarId;
  } | null>(null);
  const [lightbox, setLightbox] = React.useState<{ src: string; alt: string } | null>(null);

  const filter: "all" | PillarId =
    override && override.param === rawParam ? override.value : paramPillar;

  const setFilter = (value: "all" | PillarId) => {
    setOverride({ param: rawParam, value });
  };

  const items =
    filter === "all" ? solutions : solutions.filter((s) => s.pillar === filter);

  return (
    <div dir={dir} className="w-full bg-background py-14 text-foreground sm:py-20">
      <div className="mx-auto max-w-6xl space-y-12 px-6">
        <header className="max-w-3xl space-y-3">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "كتالوج الحلول والأنظمة" : "SOLUTIONS & PRODUCTION BUILDS"}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {locale === "ar"
              ? "مواقع، تطبيقات موبايل، أنظمة إدارة، وبوتات AI مبنية للعمل الحقيقي."
              : "Websites, mobile apps, business systems, and AI engineering built for production."}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {locale === "ar"
              ? "اختر المسار الذي يهمك أو افتح أي حل لاستعراض التفاصيل المعمارية الكاملة والنتائج العملية."
              : "Filter by engineering track or open any blueprint to inspect architecture details, deliverables, and KPIs."}
          </p>
        </header>

        {/* Pillar Filter Pills */}
        <div className="flex flex-wrap gap-2 border-y border-border py-4">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={cn(
              "cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm",
              filter === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {locale === "ar" ? "جميع المسارات" : "All Tracks"}
          </button>
          {ENGINEERING_PILLARS.map((pillar) => (
            <button
              key={pillar.id}
              type="button"
              onClick={() => setFilter(pillar.id)}
              className={cn(
                "cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm",
                filter === pillar.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="me-1.5 font-mono opacity-70">{pillar.number}</span>
              {pickText(pillar.title, locale)}
            </button>
          ))}
        </div>

        {/* Cards Grid */}
        {items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {locale === "ar"
              ? "لا توجد حلول منشورة في هذا المسار حالياً."
              : "No published solutions in this track yet."}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {items.map((item) => {
              const title = locale === "ar" ? item.titleAr : item.titleEn;
              const badge = locale === "ar" ? item.badgeAr : item.badgeEn;
              const summary = locale === "ar" ? item.summaryAr : item.summaryEn;
              const architecture = locale === "ar" ? item.architectureAr : item.architectureEn;
              const outcomes = locale === "ar" ? item.outcomesAr : item.outcomesEn;
              const detailHref = localeHref(`/solutions/${item.slug}`, locale);

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-foreground/30"
                >
                  <div>
                    {item.coverImageUrl && (
                      <div className="border-b border-border bg-surface-subtle">
                        <button
                          type="button"
                          onClick={() => setLightbox({ src: item.coverImageUrl!, alt: title })}
                          className="group relative block aspect-[1200/630] w-full cursor-zoom-in overflow-hidden"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.coverImageUrl}
                            alt={title}
                            width={1200}
                            height={630}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                          <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                            <Maximize2 className="size-3" />
                            <span>{locale === "ar" ? "معاينة" : "Preview"}</span>
                          </span>
                        </button>
                        {item.galleryUrls.length > 0 && (
                          <div className="flex gap-2 overflow-x-auto border-t border-border bg-card px-4 py-2.5">
                            {item.galleryUrls.map((url, idx) => (
                              <button
                                key={`${item.id}-gal-${idx}`}
                                type="button"
                                onClick={() =>
                                  setLightbox({ src: url, alt: `${title} — ${idx + 1}` })
                                }
                                className="h-12 w-20 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border transition-colors hover:border-primary"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={url}
                                  alt={`${title} screenshot ${idx + 1}`}
                                  width={160}
                                  height={96}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-4 p-6 pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-primary">
                          {badge}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground uppercase" dir="ltr">
                          {item.pillar}
                        </span>
                      </div>

                      <h2 className="text-xl font-semibold leading-snug text-foreground">
                        <Link href={detailHref} className="transition-colors hover:text-primary">
                          {title}
                        </Link>
                      </h2>

                      <p className="text-sm leading-relaxed text-muted-foreground">{summary}</p>

                      <div className="rounded-xl border border-border bg-surface-subtle p-3.5">
                        <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {locale === "ar" ? "المعمارية التقنية" : "ARCHITECTURE"}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-foreground">{architecture}</p>
                      </div>

                      {outcomes.length > 0 && (
                        <ul className="space-y-1.5">
                          {outcomes.map((o) => (
                            <li key={o} className="flex items-start gap-2 text-xs text-foreground">
                              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                              <span>{o}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 space-y-4 border-t border-border p-6 pt-4">
                    {item.metrics.length > 0 && (
                      <div className="grid grid-cols-2 gap-3">
                        {item.metrics.map((m) => (
                          <div
                            key={`${item.id}-${m.value}-${m.labelEn}`}
                            className="rounded-lg border border-border bg-background px-3 py-2"
                          >
                            <p className="text-[11px] text-muted-foreground">
                              {locale === "ar" ? m.labelAr : m.labelEn}
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-semibold text-foreground" dir="ltr">
                              {m.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5" dir="ltr">
                        {item.stack.map((tech) => (
                          <span
                            key={tech}
                            className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        {item.previewUrl && (
                          <a
                            href={item.previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                          >
                            <span>{locale === "ar" ? "معاينة" : "Demo"}</span>
                            <ExternalLink className="size-3" />
                          </a>
                        )}
                        <Link
                          href={detailHref}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                        >
                          <span>{locale === "ar" ? "التفاصيل" : "Details"}</span>
                          <ArrowUpRight className="size-3.5" />
                        </Link>
                        <Link
                          href={localeHref(`/start?track=${item.pillar}`, locale)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          <span>{locale === "ar" ? "اطلب مشابهاً" : "Request Build"}</span>
                          <ArrowRight className="size-3.5 rtl:rotate-180" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="border-t border-border pt-12">
          <WebPreviewShowcase />
        </div>
      </div>

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
