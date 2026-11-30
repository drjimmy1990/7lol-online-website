"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  FileCheck2,
  Loader2,
  MessageSquare,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { AtelierBorderBeam } from "@/components/showcases/atelier/atelier-border-beam";
import { cn } from "@/lib/utils";

/* ============================================================================
 * PORT OF 21ST.DEV #47330 (Interactive AI Automation Agency Pipeline)
 * Warm Paper Alabaster (#F8F7F3) · Ember (#FF7A2F) · Emerald (#10B981)
 * ============================================================================ */

type ScenarioId = "restaurant" | "ecommerce" | "clinic";

interface ScenarioStep {
  id: string;
  labelAr: string;
  labelEn: string;
  sublabelAr: string;
  sublabelEn: string;
  logAr: string;
  logEn: string;
  icon: "message" | "bot" | "db" | "receipt";
}

interface ScenarioConfig {
  id: ScenarioId;
  tabAr: string;
  tabEn: string;
  sampleInputAr: string;
  sampleInputEn: string;
  metric1Val: string;
  metric1LabelAr: string;
  metric1LabelEn: string;
  metric2Val: string;
  metric2LabelAr: string;
  metric2LabelEn: string;
  steps: ScenarioStep[];
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: "restaurant",
    tabAr: "مطعم وكافيه",
    tabEn: "Restaurant POS",
    sampleInputAr: "«لو سمحت عايز اتنين وجبة كريسبي سبايسي وواحد بطاطس كبير لمدينة نصر»",
    sampleInputEn: "\"Hi, I'd like 2 spicy crispy meals and 1 large fries delivered to Nasr City\"",
    metric1Val: "0.35s",
    metric1LabelAr: "وصول الطلب للمطبخ",
    metric1LabelEn: "Kitchen Sync Time",
    metric2Val: "0%",
    metric2LabelAr: "أخطاء نقل الطلبات",
    metric2LabelEn: "Manual Handoff Errors",
    steps: [
      {
        id: "wa",
        labelAr: "استقبال واتساب",
        labelEn: "WhatsApp Trigger",
        sublabelAr: "قراءة اللهجة المصرية",
        sublabelEn: "Natural Dialect Parse",
        logAr: "[12:04:01] تم استلام رسالة واتساب واستخراج 3 أصناف + عنوان التوصيل.",
        logEn: "[12:04:01] Inbound WhatsApp parsed: 2x Crispy Meal (Spicy), 1x Fries L -> Nasr City.",
        icon: "message",
      },
      {
        id: "ai",
        labelAr: "تأكيد السعر والمخزون",
        labelEn: "Stock & Total Check",
        sublabelAr: "حساب برمجي مضبوط",
        sublabelEn: "Deterministic Math",
        logAr: "[12:04:02] تم فحص المخزون وحساب الإجمالي بدقة (410 ج.م شاملة التوصيل).",
        logEn: "[12:04:02] Live catalog queried. Verified stock & exact total calculated: $18.50.",
        icon: "bot",
      },
      {
        id: "pos",
        labelAr: "شاشة المطبخ والكاشير",
        labelEn: "Kitchen Kanban & POS",
        sublabelAr: "طباعة فورية للريسيت",
        sublabelEn: "Auto Thermal Print",
        logAr: "[12:04:03] تم إرسال تذكرة #1042 إلى شاشة المطبخ وطابعة الكاشير فوراً.",
        logEn: "[12:04:03] Ticket #1042 dispatched to Kitchen Kanban & receipt printer.",
        icon: "db",
      },
      {
        id: "done",
        labelAr: "فاتورة وتقرير اليوم",
        labelEn: "Receipt & Ledger Sync",
        sublabelAr: "تحديث المبيعات والأرباح",
        sublabelEn: "Live Revenue Update",
        logAr: "[12:04:03] تم إرسال الفاتورة للعميل وتحديث تقرير صافي أرباح الوردية.",
        logEn: "[12:04:03] Confirmation sent to customer + owner revenue ledger updated.",
        icon: "receipt",
      },
    ],
  },
  {
    id: "ecommerce",
    tabAr: "متجر إلكتروني",
    tabEn: "E-Commerce",
    sampleInputAr: "«هل متوفر الكوتشي الأسود مقاس 43 والتوصيل للإسكندرية بكام؟»",
    sampleInputEn: "\"Do you have size 43 black sneakers in stock and what is express delivery cost?\"",
    metric1Val: "1.4s",
    metric1LabelAr: "متوسط سرعة الرد",
    metric1LabelEn: "Median AI Reply",
    metric2Val: "+38%",
    metric2LabelAr: "زيادة إتمام السلة",
    metric2LabelEn: "Checkout Conversion",
    steps: [
      {
        id: "wa",
        labelAr: "سؤال العميل",
        labelEn: "Customer Query",
        sublabelAr: "موقع أو واتساب",
        sublabelEn: "Web / WhatsApp Chat",
        logAr: "[14:21:10] استعلام عن توافر SKU-884 مقاس 43 وتكلفة الشحن للمحافظة.",
        logEn: "[14:21:10] Stock availability & shipping fee intent detected for SKU-884 (43).",
        icon: "message",
      },
      {
        id: "ai",
        labelAr: "بحث دلالي في الكتالوج",
        labelEn: "pgvector Search",
        sublabelAr: "فحص المقاس والسعر",
        sublabelEn: "Live Inventory Check",
        logAr: "[14:21:11] متاح 6 قطع في المخزن الرئيسي — رابط دفع آمن أُرسل للعميل.",
        logEn: "[14:21:11] Found 6 units in main warehouse. Dynamic checkout link generated.",
        icon: "bot",
      },
      {
        id: "pos",
        labelAr: "تأكيد الدفع والشحن",
        labelEn: "Paymob + Courier API",
        sublabelAr: "بوليصة شحن آلية",
        sublabelEn: "Auto Waybill Issued",
        logAr: "[14:21:12] تم التحقق من الدفع، خصم قطعة من المخزون، وإصدار بوليصة الشحن.",
        logEn: "[14:21:12] Payment webhook verified -> inventory decremented -> courier label created.",
        icon: "db",
      },
      {
        id: "done",
        labelAr: "تتبع وتقارير",
        labelEn: "Tracking & CRM",
        sublabelAr: "تحديث حالة الطلب",
        sublabelEn: "Auto Client Update",
        logAr: "[14:21:13] وصلت رسالة التتبع للعميل وسُجلت العمولة وصافي الربح تلقائياً.",
        logEn: "[14:21:13] Tracking link dispatched on WhatsApp + Net Margin logged.",
        icon: "receipt",
      },
    ],
  },
  {
    id: "clinic",
    tabAr: "عيادة / مكتب محاماة",
    tabEn: "Clinic & Legal OS",
    sampleInputAr: "«عايز أحجز موعد متابعة يوم الخميس الساعة 7 مساءً مع د/أحمد»",
    sampleInputEn: "\"Book a follow-up slot this Thursday at 7:00 PM and attach latest labs PDF\"",
    metric1Val: "-72%",
    metric1LabelAr: "تقليل المكالمات المتكررة",
    metric1LabelEn: "Front-Desk Call Load",
    metric2Val: "4 Portals",
    metric2LabelAr: "فصل صلاحيات تام",
    metric2LabelEn: "Isolated RBAC Portals",
    steps: [
      {
        id: "wa",
        labelAr: "طلب حجز أو ملف",
        labelEn: "Booking / File Upload",
        sublabelAr: "بوابة العميل أو واتساب",
        sublabelEn: "Client Portal / Chat",
        logAr: "[09:15:02] طلب حجز موعد الخميس 7:00 م مع إرفاق ملف التحاليل PDF.",
        logEn: "[09:15:02] Thursday 19:00 booking requested with encrypted PDF document upload.",
        icon: "message",
      },
      {
        id: "ai",
        labelAr: "فحص الجدول وتأكيد الخلو",
        labelEn: "Schedule Validation",
        sublabelAr: "منع تعارض المواعيد",
        sublabelEn: "Conflict Guard",
        logAr: "[09:15:03] الموعد متاح لدى د/أحمد — تم تثبيت الحجز وإغلاق الفترة تلقائياً.",
        logEn: "[09:15:03] Specialist calendar verified available. Slot locked atomically.",
        icon: "bot",
      },
      {
        id: "pos",
        labelAr: "أرشفة في ملف المريض",
        labelEn: "Row-Level Encrypted DB",
        sublabelAr: "عزل كامل للبيانات",
        sublabelEn: "Strict Tenant Isolation",
        logAr: "[09:15:03] تم ربط الملف ببوابة الأطباء بصلاحيات RBAC مشفرة بالكامل.",
        logEn: "[09:15:03] Attachment indexed inside Doctor Portal under strict RLS guard.",
        icon: "db",
      },
      {
        id: "done",
        labelAr: "تذكير واتساب آلي",
        labelEn: "Automated Reminder",
        sublabelAr: "قبل الموعد بـ 24 ساعة",
        sublabelEn: "24h Pre-Visit Ping",
        logAr: "[09:15:04] جدولة رسالة تذكير تلقائية قبل الموعد بـ 24 ساعة لتقليل الغياب.",
        logEn: "[09:15:04] 24-hour WhatsApp confirmation reminder scheduled automatically.",
        icon: "receipt",
      },
    ],
  },
];

const STEP_ICONS = {
  message: MessageSquare,
  bot: Bot,
  db: Database,
  receipt: FileCheck2,
};

export function WorkflowPipelineSection() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const stageRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [status, setStatus] = useState<"idle" | "running" | "completed">("idle");
  const [activeStep, setActiveStep] = useState(0);
  const [loggedCount, setLoggedCount] = useState(1);
  const [manualOverride, setManualOverride] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const scenario = SCENARIOS[scenarioIdx];
  const logs = scenario.steps
    .slice(0, loggedCount)
    .map((s) => (isAr ? s.logAr : s.logEn));

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });

  // Scroll-scrubbed live workflow progression (0 -> 1 steps cleanly through 1..4)
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (manualOverride || reduce) return;
    const step = v < 0.22 ? 0 : v < 0.48 ? 1 : v < 0.74 ? 2 : 3;
    setActiveStep(step);
    setLoggedCount(step + 1);
    setStatus(v >= 0.78 ? "completed" : v > 0.05 ? "running" : "idle");
  });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const runSimulation = useCallback(
    (targetScenario: ScenarioConfig) => {
      clearTimers();
      setManualOverride(true);
      setStatus("running");
      setActiveStep(0);
      setLoggedCount(1);

      targetScenario.steps.forEach((_step, idx) => {
        if (idx === 0) return;
        const timer = setTimeout(() => {
          setActiveStep(idx);
          setLoggedCount(idx + 1);
          if (idx === targetScenario.steps.length - 1) {
            setStatus("completed");
          }
        }, idx * 720);
        timersRef.current.push(timer);
      });
    },
    [clearTimers]
  );

  // Sync logs smoothly on language or scenario change
  const selectScenario = (idx: number) => {
    setScenarioIdx(idx);
    runSimulation(SCENARIOS[idx]);
  };

  return (
    <section
      id="atelier-pipeline"
      ref={stageRef}
      dir={dir}
      style={{ overflowX: "clip" }}
      className="relative border-b border-[#D9D6D0] bg-[#F8F7F3] text-[#171717] lg:min-h-[185vh]"
    >
      <div className="flex min-h-screen items-center py-16 lg:sticky lg:top-0 lg:py-20">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          {/* Narrative & Controls Column */}
          <div className="space-y-7 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D9D6D0] bg-white px-3.5 py-1.5 text-xs font-bold text-[#171717] shadow-2xs">
              <Zap className="size-3.5 text-[#FF7A2F]" />
              <span>{isAr ? "محاكي النظام الحيّ · 24/7" : "LIVE WORKFLOW SIMULATOR"}</span>
            </div>

            <div className="space-y-4">
              <h2 className="font-heading text-3xl leading-[1.18] font-extrabold tracking-tight text-[#171717] sm:text-4xl">
                {isAr ? (
                  <>
                    شوف رسالة العميل بتتحوّل إزاي لطلب وفاتورة{" "}
                    <span className="text-[#FF7A2F]">في أقل من ثانيتين.</span>
                  </>
                ) : (
                  <>
                    Watch a natural customer chat become a live order in{" "}
                    <span className="text-[#FF7A2F]">under 2 seconds.</span>
                  </>
                )}
              </h2>
              <p className="text-base leading-relaxed text-[#6B6862]">
                {isAr
                  ? "بدل الموظفين اللي بينقلوا الطلبات يدوي ويغلطوا في الأسعار: السيستم بيفهم العميل، يتأكد من المخزون، يطبع الفاتورة، ويحدّث تقرير أرباحك في لحظة."
                  : "Instead of staff copying chats manually and making pricing mistakes, our connected pipeline parses intent, locks inventory, prints tickets, and reconciles your profit ledger automatically."}
              </p>
            </div>

            {/* Industry Scenario Switcher */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold tracking-wide text-[#6B6862] uppercase">
                {isAr ? "اختر نشاطك التجاري:" : "Choose business scenario:"}
              </p>
              <div className="flex flex-wrap gap-2">
                {SCENARIOS.map((sc, i) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => selectScenario(i)}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs font-bold transition-all",
                      scenarioIdx === i
                        ? "border-[#171717] bg-[#171717] text-white shadow-sm"
                        : "border-[#D9D6D0] bg-white text-[#6B6862] hover:border-[#FF7A2F] hover:text-[#171717]"
                    )}
                  >
                    {isAr ? sc.tabAr : sc.tabEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Key Clarity Stats */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="rounded-2xl border border-[#D9D6D0] bg-white p-4 shadow-xs">
                <p className="font-mono text-2xl font-extrabold text-[#171717] tabular-nums">
                  {scenario.metric1Val}
                </p>
                <p className="mt-1 text-xs font-medium text-[#6B6862]">
                  {isAr ? scenario.metric1LabelAr : scenario.metric1LabelEn}
                </p>
              </div>
              <div className="rounded-2xl border border-[#D9D6D0] bg-white p-4 shadow-xs">
                <p className="font-mono text-2xl font-extrabold text-[#FF7A2F] tabular-nums">
                  {scenario.metric2Val}
                </p>
                <p className="mt-1 text-xs font-medium text-[#6B6862]">
                  {isAr ? scenario.metric2LabelAr : scenario.metric2LabelEn}
                </p>
              </div>
            </div>

            {/* Interactive Trigger */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => runSimulation(scenario)}
                disabled={status === "running"}
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#FF7A2F] px-7 text-sm font-bold text-white shadow-[0_12px_28px_-10px_rgba(255,122,47,0.65)] transition-transform hover:scale-[1.02] disabled:opacity-65"
              >
                {status === "running" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>{isAr ? "جاري تنفيذ الرحلة..." : "Simulating Workflow..."}</span>
                  </>
                ) : (
                  <>
                    {status === "completed" ? <RotateCcw className="size-4" /> : <Play className="size-4 fill-current" />}
                    <span>{isAr ? "أعد تشغيل المحاكاة المباشرة" : "Simulate Workflow Live"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Interactive Dark Precision Console (#47330 Style + Rotating Ember Border Beam) */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-[26px] border border-[#171717]/15 bg-[#0D0E12] p-5 text-white shadow-[0_32px_80px_-24px_rgba(13,14,18,0.45)] sm:p-7">
              <AtelierBorderBeam duration={8} />
              {/* Top Console Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "size-2.5 rounded-full",
                      status === "running"
                        ? "animate-ping bg-[#FF7A2F]"
                        : "bg-[#10B981]"
                    )}
                  />
                  <span className="font-mono text-xs font-bold tracking-wider text-zinc-200 uppercase">
                    7LOL PIPELINE RUNNER · {isAr ? scenario.tabAr : scenario.tabEn}
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] font-semibold text-[#10B981]">
                  {status === "running"
                    ? isAr
                      ? "جاري المعالجة..."
                      : "EXECUTING"
                    : isAr
                    ? "تم التنفيذ بنجاح ✓"
                    : "VERIFIED ✓"}
                </span>
              </div>

              {/* Sample Customer Input Bubble */}
              <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#FF9A5C]">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="size-3.5" />
                    {isAr ? "رسالة حقيقية من عميلك:" : "Incoming customer input:"}
                  </span>
                  <span className="font-mono text-zinc-500">WhatsApp API</span>
                </div>
                <p className="mt-2 text-sm font-medium text-white">
                  {isAr ? scenario.sampleInputAr : scenario.sampleInputEn}
                </p>
              </div>

              {/* Connected 4-Node Pipeline (Always LTR internally for directional conduit precision) */}
              <div dir="ltr" className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {/* Connecting track behind nodes */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute top-9 right-[12%] left-[12%] hidden h-0.5 bg-white/10 sm:block"
                >
                  <motion.div
                    className="h-full bg-gradient-to-r from-[#FF7A2F] to-[#10B981]"
                    initial={{ width: "0%" }}
                    animate={{ width: `${(activeStep / 3) * 100}%` }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                  />
                </div>

                {scenario.steps.map((step, i) => {
                  const Icon = STEP_ICONS[step.icon];
                  const isDone = i <= activeStep && (status === "completed" || i < activeStep);
                  const isCurrent = status === "running" && i === activeStep;

                  return (
                    <div
                      key={step.id}
                      dir={dir}
                      className={cn(
                        "relative z-10 flex flex-col justify-between rounded-2xl border p-3.5 transition-all duration-300",
                        isCurrent
                          ? "border-[#FF7A2F] bg-[#FF7A2F]/15 shadow-[0_0_24px_rgba(255,122,47,0.28)]"
                          : isDone
                          ? "border-[#10B981]/45 bg-[#15171E]"
                          : "border-white/10 bg-[#13141A] opacity-55"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className={cn(
                            "flex size-8 items-center justify-center rounded-xl border",
                            isCurrent
                              ? "border-[#FF7A2F] bg-[#FF7A2F] text-white"
                              : isDone
                              ? "border-[#10B981]/50 bg-[#10B981]/20 text-[#10B981]"
                              : "border-white/10 bg-white/5 text-zinc-400"
                          )}
                        >
                          {isDone ? <CheckCircle2 className="size-4" /> : <Icon className="size-4" />}
                        </div>
                        <span className="font-mono text-[10px] font-bold text-zinc-500">
                          0{i + 1}
                        </span>
                      </div>

                      <div className="mt-3">
                        <p className="text-xs font-bold text-white">
                          {isAr ? step.labelAr : step.labelEn}
                        </p>
                        <p className="mt-0.5 text-[11px] text-zinc-400">
                          {isAr ? step.sublabelAr : step.sublabelEn}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Execution Telemetry Trace */}
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/45 p-4">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wider text-zinc-400 uppercase">
                  <Activity className="size-3.5 text-[#10B981]" />
                  <span>{isAr ? "سجل التنفيذ اللحظي (Execution Trace)" : "LIVE EXECUTION TRACE"}</span>
                </div>
                <div className="space-y-1.5 font-mono text-[11.5px] leading-relaxed">
                  {logs.map((line, i) => (
                    <motion.p
                      key={`${scenario.id}-${i}`}
                      initial={{ opacity: 0, x: isAr ? 8 : -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        i === logs.length - 1 ? "text-[#10B981]" : "text-zinc-400"
                      )}
                    >
                      {line}
                    </motion.p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
