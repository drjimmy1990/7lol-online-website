"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import {
  Bot,
  Building2,
  CheckCircle2,
  Scale,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Stethoscope,
  Truck,
  UtensilsCrossed,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/* ============================================================================
 * PORT OF 21ST.DEV #36482 (Grid Testimonials Marquee — Firecrawl Hairline Style)
 * Carbon Obsidian (#0D0E12) · Hairline Grid · Ember (#FF7A2F) Outcome Highlights
 * Dual opposite-direction 60fps tracks with per-row pause-on-hover & RTL-safe loops.
 * ============================================================================ */

interface ProofCardItem {
  id: string;
  initials: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  metricAr: string;
  metricEn: string;
  contentAr: string;
  contentEn: string;
  highlightsAr: string[];
  highlightsEn: string[];
  icon: "pos" | "bot" | "store" | "clinic" | "legal" | "app" | "fleet" | "b2b";
}

const ROW_1_ITEMS: ProofCardItem[] = [
  {
    id: "r1-pos",
    initials: "MK",
    nameAr: "مجموعة مطاعم كايرو جريل",
    nameEn: "Cairo Grill Hospitality",
    roleAr: "تشغيل 4 فروع · كاشير ومطبخ",
    roleEn: "4 Branches · POS & Kitchen OS",
    metricAr: "0% أخطاء · 0.35 ث",
    metricEn: "0% Errors · 0.35s",
    contentAr:
      "قبل النظام الجديد كان في أوردرات بتضيع بين الواتساب والمطبخ كل ويك إند. دلوقتي كل أوردر بيوصل لشاشة المطبخ أوتوماتيك مع تقارير أرباح يومية مفصولة تماماً عن صلاحيات الكاشير.",
    contentEn:
      "Orders used to slip between WhatsApp and kitchen printers every weekend. Now every ticket lands on our kitchen display automatically with daily owner P&L isolated from cashier roles.",
    highlightsAr: ["أوتوماتيك", "تقارير أرباح يومية", "صلاحيات الكاشير"],
    highlightsEn: ["kitchen display automatically", "daily owner P&L", "cashier roles"],
    icon: "pos",
  },
  {
    id: "r1-wa",
    initials: "NF",
    nameAr: "نور فاشون أونلاين",
    nameEn: "Nour Fashion Direct",
    roleAr: "متجر إلكتروني + بوت واتساب",
    roleEn: "D2C Storefront + WhatsApp AI",
    metricAr: "تحويل أسرع 3.2×",
    metricEn: "3.2× Faster Conversion",
    contentAr:
      "بوت الواتساب بالعامية المصرية غطّى 85% من رسايل المقاسات والتوصيل بعد منتصف الليل، وبقى بيأكد السعر الفعلي من قاعدة البيانات بدون أي أخطاء أو هلوسة.",
    contentEn:
      "Our Egyptian-dialect WhatsApp AI agent handles 85% of sizing and delivery messages after midnight and confirms exact live inventory prices straight from PostgreSQL with zero hallucination.",
    highlightsAr: ["بالعامية المصرية", "85%", "بدون أي أخطاء"],
    highlightsEn: ["Egyptian-dialect WhatsApp AI", "85%", "zero hallucination"],
    icon: "bot",
  },
  {
    id: "r1-clinic",
    initials: "AM",
    nameAr: "عيادات النخبة التخصصية",
    nameEn: "Al-Nokhba Medical Clinics",
    roleAr: "بوابة حجوزات وملفات مرضى",
    roleEn: "Patient Booking & EMR Portal",
    metricAr: "68% تغيّب أقل",
    metricEn: "-68% No-Shows",
    contentAr:
      "التذكير التلقائي قبل الكشف عبر واتساب وحجز المواعيد أونلاين خفّض نسبة التغيب بنسبة 68% ووفّر على الاستقبال ساعات يومياً من المكالمات المتكررة.",
    contentEn:
      "Automated WhatsApp visit reminders paired with direct online booking cut no-shows by 68% and saved our front desk hours of repetitive scheduling calls every single day.",
    highlightsAr: ["التذكير التلقائي", "68%", "ساعات يومياً"],
    highlightsEn: ["Automated WhatsApp", "68%", "repetitive scheduling calls"],
    icon: "clinic",
  },
  {
    id: "r1-store",
    initials: "EL",
    nameAr: "إلكترو مارت للتجارة",
    nameEn: "ElectroMart Commerce",
    roleAr: "متجر Next.js + بحث ذكي",
    roleEn: "Next.js Storefront + Smart Search",
    metricAr: "تحميل 0.8 ث · 99 SEO",
    metricEn: "0.8s LCP · 99 SEO",
    contentAr:
      "نقلنا متجرنا من قالب بطيء إلى منصة Next.js مخصصة: وقت التحميل نزل تحت الثانية على بيانات الموبايل، والبحث الدلالي رفع متوسط سلة الشراء بشكل فوري.",
    contentEn:
      "Migrating from a bloated theme to a custom Next.js storefront dropped mobile load times under a second, and semantic search lifted checkout conversion almost immediately.",
    highlightsAr: ["منصة Next.js مخصصة", "تحت الثانية", "سلة الشراء"],
    highlightsEn: ["custom Next.js storefront", "under a second", "checkout conversion"],
    icon: "store",
  },
];

const ROW_2_ITEMS: ProofCardItem[] = [
  {
    id: "r2-legal",
    initials: "SL",
    nameAr: "مكتب الشريف للاستشارات القانونية",
    nameEn: "El-Sherif Legal Advisory",
    roleAr: "بوابة قضايا ومستندات محمية",
    roleEn: "Client Case & Document Portal",
    metricAr: "عزل صلاحيات 100%",
    metricEn: "100% RBAC Isolation",
    contentAr:
      "كل عميل بقى بيتابع تحديثات قضيته وجلساته ومستنداته من بوابة محمية بصلاحيات دقيقة بدون ما نبعث ملفات حساسة على مجموعات عشوائية.",
    contentEn:
      "Every client tracks case updates, hearing dates, and signed briefs inside an encrypted role-isolated portal instead of chasing sensitive PDFs across messy chat threads.",
    highlightsAr: ["بوابة محمية", "بصلاحيات دقيقة"],
    highlightsEn: ["encrypted role-isolated portal", "sensitive PDFs"],
    icon: "legal",
  },
  {
    id: "r2-app",
    initials: "TG",
    nameAr: "تجارة إكسبرس للتوزيع",
    nameEn: "Tegara Express Distribution",
    roleAr: "تطبيق موبايل iOS & Android",
    roleEn: "React Native Merchant App",
    metricAr: "iOS + Android حيّ",
    metricEn: "iOS + Android Live",
    contentAr:
      "أصبح مدير المبيعات يتابع الطلبات، المرتجعات، وإشعارات المندوبين لحظياً من الموبايل مع مزامنة كاملة مع لوحة الحسابات المركزية.",
    contentEn:
      "Sales directors now approve orders, track field reps, and receive real-time push alerts from one unified iOS & Android app synced straight to central accounting.",
    highlightsAr: ["لحظياً من الموبايل", "مزامنة كاملة"],
    highlightsEn: ["real-time push alerts", "unified iOS & Android app"],
    icon: "app",
  },
  {
    id: "r2-fleet",
    initials: "AR",
    nameAr: "أمان للنقليات والتبريد",
    nameEn: "Aman Cold-Chain Fleet",
    roleAr: "تتبع أسطول وصيانة دورية",
    roleEn: "Fleet Dispatch & Maintenance OS",
    metricAr: "استقرار 99.9% VPS",
    metricEn: "99.9% VPS Uptime",
    contentAr:
      "استلمنا الكود المصدري كامل على سيرفرنا الخاص بـ Docker ونسخ احتياطي يومي، وتنبيهات الصيانة والفواتير أصبحت تشتغل أوتوماتيك بدون اشتراكات شهرية مبالغ فيها.",
    contentEn:
      "We own 100% of the codebase on our own Docker VPS with automated daily backups—maintenance alerts and driver dispatch run smoothly with zero recurring SaaS lock-in.",
    highlightsAr: ["الكود المصدري كامل", "Docker", "بدون اشتراكات شهرية"],
    highlightsEn: ["100% of the codebase", "Docker VPS", "zero recurring SaaS lock-in"],
    icon: "fleet",
  },
  {
    id: "r2-b2b",
    initials: "MD",
    nameAr: "معمار ديجيتال للعقارات",
    nameEn: "Meamar Digital Estates",
    roleAr: "CRM عقاري + تأهيل عملاء AI",
    roleEn: "Real Estate CRM + AI Qualification",
    metricAr: "رد أقل من 15 ثانية",
    metricEn: "< 15s AI Response",
    contentAr:
      "نظام تأهيل العملاء بالذكاء الاصطناعي بيرد على استفسارات الوحدات خلال ثواني ويسجّل الميزانية والمنطقة مباشرة في الـ CRM لفريق المبيعات.",
    contentEn:
      "AI lead qualification answers unit inquiries in under 15 seconds, capturing budget and preferred district straight into our sales CRM ready for closing calls.",
    highlightsAr: ["خلال ثواني", "مباشرة في الـ CRM"],
    highlightsEn: ["under 15 seconds", "straight into our sales CRM"],
    icon: "b2b",
  },
];

const SECTOR_ICONS = {
  pos: UtensilsCrossed,
  bot: Bot,
  store: ShoppingBag,
  clinic: Stethoscope,
  legal: Scale,
  app: Smartphone,
  fleet: Truck,
  b2b: Building2,
};

function HighlightedQuote({
  text,
  highlights,
}: {
  text: string;
  highlights: string[];
}) {
  if (!highlights.length) return <>{text}</>;
  const escaped = highlights.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const matched = highlights.some((h) => h.toLowerCase() === part.toLowerCase());
        return matched ? (
          <span key={idx} className="font-semibold text-[#FF7A2F]">
            {part}
          </span>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        );
      })}
    </>
  );
}

function ProofCard({
  item,
  isAr,
  dir,
}: {
  item: ProofCardItem;
  isAr: boolean;
  dir: "rtl" | "ltr";
}) {
  const Icon = SECTOR_ICONS[item.icon];

  return (
    <figure
      dir={dir}
      className="flex min-h-[212px] w-[310px] shrink-0 flex-col justify-between border-r border-white/10 bg-[#12141B] p-6 transition-colors duration-200 select-none hover:bg-[#171A23] sm:w-[375px] md:w-[415px]"
    >
      <div>
        <figcaption className="mb-3.5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-[#1A1D27] text-[#FF7A2F]">
              <Icon className="size-4.5" />
              <span className="sr-only">{item.initials}</span>
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[14px] font-bold tracking-tight text-white">
                {isAr ? item.nameAr : item.nameEn}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-zinc-400">
                {isAr ? item.roleAr : item.roleEn}
              </p>
            </div>
          </div>

          <span
            dir={dir}
            className="shrink-0 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#34D399]"
          >
            {isAr ? item.metricAr : item.metricEn}
          </span>
        </figcaption>

        <blockquote className="m-0 text-[13.5px] leading-[1.68] text-zinc-300">
          &ldquo;
          <HighlightedQuote
            text={isAr ? item.contentAr : item.contentEn}
            highlights={isAr ? item.highlightsAr : item.highlightsEn}
          />
          &rdquo;
        </blockquote>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3 text-[11px] font-mono text-zinc-500">
        <span className="inline-flex items-center gap-1.5 text-zinc-400">
          <CheckCircle2 className="size-3.5 text-[#10B981]" />
          {isAr ? "منظومة إنتاج فعلي" : "Verified Production Deployment"}
        </span>
        <span dir="ltr">7lol.online</span>
      </div>
    </figure>
  );
}

const MARQUEE_STYLES = `
@keyframes atelier-marquee-left {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}

@keyframes atelier-marquee-right {
  0% { transform: translate3d(-50%, 0, 0); }
  100% { transform: translate3d(0, 0, 0); }
}

.atelier-marquee-track {
  display: flex;
  width: max-content;
  will-change: transform;
  backface-visibility: hidden;
}

.atelier-move-left {
  animation: atelier-marquee-left 68s linear infinite;
}

.atelier-move-right {
  animation: atelier-marquee-right 74s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .atelier-move-left,
  .atelier-move-right {
    animation: none !important;
  }
}
`;

export function AtelierTestimonialsMarquee() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const reduce = useReducedMotion() ?? false;
  const sectionRef = React.useRef<HTMLElement>(null);

  const [row1Paused, setRow1Paused] = React.useState(false);
  const [row2Paused, setRow2Paused] = React.useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Subtle scroll-linked parallax shift so rows breathe gently with wheel scroll
  const row1Shift = useTransform(scrollYProgress, [0, 1], [24, -24]);
  const row2Shift = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  const row1Loop = React.useMemo(() => [...ROW_1_ITEMS, ...ROW_1_ITEMS], []);
  const row2Loop = React.useMemo(() => [...ROW_2_ITEMS, ...ROW_2_ITEMS], []);

  return (
    <section
      id="atelier-proof"
      ref={sectionRef}
      dir={dir}
      className="relative border-y border-white/10 bg-[#0D0E12] py-20 text-white sm:py-26"
      style={{ overflowX: "clip" }}
    >
      <style>{MARQUEE_STYLES}</style>

      {/* Subtle top ambient Ember glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-48 w-[640px] -translate-x-1/2 rounded-full blur-[110px]"
        style={{ background: "radial-gradient(circle, rgba(255,122,47,0.16) 0%, transparent 72%)" }}
      />

      <div className="relative z-10 mx-auto mb-12 max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-[#FF7A2F]">
              <Sparkles className="size-3.5" />
              {isAr ? "نتائج فعلية على أرض الواقع" : "VERIFIED PRODUCTION OUTCOMES"}
            </span>
            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {isAr ? (
                <>
                  أرقام ونتائج حقيقية <span className="text-[#FF7A2F]">من أنظمة تعمل كل يوم.</span>
                </>
              ) : (
                <>
                  Real operational impact <span className="text-[#FF7A2F]">across live deployments.</span>
                </>
              )}
            </h2>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
            {isAr
              ? "مرّر المؤشر فوق أي صف لإيقافه وقراءة تفاصيل الأثر التشغيلي في كل قطاع."
              : "Hover any hairline track to pause and inspect how bespoke engineering eliminates bottlenecks across industries."}
          </p>
        </div>
      </div>

      {/* Dual Hairline Grid Marquee */}
      <div
        dir="ltr"
        role="region"
        aria-label={isAr ? "نتائج وشهادات تشغيل الأنظمة" : "Production impact marquee"}
        className="relative w-full overflow-hidden"
      >
        {/* Edge Fade Masks */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-14 bg-gradient-to-r from-[#0D0E12] via-[#0D0E12]/80 to-transparent sm:w-28 md:w-40" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-14 bg-gradient-to-l from-[#0D0E12] via-[#0D0E12]/80 to-transparent sm:w-28 md:w-40" />

        <div className="flex w-full flex-col border-y border-white/10">
          {/* Row 1 */}
          <motion.div
            style={reduce ? undefined : { x: row1Shift }}
            className="flex w-full cursor-pointer overflow-hidden border-b border-white/10"
            onPointerEnter={() => setRow1Paused(true)}
            onPointerLeave={() => setRow1Paused(false)}
          >
            <div
              className="atelier-marquee-track atelier-move-left"
              style={{ animationPlayState: row1Paused ? "paused" : "running" }}
            >
              <div className="flex flex-nowrap">
                {row1Loop.map((item, idx) => (
                  <ProofCard key={`r1-a-${item.id}-${idx}`} item={item} isAr={isAr} dir={dir} />
                ))}
              </div>
              <div className="flex flex-nowrap" aria-hidden="true">
                {row1Loop.map((item, idx) => (
                  <ProofCard key={`r1-b-${item.id}-${idx}`} item={item} isAr={isAr} dir={dir} />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Row 2 */}
          <motion.div
            style={reduce ? undefined : { x: row2Shift }}
            className={cn("flex w-full cursor-pointer overflow-hidden")}
            onPointerEnter={() => setRow2Paused(true)}
            onPointerLeave={() => setRow2Paused(false)}
          >
            <div
              className="atelier-marquee-track atelier-move-right"
              style={{ animationPlayState: row2Paused ? "paused" : "running" }}
            >
              <div className="flex flex-nowrap">
                {row2Loop.map((item, idx) => (
                  <ProofCard key={`r2-a-${item.id}-${idx}`} item={item} isAr={isAr} dir={dir} />
                ))}
              </div>
              <div className="flex flex-nowrap" aria-hidden="true">
                {row2Loop.map((item, idx) => (
                  <ProofCard key={`r2-b-${item.id}-${idx}`} item={item} isAr={isAr} dir={dir} />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
