"use client";

import * as React from "react";
import { motion, useInView } from "motion/react";
import {
  Bot,
  Check,
  CheckCircle2,
  Lock,
  Smartphone,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SolutionCaseStudy } from "@/data/site-content";
import { cn } from "@/lib/utils";

/* ============================================================================
 * 21ST.DEV-INSPIRED BUSINESS VISUAL VIGNETTES (ZERO GRADIENTS · AR RTL / EN LTR)
 * Crafted for ordinary business owners: zero unreadable monospace dev boxes,
 * authentic product screens adapted cleanly from 21st.dev components:
 *  - #47630 Animated Bento Features (Live Gauge + Animated One-Click Action)
 *  - #46736 Feature UI Row (Rolling Odometer + Self-Ticking Checklist)
 *  - #44655 Cell Column Trend (Interactive Stacked Ledger Performance Chart)
 *  - #23322 Great UI Mobile Mockup (Authentic WhatsApp Dialect Chat UI)
 *  - #46737 Bento Mini UI + #37517 Tool Timeline (Grounded Company AI Q&A)
 *  - #46861 Portfolio Projects Showcase (Hardware Bezel Case Preview)
 * ============================================================================ */

const EASE_SILK = [0.22, 1, 0.36, 1] as const;

function DoubleCheckSvg({ className }: { className?: string }) {
  return (
    <svg className={cn("size-3.5 shrink-0", className)} viewBox="0 0 16 11" fill="currentColor" aria-hidden="true">
      <path d="M11.045 0.584961L11.9883 1.52829L5.85833 7.65829L2.55833 4.35829L3.50167 3.41496L5.85833 5.77163L11.045 0.584961ZM14.345 0.584961L15.2883 1.52829L9.15833 7.65829L8.215 6.71496L14.345 0.584961Z" />
    </svg>
  );
}

/* ----------------------------------------------------------------------------
 * 1 · STOREFRONT & WEBSITE SPEED GAUGE + ONE-CLICK ACTION (21st.dev #47630)
 * ---------------------------------------------------------------------------- */
const GAUGE_R = 76;
const GAUGE_CX = 110;
const GAUGE_CY = 104;

function arcPoint(deg: number, r: number) {
  const rad = (deg * Math.PI) / 180;
  return [GAUGE_CX + r * Math.cos(rad), GAUGE_CY + r * Math.sin(rad)] as const;
}

export function SpeedGaugeCheckoutVisual({
  locale,
  inverted = false,
  compact = false,
}: {
  locale: "ar" | "en";
  inverted?: boolean;
  compact?: boolean;
}) {
  const isAr = locale === "ar";
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const [cursorStep, setCursorStep] = React.useState(0);

  React.useEffect(() => {
    if (!inView) return;
    const timer = window.setInterval(() => {
      setCursorStep((s) => (s + 1) % 3);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [inView]);

  const segments = ["#10B981", "#10B981", "#3B82F6", "#3B82F6", "#60A5FA"];
  const span = 180 / segments.length;

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden rounded-2xl border-2",
        inverted
          ? "border-white/15 bg-[#0D1322] text-white"
          : "border-border bg-card text-foreground",
      )}
    >
      {/* Clean Chrome Header */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5",
          inverted ? "border-white/12 bg-white/[0.04]" : "border-border bg-surface-subtle",
        )}
      >
        <div className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs font-bold">
            {isAr ? "متجر إلكتروني جاهز للنمو" : "High-Converting Storefront"}
          </span>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
          {isAr ? "جاهز لمحركات البحث Google" : "Google Core Web Vitals 99"}
        </span>
      </div>

      {/* Main Visual Split: Live Speed Arc Meter + Interactive One-Click Checkout Action */}
      <div className={cn("grid grid-cols-1 items-center gap-4 p-4 sm:grid-cols-12", compact && "p-3.5")}>
        <div className="flex flex-col items-center sm:col-span-6">
          <svg viewBox="0 0 220 118" className="w-full max-w-[205px]" aria-hidden="true">
            {segments.map((color, i) => {
              const a0 = 180 + i * span + 2;
              const a1 = 180 + (i + 1) * span - 2;
              const [x0, y0] = arcPoint(a0, GAUGE_R);
              const [x1, y1] = arcPoint(a1, GAUGE_R);
              return (
                <path
                  key={color + i}
                  d={`M ${x0} ${y0} A ${GAUGE_R} ${GAUGE_R} 0 0 1 ${x1} ${y1}`}
                  fill="none"
                  stroke={color}
                  strokeWidth="22"
                  strokeOpacity={inView ? 0.95 : 0.25}
                />
              );
            })}
            <path
              d={`M ${GAUGE_CX - 54} ${GAUGE_CY} A 54 54 0 0 1 ${GAUGE_CX + 54} ${GAUGE_CY} Z`}
              className={inverted ? "fill-[#070A11] stroke-white/15" : "fill-surface-subtle stroke-border"}
              strokeWidth="1.5"
            />
            <g transform={`translate(${GAUGE_CX} ${GAUGE_CY})`}>
              <motion.g
                initial={{ rotate: -82 }}
                animate={{ rotate: inView ? 68 : -82 }}
                transition={{ duration: 1.2, ease: EASE_SILK }}
              >
                <path
                  d="M -3.5 0 L -1 -68 L 1 -68 L 3.5 0 Z"
                  fill={inverted ? "#FFFFFF" : "#05070B"}
                />
              </motion.g>
              <circle
                r="7.5"
                fill={inverted ? "#3B82F6" : "#1D4ED8"}
                stroke={inverted ? "#0D1322" : "#FFFFFF"}
                strokeWidth="2.5"
              />
            </g>
          </svg>
          <div className="-mt-1 text-center">
            <span className="font-heading text-lg font-extrabold">
              {isAr ? "فتح الصفحة في 0.8 ثانية" : "0.8s Instant Open"}
            </span>
          </div>
        </div>

        {/* One-Click Customer Purchase Simulation */}
        <div
          className={cn(
            "flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:col-span-6",
            inverted ? "border-white/15 bg-[#070A11]" : "border-border bg-surface-subtle",
          )}
        >
          <div className="flex items-center justify-between text-xs">
            <span className={inverted ? "text-white/75" : "text-muted-foreground"}>
              {isAr ? "تجربة شراء العميل" : "Customer Checkout"}
            </span>
            <span className="font-bold text-emerald-500">
              {isAr ? "+38% مبيعات" : "+38% Sales"}
            </span>
          </div>

          <div className="relative flex justify-center py-1">
            <motion.div
              animate={{
                scale: cursorStep === 1 ? 0.94 : 1,
              }}
              transition={{ duration: 0.25 }}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold shadow-md",
                cursorStep === 2
                  ? "bg-emerald-600 text-white"
                  : "bg-[#2563EB] text-white",
              )}
            >
              <CheckCircle2 className="size-4" />
              <span>
                {cursorStep === 2
                  ? isAr
                    ? "تم تأكيد الطلب بنجاح ✓"
                    : "Order Confirmed ✓"
                  : isAr
                    ? "أتمم الطلب بضغطة واحدة"
                    : "One-Click Instant Order"}
              </span>
            </motion.div>

            {/* Animated Pointer Arrow */}
            <motion.svg
              viewBox="0 0 24 24"
              animate={{
                x: cursorStep === 1 ? 6 : 26,
                y: cursorStep === 1 ? 8 : 22,
                scale: cursorStep === 1 ? 0.88 : 1,
              }}
              transition={{ duration: 0.45, ease: EASE_SILK }}
              className="pointer-events-none absolute -bottom-1 end-8 size-6 drop-shadow"
              aria-hidden="true"
            >
              <path
                d="M4 2.5 L19 11 L12.5 13 L10 20 Z"
                fill="#FFFFFF"
                stroke="#05070B"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </motion.svg>
          </div>

          <div className={cn("text-center text-xs font-medium", inverted ? "text-white/70" : "text-muted-foreground")}>
            {isAr
              ? "دفع آمن • شحن مربوط تلقائياً • عربي وإنجليزي"
              : "Secure Pay • Live Shipping Sync • Native AR/EN"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 2 · MERCHANT & DELIVERY MOBILE APP VISUAL (21st.dev #46736 + #23322)
 * ---------------------------------------------------------------------------- */
export function MerchantMobileAppVisual({
  locale,
  inverted = false,
}: {
  locale: "ar" | "en";
  inverted?: boolean;
}) {
  const isAr = locale === "ar";
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });

  const checks = isAr
    ? [
        { label: "تأكيد تحويلات الدفع", state: "فوري ✓" },
        { label: "تتبع حركة الكابتن والمندوب", state: "على الخريطة" },
        { label: "ربط مباشر مع موقعك والمخزون", state: "تلقائي" },
      ]
    : [
        { label: "Incoming Transfer Alerts", state: "Verified ✓" },
        { label: "Live Driver & Fleet Tracking", state: "On Map" },
        { label: "Synced to Website & Inventory", state: "Automatic" },
      ];

  return (
    <div
      ref={ref}
      className={cn(
        "relative overflow-hidden rounded-2xl border-2 p-4",
        inverted
          ? "border-white/15 bg-[#0D1322] text-white"
          : "border-border bg-card text-foreground",
      )}
    >
      {/* Rolling Stat Banner + Phone Notification Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-[#2563EB] text-white">
            <Smartphone className="size-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-emerald-500">
              {isAr ? "تطبيق المالك والعميل · iOS & Android" : "Owner & Customer App · iOS & Android"}
            </div>
            <div className="text-sm font-extrabold">
              {isAr ? "وصل إشعار دفع جديد: +2,450 ج.م" : "New Transfer Confirmed: +2,450 EGP"}
            </div>
          </div>
        </div>

        {/* Floating Stat Pill inspired by 21st.dev #46736 Odometer Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: EASE_SILK }}
          className={cn(
            "rounded-xl border px-3.5 py-2 text-center",
            inverted ? "border-white/15 bg-[#070A11]" : "border-border bg-surface-subtle",
          )}
        >
          <div className="font-heading text-xl font-extrabold text-[#3B82F6]">99.8%</div>
          <div className={cn("text-[11px] font-medium", inverted ? "text-white/70" : "text-muted-foreground")}>
            {isAr ? "دقة الطلبات" : "Order Accuracy"}
          </div>
        </motion.div>
      </div>

      {/* Animated Self-Ticking Checklist (from 21st.dev #46736 ChecklistVisual) */}
      <ul
        className={cn(
          "mt-4 divide-y rounded-xl border",
          inverted ? "divide-white/10 border-white/12 bg-[#070A11]" : "divide-border border-border bg-surface-subtle",
        )}
      >
        {checks.map((row, idx) => (
          <motion.li
            key={row.label}
            initial={{ opacity: 0, x: isAr ? 14 : -14 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.45, delay: 0.15 + idx * 0.14, ease: EASE_SILK }}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-[13px]"
          >
            <span className="flex items-center gap-2.5 font-semibold">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span>{row.label}</span>
            </span>
            <span className={cn("font-bold", inverted ? "text-white/75" : "text-primary")}>
              {row.state}
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 3 · CELL-COLUMN LEDGER DASHBOARD CHART (Adapted from 21st.dev #44655)
 * Zero gradients — crisp stacked cells with interactive metric tabs & tooltip
 * ---------------------------------------------------------------------------- */
export function CellLedgerPerformanceVisual({
  locale,
  inverted = false,
}: {
  locale: "ar" | "en";
  inverted?: boolean;
}) {
  const isAr = locale === "ar";
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [activeTab, setActiveTab] = React.useState(0);
  const [hoveredCol, setHoveredCol] = React.useState<number | null>(null);

  const metrics = React.useMemo(
    () =>
      isAr
        ? [
            {
              key: "sales",
              label: "مبيعات الفروع",
              headline: "148,500 ج.م",
              delta: "+34%",
              levels: [3, 4, 4, 5, 6, 5, 7, 8, 7, 9, 10, 10],
              values: ["9k", "10k", "11k", "12k", "14k", "13k", "16k", "18k", "17k", "21k", "23k", "24.8k ج.م"],
            },
            {
              key: "orders",
              label: "الطلبات المنفذة",
              headline: "1,420 طلب",
              delta: "0 أخطاء",
              levels: [4, 4, 5, 5, 6, 7, 6, 8, 8, 9, 9, 10],
              values: ["80", "92", "104", "110", "118", "124", "119", "132", "135", "140", "148", "162 طلب"],
            },
            {
              key: "hours",
              label: "ساعات العمل الموفّرة",
              headline: "64 ساعة/شهر",
              delta: "أتمتة كاملة",
              levels: [2, 3, 4, 4, 5, 6, 7, 7, 8, 8, 9, 10],
              values: ["4س", "5س", "6س", "6س", "8س", "9س", "10س", "11س", "12س", "13س", "14س", "16 ساعة"],
            },
          ]
        : [
            {
              key: "sales",
              label: "Branch Revenue",
              headline: "148,500 EGP",
              delta: "+34%",
              levels: [3, 4, 4, 5, 6, 5, 7, 8, 7, 9, 10, 10],
              values: ["9k", "10k", "11k", "12k", "14k", "13k", "16k", "18k", "17k", "21k", "23k", "24.8k EGP"],
            },
            {
              key: "orders",
              label: "Fulfilled Orders",
              headline: "1,420 Orders",
              delta: "0 Mistakes",
              levels: [4, 4, 5, 5, 6, 7, 6, 8, 8, 9, 9, 10],
              values: ["80", "92", "104", "110", "118", "124", "119", "132", "135", "140", "148", "162 orders"],
            },
            {
              key: "hours",
              label: "Hours Saved Monthly",
              headline: "64 hrs / mo",
              delta: "Automated",
              levels: [2, 3, 4, 4, 5, 6, 7, 7, 8, 8, 9, 10],
              values: ["4h", "5h", "6h", "6h", "8h", "9h", "10h", "11h", "12h", "13h", "14h", "16h saved"],
            },
          ],
    [isAr],
  );

  const current = metrics[activeTab];
  const rows = 10;

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden rounded-2xl border-2",
        inverted
          ? "border-white/15 bg-[#0D1322] text-white"
          : "border-border bg-card text-foreground",
      )}
    >
      {/* Header with Live Business Figures */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3",
          inverted ? "border-white/12 bg-white/[0.04]" : "border-border bg-surface-subtle",
        )}
      >
        <div className="flex items-center gap-2">
          <TrendingUp className="size-4 text-emerald-500" />
          <span className="text-xs font-bold sm:text-sm">
            {current.label}: <span className="text-[#3B82F6]">{current.headline}</span>
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500">
          <Lock className="size-3" />
          {isAr ? "تقارير محمية لصاحب العمل" : "Owner-Locked Financial Insights"}
        </span>
      </div>

      {/* Stacked Ledger Cell Columns Chart */}
      <div className="relative px-4 pt-5 pb-3" dir="ltr">
        {hoveredCol !== null && (
          <div
            className={cn(
              "mb-2 flex items-center justify-between rounded-lg border px-3 py-1 text-xs font-bold",
              inverted ? "border-white/15 bg-[#070A11] text-white" : "border-border bg-surface-subtle text-foreground",
            )}
          >
            <span>{isAr ? `الشهر ${hoveredCol + 1}` : `Period ${hoveredCol + 1}`}</span>
            <span className="text-emerald-500">{current.values[hoveredCol]}</span>
          </div>
        )}

        <div
          className="flex h-24 items-stretch gap-1.5"
          onPointerLeave={() => setHoveredCol(null)}
        >
          {current.levels.map((level, colIdx) => {
            const isHot = hoveredCol === colIdx;
            return (
              <div
                key={`${current.key}-${colIdx}`}
                onPointerEnter={() => setHoveredCol(colIdx)}
                className="flex flex-1 cursor-crosshair flex-col-reverse gap-1"
              >
                {Array.from({ length: rows }, (_, rowIdx) => {
                  const filled = rowIdx < level;
                  return (
                    <motion.span
                      key={rowIdx}
                      initial={false}
                      animate={{
                        scaleY: inView ? 1 : 0.3,
                        opacity: filled ? (hoveredCol !== null && !isHot ? 0.45 : 1) : 0.16,
                      }}
                      transition={{
                        duration: 0.32,
                        delay: colIdx * 0.018 + rowIdx * 0.012,
                      }}
                      className={cn(
                        "flex-1 rounded-[2px] transition-colors",
                        filled
                          ? isHot
                            ? "bg-emerald-500"
                            : "bg-[#3B82F6]"
                          : inverted
                            ? "bg-white/20"
                            : "bg-foreground/15",
                      )}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Metric Tab Bar */}
      <div
        className={cn(
          "grid grid-cols-3 border-t",
          inverted ? "border-white/12 divide-x divide-white/12 rtl:divide-x-reverse" : "border-border divide-x divide-border rtl:divide-x-reverse",
        )}
      >
        {metrics.map((m, idx) => {
          const active = idx === activeTab;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveTab(idx)}
              className={cn(
                "px-3 py-2.5 text-start transition-colors",
                active
                  ? inverted
                    ? "bg-white/10 text-white"
                    : "bg-primary/10 text-foreground"
                  : inverted
                    ? "text-white/60 hover:bg-white/5 hover:text-white"
                    : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <div className="truncate text-[11px] font-bold">{m.label}</div>
              <div className="mt-0.5 text-xs font-extrabold text-emerald-500">{m.delta}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 4 · AUTHENTIC WHATSAPP DIALECT BOT CHAT (Adapted from 21st.dev #23322)
 * ---------------------------------------------------------------------------- */
export function WhatsAppChatMockupVisual({
  locale,
  inverted = false,
}: {
  locale: "ar" | "en";
  inverted?: boolean;
}) {
  const isAr = locale === "ar";
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden rounded-2xl border-2",
        inverted ? "border-emerald-500/35 bg-[#0B141A]" : "border-border bg-[#EFEAE2] dark:bg-[#0B141A]",
      )}
    >
      {/* Official WhatsApp Green Top Bar (adapted from 21st.dev #23322) */}
      <div className="flex items-center justify-between bg-[#008069] px-4 py-2.5 text-white dark:bg-[#111B21]">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-full bg-white/15 text-xs font-bold">
            <Bot className="size-4" />
          </div>
          <div>
            <div className="text-xs font-bold sm:text-sm">
              {isAr ? "مساعد واتساب — استقبال الطلبات 24/7" : "WhatsApp Sales Assistant — Online"}
            </div>
            <div className="text-[11px] font-medium text-emerald-200">
              {isAr ? "متصل الآن • يرد باللهجة المصرية" : "Online • Replies in 1.4s"}
            </div>
          </div>
        </div>
        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
          {isAr ? "شغال تلقائي" : "24/7 Auto"}
        </span>
      </div>

      {/* Natural Customer + AI Assistant Chat Bubbles */}
      <div className="space-y-2.5 p-4 text-xs sm:text-[13px]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, ease: EASE_SILK }}
          className="flex justify-start"
        >
          <div className="max-w-[85%] rounded-2xl rounded-ts-none bg-white px-3.5 py-2.5 text-[#05070B] shadow-xs dark:bg-[#202C33] dark:text-white">
            <p className="font-medium leading-relaxed">
              {isAr
                ? "لو سمحت عايز اوردر 2 تشيز برجر على المعادي الدفع عند الاستلام"
                : "Hi! I want to order 2x Cheese Burgers delivered to Maadi, cash."}
            </p>
            <div className="mt-1 text-end text-[10px] text-neutral-500">10:12 PM</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.45, delay: 0.2, ease: EASE_SILK }}
          className="flex justify-end"
        >
          <div className="max-w-[88%] rounded-2xl rounded-te-none bg-[#DCF8C6] px-3.5 py-2.5 text-[#05070B] shadow-xs dark:bg-[#005C4B] dark:text-white">
            <p className="font-semibold leading-relaxed">
              {isAr
                ? "أهلاً بك يا فندم! تم تسجيل طلبك رقم 918 بإجمالي 380 ج.م، واتبعت للمطبخ حالاً وهيوصلك خلال 25 دقيقة ✓"
                : "Order #918 confirmed! Total is 380 EGP. Sent directly to kitchen — arrives in ~25 mins ✓"}
            </p>
            <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-emerald-800 dark:text-emerald-200">
              <span>10:12 PM</span>
              <DoubleCheckSvg className="text-[#34B7F1]" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Connected Real-Time Destination Strip */}
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-[11px] font-bold",
          inverted
            ? "border-white/10 bg-[#070A11] text-white/80"
            : "border-black/10 bg-white/85 text-[#05070B] dark:border-white/10 dark:bg-[#111B21] dark:text-white/85",
        )}
      >
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="size-3.5 text-emerald-500" />
          {isAr
            ? "رسالة العميل ← تسعير وحجز آلي ← شاشة المطبخ والكاشير"
            : "Customer Chat → Auto Price & Stock → Kitchen Screen & Receipt"}
        </span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 5 · COMPANY KNOWLEDGE AI & VERIFIED ANSWERS (21st.dev #46737 + #37517)
 * Replaces cryptic RAG / RRF jargon with Strike-Out clarity + Verified Search
 * ---------------------------------------------------------------------------- */
export function GroundedAIAgentVisual({
  locale,
  inverted = false,
}: {
  locale: "ar" | "en";
  inverted?: boolean;
}) {
  const isAr = locale === "ar";
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden rounded-2xl border-2 p-4 space-y-3",
        inverted
          ? "border-white/15 bg-[#0D1322] text-white"
          : "border-border bg-card text-foreground",
      )}
    >
      {/* Question & Verified Answer Row */}
      <div
        className={cn(
          "rounded-xl border p-3.5 space-y-2.5",
          inverted ? "border-white/12 bg-[#070A11]" : "border-border bg-surface-subtle",
        )}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#3B82F6]">
            <Sparkles className="size-3.5" />
            {isAr ? "سؤال من المدير للمساعد الذكي" : "Executive Question to Company AI"}
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-500">
            {isAr ? "بدون تأليف" : "100% Verified"}
          </span>
        </div>

        <p className="text-xs font-semibold sm:text-sm">
          {isAr
            ? "«كم مبيعات فرع مدينة نصر هذا الأسبوع وهل فيه أي عجز مخزون؟»"
            : "'What are Nasr City branch sales this week and any stock shortages?'"}
        </p>

        <div
          className={cn(
            "rounded-lg border px-3 py-2 text-xs font-bold leading-relaxed",
            inverted ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
          )}
        >
          {isAr
            ? "✓ المبيعات: 184,200 ج.م (+28% عن الأسبوع الماضي) — ولا يوجد عجز، موثق من فواتير النظام."
            : "✓ Sales: 184,200 EGP (+28% vs last week) — zero shortages, verified directly from invoices."}
        </div>
      </div>

      {/* Animated Strike-out of Old Manual Headaches (adapted from 21st.dev #46737) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={cn("font-semibold line-through opacity-60", inverted ? "text-white/60" : "text-muted-foreground")}>
          {isAr ? "إجابات عشوائية بدون مصدر" : "Guesswork answers without sources"}
        </span>
        <motion.span
          initial={{ opacity: 0, scale: 0.92 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="inline-flex items-center gap-1.5 font-bold text-emerald-500"
        >
          <CheckCircle2 className="size-4" />
          {isAr ? "مربوط مباشرة بملفات وفواتير شركتك" : "Connected directly to your live records"}
        </motion.span>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 6 · HARDWARE DEVICE PREVIEW FOR 3D PORTFOLIO DECK (Adapted from #46861)
 * Replaces the generic "LIVE ARCHITECTURE METRICS" grid box on ProjectDeckCard
 * ---------------------------------------------------------------------------- */
export function CaseStudyDevicePreview({
  study,
  locale,
}: {
  study: SolutionCaseStudy;
  locale: "ar" | "en";
}) {
  const isAr = locale === "ar";
  const shortHost = study.previewUrl.replace("https://", "");

  return (
    <div className="flex h-full flex-col justify-between overflow-hidden rounded-[18px] border-2 border-foreground/20 bg-[#070A11] p-4 text-white shadow-inner dark:border-white/20">
      {/* Realistic Top Screen Bar */}
      <div dir="ltr" className="flex items-center justify-between border-b border-white/12 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-white/30" />
          <span className="size-2 rounded-full bg-white/30" />
          <span className="size-2 rounded-full bg-emerald-400" />
        </div>
        <span className="truncate font-mono text-[11px] font-medium text-white/70">{shortHost}</span>
        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
          LIVE
        </span>
      </div>

      {/* Tailored Product UI Screen inside Device */}
      <div className="my-3.5 space-y-2.5">
        {study.previewType === "bot" && (
          <div className="space-y-2 rounded-xl bg-[#0B141A] p-3 text-xs">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
              <span>{isAr ? "محادثة واتساب تلقائية" : "Automated WhatsApp Reply"}</span>
              <span>1.4s</span>
            </div>
            <div className="rounded-lg bg-[#202C33] px-3 py-2 text-white/90">
              {isAr ? "«بكام باكدج العيلة والفرع فاتح امتى؟»" : "'Price for family combo & hours?'"}
            </div>
            <div className="rounded-lg bg-[#005C4B] px-3 py-2 font-medium text-white">
              {isAr ? "تم إرسال المنيو وتأكيد الحجز في النظام ✓" : "Sent menu & booked directly into POS ✓"}
            </div>
          </div>
        )}

        {study.previewType === "mobile" && (
          <div className="space-y-2 rounded-xl border border-white/12 bg-[#0E1422] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#60A5FA]">
                {isAr ? "تنبيه مباشر للتاجر" : "Merchant Instant Alert"}
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                iOS · Android
              </span>
            </div>
            <div className="text-base font-extrabold text-white">
              {isAr ? "+4,250 ج.م تحويل مؤكد" : "+4,250 EGP Confirmed"}
            </div>
            <p className="text-xs text-white/70">
              {isAr ? "إشعار لحظي ومزامنة تلقائية مع الفروع" : "Instant notification synced to all branches"}
            </p>
          </div>
        )}

        {study.previewType === "ai" && (
          <div className="space-y-2 rounded-xl border border-white/12 bg-[#0E1422] p-3 text-xs">
            <div className="font-bold text-[#60A5FA]">
              {isAr ? "ذكاء اصطناعي على ملفات الشركة" : "Company Knowledge AI"}
            </div>
            <div className="rounded-lg bg-white/[0.06] px-3 py-2 text-white/90">
              {isAr ? "تم فحص 48 مستند وإخراج إجابة موثقة بالمصادر" : "Verified against 48 records with source links"}
            </div>
          </div>
        )}

        {study.previewType === "web" && (
          <div className="space-y-2 rounded-xl border border-white/12 bg-[#0E1422] p-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#60A5FA]">
              <span>{isAr ? "شاشة التشغيل المباشر" : "Live Control Screen"}</span>
              <span className="text-emerald-400">{isAr ? "جاهز للعمل ✓" : "Active ✓"}</span>
            </div>
            <div className="text-sm font-bold text-white">{study.badge[locale]}</div>
            <p className="text-xs leading-relaxed text-white/75">
              {study.architecture[locale]}
            </p>
          </div>
        )}

        {/* Two Clean Bold Key Figures (No Tiny Grey Squares) */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {study.metrics.map((m) => (
            <div key={m.value} className="rounded-xl border border-white/12 bg-white/[0.05] px-3 py-2.5">
              <div className="font-heading text-base font-extrabold text-[#60A5FA] sm:text-lg">
                {m.value}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-white/75">{m.label[locale]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
