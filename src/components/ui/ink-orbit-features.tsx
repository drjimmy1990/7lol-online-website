"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { useLanguage } from "@/components/providers/app-providers";

/**
 * Adapted from 21st.dev #36110 (Ink Orbit Features by kedhareswer)
 * Strictly ZERO gradients (flat architectural paper/obsidian cards + crisp corner brackets)
 * Synced live to next-themes (Light & Dark) and bilingual AR/EN.
 */

function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

function chartPaths(values: number[], w: number, h: number, pad: number) {
  const n = values.length;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map(
    (v, i) =>
      [
        pad + (n < 2 ? 0 : (i / (n - 1)) * (w - pad * 2)),
        h - pad - ((v - lo) / span) * (h - pad * 2),
      ] as [number, number],
  );
  let line = "";
  pts.forEach(([x, y], i) => {
    if (i === 0) {
      line = "M" + x.toFixed(1) + "," + y.toFixed(1);
      return;
    }
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    line += ` C${cx.toFixed(1)},${py.toFixed(1)} ${cx.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return { line, points: pts };
}

function nearestIndex(xs: number[], x: number): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) {
    if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
  }
  return best;
}

function useInView(threshold = 0.15) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, threshold]);
  return [ref, inView] as const;
}

function Brackets() {
  return (
    <>
      <span className="ib-c ib-c-tl" aria-hidden="true" />
      <span className="ib-c ib-c-tr" aria-hidden="true" />
      <span className="ib-c ib-c-bl" aria-hidden="true" />
      <span className="ib-c ib-c-br" aria-hidden="true" />
    </>
  );
}

function SevenMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 6 H19 L9 19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ToolGlyph({ index }: { index: number }) {
  const k = index % 4;
  return (
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {k === 0 && (
        <>
          <rect x="-6" y="-6" width="12" height="12" rx="2" />
          <path d="M-6 -2h12M-1.5 -6v12" />
        </>
      )}
      {k === 1 && (
        <>
          <path d="M-6 -4h12v8H-2l-4 3z" />
        </>
      )}
      {k === 2 && (
        <>
          <rect x="-4.5" y="-7" width="9" height="14" rx="1.8" />
          <path d="M-1 4.5h2" />
        </>
      )}
      {k === 3 && (
        <>
          <circle cx="0" cy="0" r="5" />
          <path d="M0 -5v2M0 3v2M-5 0h2M3 0h2" />
        </>
      )}
    </g>
  );
}

const IB_CSS = `
.ib-root {
  --ib-page: #f8f9fb;
  --ib-hatch: rgba(9, 11, 16, 0.045);
  --ib-paper: #ffffff;
  --ib-card: #ffffff;
  --ib-raise: #f4f5f7;
  --ib-ink: #090b10;
  --ib-soft: #334155;
  --ib-muted: #525866;
  --ib-faint: #8b95a7;
  --ib-line: #e2e5ec;
  --ib-line-strong: #c8cfdd;
  --ib-bracket: #94a3b8;
  --ib-accent: #2563eb;
  --ib-inv: #090b10;
  --ib-inv-ink: #ffffff;
  position: relative;
  width: 100%;
  background-color: var(--ib-page);
  color: var(--ib-ink);
  padding: 40px 16px;
}

.ib-root[data-theme="dark"] {
  --ib-page: #090b10;
  --ib-hatch: rgba(255, 255, 255, 0.04);
  --ib-paper: #0f131c;
  --ib-card: #121722;
  --ib-raise: #181f2d;
  --ib-ink: #f4f6fa;
  --ib-soft: #cbd5e1;
  --ib-muted: #94a0b8;
  --ib-faint: #64748b;
  --ib-line: #21293a;
  --ib-line-strong: #323e57;
  --ib-bracket: #475569;
  --ib-accent: #3b82f6;
  --ib-inv: #f4f6fa;
  --ib-inv-ink: #090b10;
}

.ib-shell { width: 100%; max-width: 1152px; margin: 0 auto; container-type: inline-size; }
.ib-sec { position: relative; background: var(--ib-paper); border: 1px solid var(--ib-line); padding: clamp(28px, 5cqw, 60px) clamp(16px, 4cqw, 44px); }
.ib-frame { position: relative; display: flex; flex-direction: column; }
.ib-c { position: absolute; width: 12px; height: 12px; border-color: var(--ib-bracket); border-style: solid; border-width: 0; pointer-events: none; transition: border-color .25s, transform .3s; }
.ib-c-tl { top: -5px; left: -5px; border-top-width: 1.5px; border-left-width: 1.5px; }
.ib-c-tr { top: -5px; right: -5px; border-top-width: 1.5px; border-right-width: 1.5px; }
.ib-c-bl { bottom: -5px; left: -5px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
.ib-c-br { bottom: -5px; right: -5px; border-bottom-width: 1.5px; border-right-width: 1.5px; }
.ib-frame:hover > .ib-c { border-color: var(--ib-accent); }
.ib-frame:hover > .ib-c-tl { transform: translate(-2px, -2px); }
.ib-frame:hover > .ib-c-tr { transform: translate(2px, -2px); }
.ib-frame:hover > .ib-c-bl { transform: translate(-2px, 2px); }
.ib-frame:hover > .ib-c-br { transform: translate(2px, 2px); }
.ib-bento { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
@container (min-width: 720px) {
  .ib-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ib-wide { grid-column: 1 / -1; }
}
.ib-card { background: var(--ib-card); border: 1px solid var(--ib-line); padding: 20px; display: flex; flex-direction: column; gap: 14px; flex: 1; transition: border-color .25s; }
.ib-card:hover { border-color: var(--ib-line-strong); }
.ib-flow { stroke: var(--ib-line-strong); fill: none; stroke-width: 1.3; transition: stroke .25s; }
.ib-flow-on { stroke: var(--ib-accent); }
.ib-dash { stroke-dasharray: 3 4; animation: ib-dash 1.2s linear infinite; }
.ib-pkt { fill: var(--ib-accent); }
.ib-node { fill: var(--ib-raise); stroke: var(--ib-line-strong); transition: stroke .25s; }
.ib-tool-on rect.ib-node { stroke: var(--ib-accent); }
.ib-line-draw { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset 1.4s cubic-bezier(.4,.1,.2,1); }
[data-in="true"] .ib-line-draw { stroke-dashoffset: 0; }
@keyframes ib-dash { to { stroke-dashoffset: -14; } }
@media (prefers-reduced-motion: reduce) {
  .ib-dash { animation: none; }
  .ib-line-draw { transition: none; stroke-dashoffset: 0; }
}
`;

export function InkOrbitFeatures() {
  const { resolvedTheme } = useTheme();
  const { locale, dir } = useLanguage();
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [featRef, featIn] = useInView(0.12);
  const [reports, setReports] = React.useState(142);
  const [side, setSide] = React.useState<"" | "left" | "right">("");
  const [hoverTool, setHoverTool] = React.useState(-1);
  const [autoTool, setAutoTool] = React.useState(0);
  const [hoverPt, setHoverPt] = React.useState(-1);

  React.useEffect(() => {
    if (!featIn) return;
    const t = setInterval(() => setReports((n) => n + 1), 2800);
    return () => clearInterval(t);
  }, [featIn]);

  React.useEffect(() => {
    if (hoverTool >= 0) return;
    const t = setInterval(() => setAutoTool((a) => (a + 1) % 4), 1700);
    return () => clearInterval(t);
  }, [hoverTool]);

  const isDark = mounted && resolvedTheme === "dark";
  const activeTool = hoverTool >= 0 ? hoverTool : autoTool;

  const copy =
    locale === "ar"
      ? {
          tag: "كيف تترابط المنظومة",
          titleA: "معمارية موحّدة تربط",
          titleB: "كل قنوات شغلك لحظياً",
          collabTitle: "كل القنوات في نقطة تحكم واحدة",
          collabDesc:
            "الموقع، تطبيق الموبايل، وبوتات واتساب وتليجرام يصبّون في نواة واحدة مؤمّنة بدون تكرار أو إدخال يدوي.",
          reportsTitle: "تقارير وتنفيذ تلقائي فوري",
          reportsDesc:
            "كل طلب أو تذكرة أو عملية دفع تتحول فوراً لفاتورة وتقرير أداء حي لصاحب العمل بدون انتظار شيت إكسل.",
          intTitle: "مركز تكاملات حي",
          intDesc:
            "نربط أنظمتك مع WhatsApp API و n8n وبوابات الدفع وقواعد البيانات والـ AI Agents بسلاسة كاملة.",
          tools: ["POS / ERP", "WhatsApp", "Mobile", "AI API"],
          syncing: "مزامنة حية · ",
          insightsTitle: "تتبع الأداء والنمو لحظياً",
          insightsDesc:
            "مرّر المؤشر على المنحنى لمعاينة أثر الأتمتة على سرعة الاستجابة ومعدل إتمام الطلبات أسبوعاً بعد أسبوع.",
          forecastLabel: "التوقع",
        }
      : {
          tag: "Connected Architecture",
          titleA: "One Unified Core Across",
          titleB: "Web, Mobile, Systems & AI",
          collabTitle: "Every Channel Into One Core",
          collabDesc:
            "Your website, mobile app, WhatsApp AI bots, and branch operators feed a single validated backend with zero duplicate data entry.",
          reportsTitle: "Automated Execution & Live Reports",
          reportsDesc:
            "Every confirmed order, invoice, or ticket triggers real-time fulfillment and owner analytics without manual spreadsheets.",
          intTitle: "Live Integrations Hub",
          intDesc:
            "Seamless two-way sync across POS/ERP databases, WhatsApp API, mobile clients, n8n workflows, and custom AI tool endpoints.",
          tools: ["POS / ERP", "WhatsApp", "Mobile", "AI API"],
          syncing: "syncing · ",
          insightsTitle: "Measurable Operational Velocity",
          insightsDesc:
            "Scrub the timeline to inspect how automated routing and unified systems lift completion velocity week over week.",
          forecastLabel: "PROJECTED",
        };

  const L1 = "M122,67 C196,67 210,96 260,96";
  const L2 = "M122,75 C186,75 206,118 260,118";
  const R1 = "M380,96 C414,96 420,84 452,84";
  const R2 = "M380,118 C414,118 420,132 452,132";

  const channels = [
    { x: 56, y: 36, tag: "WEB" },
    { x: 108, y: 24, tag: "APP" },
    { x: 156, y: 42, tag: "BOT" },
    { x: 48, y: 98, tag: "POS" },
    { x: 148, y: 118, tag: "AI" },
  ];

  const tiles = [
    { x: 64, y: 34 },
    { x: 64, y: 116 },
    { x: 236, y: 34 },
    { x: 236, y: 116 },
  ];
  const toolPath = (i: number) => {
    const t = tiles[i];
    const sign = t.x < 150 ? -1 : 1;
    return `M${150 + sign * 17},75 H${150 + sign * 42} V${t.y} H${t.x - sign * 15}`;
  };

  const vals = [22, 26, 25, 32, 31, 38, 37, 45, 44, 53, 59, 66];
  const W = 300;
  const H = 130;
  const split = 8;
  const { line, points } = chartPaths(vals, W, H, 14);
  const idx = hoverPt >= 0 ? hoverPt : points.length - 1;
  const pt = points[idx];
  const pct = Math.round(((vals[idx] - vals[0]) / vals[0]) * 100);

  return (
    <section className="ib-root border-b border-border" data-theme={isDark ? "dark" : "light"} dir={dir}>
      <style>{IB_CSS}</style>
      <div className="ib-shell">
        <div className="ib-sec" ref={featRef} data-in={featIn}>
          <div className="mb-10 flex flex-col items-center text-center gap-3">
            <span className="inline-block border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {copy.tag}
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {copy.titleA}{" "}
              <span className="text-muted-foreground">{copy.titleB}</span>
            </h2>
          </div>

          <div className="ib-bento">
            {/* Wide Flow Diagram Card */}
            <div className="ib-frame ib-wide">
              <Brackets />
              <div className="ib-card p-0 overflow-hidden">
                <div dir="ltr" className="w-full border-b border-border bg-surface-subtle p-4">
                  <svg
                    className="w-full h-auto"
                    viewBox="0 0 640 176"
                    role="img"
                    aria-label="Unified 7lol.online operational flow"
                  >
                    <g onMouseEnter={() => setSide("left")} onMouseLeave={() => setSide("")}>
                      {channels.map((c, i) => (
                        <line
                          key={i}
                          x1={c.x}
                          y1={c.y}
                          x2="106"
                          y2="71"
                          stroke="var(--ib-line-strong)"
                          strokeDasharray="2 3"
                        />
                      ))}
                      <g transform="translate(93,58)">
                        <rect width="26" height="26" rx="6" className="ib-node" />
                        <g transform="translate(5,5)" style={{ color: "var(--ib-accent)" }}>
                          <SevenMark size={16} />
                        </g>
                      </g>
                      {channels.map((c, i) => (
                        <g key={c.tag} transform={`translate(${c.x},${c.y})`}>
                          <rect
                            x="-18"
                            y="-11"
                            width="36"
                            height="22"
                            rx="5"
                            className="ib-node"
                          />
                          <text
                            x="0"
                            y="3"
                            textAnchor="middle"
                            fontSize="8"
                            fontWeight="600"
                            fill="var(--ib-ink)"
                            fontFamily="var(--font-mono)"
                          >
                            {c.tag}
                          </text>
                          <circle cx="14" cy="-8" r="2.6" fill={i === 2 ? "#10b981" : "var(--ib-accent)"} />
                        </g>
                      ))}
                    </g>

                    {[L1, L2].map((d, i) => (
                      <path
                        key={d}
                        d={d}
                        className={`ib-flow${side === "left" ? " ib-flow-on" : ""}${i ? " ib-dash" : ""}`}
                      />
                    ))}
                    {[R1, R2].map((d, i) => (
                      <path
                        key={d}
                        d={d}
                        className={`ib-flow${side === "right" ? " ib-flow-on" : ""}${i ? " ib-dash" : ""}`}
                      />
                    ))}
                    {[L1, L2, R1, R2].map((d, i) => (
                      <circle key={i} r="2.6" className="ib-pkt">
                        <animateMotion
                          dur={`${2.2 + (i % 2) * 0.5}s`}
                          begin={`${i * 0.35}s`}
                          repeatCount="indefinite"
                          path={d}
                        />
                      </circle>
                    ))}

                    {/* Hub Chip */}
                    <g transform="translate(260,85)">
                      <rect x="-4" y="-4" width="128" height="52" rx="9" fill="none" stroke="var(--ib-line)" />
                      <rect width="120" height="44" rx="7" className="ib-node" />
                      <rect x="10" y="10" width="24" height="24" rx="5" fill="var(--ib-accent)" />
                      <g transform="translate(14,14)" style={{ color: "#ffffff" }}>
                        <SevenMark size={16} />
                      </g>
                      <text
                        x="42"
                        y="26"
                        fontSize="9.5"
                        letterSpacing="1.2"
                        fontWeight="700"
                        fill="var(--ib-ink)"
                        fontFamily="var(--font-mono)"
                      >
                        7LOL CORE
                      </text>
                    </g>

                    {/* Live Report Stack */}
                    <g onMouseEnter={() => setSide("right")} onMouseLeave={() => setSide("")}>
                      {[2, 1, 0].map((k) => (
                        <g
                          key={reports - k}
                          transform={`translate(${452 + k * 11},${42 - k * 9})`}
                          opacity={1 - k * 0.25}
                        >
                          <rect
                            width="140"
                            height="100"
                            rx="5"
                            fill="var(--ib-paper)"
                            stroke="var(--ib-line-strong)"
                          />
                          {k === 0 && (
                            <>
                              <text
                                x="10"
                                y="17"
                                fontSize="7.5"
                                fill="var(--ib-muted)"
                                fontFamily="var(--font-mono)"
                              >
                                {`SYNC #${reports}`}
                              </text>
                              <rect x="10" y="25" width="66" height="5" rx="1" fill="var(--ib-accent)" />
                              <rect x="10" y="34" width="96" height="3" rx="1" fill="var(--ib-line-strong)" />
                              {[18, 28, 16, 32, 24, 38].map((h, j) => (
                                <rect
                                  key={j}
                                  x={12 + j * 13}
                                  y={90 - h}
                                  width="8"
                                  height={h}
                                  fill={j === 5 ? "var(--ib-accent)" : "var(--ib-ink)"}
                                  opacity={j === 5 ? 1 : 0.25 + j * 0.1}
                                />
                              ))}
                              <path
                                d="M94 62h34M94 70h28M94 78h32"
                                stroke="var(--ib-line-strong)"
                                strokeWidth="2.4"
                              />
                            </>
                          )}
                        </g>
                      ))}
                    </g>
                  </svg>
                </div>

                <div className="grid grid-cols-1 gap-6 p-5 sm:grid-cols-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{copy.collabTitle}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{copy.collabDesc}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{copy.reportsTitle}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{copy.reportsDesc}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Integrations Sync Card */}
            <div className="ib-frame">
              <Brackets />
              <div className="ib-card">
                <div dir="ltr">
                  <svg className="w-full h-auto" viewBox="0 0 300 150" role="group" aria-label="Integrations hub">
                    {tiles.map((_, i) => (
                      <path
                        key={i}
                        d={toolPath(i)}
                        className={`ib-flow${activeTool === i ? " ib-flow-on" : ""}`}
                      />
                    ))}
                    <circle key={activeTool} r="2.6" className="ib-pkt">
                      <animateMotion dur="1.15s" repeatCount="indefinite" path={toolPath(activeTool)} />
                    </circle>
                    <g transform="translate(133,58)">
                      <rect width="34" height="34" rx="7" fill="var(--ib-accent)" />
                      <g transform="translate(8,8)" style={{ color: "#ffffff" }}>
                        <SevenMark size={18} />
                      </g>
                    </g>
                    {tiles.map((t, i) => (
                      <g
                        key={i}
                        className={activeTool === i ? "ib-tool-on cursor-pointer" : "cursor-pointer"}
                        onMouseEnter={() => setHoverTool(i)}
                        onMouseLeave={() => setHoverTool(-1)}
                      >
                        <rect x={t.x - 15} y={t.y - 15} width="30" height="30" rx="6" className="ib-node" />
                        <g transform={`translate(${t.x},${t.y})`} style={{ color: "var(--ib-ink)" }}>
                          <ToolGlyph index={i} />
                        </g>
                        <text
                          x={t.x}
                          y={t.y + (t.y < 75 ? -21 : 27)}
                          textAnchor="middle"
                          fontSize="8"
                          fontWeight="600"
                          fill={activeTool === i ? "var(--ib-accent)" : "var(--ib-muted)"}
                          fontFamily="var(--font-mono)"
                        >
                          {copy.tools[i]}
                        </text>
                      </g>
                    ))}
                    <text
                      x="150"
                      y="112"
                      textAnchor="middle"
                      fontSize="7.5"
                      fill="var(--ib-faint)"
                      fontFamily="var(--font-mono)"
                    >
                      {`${copy.syncing}${copy.tools[activeTool]}`}
                    </text>
                  </svg>
                </div>
                <div className="mt-auto">
                  <h3 className="text-sm font-semibold text-foreground">{copy.intTitle}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{copy.intDesc}</p>
                </div>
              </div>
            </div>

            {/* Scrubbable Flat Line Chart Card */}
            <div className="ib-frame">
              <Brackets />
              <div className="ib-card">
                <div dir="ltr">
                  <svg
                    className="w-full h-auto cursor-crosshair"
                    viewBox={`0 0 ${W} ${H + 6}`}
                    onPointerMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setHoverPt(
                        nearestIndex(
                          points.map((q) => q[0]),
                          ((e.clientX - r.left) / r.width) * W,
                        ),
                      );
                    }}
                    onPointerLeave={() => setHoverPt(-1)}
                    role="img"
                    aria-label="Operational velocity chart"
                  >
                    {[0.25, 0.5, 0.75].map((g) => (
                      <line key={g} x1="14" x2={W - 14} y1={H * g} y2={H * g} stroke="var(--ib-line)" />
                    ))}
                    <path
                      d={line}
                      fill="none"
                      stroke="var(--ib-accent)"
                      strokeWidth="2"
                      pathLength={1}
                      className="ib-line-draw"
                    />
                    <line
                      x1={points[split][0]}
                      x2={points[split][0]}
                      y1="10"
                      y2={H - 14}
                      stroke="var(--ib-line-strong)"
                      strokeDasharray="2 3"
                    />
                    <text
                      x={points[split][0] - 4}
                      y={H - 18}
                      textAnchor="end"
                      fontSize="7"
                      fill="var(--ib-faint)"
                      fontFamily="var(--font-mono)"
                    >
                      {copy.forecastLabel}
                    </text>
                    {hoverPt >= 0 && (
                      <line x1={pt[0]} x2={pt[0]} y1="8" y2={H - 14} stroke="var(--ib-accent)" strokeOpacity="0.4" />
                    )}
                    <circle cx={pt[0]} cy={pt[1]} r="4" fill="var(--ib-paper)" stroke="var(--ib-accent)" strokeWidth="2" />
                    <g transform={`translate(${clamp(pt[0], 40, W - 40)},${pt[1] < 34 ? pt[1] + 22 : pt[1] - 12})`}>
                      <rect x="-32" y="-11" width="64" height="16" rx="3" fill="var(--ib-inv)" />
                      <text
                        x="0"
                        y="-0.5"
                        textAnchor="middle"
                        fontSize="7.5"
                        fill="var(--ib-inv-ink)"
                        fontFamily="var(--font-mono)"
                      >
                        {`${idx >= split ? "est " : `wk ${idx + 1} `}+${pct}%`}
                      </text>
                    </g>
                  </svg>
                </div>
                <div className="mt-auto">
                  <h3 className="text-sm font-semibold text-foreground">{copy.insightsTitle}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{copy.insightsDesc}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default InkOrbitFeatures;
