"use client";

import * as React from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { TECH_STACK_ITEMS } from "@/data/site-content";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Bidirectional Velocity-Modulated Tech Strip.
 * Scrolls smoothly at idle speed and accelerates proportionally to the user's scroll velocity.
 */
export function VelocityScrollBanner({
  items = TECH_STACK_ITEMS,
  className,
}: {
  items?: readonly string[];
  className?: string;
}) {
  const { locale } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 320 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 4], { clamp: false });

  const directionFactor = React.useRef<number>(1);
  useAnimationFrame((_, delta) => {
    if (reduced) return;
    let moveBy = directionFactor.current * -14 * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) directionFactor.current = 1;
    else if (vf > 0) directionFactor.current = -1;
    moveBy += directionFactor.current * moveBy * Math.min(Math.abs(vf), 4);
    const next = (baseX.get() + moveBy) % 50;
    baseX.set(next <= -50 ? next + 50 : next >= 0 ? next - 50 : next);
  });

  const x = useTransform(baseX, (v) => `${v}%`);
  const doubled = [...items, ...items, ...items, ...items];

  return (
    <section
      aria-label={locale === "ar" ? "شريط التقنيات" : "Production Engineering Stack"}
      className={cn(
        "relative w-full overflow-hidden border-y border-border bg-surface-subtle py-4",
        className,
      )}
    >
      <motion.div
        dir="ltr"
        style={reduced ? undefined : { x }}
        className="flex w-max items-center gap-3 whitespace-nowrap will-change-transform"
      >
        {doubled.map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-3">
            <span className="rounded-md border border-border bg-card px-3 py-1 font-mono text-xs font-semibold text-foreground">
              {item}
            </span>
            <span className="font-mono text-[10px] text-primary" aria-hidden="true">
              ◆
            </span>
          </div>
        ))}
      </motion.div>
    </section>
  );
}

/**
 * Self-Drawing 6-Stage Project Build & Post-Launch Care Timeline adapted from 21st.dev #35029.
 * Maps the full client journey from listening workshop -> production Docker -> post-launch care.
 */
export function ScrollTimelineSection({
  id = "timeline",
}: {
  id?: string;
}) {
  const { locale, dir } = useLanguage();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState(0);

  const milestones = React.useMemo(
    () =>
      locale === "ar"
        ? [
            {
              num: "01",
              step: "المرحلة 01 · اليوم 1 – 3",
              title: "جلسة الاستماع وفهم البيزنس الحقيقي",
              desc: "بنسمع منك تفاصيل التشغيل اليومي والمشاكل اللي بتعطّل المبيعات أو الإدارة، ونحدّد صلاحيات كل موظف قبل كتابة أي سطر كود.",
              deliverable: "خريطة عمل ومواصفات واضحة قبل التنفيذ",
            },
            {
              num: "02",
              step: "المرحلة 02 · الأسبوع الأول",
              title: "رسم المعمارية وتصميم الشاشات (Prototype)",
              desc: "بنصمّم تجربة مستخدم سهلة بالعربية والإنجليزية، ونبني تصور كامل للشاشات وقاعدة البيانات لتراجع السيستم كله قبل البرمجة.",
              deliverable: "نموذج تفاعلي للشاشات + هيكلة البيانات",
            },
            {
              num: "03",
              step: "المرحلة 03 · الأسبوع 2 – 4",
              title: "البناء الهندسي مع روابط معاينة أسبوعية حيّة",
              desc: "تطوير الموقع والتطبيق ولوحة الإدارة مع إرسال رابط تجربة أسبوعي حي تشوف وتجرب عليه الشغل أولاً بأول.",
              deliverable: "روابط معاينة أسبوعية حية للمراجعة",
            },
            {
              num: "04",
              step: "المرحلة 04 · ما قبل الإطلاق",
              title: "ربط الذكاء الاصطناعي واختبارات الأمان والضغط",
              desc: "تدريب مساعد واتساب على اللهجة المصرية وربطه بالمخزون وطابعة الفواتير، مع اختبار سرعة التحميل وحماية بيانات العملاء.",
              deliverable: "اختبار ضغط شامل + أمان وفصل صلاحيات",
            },
            {
              num: "05",
              step: "المرحلة 05 · يوم الإطلاق",
              title: "النشر على سيرفرك بـ Docker وملكية كود كاملة",
              desc: "إطلاق تشغيلي بدون توقف بشهادات الأمان SSL على سيرفرك الخاص، تدريب عملي لفريقك، وتسليم كامل الكود والملكية.",
              deliverable: "ملكية 100% للكود والسيرفر + تدريب فريقك",
            },
            {
              num: "06",
              step: "المرحلة 06 · بعد الإطلاق (30+ يوم)",
              title: "متابعة حية، مراقبة الأداء، وتطوير مستمر",
              desc: "شغلنا ما بيخلصش يوم الرفع — بنفضل معاك بعد التشغيل الفعلي نراقب الأداء، ونضبط ردود الـ AI، ونطوّر أي ميزة تحتاجها.",
              deliverable: "دعم ومتابعة مستمرة بعد التشغيل الفعلي",
            },
          ]
        : [
            {
              num: "01",
              step: "PHASE 01 · DAYS 1–3",
              title: "Listening Workshop & Operational Diagnosis",
              desc: "We listen closely to how your sales, ops, and staff work today — uncovering bottlenecks, permissions, and exact outcomes before writing code.",
              deliverable: "Verified Scope & Clear Project Plan",
            },
            {
              num: "02",
              step: "PHASE 02 · WEEK 1",
              title: "System Architecture & Interactive Blueprint",
              desc: "Designing fluent bilingual workflows and clear screen layouts so you preview and approve the entire system early.",
              deliverable: "Interactive Screens + Data Blueprint",
            },
            {
              num: "03",
              step: "PHASE 03 · WEEKS 2–4",
              title: "Core Build & Weekly Live Staging Links",
              desc: "Engineering frontend, dashboards, mobile apps, and bots with live weekly links so you test real progress every week.",
              deliverable: "Weekly Live Preview Links",
            },
            {
              num: "04",
              step: "PHASE 04 · PRE-LAUNCH",
              title: "AI Tuning, Integrations & Stress Testing",
              desc: "Wiring WhatsApp AI, thermal POS printing, and payment gateways while verifying security and rush-hour stability.",
              deliverable: "Full Load, Security & Accuracy QA",
            },
            {
              num: "05",
              step: "PHASE 05 · GO-LIVE",
              title: "Zero-Downtime Docker Rollout & Handover",
              desc: "Deploying cleanly onto your own infrastructure with SSL security, practical team training, and 100% ownership transfer.",
              deliverable: "100% Source Ownership + Team Training",
            },
            {
              num: "06",
              step: "PHASE 06 · POST-LAUNCH SLA",
              title: "Active Monitoring, Tuning & Growth Support",
              desc: "Our partnership continues after production launch: live monitoring, AI tuning on real conversations, and fast iteration as you scale.",
              deliverable: "Post-Launch Monitoring & Care SLA",
            },
          ],
    [locale],
  );

  React.useEffect(() => {
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const trigger = window.innerHeight * 0.56;
      const raw = (trigger - rect.top) / Math.max(1, rect.height);
      setProgress(Math.max(0, Math.min(1, raw)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      id={id}
      data-scroll-beat
      dir={dir}
      className="relative w-full border-b-2 border-border bg-surface-subtle py-20 sm:py-28"
    >
      <div className="mx-auto max-w-5xl px-6">
        <div className="mb-14 max-w-2xl space-y-3">
          <p className="font-mono text-xs font-bold tracking-widest text-primary uppercase">
            {locale === "ar"
              ? "رحلة بناء مشروعك مع حلول أونلاين"
              : "END-TO-END PROJECT DELIVERY LIFECYCLE"}
          </p>
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            {locale === "ar"
              ? "من أول مكالمة استماع لحد التشغيل الفعلي والمتابعة بعد الإطلاق."
              : "From first discovery call through production launch and ongoing care."}
          </h2>
          <p className="text-sm font-medium leading-relaxed text-muted-foreground sm:text-base">
            {locale === "ar"
              ? "مسار واضح بـ 6 محطات محكومة بمواعيد ومخرجات ملموسة في كل خطوة."
              : "Six structured phases with clear milestones, live weekly demos, and post-launch SLA peace of mind."}
          </p>
        </div>

        <div ref={containerRef} className="relative py-4">
          {/* Background spine track */}
          <div className="absolute top-0 bottom-0 start-4 w-[3px] bg-border md:left-1/2 md:start-auto md:-translate-x-1/2" />
          {/* Scroll-drawn active progress spine */}
          <div
            className="absolute top-0 start-4 w-[3px] bg-primary transition-[height] duration-75 md:left-1/2 md:start-auto md:-translate-x-1/2"
            style={{ height: `${progress * 100}%` }}
          />

          <div className="relative z-10 flex flex-col gap-10 sm:gap-14">
            {milestones.map((m, index) => {
              const threshold = index / Math.max(1, milestones.length - 1);
              const isActive = progress >= threshold - 0.08;
              const isEven = index % 2 === 0;

              return (
                <div
                  key={m.step}
                  className={cn(
                    "relative flex flex-col items-start md:flex-row",
                    isEven ? "md:flex-row-reverse" : "",
                  )}
                >
                  {/* Numbered Milestone Node Badge (adapted from 21st.dev #46669) */}
                  <div
                    className={cn(
                      "absolute top-2 start-4 z-20 grid size-9 -translate-x-1/2 place-items-center rounded-full border-2 font-heading text-xs font-extrabold transition-all duration-300 md:left-1/2 md:start-auto rtl:translate-x-1/2 md:rtl:-translate-x-1/2",
                      isActive
                        ? "scale-110 border-primary bg-primary text-primary-foreground shadow-sm"
                        : "scale-95 border-border bg-card text-muted-foreground",
                    )}
                  >
                    {m.num}
                  </div>

                  <div className="hidden w-1/2 md:block" />

                  <div
                    className={cn(
                      "w-full ps-12 transition-all duration-500 md:w-1/2 md:ps-0",
                      isEven ? "md:pe-12" : "md:ps-12",
                      isActive ? "translate-y-0 opacity-100" : "translate-y-6 opacity-40",
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-2xl border-2 bg-card p-6 transition-colors",
                        isActive ? "border-foreground/20 shadow-sm" : "border-border",
                      )}
                    >
                      <span className="inline-block rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background">
                        {m.step}
                      </span>
                      <h3 className="font-heading mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                        {m.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {m.desc}
                      </p>
                      <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs font-bold text-primary sm:text-sm">
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{m.deliverable}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Scroll-Triggered Telemetry Bento adapted from 21st.dev #47377 (Bento Features by Caliper UI).
 * Strictly zero gradients: crisp hairline bento with self-drawing SVG chart, spring count, working toggles, CLI typing.
 */
function useSeenOnScroll<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [seen, setSeen] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, seen] as const;
}

function CountMetric({ to, seen, suffix = "" }: { to: number; seen: boolean; suffix?: string }) {
  const reduced = Boolean(useReducedMotion());
  const [n, setN] = React.useState(0);

  React.useEffect(() => {
    if (!seen || reduced) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1300);
      setN(Math.round(to * (1 - (1 - p) ** 4)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, reduced]);

  const value = reduced ? to : n;
  return (
    <>
      {value.toLocaleString("en-US")}
      {suffix}
    </>
  );
}

export function CaliperBentoGrid({ id = "telemetry" }: { id?: string }) {
  const { locale, dir } = useLanguage();
  const reduced = Boolean(useReducedMotion());
  const [chartRef, chartSeen] = useSeenOnScroll<HTMLDivElement>();
  const [statRef, statSeen] = useSeenOnScroll<HTMLDivElement>();
  const [switches, setSwitches] = React.useState([true, true, false]);
  const [typed, setTyped] = React.useState(0);
  const cmd = "docker compose up -d --build 7lol-prod";

  React.useEffect(() => {
    if (reduced) return;
    const idTimer = window.setInterval(() => {
      setTyped((n) => (n >= cmd.length + 14 ? 0 : n + 1));
    }, 95);
    return () => window.clearInterval(idTimer);
  }, [reduced, cmd.length]);

  const toggleLabels =
    locale === "ar"
      ? ["بوت واتساب المصري 24/7", "عزل بيانات الفروع RLS", "وضع الصيانة السريعة"]
      : ["24/7 Egyptian WhatsApp AI", "Row-Level Tenant Isolation", "Maintenance Sandbox Mode"];

  const portalCodes = ["OWN", "POS", "KDS", "BOT", "DEV"];
  const portalColors = [
    "bg-foreground text-background",
    "bg-primary text-primary-foreground",
    "bg-emerald-600 text-white",
    "bg-amber-600 text-white",
    "bg-muted text-foreground",
  ];

  return (
    <section
      id={id}
      data-scroll-beat
      dir={dir}
      className="w-full border-b border-border bg-surface-subtle py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-12 max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {locale === "ar" ? "موثوقية الأنظمة بالأرقام" : "PRODUCTION TELEMETRY"}
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            {locale === "ar"
              ? "تفاصيل هندسية صغيرة تصنع فارق $100k في التشغيل."
              : "Precision details you feel in every click and scroll."}
          </h2>
        </div>

        <div className="grid auto-rows-[minmax(15.5rem,auto)] gap-4 md:grid-cols-3">
          {/* Card 1: Self-drawing SVG curve (zero gradient) */}
          <div
            ref={chartRef}
            className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40 md:col-span-2"
          >
            <div dir="ltr" className="w-full">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                <span>THROUGHPUT · ORDERS / MIN</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Zap className="size-3" /> REALTIME SYNC
                </span>
              </div>
              <svg viewBox="0 0 400 130" preserveAspectRatio="none" className="h-32 w-full text-primary" fill="none">
                {[30, 65, 100].map((y) => (
                  <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="currentColor" strokeOpacity="0.1" />
                ))}
                <path
                  d="M0 105 C45 96 70 68 110 74 S175 104 215 62 S285 22 325 36 S372 20 400 12 V130 H0Z"
                  fill="currentColor"
                  fillOpacity={chartSeen ? 0.08 : 0}
                  className="transition-opacity duration-700"
                />
                <path
                  d="M0 105 C45 96 70 68 110 74 S175 104 215 62 S285 22 325 36 S372 20 400 12"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  pathLength={1}
                  style={{
                    strokeDasharray: 1,
                    strokeDashoffset: chartSeen || reduced ? 0 : 1,
                    transition: "stroke-dashoffset 1.4s cubic-bezier(.22,1,.36,1)",
                  }}
                />
              </svg>
            </div>

            <div className="mt-4">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {locale === "ar"
                  ? "مزامنة لحظية بين الموقع وواتساب وشاشة المطبخ"
                  : "Live sub-second sync across web, WhatsApp & POS"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {locale === "ar"
                  ? "الرسوم والبيانات تتحدّث فورياً بدون إعادة تحميل الصفحة."
                  : "Zero manual refreshes — every order updates live telemetry in place."}
              </p>
            </div>
          </div>

          {/* Card 2: Working interactive toggles */}
          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
            <div className="space-y-2.5">
              {toggleLabels.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  role="switch"
                  aria-checked={switches[idx]}
                  onClick={() =>
                    setSwitches((prev) => prev.map((v, j) => (j === idx ? !v : v)))
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-subtle px-3 py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <span>{label}</span>
                  <span
                    dir="ltr"
                    className={cn(
                      "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                      switches[idx] ? "bg-primary" : "bg-border",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-4 rounded-full bg-background transition-all",
                        switches[idx] ? "left-[1.1rem]" : "left-0.5",
                      )}
                    />
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-5">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {locale === "ar" ? "صلاحيات وتشغيل بضغطة واحدة" : "Interactive feature controls"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {locale === "ar"
                  ? "جرّب التبديل مباشرة — تحكم فوري في إعدادات السيستم."
                  : "Flip switches live — real state controls without bloat."}
              </p>
            </div>
          </div>

          {/* Card 3: Counting metric */}
          <div
            ref={statRef}
            className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
          >
            <div dir="ltr" className="text-5xl font-semibold tracking-tighter text-foreground tabular-nums sm:text-6xl">
              <CountMetric to={98} seen={statSeen} suffix="ms" />
            </div>
            <div className="mt-4">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {locale === "ar" ? "استجابة API فائقة السرعة" : "Edge-ready response median"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {locale === "ar"
                  ? "مقاسة على شبكات الموبايل الحقيقية، وليس على لاب المطور فقط."
                  : "Measured on real mobile networks, not just gigabit fiber."}
              </p>
            </div>
          </div>

          {/* Card 4: Live typing terminal */}
          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
            <div dir="ltr" className="rounded-xl border border-border bg-surface-subtle p-3.5 font-mono text-xs leading-6 text-foreground">
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <Terminal className="size-3.5 text-primary" /> 7lol-vps · ready
              </p>
              <p className="mt-1 truncate">
                <span className="text-primary">$</span>{" "}
                {reduced ? cmd : cmd.slice(0, typed)}
                <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-primary" />
              </p>
            </div>
            <div className="mt-5">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {locale === "ar" ? "نشر حاويات Docker بسطر واحد" : "Zero-downtime Docker rollout"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {locale === "ar"
                  ? "كود نظيف قابل للنشر المستقل على سيرفرك بملكية كاملة."
                  : "Self-hosted on your own server with clean deployment scripts."}
              </p>
            </div>
          </div>

          {/* Card 5: Role isolation pills */}
          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
            <div dir="ltr" className="flex items-center">
              {portalCodes.map((code, i) => (
                <span
                  key={code}
                  className={cn(
                    "-ml-2 grid size-11 place-items-center rounded-full border-2 border-card font-mono text-[10px] font-bold tracking-wider first:ml-0",
                    portalColors[i],
                  )}
                >
                  {code}
                </span>
              ))}
              <span className="-ml-2 grid size-11 place-items-center rounded-full border-2 border-card bg-surface-subtle text-primary">
                <ShieldCheck className="size-4" />
              </span>
            </div>
            <div className="mt-5">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {locale === "ar" ? "بوابات منفصلة لكل دور وظيفي" : "5 isolated role portals (RBAC)"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {locale === "ar"
                  ? "المالك، الكاشير، المطبخ، البوت، والمطور بصلاحيات محكمة."
                  : "Owner, Cashier, Kitchen, Bot & Engineer cleanly separated."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Physics-based Magnetic Action Pill adapted from 21st.dev #11714 (zero gradients).
 */
export function MagneticActionPill({
  href,
  children,
  variant = "primary",
  className,
}: {
  href?: string;
  children: React.ReactNode;
  variant?: "primary" | "surface";
  className?: string;
}) {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      gsap.to(el, {
        x: x * 0.28,
        y: y * 0.28,
        scale: 1.04,
        duration: 0.35,
        ease: "power2.out",
      });
    };

    const onLeave = () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.9,
        ease: "elastic.out(1, 0.35)",
      });
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const classes = cn(
    "inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold transition-colors",
    variant === "primary"
      ? "bg-primary text-primary-foreground hover:bg-primary/90"
      : "border border-border bg-card text-foreground hover:bg-accent",
    className,
  );

  if (href) {
    return (
      <div ref={ref} className="inline-block will-change-transform">
        <Link href={href} className={classes}>
          {children}
        </Link>
      </div>
    );
  }

  return (
    <div ref={ref} className="inline-block will-change-transform">
      <div className={classes}>{children}</div>
    </div>
  );
}

/**
 * Curtain-Reveal Studio Closing Act adapted from 21st.dev #11714 (Motion Footer).
 * Uses clip-path aperture + fixed architectural underlay + GSAP ScrollTrigger parallax (ZERO gradients).
 */
export function StudioCurtainBand({
  id = "closing",
  conceptId,
}: {
  id?: string;
  conceptId: "master" | "architect" | "cinema" | "lab";
}) {
  const { locale, dir } = useLanguage();
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const giantRef = React.useRef<HTMLDivElement>(null);
  const headingRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        giantRef.current,
        { y: "8vh", scale: 0.86, opacity: 0 },
        {
          y: "0vh",
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: {
            trigger: wrapper,
            start: "top 85%",
            end: "bottom bottom",
            scrub: 1,
          },
        },
      );

      gsap.fromTo(
        headingRef.current,
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: wrapper,
            start: "top 55%",
            end: "bottom bottom",
            scrub: 1,
          },
        },
      );
    }, wrapper);

    return () => ctx.revert();
  }, []);

  const marqueeWords =
    locale === "ar"
      ? ["مواقع سريعة", "تطبيقات جوال", "أنظمة إدارة مخصصة", "بوتات واتساب AI", "ملكية كود كاملة"]
      : ["PRODUCTION WEBSITES", "MOBILE APPS", "BESPOKE SYSTEMS OS", "WHATSAPP AI AGENTS", "FULL CODE OWNERSHIP"];

  return (
    <section
      id={id}
      data-scroll-beat
      ref={wrapperRef}
      dir={dir}
      className="relative min-h-[88vh] w-full overflow-hidden bg-foreground text-background"
      style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
    >
      <div className="relative flex min-h-[88vh] w-full flex-col justify-between overflow-hidden py-16 pb-28">
        {/* Diagonal crisp marquee ribbon (no gradient) */}
        <div
          dir="ltr"
          className="relative z-10 w-[112%] -translate-x-[6%] -rotate-2 overflow-hidden border-y border-background/20 bg-background/10 py-3.5"
        >
          <div className="flex w-max items-center gap-8 px-6 font-mono text-xs font-semibold tracking-[0.22em] text-background/80 uppercase">
            {[...marqueeWords, ...marqueeWords, ...marqueeWords].map((w, i) => (
              <React.Fragment key={`${w}-${i}`}>
                <span>{w}</span>
                <span className="text-primary">✦</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Center headline & magnetic CTA */}
        <div
          ref={headingRef}
          className="relative z-20 mx-auto my-auto flex max-w-4xl flex-col items-center px-6 py-16 text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-background/25 bg-background/10 px-4 py-1.5 font-mono text-xs font-semibold tracking-wider text-background/90 uppercase">
            7LOL.ONLINE · CAIRO STUDIO
          </span>

          <h2 className="mt-6 text-4xl font-semibold tracking-tight text-background sm:text-6xl lg:text-7xl">
            {locale === "ar"
              ? "عجبك الأسلوب ده لصفحة مشروعك؟"
              : "Ready to ship this level of craft?"}
          </h2>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-background/75 sm:text-lg">
            {locale === "ar"
              ? "اختر النموذج المفضل أو ادمج أفضل الأقسام لنبني الواجهة الرئيسية النهائية لحلول أونلاين."
              : "Pick this complete visual direction — or mix your favorite scroll acts — as your official production homepage."}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <MagneticActionPill
              href={localeHref(`/start?concept=${conceptId}`, locale)}
              variant="primary"
            >
              <span>
                {locale === "ar" ? "ابدأ بهذا الاتجاه المعماري" : "Launch Project With This Style"}
              </span>
              <ArrowRight className="size-4 rtl:rotate-180" />
            </MagneticActionPill>

            <MagneticActionPill href={localeHref("/showcases", locale)} variant="surface">
              <span>{locale === "ar" ? "قارن بين الـ 3 عروض" : "Compare All 3 Showcases"}</span>
            </MagneticActionPill>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label={locale === "ar" ? "العودة للأعلى" : "Back to top"}
              className="inline-flex size-12 items-center justify-center rounded-full border border-background/25 bg-background/10 text-background transition-colors hover:bg-background/20"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </div>

        {/* Giant background watermark text */}
        <div
          ref={giantRef}
          aria-hidden="true"
          dir="ltr"
          className="pointer-events-none select-none text-center font-mono text-[14vw] leading-none font-bold tracking-tighter text-background/[0.06] uppercase"
        >
          7LOL.ONLINE
        </div>
      </div>
    </section>
  );
}
