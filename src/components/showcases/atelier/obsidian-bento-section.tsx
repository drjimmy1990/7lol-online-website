"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowUpRight, Layers, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";

/* ============================================================================
 * 21ST.DEV #47630 (Animated Bento) + #3530 (Scroll Aperture Clip-Path Reveal)
 * Scroll-driven aperture transition, 3D card depth settling, scroll-swept gauge,
 * and scroll-rising isometric tokens on Carbon Obsidian (#0D0E12)
 * ============================================================================ */

function BentoCard({
  title,
  description,
  children,
  className = "",
  progress,
  index,
  reduce,
}: {
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
  progress: MotionValue<number>;
  index: number;
  reduce: boolean;
}) {
  const start = Math.min(0.45, index * 0.08);
  const end = Math.min(0.88, start + 0.36);

  const y = useTransform(progress, [start, end], [46, 0]);
  const scale = useTransform(progress, [start, end], [0.93, 1]);
  const rotateX = useTransform(progress, [start, end], [9, 0]);
  const opacity = useTransform(progress, [start, start + 0.16], [0.25, 1]);

  return (
    <motion.div
      style={
        reduce
          ? undefined
          : {
              y,
              scale,
              rotateX,
              opacity,
              transformPerspective: 1000,
            }
      }
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#131419] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_-20px_rgba(0,0,0,0.65)] transition-colors duration-300 hover:border-[#FF7A2F]/40 sm:p-8 ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <div className="mb-6 flex w-full items-center justify-center">{children}</div>
      <div>
        <h3 className="font-heading text-lg font-bold tracking-tight text-white">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{description}</p>
      </div>
    </motion.div>
  );
}

/* 1. Scroll-Reactive App Connector Carousel */
const APPS = [
  { name: "WA", color: "#25D366" },
  { name: "POS", color: "#FF7A2F" },
  { name: "PAY", color: "#10B981" },
  { name: "n8n", color: "#EA4B71" },
  { name: "ERP", color: "#3B82F6" },
  { name: "AI", color: "#F59E0B" },
];

function ConnectArt({ progress, reduce }: { progress: MotionValue<number>; reduce: boolean }) {
  const [tick, setTick] = useState(0);
  const barX = useTransform(progress, [0, 1], [18, -18]);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2400);
    return () => clearInterval(id);
  }, []);

  const visible = [0, 1, 2, 3, 4].map((offset) => APPS[(tick + offset) % APPS.length]);

  return (
    <div dir="ltr" className="relative h-44 w-full select-none">
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
        {[-1, 0, 1].map((pos) => (
          <div
            key={pos}
            className="absolute flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-[#181920] p-3 transition-transform duration-500"
            style={{
              width: pos === 0 ? 156 : 122,
              height: pos === 0 ? 124 : 98,
              transform: `translateX(${pos * 94}px) translateY(${pos === 0 ? -4 : 6}px) scale(${pos === 0 ? 1 : 0.9})`,
              opacity: pos === 0 ? 1 : 0.45,
              zIndex: pos === 0 ? 2 : 1,
            }}
          >
            <div className="flex items-center gap-1.5">
              <div className="size-1.5 rounded-full bg-zinc-500" />
              <div className="h-1.5 w-10 rounded bg-zinc-600/80" />
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <div className="h-7 rounded-md border border-white/[0.04] bg-white/[0.05]" />
              <div className="h-7 rounded-md border border-white/[0.04] bg-white/[0.05]" />
            </div>
            <div className="mt-auto h-1.5 w-full rounded bg-white/[0.07]" />
          </div>
        ))}
      </div>

      <motion.div
        style={reduce ? undefined : { x: barX }}
        className="absolute -bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/[0.1] bg-[#0B0C10]/95 px-3 py-2 shadow-2xl backdrop-blur-md"
      >
        {visible.map((app, i) => {
          const isCenter = i === 2;
          return (
            <div
              key={`${app.name}-${i}`}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[10px] font-black tracking-tight transition-all duration-300"
              style={{
                background: isCenter ? "#FF7A2F" : "rgba(255,255,255,0.06)",
                color: isCenter ? "#FFFFFF" : app.color,
                border: isCenter ? "1px solid #FF9A5C" : "1px solid rgba(255,255,255,0.08)",
                boxShadow: isCenter ? "0 0 24px rgba(255,122,47,0.45)" : undefined,
                transform: isCenter ? "scale(1.1)" : "scale(0.95)",
              }}
            >
              {app.name}
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}

/* 2. Scroll-Swept Specular Radial Gauge */
const TOTAL_TICKS = 40;
const LIT_COUNT = 28;

function GaugeArt({ progress, reduce }: { progress: MotionValue<number>; reduce: boolean }) {
  const uid = useId().replace(/[^\w-]/g, "");
  // Needle physically sweeps across dial arc from -120deg -> +84deg as the user scrolls
  const needleRotate = useTransform(progress, [0.1, 0.85], [-120, 84]);

  return (
    <div dir="ltr" className="flex h-44 w-full items-center justify-center">
      <svg viewBox="0 0 260 220" className="h-auto w-[240px] overflow-visible">
        <defs>
          <radialGradient id={`${uid}-plate`} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#262831" />
            <stop offset="68%" stopColor="#16171C" />
            <stop offset="100%" stopColor="#0E0F12" />
          </radialGradient>
          <radialGradient id={`${uid}-rim`} cx="50%" cy="28%" r="70%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
            <stop offset="65%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.45)" />
          </radialGradient>
          <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor="#FF7A2F" floodOpacity="0.8" />
          </filter>
        </defs>

        <circle cx={130} cy={120} r={92} fill={`url(#${uid}-plate)`} />
        <circle cx={130} cy={120} r={92} fill="none" stroke={`url(#${uid}-rim)`} strokeWidth={1.5} />
        <circle cx={130} cy={120} r={78} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={1} />

        <g>
          {Array.from({ length: TOTAL_TICKS }).map((_, i) => {
            const angle = (-135 + (i / (TOTAL_TICKS - 1)) * 270) * (Math.PI / 180) - Math.PI / 2;
            const r1 = 68;
            const r2 = i % 5 === 0 ? 77 : 74;
            const x1 = 130 + Math.cos(angle) * r1;
            const y1 = 120 + Math.sin(angle) * r1;
            const x2 = 130 + Math.cos(angle) * r2;
            const y2 = 120 + Math.sin(angle) * r2;
            const lit = i <= LIT_COUNT;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={lit ? "#FF7A2F" : "rgba(255,255,255,0.14)"}
                strokeWidth={i % 5 === 0 ? 2.4 : 1.5}
                strokeLinecap="round"
                filter={lit && i > 18 ? `url(#${uid}-glow)` : undefined}
              />
            );
          })}
        </g>

        {/* Scroll-swept needle centered cleanly around hub 130,120 */}
        <g transform="translate(130 120)">
          <motion.g style={{ rotate: reduce ? 60 : needleRotate }}>
            <polygon points="-3,4 0,-64 3,4" fill="#FF7A2F" />
          </motion.g>
        </g>
        <circle cx={130} cy={120} r={8} fill="#1E2027" stroke="#FF7A2F" strokeWidth={2} />

        <g transform="translate(88 156)">
          <rect width={84} height={24} rx={12} fill="rgba(16,185,129,0.15)" stroke="rgba(16,185,129,0.35)" />
          <text x={42} y={16} textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="700">
            0.35s SYNC
          </text>
        </g>
      </svg>
    </div>
  );
}

/* 3. Interactive Cursor Clicking Glowing Pill + Scroll Burst Scale */
function ActionArt({ isAr, progress, reduce }: { isAr: boolean; progress: MotionValue<number>; reduce: boolean }) {
  const [phase, setPhase] = useState<"idle" | "click" | "clicked">("idle");
  const ringScale = useTransform(progress, [0.15, 0.85], [0.82, 1.15]);

  useEffect(() => {
    const id = setInterval(() => {
      setPhase("click");
      setTimeout(() => setPhase("clicked"), 220);
      setTimeout(() => setPhase("idle"), 1500);
    }, 3200);
    return () => clearInterval(id);
  }, []);

  return (
    <div dir="ltr" className="relative flex h-44 w-full items-center justify-center overflow-hidden">
      <motion.div
        style={reduce ? undefined : { scale: ringScale }}
        className="pointer-events-none absolute size-40 rounded-full border border-white/[0.08]"
      />
      <motion.div
        style={reduce ? undefined : { scale: ringScale }}
        className="pointer-events-none absolute size-56 rounded-full border border-white/[0.05]"
      />

      <div
        className="pointer-events-none absolute size-44 rounded-full blur-2xl transition-opacity duration-500"
        style={{
          background: "radial-gradient(circle, rgba(255,122,47,0.4) 0%, transparent 70%)",
          opacity: phase === "clicked" ? 1 : 0.45,
        }}
      />

      <button
        type="button"
        onClick={() => setPhase("clicked")}
        className="relative z-10 inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#FF9255] to-[#FF6A1A] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_30px_-5px_rgba(255,122,47,0.7),inset_0_1px_0_rgba(255,255,255,0.45)] transition-transform duration-150"
        style={{ transform: phase === "click" ? "scale(0.94)" : "scale(1)" }}
      >
        <Sparkles className="size-4" />
        <span>{isAr ? "اعتماد وتنفيذ فوري" : "Deploy & Sync Live"}</span>
      </button>

      {phase === "clicked" && (
        <motion.span
          initial={{ scale: 0.85, opacity: 0.7 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="pointer-events-none absolute h-12 w-44 rounded-full border-2 border-[#FF7A2F]"
        />
      )}

      <motion.svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        className="pointer-events-none absolute z-20 drop-shadow-lg"
        animate={{
          x: phase === "idle" ? 54 : 38,
          y: phase === "idle" ? 36 : 20,
          scale: phase === "click" ? 0.86 : 1,
        }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <path d="M5 3l14 9-6.2 1.8L10 20 5 3z" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="1.5" strokeLinejoin="round" />
      </motion.svg>
    </div>
  );
}

/* 4. Isometric Rising Growth Box (Tokens levitate with Scroll!) */
function AssetsArt({ progress, reduce }: { progress: MotionValue<number>; reduce: boolean }) {
  const token1Y = useTransform(progress, [0.25, 0.85], [-16, -54]);
  const token2Y = useTransform(progress, [0.25, 0.85], [-24, -74]);
  const token3Y = useTransform(progress, [0.25, 0.85], [-12, -48]);
  const tokenYs = [token1Y, token2Y, token3Y];

  const tokens = [
    { label: "+42%", x: -58 },
    { label: "POS", x: 0 },
    { label: "24/7", x: 58 },
  ];

  return (
    <div dir="ltr" className="relative flex h-44 w-full items-center justify-center">
      {tokens.map((t, i) => (
        <motion.div
          key={t.label}
          style={{ x: t.x, y: reduce ? -42 : tokenYs[i] }}
          className="absolute z-10 flex items-center justify-center rounded-full border border-[#FF7A2F]/45 bg-[#1B1D24] px-3 py-1.5 font-mono text-xs font-extrabold text-[#FF9A5C] shadow-[0_8px_20px_rgba(255,122,47,0.25)]"
        >
          {t.label}
        </motion.div>
      ))}

      <svg viewBox="0 0 200 130" className="mt-8 h-auto w-[170px]">
        <polygon points="100,26 164,56 100,86 36,56" fill="#232530" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
        <polygon points="36,56 100,86 100,124 36,94" fill="#16171E" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" />
        <polygon points="164,56 100,86 100,124 164,94" fill="#1B1C24" stroke="rgba(255,255,255,0.1)" strokeWidth="1.2" />
        <ellipse cx="100" cy="56" rx="28" ry="12" fill="rgba(255,122,47,0.3)" />
      </svg>
    </div>
  );
}

/* 5. Glowing Data Conduit Network */
function FlowArt({ progress, reduce }: { progress: MotionValue<number>; reduce: boolean }) {
  const uid = useId().replace(/[^\w-]/g, "");
  const coreScale = useTransform(progress, [0.25, 0.85], [0.85, 1.18]);

  return (
    <div dir="ltr" className="relative flex h-44 w-full items-center justify-center">
      <motion.svg viewBox="0 0 420 160" className="h-full w-full max-w-[420px]">
        <defs>
          <linearGradient id={`${uid}-trace`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,122,47,0.15)" />
            <stop offset="50%" stopColor="#FF7A2F" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        <path d="M 48 36 C 120 36, 130 80, 210 80" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
        <path d="M 48 124 C 120 124, 130 80, 210 80" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
        <path d="M 210 80 C 290 80, 300 36, 372 36" fill="none" stroke={`url(#${uid}-trace)`} strokeWidth="2" strokeDasharray="4 4" />
        <path d="M 210 80 C 290 80, 300 124, 372 124" fill="none" stroke={`url(#${uid}-trace)`} strokeWidth="2" strokeDasharray="4 4" />

        <circle r="4" fill="#FF7A2F">
          <animateMotion dur="2.1s" repeatCount="indefinite" path="M 48 36 C 120 36, 130 80, 210 80" />
        </circle>
        <circle r="4" fill="#10B981">
          <animateMotion dur="2.3s" begin="0.8s" repeatCount="indefinite" path="M 48 124 C 120 124, 130 80, 210 80" />
        </circle>
        <circle r="4" fill="#FF9A5C">
          <animateMotion dur="2s" begin="0.4s" repeatCount="indefinite" path="M 210 80 C 290 80, 300 36, 372 36" />
        </circle>
        <circle r="4" fill="#10B981">
          <animateMotion dur="2.2s" begin="1.1s" repeatCount="indefinite" path="M 210 80 C 290 80, 300 124, 372 124" />
        </circle>

        <rect x="20" y="20" width="56" height="32" rx="10" fill="#1B1D26" stroke="rgba(255,255,255,0.12)" />
        <text x="48" y="40" textAnchor="middle" fill="#D4D4D8" fontSize="11" fontWeight="700">WhatsApp</text>

        <rect x="20" y="108" width="56" height="32" rx="10" fill="#1B1D26" stroke="rgba(255,255,255,0.12)" />
        <text x="48" y="128" textAnchor="middle" fill="#D4D4D8" fontSize="11" fontWeight="700">Store / Web</text>

        <g transform="translate(210 80)">
          <motion.circle r="28" fill="#FF7A2F" fillOpacity="0.18" style={reduce ? undefined : { scale: coreScale }} />
          <circle r="18" fill="#181A22" stroke="#FF7A2F" strokeWidth="2" />
          <text x="0" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">7LOL</text>
        </g>

        <rect x="344" y="20" width="56" height="32" rx="10" fill="#1B1D26" stroke="rgba(16,185,129,0.4)" />
        <text x="372" y="40" textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="700">POS / DB</text>

        <rect x="344" y="108" width="56" height="32" rx="10" fill="#1B1D26" stroke="rgba(255,122,47,0.4)" />
        <text x="372" y="128" textAnchor="middle" fill="#FF9A5C" fontSize="11" fontWeight="700">Reports</text>
      </motion.svg>
    </div>
  );
}

/* ============================================================================
 * EXPORTED OBSIDIAN BENTO SECTION WITH SCROLL APERTURE & 3D DEPTH SCRUB
 * ============================================================================ */
export function ObsidianBentoSection() {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  const { scrollYProgress: entryProgress } = useScroll({
    target: sectionRef,
    offset: ["start 95%", "start 18%"],
  });

  const { scrollYProgress: bodyProgress } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 20%"],
  });

  // #3530 Aperture Inset Reveal: opens seamlessly from Warm Paper rim to full Carbon Obsidian
  const insetPct = useTransform(entryProgress, [0, 1], [4.5, 0]);
  const radiusPx = useTransform(entryProgress, [0, 1], [42, 0]);
  const apertureClip = useMotionTemplate`inset(0px ${insetPct}% 0px ${insetPct}% round ${radiusPx}px)`;
  const headerY = useTransform(entryProgress, [0, 1], [34, 0]);
  const auraScale = useTransform(bodyProgress, [0, 0.5, 1], [0.85, 1.2, 0.9]);

  return (
    <section
      id="atelier-bento"
      ref={sectionRef}
      dir={dir}
      className="relative bg-[#F8F7F3] text-white"
      style={{ overflowX: "clip" }}
    >
      <motion.div
        style={reduce ? undefined : { clipPath: apertureClip }}
        className="relative overflow-hidden bg-[#0D0E12] py-20 sm:py-28"
      >
        <motion.div
          aria-hidden
          style={reduce ? undefined : { scale: auraScale }}
          className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]"
        >
          <div
            className="h-full w-full rounded-full"
            style={{ background: "radial-gradient(circle, rgba(255,122,47,0.2) 0%, transparent 70%)" }}
          />
        </motion.div>

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
          <motion.div
            style={reduce ? undefined : { y: headerY }}
            className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end"
          >
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#FF7A2F]/35 bg-[#FF7A2F]/10 px-3.5 py-1 font-mono text-xs font-bold tracking-wider text-[#FF9A5C]">
                <Layers className="size-3.5" />
                {isAr ? "هندسة متكاملة من الداخل" : "ARCHITECTURAL CAPABILITIES"}
              </span>
              <h2 className="font-heading text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {isAr
                  ? "مكونات تفاعلية تتفاعل معك وتوصل شغلك ببعض."
                  : "Five engineered pillars calibrated in real time as you scroll."}
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
              {isAr
                ? "استمر بالسكرول لمراقبة مؤشر السرعة، ارتفاع مؤشرات الأرباح، وربط كل أدواتك أوتوماتيكياً."
                : "Scroll to sweep the telemetry dial, elevate revenue clarity counters, and ignite real-time sync conduits."}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-6">
            <BentoCard
              index={0}
              progress={bodyProgress}
              reduce={reduce}
              className="md:col-span-2"
              title={isAr ? "كل أدواتك متوصلة ببعض" : "Connected Ecosystem"}
              description={
                isAr
                  ? "اربط واتساب وبوابات الدفع والكاشير وملفاتك في لوحة تحكم واحدة."
                  : "Unify WhatsApp, Paymob/Stripe, ERP, and reporting in one shared hub."
              }
            >
              <ConnectArt progress={bodyProgress} reduce={reduce} />
            </BentoCard>

            <BentoCard
              index={1}
              progress={bodyProgress}
              reduce={reduce}
              className="md:col-span-2"
              title={isAr ? "سرعة فائقة واستقرار دائم" : "Sub-Second Velocity"}
              description={
                isAr
                  ? "استجابة لحظية للعميل والموظفين بدون تعليق حتى في ساعات الضغط."
                  : "Instant SSR pages and live database sync built cleanly for peak hours."
              }
            >
              <GaugeArt progress={bodyProgress} reduce={reduce} />
            </BentoCard>

            <BentoCard
              index={2}
              progress={bodyProgress}
              reduce={reduce}
              className="md:col-span-2"
              title={isAr ? "أوامر فورية بضغطة واحدة" : "Zero-Friction Execution"}
              description={
                isAr
                  ? "تأكيد تلقائي للطلب أو الفاتورة بدون أخطاء النقل اليدوي بين الموظفين."
                  : "Approve, dispatch, and notify automatically with zero manual handoffs."
              }
            >
              <ActionArt isAr={isAr} progress={bodyProgress} reduce={reduce} />
            </BentoCard>

            <BentoCard
              index={3}
              progress={bodyProgress}
              reduce={reduce}
              className="md:col-span-3"
              title={isAr ? "وضوح في الأرباح والنمو" : "Measurable ROI & Clarity"}
              description={
                isAr
                  ? "تقارير مبيعات ومخزون وأداء الفريق أمامك لحظة بلحظة بصلاحيات محكمة."
                  : "Owner-only revenue insights, inventory alerts, and permissioned staff logs."
              }
            >
              <AssetsArt progress={bodyProgress} reduce={reduce} />
            </BentoCard>

            <BentoCard
              index={4}
              progress={bodyProgress}
              reduce={reduce}
              className="md:col-span-3"
              title={isAr ? "خط بيانات آلي يعمل 24/7" : "Autonomous 24/7 Conduit"}
              description={
                isAr
                  ? "بوت واتساب ذكي يفهم كلام العميل ويرسل الطلب فوراً للمطبخ أو CRM."
                  : "Dialect-aware agents route customer requests directly into POS & accounting."
              }
            >
              <FlowArt progress={bodyProgress} reduce={reduce} />
            </BentoCard>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-[#10B981]" />
              <span>
                {isAr
                  ? "جاهز للعمل على أي قطاع — مطاعم، تجارة، عيادات، أو شركات"
                  : "Modular architecture adaptable to F&B, Retail, Clinics & B2B"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => document.getElementById("atelier-pipeline")?.scrollIntoView({ behavior: "smooth" })}
              className="inline-flex items-center gap-1.5 font-semibold text-[#FF9A5C] transition-colors hover:text-white"
            >
              <span>{isAr ? "تتبّع مسار الطلب بالسكرول بالأسفل" : "Scrub live request pipeline below"}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
