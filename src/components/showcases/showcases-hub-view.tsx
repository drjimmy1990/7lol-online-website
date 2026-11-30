"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  Grid,
  Layers,
  MousePointerClick,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

interface ShowcaseCardSpec {
  id: "architect" | "cinema" | "lab";
  href: string;
  number: string;
  vibeEn: string;
  vibeAr: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  inspiredBy: string[];
  scrollBeatsAr: string[];
  scrollBeatsEn: string[];
  accentTag: string;
  icon: React.ReactNode;
}

const SHOWCASES: ShowcaseCardSpec[] = [
  {
    id: "architect",
    href: "/showcases/architect",
    number: "01",
    vibeEn: "3D COMMAND FOLD + STACKING ARCHITECTURE",
    vibeAr: "هيرو غرفة القيادة 3D + طبقات وبطاقات متراكبة",
    titleAr: "المعماري الحركي (Kinetic Architect)",
    titleEn: "01 · Kinetic Architect",
    summaryAr:
      "هيرو بزاوية 3D يرتفع ويستقيم بالسكرول إلى لوحة قيادة تفاعلية حية (POS + WhatsApp AI + RAG)، مع 5 طبقات خدمات تتثبّت وتنكمش بعمق، وبطاقات مشاريع 3D تتوزّع في منتصف الشاشة، ثم شبكة قياس والستار الختامي.",
    summaryEn:
      "3D tilted Command OS Hero that flattens and unfolds center-screen on scroll with interactive tabs, 5 depth-dimmed sticky pillars, 3D tilt-to-flat portfolio deck, telemetry bento, and curtain CTA.",
    inspiredBy: ["#27355 3D Fold Hero", "#46692 Sticky Stack", "#44928 3D Deck", "#47377 Caliper Bento", "#11714 Curtain"],
    scrollBeatsAr: [
      "Hero #1 جديد كلياً: لوحة قيادة 3D مائلة تستقيم بالسكرول وتفتح 3 تابات حية",
      "5 طبقات خدمات Sticky تتثبّت وتغمق أثناء التمرير (المفضل لديك)",
      "بطاقات مشاريع 3D كاملة ومضبوطة لمقاس اللابتوب (المفضل لديك)",
      "منحنى أداء يُرسم بالسكرول + عداد 98ms + الستار الختامي (المفضل لديك)",
    ],
    scrollBeatsEn: [
      "All-new Scroll Hero: 3D tilted workspace flattens center-screen with live tabs",
      "5 pinned capability cards scaling & dimming in layered depth",
      "3D portfolio deck rising defocused and snapping sharp center-screen",
      "Self-drawing telemetry curve, CLI, and GSAP curtain reveal closing",
    ],
    accentTag: "3D FOLD HERO + DECK",
    icon: <Grid className="size-5 text-primary" />,
  },
  {
    id: "cinema",
    href: "/showcases/cinema",
    number: "02",
    vibeEn: "SLAT SHUTTER REVEAL + EDITORIAL MOTION",
    vibeAr: "هيرو ستائر ميكانيكية بالسكرول + بيان وخط زمني",
    titleAr: "السينما التحريرية (Editorial Cinema)",
    titleEn: "02 · Editorial Cinema",
    summaryAr:
      "هيرو بستائر عمودية داكنة تنشق بالسكرول من المنتصف صعوداً وهبوطاً لتكشف عالم الأنظمة بالخلف وتبدّل العنوان الرئيسي سطراً بسطر، ثم البيان النصي والمسار الأفقي والخط الزمني ذاتي الرسم.",
    summaryEn:
      "8 vertical architectural slats parting outward on scroll like precision cinema shutters to reveal the bright live core + swapping headline, followed by word manifesto, horizontal rail, timeline, and curtain.",
    inspiredBy: ["#46728 Slat Shutter Hero", "#46718 Text Reveal", "#26062 Horizontal Reel", "#35029 Timeline", "#11714 Curtain"],
    scrollBeatsAr: [
      "Hero #1 جديد كلياً: 8 ستائر عمودية تنفصل من المنتصف للخارج مع السكرول",
      "بيان نصي تتكشف كلماته تدريجياً بالسكرول (المفضل لديك)",
      "قسم أفقي عريض يتحرك بالعرض وأنت تسكرول للأسفل",
      "خط زمني ذاتي الرسم يضيء كل مرحلة أثناء السكرول (المفضل لديك)",
    ],
    scrollBeatsEn: [
      "All-new Scroll Hero: 8 optical slats part upward & downward from center on scroll",
      "Sticky manifesto unblurring & lighting key terms word-by-word on scroll",
      "Vertical scroll drives full-width horizontal engineering track",
      "Self-drawing timeline spine & clip-path curtain footer",
    ],
    accentTag: "SLAT SHUTTER HERO",
    icon: <Sparkles className="size-5 text-primary" />,
  },
  {
    id: "lab",
    href: "/showcases/lab",
    number: "03",
    vibeEn: "BENTO ZOOM APERTURE + INTERACTIVE STACK",
    vibeAr: "هيرو زووم البينتو + مكدس 3D وبوابة عكس الألوان",
    titleAr: "مختبر الأنظمة الحي (Interactive Systems Lab)",
    titleEn: "03 · Interactive Systems Lab",
    summaryAr:
      "هيرو يذوب فيه العنوان المركزي مع السكرول بينما تتقارب وتكبر 5 وحدات أنظمة حية لتملأ الشاشة بالكامل، يليه عرض Split-Screen الحي، ثم مكدس الـ 7 طبقات الـ 3D وبوابة الدائرة العاكسة للألوان.",
    summaryEn:
      "Centered headline dissolves away on scroll as 5 surrounding system modules zoom cleanly to fill the viewport, leading into pinned split-screen demos, 7-layer isometric stack, and inversion circle portal.",
    inspiredBy: ["#1849 Bento Zoom Hero", "#26064 Sticky Split UI", "#47836 Isometric Stack", "#25479 Inversion Portal", "#11714 Curtain"],
    scrollBeatsAr: [
      "Hero #1 جديد كلياً: زووم بينتو يفتح من حول العنوان ليملأ الشاشة",
      "Split-Screen مثبّت ينتقل بالسكرول بين 4 واجهات حية شغالة فعلياً",
      "مكدس 7 طبقات معمارية بزاوية 3D يميل مع الماوس (المفضل لديك)",
      "بوابة دائرية بالسكرول توسّع وتعكس ألوان الشاشة (المفضل لديك)",
    ],
    scrollBeatsEn: [
      "All-new Scroll Hero: headline clears as 5 surrounding modules zoom to full frame",
      "Pinned split stage wiping cleanly across 4 real working product demos",
      "7-layer 3D isometric stack with pointer tilt & keyboard navigation",
      "Expanding clip-path color-inversion circle aperture into final CTA",
    ],
    accentTag: "BENTO ZOOM HERO",
    icon: <Cpu className="size-5 text-primary" />,
  },
];

export function ShowcasesHubView() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";

  return (
    <div dir={dir} className="min-h-screen w-full bg-background text-foreground">
      {/* Studio Concept Header + Direct Master Mix Banner */}
      <section className="border-b border-border bg-surface-subtle py-14 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-10 px-6">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 font-mono text-xs font-semibold text-primary">
              <Layers className="size-3.5" />
              {isAr ? "مختبر التصميم المحدّث — 7lol.online" : "7LOL.ONLINE · UPDATED $100K SCROLL SHOWCASES"}
            </span>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              {isAr
                ? "الهوية الجديدة عالية التباين والتركيبة النهائية المختارة بذوقك جاهزة."
                : "High-Contrast Visual Identity + Your Finalized Dream Composition."}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {isAr
                ? "أعدنا تصميم الهيرو #1 بالكامل بخطوط Cairo الهندسية العريضة وتباين لوني أقوى، وجمعنا اختياراتك الدقيقة (المعماري 1 و 2 و 3 + رحلة بناء المشروع في السينمائي #4 + بوابة التفاعلي #4) مباشرة في صفحة واحدة متصلة مع الفوتر الرئيسي."
                : "Featuring a redesigned high-contrast HeroCommandFold V2 with heavyweight Cairo + Jakarta typography, deeper Electric Cobalt accents, Architect #2 & #3, the 6-stage Build Lifecycle Timeline (Cinema #4), and the actionable Lab #4 Inversion Portal leading cleanly into SiteFooter."}
            </p>
          </div>

          {/* Highlighted Flagship Master Mix Card (Saved Intact) + Brand-New Atelier Edition */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Brand-New Atelier Edition Card */}
            <div className="flex flex-col justify-between rounded-3xl border-2 border-[#FF7A2F]/40 bg-[#0D0E12] p-6 text-white shadow-sm sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FF7A2F] px-3 py-1 font-mono text-[11px] font-bold text-white">
                    ✦ BRAND NEW · 21ST.DEV EDITION
                  </span>
                  <span className="font-mono text-xs text-white/60" dir="ltr">
                    /showcases/atelier
                  </span>
                </div>
                <h2 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {isAr
                    ? "تجربة جديدة كلياً بكنوز 21st.dev — نواة 3D وهوية Warm Paper + Ember"
                    : "All-New 21st.dev Architecture — Exploded 3D Core & Carbon Ember Palette"}
                </h2>
                <p className="text-sm leading-relaxed text-white/75">
                  {isAr
                    ? "تغيير جذري للشكل والألوان بالكامل: خلفية ورق دافئ (#F8F7F3) مع كربون عميق (#0D0E12) ولمسات برتقالي Ember (#FF7A2F)، نواة ثلاثية الأبعاد تتفتح بالماوس إلى 5 طبقات، بينتو أنيميشن، محاكي طلبات واتساب مباشر، ومعرض مشاريع بساعة 3D."
                    : "Total aesthetic overhaul combining Syntra exploding 3D ceramic core, Obsidian animated bento specs, live WhatsApp pipeline runner, machined 3D hardware clock portfolio, and growing scroll timeline."}
                </p>
              </div>

              <div className="mt-6 pt-2">
                <Link
                  href={localeHref("/showcases/atelier", locale)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FF7A2F] px-6 text-sm font-extrabold text-white transition-transform hover:scale-[1.02] sm:w-auto"
                >
                  <Sparkles className="size-4" />
                  <span>{isAr ? "افتح التصميم الجديد كلياً" : "Launch New Atelier Edition"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>

            {/* Preserved Flagship Master Mix Card */}
            <div className="flex flex-col justify-between rounded-3xl border-2 border-primary bg-card p-6 shadow-sm sm:p-8">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary px-3 py-1 font-mono text-[11px] font-bold text-primary-foreground">
                    ★ SAVED MASTER · PRESERVED
                  </span>
                  <span className="font-mono text-xs text-muted-foreground" dir="ltr">
                    /showcases/master
                  </span>
                </div>
                <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {isAr
                    ? "نسخة الماستر المحفوظة: المعماري (1 + 2 + 3) + السينمائي 4 + التفاعلي 4"
                    : "Saved Master Mix: Architect (1 + 2 + 3) + Cinema #4 + Lab #4 Portal"}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isAr
                    ? "تم الاحتفاظ بهذه النسخة كما هي تماماً بدون أي تغيير ليمكنك العودة لها أو المقارنة بينها وبين التصميم الجديد في أي وقت."
                    : "Preserved completely intact for side-by-side comparison or quick activation whenever you choose."}
                </p>
              </div>

              <div className="mt-6 pt-2">
                <Link
                  href={localeHref("/showcases/master", locale)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
                >
                  <Layers className="size-4" />
                  <span>{isAr ? "افتح الماستر المحفوظة" : "Open Saved Master"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Showcase Cards (Updated with the 3 Scroll-Driven Heroes) */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 lg:grid-cols-3">
          {SHOWCASES.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-3xl border border-border bg-card p-7 transition-colors hover:border-primary/50"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-10 place-items-center rounded-xl border border-border bg-surface-subtle">
                      {item.icon}
                    </div>
                    <span className="font-mono text-xs font-bold text-primary">
                      CONCEPT {item.number}
                    </span>
                  </div>
                  <span
                    dir="ltr"
                    className="rounded-md border border-border bg-surface-subtle px-2.5 py-1 font-mono text-[10px] font-semibold text-muted-foreground"
                  >
                    {item.accentTag}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {isAr ? item.vibeAr : item.vibeEn}
                  </p>
                  <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                    {isAr ? item.titleAr : item.titleEn}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {isAr ? item.summaryAr : item.summaryEn}
                  </p>
                </div>

                <div className="space-y-2 rounded-2xl border border-border bg-surface-subtle p-4">
                  <div className="font-mono text-[10px] font-semibold tracking-wider text-primary uppercase">
                    {isAr ? "تأثيرات السكرول داخل العرض" : "INCLUDED SCROLL CHOREOGRAPHY"}
                  </div>
                  <ul className="space-y-1.5">
                    {(isAr ? item.scrollBeatsAr : item.scrollBeatsEn).map((beat) => (
                      <li key={beat} className="flex items-start gap-2 text-xs text-foreground">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{beat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-1.5" dir="ltr">
                  {item.inspiredBy.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 border-t border-border pt-5">
                <Link
                  href={localeHref(item.href, locale)}
                  className={cn(
                    "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors",
                    item.id === "architect"
                      ? "bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
                      : "bg-primary text-primary-foreground hover:bg-primary/90",
                  )}
                >
                  <MousePointerClick className="size-4" />
                  <span>{isAr ? "تشغيل العرض بالهيرو الجديد" : "Launch With New Scroll Hero"}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
