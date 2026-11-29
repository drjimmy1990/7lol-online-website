"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SyntraHero } from "@/components/ui/syntra-hero";
import { EditorialServiceList } from "@/components/ui/editorial-service-list";
import { InkOrbitFeatures } from "@/components/ui/ink-orbit-features";
import { WebPreviewShowcase } from "@/components/ui/web-preview";
import { AgentToolTimelineShowcase } from "@/components/ui/agent-tool-timeline";
import { WhatsAppBotMockup } from "@/components/ui/whatsapp-mobile-mockup";
import { PhoneAppsCarousel } from "@/components/ui/phone-carousel";
import { GuidesListingSection } from "@/components/ui/blog-listing";
import { useLanguage } from "@/components/providers/app-providers";
import { TECH_STACK_ITEMS } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import type { CmsPost } from "@/lib/cms/types";

export function HomeView({ latestPosts }: { latestPosts: CmsPost[] }) {
  const { locale, dir } = useLanguage();

  return (
    <div dir={dir} className="w-full bg-background text-foreground">
      {/* 1. Syntra Hero (#46638) — 3D Isometric 5-Pillar Core */}
      <SyntraHero />

      {/* 2. Flat Architectural Engineering Stack Strip */}
      <section className="border-b border-border bg-surface-subtle py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <span className="font-mono text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            {locale === "ar" ? "التقنيات المعتمدة في الإنتاج" : "PRODUCTION ENGINEERING STACK"}
          </span>
          <div className="flex flex-wrap items-center gap-2" dir="ltr">
            {TECH_STACK_ITEMS.map((item) => (
              <span
                key={item}
                className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Editorial Service List (#37530) — 5 Engineering Pillars */}
      <EditorialServiceList />

      {/* 4. Ink Orbit Live Diagrams Bento (#36110) — Connected Architecture */}
      <InkOrbitFeatures />

      {/* 5. Live Interactive Product, Bot, AI & Mobile Proof Sandbox */}
      <section className="border-b border-border bg-background py-16 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-12 px-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
              {locale === "ar" ? "نماذج حية وتجارب تفاعلية" : "LIVE INTERACTIVE PROOF"}
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {locale === "ar"
                ? "جرّب الأنظمة، البوتات، والوكلاء الذكية بنفسك قبل ما تبدأ."
                : "Inspect real interfaces across web systems, AI agents, WhatsApp bots, and mobile apps."}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {locale === "ar"
                ? "بدون صور دعائية مكررة — استعرض واجهات التشغيل، تتبّع استدعاء الأدوات للذكاء الاصطناعي، وشاهد بوت واتساب وتطبيقات الجوال بشكل حي."
                : "No stock screenshots — test responsive system viewports, real AI tool-call traces, WhatsApp dialect ordering, and native mobile screens right here."}
            </p>
          </div>

          {/* Row A: Web Preview (#45553) + AI Agent Tool Timeline (#37517) */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
            <WebPreviewShowcase />
            <AgentToolTimelineShowcase />
          </div>

          {/* Row B: Mobile Apps Carousel (#20020) + WhatsApp Bot Mockup (#23322) */}
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <PhoneAppsCarousel />
            <div className="rounded-2xl border border-border bg-card p-6">
              <WhatsAppBotMockup />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Guides & Tutorials Strip (#46695) — Live from CMS */}
      <GuidesListingSection
        posts={latestPosts}
        limit={3}
        showControls={false}
        className="border-b border-border"
      />

      {/* 7. High-Contrast Flat Architectural CTA Banner (ZERO gradients) */}
      <section className="bg-surface-subtle py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-card p-8 sm:flex-row sm:items-center sm:p-12">
            <div className="max-w-xl space-y-2.5">
              <span className="inline-block rounded border border-border bg-muted px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary uppercase">
                {locale === "ar" ? "استشارة تقنية 15 دقيقة" : "15-MIN TECHNICAL DISCOVERY"}
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {locale === "ar"
                  ? "جاهز تبني موقعك، تطبيقك، سيستم شغلك أو بوت الذكاء الاصطناعي؟"
                  : "Ready to engineer your website, mobile app, custom system, or AI bot?"}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {locale === "ar"
                  ? "جاوب على 5 أسئلة سريعة لنحدّد لك المعمارية الأنسب ونبدأ بخطة واضحة وشفافة."
                  : "Answer 5 quick questions in our interactive scoper to get a clear architecture plan and direct WhatsApp kickoff."}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href={localeHref("/start", locale)}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <span>{locale === "ar" ? "ابدأ تحديد المشروع" : "Start Project Scoper"}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
              </Link>
              <Link
                href={localeHref("/solutions", locale)}
                className="inline-flex h-12 items-center rounded-lg border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                {locale === "ar" ? "استعرض الحلول" : "Browse Solutions"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
