"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Search } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { GuideDiagramCover } from "@/components/ui/guide-diagram-cover";
import { POST_CATEGORY_LABELS, type CmsPost } from "@/lib/cms/types";
import { formatCmsDate } from "@/lib/cms/format";
import { localeHref } from "@/lib/seo/config";
import { useClientQueryParam } from "@/lib/use-query-param";
import { cn } from "@/lib/utils";

export function GuidesListingSection({
  posts,
  limit,
  showControls = true,
  headingAs = "h2",
  className,
}: {
  posts: CmsPost[];
  limit?: number;
  showControls?: boolean;
  headingAs?: "h1" | "h2";
  className?: string;
}) {
  const { locale, dir } = useLanguage();
  const rawUrlQuery = useClientQueryParam("q");
  const urlQuery = showControls ? rawUrlQuery : "";

  const [activeCategory, setActiveCategory] = React.useState<string>("all");
  const [queryOverride, setQueryOverride] = React.useState<{
    fromUrl: string;
    value: string;
  } | null>(null);

  const query =
    queryOverride && queryOverride.fromUrl === urlQuery ? queryOverride.value : urlQuery;

  const setQuery = (value: string) => {
    setQueryOverride({ fromUrl: urlQuery, value });
  };

  const categories: { id: string; label: string }[] =
    locale === "ar"
      ? [
          { id: "all", label: "الكل" },
          { id: "ai-bots", label: "الذكاء والبوتات" },
          { id: "systems", label: "أنظمة الأعمال" },
          { id: "web-mobile", label: "الويب والموبايل" },
          { id: "deep-tech", label: "تقنية عميقة" },
        ]
      : [
          { id: "all", label: "All" },
          { id: "ai-bots", label: "AI & Bots" },
          { id: "systems", label: "Business Systems" },
          { id: "web-mobile", label: "Web & Mobile" },
          { id: "deep-tech", label: "Deep Tech" },
        ];

  const normalized = query.trim().toLowerCase();
  const filtered: CmsPost[] = posts.filter((post) => {
    const matchesCat = activeCategory === "all" || post.category === activeCategory;
    if (!matchesCat) return false;
    if (!normalized) return true;
    const catLabels = POST_CATEGORY_LABELS[post.category];
    const hay = `${post.titleAr} ${post.titleEn} ${post.descriptionAr} ${post.descriptionEn} ${catLabels.ar} ${catLabels.en}`.toLowerCase();
    return hay.includes(normalized);
  });

  const visible = limit ? filtered.slice(0, limit) : filtered;
  const HeadingTag = headingAs;

  return (
    <section dir={dir} className={cn("w-full bg-background py-16 sm:py-24", className)}>
      <div className="mx-auto max-w-6xl space-y-10 px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
              {locale === "ar" ? "مركز الشروحات والهندسة" : "GUIDES & ENGINEERING EXPLAINERS"}
            </p>
            <HeadingTag className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {locale === "ar"
                ? "شروحات عملية لبناء الأنظمة والبوتات والتقنيات الحديثة."
                : "Practical blueprints on systems, AI bots, and real engineering."}
            </HeadingTag>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {locale === "ar"
                ? "مقالات واضحة لأصحاب الأعمال وتعمّقات هندسية حقيقية بدون حشو — نشارك فيها كيف نبني الأنظمة التي تعمل فعلاً."
                : "Clear playbooks for business owners and real architecture deep dives — sharing exactly how we build production software."}
            </p>
          </div>

          {limit && (
            <Link
              href={localeHref("/guides", locale)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <span>{locale === "ar" ? "تصفح جميع الشروحات" : "View All Guides"}</span>
              <ArrowUpRight className="size-4" />
            </Link>
          )}
        </div>

        {showControls && (
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Guide categories"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted p-1"
            >
              {categories.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                      selected
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={locale === "ar" ? "ابحث في الشروحات..." : "Search guides..."}
                className="h-9 w-full rounded-lg border border-border bg-card ps-9 pe-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary"
              />
            </div>
          </div>
        )}

        {visible.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {locale === "ar" ? "لا توجد شروحات مطابقة لبحثك." : "No guides match your search."}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((post) => {
              const title = locale === "ar" ? post.titleAr : post.titleEn;
              const description = locale === "ar" ? post.descriptionAr : post.descriptionEn;
              const readTime = locale === "ar" ? post.readTimeAr : post.readTimeEn;
              const catLabel = POST_CATEGORY_LABELS[post.category][locale];
              const guideUrl = localeHref(`/guides/${post.slug}`, locale);

              return (
                <article
                  key={post.slug}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/30"
                >
                  <Link href={guideUrl} className="block overflow-hidden">
                    {post.coverImageUrl ? (
                      <div className="aspect-[1200/630] w-full overflow-hidden border-b border-border bg-surface-subtle">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.coverImageUrl}
                          alt={title}
                          width={1200}
                          height={630}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>
                    ) : (
                      <GuideDiagramCover kind={post.diagramKind} />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {formatCmsDate(post.publishedAt, locale)}
                      </span>
                      <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        {catLabel}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
                      <Link href={guideUrl} className="transition-colors hover:text-primary">
                        {title}
                      </Link>
                    </h3>

                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>

                    <div className="mt-auto flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="text-muted-foreground">{readTime}</span>
                      <Link
                        href={guideUrl}
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"
                        aria-label={title}
                      >
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default GuidesListingSection;
