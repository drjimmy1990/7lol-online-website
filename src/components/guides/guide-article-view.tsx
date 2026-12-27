"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Maximize2, PlayCircle } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { GuideDiagramCover } from "@/components/ui/guide-diagram-cover";
import { displayCoverUrl } from "@/lib/cms/cover";
import { ImageLightbox, MarkdownRenderer } from "@/components/guides/markdown-renderer";
import { productCardHTML, productStripHTML } from "@/components/products/product-html";
import { earlyCard, productForTopic } from "@/data/products";
import { splitBefore, splitBody } from "@/lib/cms/split-body";
import {
  POST_CATEGORY_LABELS,
  POST_TRACK_LABELS,
  type CmsPost,
} from "@/lib/cms/types";
import { formatCmsDate } from "@/lib/cms/format";
import { localeHref } from "@/lib/seo/config";

const VIDEO_ID = /^[\w-]{6,20}$/;

function resolveVideoEmbed(rawUrl: string): {
  kind: "iframe" | "video";
  src: string;
  vertical: boolean;
} | null {
  const url = rawUrl.trim();
  if (!url) return null;

  // Only a file on this site or an http(s) address ever reaches a src.
  const sitePath = /^\/(?![/\\])/.test(url);
  if (!sitePath && !/^https?:\/\//i.test(url)) return null;
  if (sitePath || /\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: "video", src: url, vertical: false };
  }

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        if (id && VIDEO_ID.test(id)) return { kind: "iframe", src: `https://www.youtube.com/embed/${id}`, vertical: true };
      }
      const v = parsed.searchParams.get("v");
      if (v && VIDEO_ID.test(v)) return { kind: "iframe", src: `https://www.youtube.com/embed/${v}`, vertical: false };
      if (parsed.pathname.startsWith("/embed/") && VIDEO_ID.test(parsed.pathname.split("/")[2] ?? "")) {
        return { kind: "iframe", src: `https://www.youtube.com${parsed.pathname}${parsed.search}`, vertical: false };
      }
    }

    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\//, "");
      if (VIDEO_ID.test(id)) return { kind: "iframe", src: `https://www.youtube.com/embed/${id}`, vertical: false };
    }

    if (host === "vimeo.com") {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      if (/^\d+$/.test(id)) {
        return { kind: "iframe", src: `https://player.vimeo.com/video/${id}`, vertical: false };
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function GuideArticleView({
  article,
  related,
}: {
  article: CmsPost;
  related: CmsPost[];
}) {
  const { locale, dir } = useLanguage();
  const [coverLightboxOpen, setCoverLightboxOpen] = React.useState(false);

  const title = locale === "ar" ? article.titleAr : article.titleEn;
  const description = locale === "ar" ? article.descriptionAr : article.descriptionEn;
  const body = locale === "ar" ? article.bodyAr : article.bodyEn;
  const readTime = locale === "ar" ? article.readTimeAr : article.readTimeEn;
  const author = locale === "ar" ? article.authorAr : article.authorEn;
  const takeaways = locale === "ar" ? article.keyTakeawaysAr : article.keyTakeawaysEn;
  const catLabel = POST_CATEGORY_LABELS[article.category][locale];
  const trackLabel = POST_TRACK_LABELS[article.track][locale];
  const videoEmbed = article.videoUrl ? resolveVideoEmbed(article.videoUrl) : null;
  // a product's card sits between the two halves of a long topic (the guide's, or the office's on the topics
  // that explain its film's projects); both products close every topic
  const [bodyStart, bodyRest] = splitBody(body);
  const middle = productForTopic(article.slug);
  const early = earlyCard(article.slug);
  const [bodyTop, bodyNext] = early ? splitBefore(bodyStart, early.before) : ["", bodyStart];

  return (
    <section dir={dir} className="w-full bg-background py-12 text-foreground sm:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <nav aria-label="مسار الصفحة" className="mb-8 flex items-center gap-2 text-xs text-muted-foreground">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- "/" has its own root layout: a full page load, not a client navigation */}
          <a href="/" className="hover:text-foreground">
            {locale === "ar" ? "الرئيسية" : "Home"}
          </a>
          <span>/</span>
          <Link
            href={localeHref("/lab", locale)}
            className="inline-flex items-center gap-1.5 font-medium hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            <span>{locale === "ar" ? "الشروحات" : "All Guides"}</span>
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_19rem]">
          {/* Main Tutorial Content */}
          <article className="min-w-0 flex flex-col gap-7">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-border bg-muted px-3 py-0.5 text-xs font-medium text-primary">
                  {catLabel}
                </span>
                <span className="rounded-full border border-border bg-card px-3 py-0.5 text-xs text-muted-foreground">
                  {trackLabel}
                </span>
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                {title}
              </h1>

              <p className="text-base leading-relaxed text-muted-foreground">{description}</p>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <time dateTime={article.publishedAt}>
                  {formatCmsDate(article.publishedAt, locale)}
                </time>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" />
                  {readTime}
                </span>
              </div>
            </header>

            {/* Cover Image or Architectural Diagram Cover */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              {displayCoverUrl(article.coverImageUrl) ? (
                <button
                  type="button"
                  onClick={() => setCoverLightboxOpen(true)}
                  className="group relative block aspect-[1200/630] w-full cursor-zoom-in overflow-hidden bg-surface-subtle"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={displayCoverUrl(article.coverImageUrl) ?? undefined}
                    alt={title}
                    width={1200}
                    height={630}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2.5 py-1 text-xs font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="size-3.5" />
                    <span>{locale === "ar" ? "تكبير الصورة" : "Zoom"}</span>
                  </span>
                </button>
              ) : (
                <GuideDiagramCover kind={article.diagramKind} className="h-60 border-b-0" />
              )}
            </div>

            {/* Optional Companion Video / Reel Embed */}
            {videoEmbed && (
              <div className="overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5">
                <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold tracking-wider text-primary uppercase">
                  <PlayCircle className="size-4" />
                  <span>{locale === "ar" ? "فيديو الشرح العملي" : "COMPANION VIDEO EXPLAINER"}</span>
                </div>
                {videoEmbed.kind === "video" ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={videoEmbed.src}
                    className="mx-auto max-h-[540px] w-full rounded-xl border border-border bg-black"
                  />
                ) : (
                  <div
                    className={
                      videoEmbed.vertical
                        ? "mx-auto aspect-[9/16] max-w-xs overflow-hidden rounded-xl border border-border bg-black"
                        : "aspect-video w-full overflow-hidden rounded-xl border border-border bg-black"
                    }
                  >
                    <iframe
                      src={videoEmbed.src}
                      title={title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Key Takeaways Box */}
            {takeaways.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-3 font-mono text-xs font-semibold tracking-wider text-primary uppercase">
                  {locale === "ar" ? "أهم النقاط العملية" : "KEY ENGINEERING TAKEAWAYS"}
                </h2>
                <ul className="space-y-2">
                  {takeaways.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
                    >
                      <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Rich Bilingual Markdown Body */}
            {early && (
              <>
                {bodyTop && <MarkdownRenderer content={bodyTop} dir={dir} />}
                <div dir="rtl" dangerouslySetInnerHTML={{ __html: productCardHTML(early.key, "topic-top", early.lead) }} />
              </>
            )}
            <MarkdownRenderer content={bodyNext} dir={dir} />
            {bodyRest && (
              <>
                <div dir="rtl" dangerouslySetInnerHTML={{ __html: productCardHTML(middle.key, "topic", middle.topicLead) }} />
                <MarkdownRenderer content={bodyRest} dir={dir} />
              </>
            )}
            <div dir="rtl" dangerouslySetInnerHTML={{ __html: productStripHTML("topic-end") }} />
          </article>

          {/* Sticky Sidebar (#29471) */}
          <aside className="flex flex-col gap-7 lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <Image
                  src="/7lol-monogram.webp"
                  alt="7lol.online"
                  width={44}
                  height={44}
                  className="size-11 rounded-lg border border-border object-cover"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">{author}</span>
                  <span className="text-xs text-muted-foreground">
                    {locale === "ar" ? "هندسة الأنظمة والذكاء الاصطناعي" : "Systems & AI Engineering"}
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {locale === "ar"
                  ? "نبني المواقع، تطبيقات الموبايل، الأنظمة المخصصة، وبوتات الذكاء الاصطناعي — ونوثّق خبراتنا الهندسية بشفافية."
                  : "We architect websites, mobile apps, custom business systems, and production AI bots — documenting what actually works."}
              </p>
              <div className="flex gap-2">
                <a
                  href={"/work"}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  {locale === "ar" ? "شغلنا" : "Our work"}
                </a>
                <Link
                  href={localeHref("/about", locale)}
                  className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  {locale === "ar" ? "عن الاستوديو" : "About Studio"}
                </Link>
              </div>
            </div>

            {related.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="font-mono text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {locale === "ar" ? "شروحات ذات صلة" : "RELATED GUIDES"}
                </h3>
                <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                  {related.map((item) => (
                    <li key={item.slug} className="p-3.5">
                      <Link
                        href={localeHref(`/lab/${item.slug}`, locale)}
                        className="group flex flex-col gap-1"
                      >
                        <span className="text-xs font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                          {locale === "ar" ? item.titleAr : item.titleEn}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {locale === "ar" ? item.readTimeAr : item.readTimeEn}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground">
                {locale === "ar"
                  ? "تريدنا ننفذ هذه المعمارية لعملك؟"
                  : "Want us to build & deploy this for your business?"}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {locale === "ar"
                  ? "حدد متطلباتك في دقيقة وسنجهز لك خطة تنفيذ واضحة وعرضاً مبدئياً."
                  : "Answer 5 quick questions and get a clear technical roadmap directly from our team."}
              </p>
              <Link
                href={localeHref("/start", locale)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <span>{locale === "ar" ? "حدّد مشروعك الآن" : "Scope Your Project"}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {coverLightboxOpen && displayCoverUrl(article.coverImageUrl) && (
        <ImageLightbox
          src={displayCoverUrl(article.coverImageUrl) ?? ""}
          alt={title}
          onClose={() => setCoverLightboxOpen(false)}
        />
      )}
    </section>
  );
}

export default GuideArticleView;
