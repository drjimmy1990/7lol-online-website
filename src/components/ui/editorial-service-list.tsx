"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { ENGINEERING_PILLARS } from "@/data/site-content";
import { pickText } from "@/lib/i18n/types";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #37530 (Editorial Service List by ibrandify)
 * Flat architectural hairline accordion with full RTL/LTR logical spacing.
 */
export function EditorialServiceList() {
  const { locale, dir } = useLanguage();
  const [expanded, setExpanded] = React.useState<number>(2); // Default open: Custom Business Systems (Core)
  const id = React.useId();

  const header =
    locale === "ar"
      ? {
          kicker: "المسارات الهندسية الخمسة",
          title: "كل ما يحتاجه عملك\nتحت سقف هندسي واحد.",
          subtitle:
            "سواء كنت تحتاج موقعاً احترافياً، تطبيق موبايل، سيستم إدارة، بوت ذكي، أو حلاً تقنياً عميقاً في الذكاء الاصطناعي — نبنـيه لك بالكامل.",
          footerLeft: "كود نظيف · معمارية قابلة للتوسع · ملكية كاملة",
          footerRight: "تحليل → هندسة → إطلاق ودعم",
          exploreCta: "عرض نماذج المسار",
          scopeCta: "اطلب هذا المسار",
        }
      : {
          kicker: "Five Core Engineering Pillars",
          title: "Everything your business\nneeds to build & scale.",
          subtitle:
            "From company websites and mobile apps to custom business systems, AI bots, and deep technical R&D — engineered under one roof.",
          footerLeft: "Clean Code · Scalable Architecture · Full Ownership",
          footerRight: "Discovery → Engineering → Production",
          exploreCta: "View Solutions",
          scopeCta: "Scope This Track",
        };

  return (
    <section dir={dir} className="w-full border-b border-border bg-background py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="rounded-2xl border border-border bg-card p-6 text-card-foreground sm:p-10">
          <header className="mb-10 flex flex-col justify-between gap-6 pb-2 sm:flex-row sm:items-start">
            <div>
              <span className="mb-2 block font-mono text-xs font-semibold tracking-widest text-primary uppercase">
                {header.kicker}
              </span>
              <h2 className="whitespace-pre-line text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                {header.title}
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground sm:pt-6">
              {header.subtitle}
            </p>
          </header>

          <div className="flex flex-col">
            {ENGINEERING_PILLARS.map((pillar, i) => {
              const open = expanded === i;
              const deliverables = locale === "ar" ? pillar.deliverables.ar : pillar.deliverables.en;
              return (
                <div key={pillar.id} className="border-t border-border">
                  <button
                    type="button"
                    id={`${id}-btn-${i}`}
                    aria-expanded={open}
                    aria-controls={`${id}-panel-${i}`}
                    onClick={() => setExpanded(open ? -1 : i)}
                    className="group flex w-full cursor-pointer items-center py-6 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="w-12 shrink-0 font-mono text-xs font-semibold text-muted-foreground">
                      {pillar.number}
                    </span>

                    <span
                      className={cn(
                        "text-lg font-semibold tracking-tight text-foreground transition-transform duration-200 sm:text-2xl",
                        open
                          ? "text-primary ltr:translate-x-2 rtl:-translate-x-2"
                          : "ltr:group-hover:translate-x-2 rtl:group-hover:-translate-x-2",
                      )}
                    >
                      {pickText(pillar.title, locale)}
                    </span>

                    <span className="ms-auto me-6 hidden text-xs text-muted-foreground lg:inline-block">
                      {pickText(pillar.discipline, locale)}
                    </span>

                    <span
                      className={cn(
                        "ms-auto flex size-6 shrink-0 items-center justify-center text-muted-foreground transition-transform duration-200 group-hover:text-foreground lg:ms-0",
                        open ? "rotate-90 text-primary" : "rtl:rotate-180",
                      )}
                      aria-hidden="true"
                    >
                      <svg
                        className="size-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </span>
                  </button>

                  <div
                    id={`${id}-panel-${i}`}
                    role="region"
                    aria-labelledby={`${id}-btn-${i}`}
                    className={cn(
                      "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="ps-0 pb-7 pt-1 sm:ps-12">
                        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                          {pickText(pillar.description, locale)}
                        </p>

                        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                          {deliverables.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-foreground"
                            >
                              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap gap-1.5" dir="ltr">
                            {pillar.stack.map((tech) => (
                              <span
                                key={tech}
                                className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center gap-3">
                            <Link
                              href={localeHref(`/solutions?pillar=${pillar.id}`, locale)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 hover:text-primary"
                            >
                              <span>{header.exploreCta}</span>
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                            <Link
                              href={localeHref(`/start?track=${pillar.id}`, locale)}
                              className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                            >
                              <span>{header.scopeCta}</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <footer className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <span>{header.footerLeft}</span>
            <span className="font-mono font-medium text-foreground">{header.footerRight}</span>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default EditorialServiceList;
