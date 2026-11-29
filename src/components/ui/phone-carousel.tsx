"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Bell, CheckCircle2, CreditCard, MapPin, TrendingUp } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

/**
 * Adapted from 21st.dev #20020 (Phone Mockups 1 by solaceui)
 * Flat architectural 3-iPhone carousel with Previous / Next / Pause controls
 * showcasing crisp real UI screens for 7lol.online's Mobile Applications pillar.
 */

interface MobileScreenSlide {
  id: string;
  tag: { ar: string; en: string };
  title: { ar: string; en: string };
  subtitle: { ar: string; en: string };
}

const SLIDES: MobileScreenSlide[] = [
  {
    id: "merchant-pay",
    tag: { ar: "تطبيق التجار والمدفوعات", en: "Merchant Payments App" },
    title: { ar: "تأكيد التحويلات الفوري", en: "Instant Transfer Verification" },
    subtitle: { ar: "مطابقة لحظية للتحويلات والإشعارات المالية", en: "Real-time payment alerts & ledger sync" },
  },
  {
    id: "booking-app",
    tag: { ar: "تطبيق الحجز والطلبات", en: "Booking & Orders App" },
    title: { ar: "تجربة عميل سريعة على الجوال", en: "Frictionless Customer Ordering" },
    subtitle: { ar: "تتبع مباشر للطلب + تنبيهات فورية", en: "Live tracking & instant push updates" },
  },
  {
    id: "owner-pulse",
    tag: { ar: "تطبيق المالك والتقارير", en: "Owner Live Companion" },
    title: { ar: "متابعة الفروع من جوالك", en: "Multi-Branch Owner Pulse" },
    subtitle: { ar: "مبيعات اليوم، المعلقات، وصلاحيات الفريق", en: "Daily sales, alerts & staff oversight" },
  },
];

export function PhoneAppsCarousel() {
  const { locale, dir } = useLanguage();
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 4200);
    return () => window.clearInterval(t);
  }, [paused]);

  const prev = () => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % SLIDES.length);

  const leftIdx = (index - 1 + SLIDES.length) % SLIDES.length;
  const rightIdx = (index + 1) % SLIDES.length;
  const activeSlide = SLIDES[index];

  return (
    <div dir={dir} className="w-full rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "تطبيقات الموبايل (iOS و Android)" : "MOBILE APPLICATIONS SHOWCASE"}
          </p>
          <h3 className="mt-1 text-xl font-semibold text-foreground">
            {locale === "ar" ? activeSlide.title.ar : activeSlide.title.en}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {locale === "ar" ? activeSlide.subtitle.ar : activeSlide.subtitle.en}
          </p>
        </div>

        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous app preview"
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume carousel" : "Pause carousel"}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next app preview"
            className="flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-accent"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* 3-Device Flat Stage */}
      <div dir="ltr" className="relative flex items-center justify-center gap-4 overflow-hidden py-4">
        <button
          type="button"
          onClick={() => setIndex(leftIdx)}
          className="hidden w-52 shrink-0 scale-90 cursor-pointer opacity-50 transition-all hover:opacity-80 md:block"
          aria-label="Select previous phone"
        >
          <PhoneChassis slideId={SLIDES[leftIdx].id} locale={locale} />
        </button>

        <div className="z-10 w-64 shrink-0 sm:w-72">
          <PhoneChassis slideId={SLIDES[index].id} locale={locale} active />
        </div>

        <button
          type="button"
          onClick={() => setIndex(rightIdx)}
          className="hidden w-52 shrink-0 scale-90 cursor-pointer opacity-50 transition-all hover:opacity-80 md:block"
          aria-label="Select next phone"
        >
          <PhoneChassis slideId={SLIDES[rightIdx].id} locale={locale} />
        </button>
      </div>

      {/* Slide indicators */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setIndex(i)}
            className={cn(
              "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              i === index
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {locale === "ar" ? s.tag.ar : s.tag.en}
          </button>
        ))}
      </div>
    </div>
  );
}

function PhoneChassis({
  slideId,
  locale,
  active = false,
}: {
  slideId: string;
  locale: "ar" | "en";
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[34px] border-4 bg-neutral-900 p-2 text-start dark:bg-neutral-950",
        active ? "border-neutral-800 dark:border-neutral-600" : "border-neutral-700",
      )}
    >
      <div
        dir={locale === "ar" ? "rtl" : "ltr"}
        className="flex h-[370px] flex-col overflow-hidden rounded-[26px] bg-background text-foreground"
      >
        {/* Top Dynamic Island */}
        <div className="flex items-center justify-between px-4 pt-2.5 pb-2" dir="ltr">
          <span className="font-mono text-[10px] font-semibold text-foreground">9:41</span>
          <div className="h-4 w-16 rounded-full bg-neutral-900 dark:bg-black" />
          <span className="font-mono text-[10px] text-muted-foreground">5G</span>
        </div>

        <div className="flex-1 space-y-3 p-3.5">
          {slideId === "merchant-pay" && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {locale === "ar" ? "محفظة التاجر" : "Merchant Ledger"}
                </span>
                <CreditCard className="size-4 text-primary" />
              </div>
              <div className="rounded-xl border border-border bg-muted/60 p-3">
                <p className="text-[10px] text-muted-foreground">
                  {locale === "ar" ? "إجمالي التحويلات المؤكدة اليوم" : "Verified Transfers Today"}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-foreground" dir="ltr">
                  48,920 EGP
                </p>
              </div>
              <div className="space-y-2">
                {[
                  { ref: "TX-8821", amt: "+1,450 EGP", ok: true },
                  { ref: "TX-8820", amt: "+620 EGP", ok: true },
                  { ref: "TX-8819", amt: "+2,100 EGP", ok: true },
                ].map((tx) => (
                  <div
                    key={tx.ref}
                    className="flex items-center justify-between rounded-lg border border-border bg-card px-2.5 py-2 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-muted-foreground" dir="ltr">
                      <CheckCircle2 className="size-3 text-emerald-accent" />
                      {tx.ref}
                    </span>
                    <span className="font-mono font-semibold text-foreground" dir="ltr">
                      {tx.amt}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {slideId === "booking-app" && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {locale === "ar" ? "تتبع الطلب المباشر" : "Live Order Tracking"}
                </span>
                <MapPin className="size-4 text-primary" />
              </div>
              <div className="rounded-xl border border-primary/40 bg-card p-3">
                <p className="font-mono text-[10px] text-primary" dir="ltr">ORDER #482</p>
                <p className="mt-1 text-xs font-semibold text-foreground">
                  {locale === "ar" ? "المندوب في الطريق إليك" : "Courier is on the way"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {locale === "ar" ? "الوصول المتوقع خلال 12 دقيقة" : "Estimated arrival in 12 mins"}
                </p>
              </div>
              <div className="space-y-2 text-[11px]">
                {[
                  locale === "ar" ? "تم تأكيد الطلب عبر البوت" : "Order confirmed automatically",
                  locale === "ar" ? "تم التجهيز في المطبخ" : "Prepared in branch kitchen",
                  locale === "ar" ? "خرج مع المندوب الآن" : "Out for delivery",
                ].map((step) => (
                  <div key={step} className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-2">
                    <CheckCircle2 className="size-3.5 shrink-0 text-emerald-accent" />
                    <span className="truncate">{step}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {slideId === "owner-pulse" && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {locale === "ar" ? "ملخص الفروع المباشر" : "Owner Live Pulse"}
                </span>
                <Bell className="size-4 text-primary" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border bg-muted/60 p-2.5">
                  <p className="text-[10px] text-muted-foreground">
                    {locale === "ar" ? "طلبات اليوم" : "Today Orders"}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold" dir="ltr">186</p>
                </div>
                <div className="rounded-xl border border-border bg-muted/60 p-2.5">
                  <p className="text-[10px] text-muted-foreground">
                    {locale === "ar" ? "نمو الأسبوع" : "Weekly Lift"}
                  </p>
                  <p className="mt-1 flex items-center gap-1 font-mono text-lg font-bold text-emerald-accent" dir="ltr">
                    <TrendingUp className="size-3.5" /> +28%
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-3 text-[11px]">
                <p className="font-semibold text-foreground">
                  {locale === "ar" ? "تنبيه أمان الصلاحيات" : "Security Audit Clear"}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {locale === "ar"
                    ? "جميع الفروع متزامنة · صفر تعديلات غير مصرح بها اليوم."
                    : "All branches synced · 0 unauthorized edits logged today."}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-center pb-2">
          <div className="h-1 w-20 rounded-full bg-border" />
        </div>
      </div>
    </div>
  );
}

export default PhoneAppsCarousel;
