"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type {
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  SVGProps,
} from "react";
import Link from "next/link";
import {
  LazyMotion,
  animate,
  domAnimation,
  m,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import {
  ArrowRight,
  Bot,
  Cpu,
  Globe,
  Layers,
  MousePointer2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/providers/app-providers";
import { ENGINEERING_PILLARS, HERO_CONTENT } from "@/data/site-content";
import { pickText } from "@/lib/i18n/types";
import { localeHref } from "@/lib/seo/config";

/**
 * Adapted from 21st.dev #46638 (Syntra Hero by clevision)
 * Strictly flat architectural Light & Dark tokens (ZERO gradients, ZERO AI neon blobs)
 * with full bilingual AR (RTL) / EN (LTR) support and 7lol.online's 5 Engineering Pillars.
 */

const BLOCK_CSS = `
.n3-root {
  --n3-accent: #2563eb;
  --n3-slab-top: #ffffff;
  --n3-slab-bevel: #f1f3f7;
  --n3-slab-side: #e4e8f0;
  --n3-slab-stroke: #cfd5e2;
  --n3-slab-inlay: #f6f8fb;
  --n3-grid-line: #e2e6ef;
  --n3-orbit-line: #d4dae6;
  --n3-num-ink: #94a0b8;
  --n3-slot-fill: #64748b;
  --n3-card-bg: #ffffff;
  --n3-card-border: #d8dde8;
}

.dark .n3-root {
  --n3-accent: #3b82f6;
  --n3-slab-top: #181f2d;
  --n3-slab-bevel: #131926;
  --n3-slab-side: #0e131d;
  --n3-slab-stroke: #2a3449;
  --n3-slab-inlay: #121722;
  --n3-grid-line: #1b2232;
  --n3-orbit-line: #242e42;
  --n3-num-ink: #64748b;
  --n3-slot-fill: #475569;
  --n3-card-bg: #0f131c;
  --n3-card-border: #263147;
}

.n3-h1 {
  font-size: clamp(2.25rem, 1.15rem + 3.2vw, 4rem);
  line-height: 1.12;
  letter-spacing: -0.025em;
}

html[lang="ar"] .n3-h1 {
  letter-spacing: 0;
  line-height: 1.24;
}

.n3-flip {
  perspective: 600px;
}

.n3-flip-box {
  --d: 0.75em;
  display: inline-grid;
  transform-style: preserve-3d;
  transform: translateZ(calc(var(--d) * -1)) rotateX(0deg);
  transition: transform 500ms cubic-bezier(0.22, 1, 0.36, 1);
}

.n3-flip-face {
  grid-area: 1 / 1;
  display: inline-flex;
  height: 1.5em;
  align-items: center;
  justify-content: center;
  line-height: 1.5em;
  backface-visibility: hidden;
  transform: translateZ(var(--d));
}

.n3-flip-back {
  transform: rotateX(-90deg) translateZ(var(--d));
}

.n3-flip:hover .n3-flip-box,
.n3-flip:focus-visible .n3-flip-box {
  transform: translateZ(calc(var(--d) * -1)) rotateX(90deg);
}

@keyframes n3-float {
  from { transform: translateY(0); }
  to { transform: translateY(-8px); }
}

.n3-float {
  animation: n3-float 6.2s ease-in-out infinite alternate;
}

.n3-stage-card {
  border: 1px solid var(--n3-card-border);
  border-radius: 14px;
  background-color: var(--n3-card-bg);
  transition: border-color 220ms ease, transform 220ms ease;
}

.n3-stage-card-lit {
  border-color: var(--n3-accent);
}

@media (prefers-reduced-motion: reduce) {
  .n3-float, .n3-flip-box { animation: none; transition: none; }
}
`;

// Shared 2:1 isometric geometry
const ISO_X = 0.866;
const ISO_Y = 0.5;
const CX = 500;
const CY = 500;
const RING_FLATTEN = 0.57;
const RING_RX = [395, 515] as const;
const ARTBOARD = 1000;

type SlabType = { half: number; radius: number; top: number; depth: number };

const BASE: SlabType = { half: 168, radius: 38, top: 475, depth: 34 };
const SEAM_GAP = 9;
const MID: SlabType = { half: 151, radius: 34, top: BASE.top - SEAM_GAP - 28, depth: 28 };
const CAP: SlabType = { half: 101, radius: 26, top: MID.top - 14, depth: 14 };

type Point = [number, number];
const round = (n: number) => Math.round(n * 100) / 100;

const project = (x: number, y: number, cx = CX, cy = CY): Point => [
  cx + (x - y) * ISO_X,
  cy + (x + y) * ISO_Y,
];

const footprint = (half: number, radius: number, steps = 12): Point[] => {
  const r = Math.min(radius, half);
  const c = half - r;
  const corners: [number, number, number][] = [
    [c, c, 0],
    [-c, c, 90],
    [-c, -c, 180],
    [c, -c, 270],
  ];
  const pts: Point[] = [];
  for (const [ox, oy, start] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = ((start + (90 * i) / steps) * Math.PI) / 180;
      pts.push([ox + r * Math.cos(a), oy + r * Math.sin(a)]);
    }
  }
  return pts;
};

const toPath = (pts: Point[]) =>
  `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;

const topPath = (slab: SlabType, inset = 0, cx = CX, dy = 0) => {
  const half = slab.half - inset;
  const radius = Math.max(slab.radius - inset, 1);
  return toPath(footprint(half, radius).map(([x, y]) => project(x, y, cx, slab.top + dy)));
};

const hull = (points: Point[]): Point[] => {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const build = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...build(pts), ...build([...pts].reverse())];
};

const bodyPath = (slab: SlabType, inset = 0) => {
  const half = slab.half - inset;
  const radius = Math.max(slab.radius - inset, 1);
  const outline = footprint(half, radius);
  const upper = outline.map(([x, y]) => project(x, y, CX, slab.top));
  const lower = outline.map(([x, y]) => project(x, y, CX, slab.top + slab.depth));
  return toPath(hull([...upper, ...lower]));
};

const facePoint = (slab: SlabType, side: "left" | "right", u: number, v: number): Point => {
  const { half, top, depth } = slab;
  if (side === "left") {
    const [x, y] = project(-half + 2 * half * u, half, CX, top);
    return [x, y + depth * v];
  }
  const [x, y] = project(half, half - 2 * half * u, CX, top);
  return [x, y + depth * v];
};

const FACE_MATRIX = {
  left: `${ISO_X} ${ISO_Y} 0 1`,
  right: `${ISO_X} ${-ISO_Y} 0 1`,
  top: `${ISO_X} ${ISO_Y} ${-ISO_X} ${ISO_Y}`,
};

const ringPoint = (rx: number, angleDeg: number): Point => {
  const a = (angleDeg * Math.PI) / 180;
  return [round(CX + rx * Math.cos(a)), round(CY + rx * RING_FLATTEN * Math.sin(a))];
};

const ringPath = (rx: number) => {
  const ry = rx * RING_FLATTEN;
  return `M${CX + rx} ${CY}A${rx} ${ry} 0 1 1 ${CX - rx} ${CY}A${rx} ${ry} 0 1 1 ${CX + rx} ${CY}Z`;
};

const PLATE_SLABS: SlabType[] = [
  { ...BASE, top: BASE.top + 17, depth: 17 },
  { ...BASE, top: BASE.top, depth: 17 },
  MID,
  { ...CAP, top: CAP.top + 7, depth: 7 },
  { ...CAP, top: CAP.top, depth: 7 },
];

const CORE_PLATE = 2;
const EXPLODE = {
  spring: { stiffness: 105, damping: 25, mass: 1 },
  gap: 94,
  coreLift: 12,
  topPlateY: 230,
  stagger: 0.05,
  scales: [0.63, 0.62, 0.7, 1.07, 1.06],
};

const TARGET_TOPS = PLATE_SLABS.map(
  (_, i) =>
    EXPLODE.topPlateY +
    (PLATE_SLABS.length - 1 - i) * EXPLODE.gap -
    (i === CORE_PLATE ? EXPLODE.coreLift : 0),
);
const TRAVEL = PLATE_SLABS.map((slab, i) => TARGET_TOPS[i] - slab.top);
const clamp = (v: number) => Math.min(1, Math.max(0, v));

const plateProgress = (i: number, p: number) => {
  const delay = Math.abs(i - CORE_PLATE) * EXPLODE.stagger;
  return clamp((p - delay) / (1 - delay));
};
const plateY = (i: number, p: number) => TRAVEL[i] * plateProgress(i, p);
const plateScale = (i: number, p: number) => 1 + (EXPLODE.scales[i] - 1) * plateProgress(i, p);

const tipOffset = (i: number) => {
  const { half, radius } = PLATE_SLABS[i];
  return 0.866 * (2 * half - 0.586 * radius) * EXPLODE.scales[i];
};
const tipX = (i: number, side: "left" | "right") =>
  CX + (side === "right" ? 1 : -1) * tipOffset(i);
const cornerY = (i: number) => TARGET_TOPS[i] + PLATE_SLABS[i].depth / 2;

const STAGE_SIDES: ("left" | "right")[] = ["right", "left", "right", "left", "right"];
const STAGE_CARD_LAYOUT = {
  left: { edge: -1, width: 32 },
  right: { edge: -1, width: 32 },
  restInset: 10,
  outward: 2,
};

const PILLAR_ICONS = [Globe, Smartphone, Layers, Bot, Cpu] as const;

const FaceMark = ({
  slab,
  side,
  u,
  v,
  w,
  h,
  accent,
}: {
  slab: SlabType;
  side: "left" | "right";
  u: number;
  v: number;
  w: number;
  h: number;
  accent?: boolean;
}) => {
  const [x, y] = facePoint(slab, side, u, v);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) matrix(${FACE_MATRIX[side]} 0 0)`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={accent ? "var(--n3-accent)" : "var(--n3-slot-fill)"}
      />
    </g>
  );
};

const SlabBody = ({ slab }: { slab: SlabType }) => (
  <g>
    <path d={bodyPath(slab)} fill="var(--n3-slab-side)" stroke="var(--n3-slab-stroke)" strokeWidth="1.2" />
  </g>
);

const SlabTop = ({ slab, groove }: { slab: SlabType; groove?: number }) => (
  <g>
    <path d={topPath(slab)} fill="var(--n3-slab-bevel)" stroke="var(--n3-slab-stroke)" strokeWidth="1.2" />
    <path d={topPath(slab, 5)} fill="var(--n3-slab-top)" stroke="var(--n3-slab-stroke)" strokeWidth="0.8" />
    {groove !== undefined && (
      <path d={topPath(slab, groove)} fill="none" stroke="var(--n3-slab-stroke)" strokeWidth="1" opacity="0.7" />
    )}
  </g>
);

/** Crisp flat architectural 7lol geometric monogram extruded in isometric top plane */
const CoreBrandMark = ({ x, y }: { x: number; y: number }) => {
  const plane = (lift: number) =>
    `translate(${x} ${y - lift}) matrix(${FACE_MATRIX.top} 0 0) scale(1.25)`;
  return (
    <g>
      {[0, 2, 4].map((lift) => (
        <g key={lift} transform={plane(lift)}>
          <rect x="-24" y="-24" width="48" height="48" rx="10" fill="#1d4ed8" />
        </g>
      ))}
      <g transform={plane(6)}>
        <rect x="-24" y="-24" width="48" height="48" rx="10" fill="var(--n3-accent)" />
        {/* Clean crisp "7" geometric chevron mark */}
        <path
          d="M-11 -9 H11 L-3 12"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
};

const RestingCoreSvg = (props: SVGProps<SVGSVGElement>) => {
  const seam: SlabType = {
    half: MID.half - 2,
    radius: MID.radius - 2,
    top: MID.top + MID.depth - 1,
    depth: SEAM_GAP + 1,
  };
  return (
    <svg viewBox="0 0 1000 1000" role="img" aria-label="7lol.online Engineering Core" {...props}>
      <SlabBody slab={BASE} />
      <SlabTop slab={BASE} groove={12} />
      <FaceMark slab={BASE} side="right" u={0.5} v={0.6} w={5} h={5} />
      <FaceMark slab={BASE} side="right" u={0.58} v={0.6} w={5} h={5} />
      <FaceMark slab={BASE} side="left" u={0.34} v={0.6} w={5} h={5} />

      {/* Solid Royal Sapphire core seam — zero blur/gradient */}
      <path d={bodyPath(seam)} fill="var(--n3-accent)" />

      <SlabBody slab={MID} />
      <SlabTop slab={MID} groove={12} />
      <FaceMark slab={MID} side="left" u={0.62} v={0.44} w={34} h={7} />
      <FaceMark slab={MID} side="left" u={0.2} v={0.44} w={9} h={3} accent />
      <FaceMark slab={MID} side="right" u={0.66} v={0.44} w={22} h={5} />

      <SlabBody slab={CAP} />
      <SlabTop slab={CAP} />
      <path d={topPath(CAP, 19)} fill="var(--n3-slab-inlay)" stroke="var(--n3-slab-stroke)" strokeWidth="1.2" />
      <CoreBrandMark x={CX} y={CAP.top} />
    </svg>
  );
};

const SKIRT = [0, 4, 0, 10, 10];

const Plate = ({
  index,
  progress,
  children,
}: {
  index: number;
  progress: MotionValue<number>;
  children: ReactNode;
}) => {
  const y = useTransform(progress, (v) => plateY(index, v));
  const scale = useTransform(progress, (v) => plateScale(index, v));
  const apart = useTransform(progress, (v) => plateProgress(index, v));
  const slab = PLATE_SLABS[index];
  const skirt = SKIRT[index];
  return (
    <m.g style={{ y, scale }}>
      {skirt > 0 && (
        <m.g style={{ opacity: apart }}>
          <SlabBody slab={{ ...slab, top: slab.top + slab.depth - 1, depth: skirt + 1 }} />
        </m.g>
      )}
      {children}
    </m.g>
  );
};

const PlateNumber = ({ slab, n, main = false }: { slab: SlabType; n: number; main?: boolean }) => {
  const k = slab.half * 0.56;
  const [x, y] = project(k, k, CX, slab.top);
  const plane = `matrix(${FACE_MATRIX.top} 0 0) rotate(-45)`;
  const label = String(n).padStart(2, "0");
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} aria-hidden>
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={24}
        fontWeight={600}
        letterSpacing={2}
        transform={plane}
        fill={main ? "var(--n3-accent)" : "var(--n3-num-ink)"}
      >
        {label}
      </text>
    </g>
  );
};

const ExplodedCoreSvg = ({
  progress,
  ...props
}: SVGProps<SVGSVGElement> & { progress: MotionValue<number> }) => {
  const seam = {
    half: MID.half - 2,
    radius: MID.radius - 2,
    top: MID.top + MID.depth - 1,
    depth: SEAM_GAP + 1,
  };
  return (
    <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
      <Plate index={0} progress={progress}>
        <SlabBody slab={PLATE_SLABS[0]} />
        <SlabTop slab={PLATE_SLABS[0]} groove={10} />
        <PlateNumber slab={PLATE_SLABS[0]} n={1} />
      </Plate>
      <Plate index={1} progress={progress}>
        <SlabBody slab={PLATE_SLABS[1]} />
        <SlabTop slab={PLATE_SLABS[1]} groove={10} />
        <PlateNumber slab={PLATE_SLABS[1]} n={2} />
      </Plate>
      <Plate index={CORE_PLATE} progress={progress}>
        <path d={bodyPath(seam)} fill="var(--n3-accent)" />
        <SlabBody slab={MID} />
        <SlabTop slab={MID} groove={11} />
        <PlateNumber slab={MID} n={3} main />
        <FaceMark slab={MID} side="left" u={0.2} v={0.44} w={9} h={3} accent />
      </Plate>
      <Plate index={3} progress={progress}>
        <SlabBody slab={PLATE_SLABS[3]} />
        <SlabTop slab={PLATE_SLABS[3]} />
        <PlateNumber slab={PLATE_SLABS[3]} n={4} />
      </Plate>
      <Plate index={4} progress={progress}>
        <SlabBody slab={PLATE_SLABS[4]} />
        <SlabTop slab={PLATE_SLABS[4]} />
        <CoreBrandMark x={CX} y={CAP.top} />
      </Plate>
    </svg>
  );
};

const ORBIT_NODES = [
  { ring: 0 as const, angle: 25, size: 5.5 },
  { ring: 0 as const, angle: 145, size: 5 },
  { ring: 0 as const, angle: 265, size: 6 },
  { ring: 1 as const, angle: 70, size: 5.5 },
  { ring: 1 as const, angle: 190, size: 5 },
  { ring: 1 as const, angle: 310, size: 6 },
];

const OrbitalRingsAndBeads = ({
  half,
  animateBeads,
  paused,
  className,
}: {
  half: "back" | "front";
  animateBeads: boolean;
  paused: boolean;
  className?: string;
}) => {
  const ref = useRef<SVGSVGElement>(null);
  const clipId = `n3-clip-flat-${half}`;

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [paused]);

  return (
    <svg ref={ref} viewBox="0 0 1000 1000" aria-hidden className={className}>
      <defs>
        <clipPath id={clipId}>
          {half === "back" ? (
            <rect x="-200" y="-200" width="1400" height={CY + 200} />
          ) : (
            <rect x="-200" y={CY} width="1400" height="700" />
          )}
        </clipPath>
      </defs>
      {half === "back" && (
        <g fill="none" stroke="var(--n3-orbit-line)" strokeWidth="1.2">
          <ellipse cx={CX} cy={CY} rx={RING_RX[0]} ry={RING_RX[0] * RING_FLATTEN} />
          <ellipse cx={CX} cy={CY} rx={RING_RX[1]} ry={RING_RX[1] * RING_FLATTEN} strokeDasharray="4 6" />
        </g>
      )}
      <g clipPath={`url(#${clipId})`}>
        {ORBIT_NODES.map((node, i) => {
          const rx = RING_RX[node.ring];
          const [x, y] = ringPoint(rx, node.angle);
          const dur = node.ring === 0 ? 64 : 88;
          const reverse = node.ring === 1;
          const begin = -dur * (reverse ? 1 - node.angle / 360 : node.angle / 360);
          return (
            <g key={i} transform={animateBeads ? undefined : `translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <circle r={node.size} fill="var(--n3-accent)" stroke="var(--n3-slab-top)" strokeWidth="2" />
              {animateBeads && (
                <animateMotion
                  dur={`${dur}s`}
                  begin={`${begin}s`}
                  repeatCount="indefinite"
                  path={ringPath(rx)}
                  {...(reverse && { keyPoints: "1;0", keyTimes: "0;1", calcMode: "linear" })}
                />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const StageConnector = ({
  plate,
  card,
  y,
  side,
  index,
  lit,
  active,
  progress,
}: {
  plate: number;
  card: number;
  y: number;
  side: "left" | "right";
  index: number;
  lit: boolean;
  active: boolean;
  progress: MotionValue<number>;
}) => {
  const show = useTransform(progress, [0.55, 0.9], [0, 1]);
  const t = useMotionValue(0);
  const dir = side === "right" ? 1 : -1;
  const plateX = plate + dir * 7;
  const nodeX = card - dir * 10;

  const beadX = useTransform(t, (k) => nodeX + (plateX - nodeX) * k);
  const beadOpacity = useTransform([t, show], ([k, s]: number[]) => s * Math.sin(Math.PI * k));

  useEffect(() => {
    if (!active) return;
    const controls = animate(t, [0, 1], {
      duration: 1.6,
      ease: "easeInOut",
      repeat: Infinity,
      repeatDelay: 1.3,
      delay: 0.4 + index * 0.22,
    });
    return () => {
      controls.stop();
      t.set(0);
    };
  }, [active, index, t]);

  return (
    <m.svg
      aria-hidden
      viewBox={`0 0 ${ARTBOARD} ${ARTBOARD}`}
      style={{ opacity: show }}
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <line x1={plateX} x2={nodeX} y1={y} y2={y} stroke="var(--n3-orbit-line)" strokeWidth="1.2" />
      <m.line
        x1={plateX}
        x2={nodeX}
        y1={y}
        y2={y}
        stroke="var(--n3-accent)"
        strokeWidth="1.6"
        initial={false}
        animate={{ opacity: lit ? 1 : 0 }}
        transition={{ duration: 0.2 }}
      />
      <circle cx={plateX} cy={y} r="3" fill="var(--n3-num-ink)" />
      <circle cx={nodeX} cy={y} r="4" fill="var(--n3-accent)" />
      <m.circle cx={beadX} cy={y} r="3" fill="var(--n3-accent)" style={{ opacity: beadOpacity }} />
    </m.svg>
  );
};

const FlipLabel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className="n3-flip-box">
    <span className={cn("n3-flip-face", className)}>{children}</span>
    <span aria-hidden className={cn("n3-flip-face n3-flip-back", className)}>
      {children}
    </span>
  </span>
);

const subscribeVisibility = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};

const FlatIsometricFloor = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60">
    <svg width="100%" height="100%">
      <defs>
        <pattern id="n3-flat-iso" width="84" height="48" patternUnits="userSpaceOnUse">
          <path
            d="M0 24L42 0L84 24M0 24L42 48L84 24"
            fill="none"
            stroke="var(--n3-grid-line)"
            strokeWidth="0.9"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#n3-flat-iso)" />
    </svg>
  </div>
);

export function SyntraHero() {
  const { locale, dir } = useLanguage();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const pointerType = useRef("mouse");
  const visualRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const onScreen = useInView(visualRef, { initial: true, margin: "40px" });
  const pageVisible = useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    () => true,
  );

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 55, damping: 18, mass: 0.9 });
  const y = useSpring(py, { stiffness: 55, damping: 18, mass: 0.9 });
  const rotateY = useTransform(x, (v) => v * 3.5);
  const target = useMotionValue(0);
  const progress = useSpring(target, reduce ? { duration: 0.01 } : EXPLODE.spring);
  const rotateX = useTransform([y, progress], ([v, p]: number[]) => v * -3.5 + p * 4);
  const restOpacity = useTransform(progress, [0, 0.04], [1, 0]);
  const explodedOpacity = useTransform(progress, [0, 0.03], [0, 1]);
  const orbitOpacity = useTransform(progress, [0, 0.6], [1, 0.16]);
  const hintOpacity = useTransform(progress, [0, 0.25], [1, 0]);

  const beadsPaused = open || !onScreen || !pageVisible;

  useEffect(() => {
    target.set(open ? 1 : 0);
  }, [open, target]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - box.left) / box.width - 0.5) * 2);
    py.set(((e.clientY - box.top) / box.height - 0.5) * 2);
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
    setOpen(false);
    setHovered(null);
  };

  const headlineLines = locale === "ar" ? HERO_CONTENT.headlineLines.ar : HERO_CONTENT.headlineLines.en;
  const metricIcons = [Layers, Globe, ShieldCheck];

  return (
    <>
      <style>{BLOCK_CSS}</style>
      <section
        dir={dir}
        aria-labelledby="hero-title"
        className="n3-root relative isolate w-full overflow-x-clip border-b border-border bg-background text-foreground"
      >
        <FlatIsometricFloor />

        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-12 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12 lg:py-16">
          {/* Copy Column */}
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
              <span aria-hidden className="size-2 rounded-full bg-primary" />
              <span>{pickText(HERO_CONTENT.eyebrow, locale)}</span>
            </div>

            <h1 id="hero-title" className="n3-h1 mt-6 font-semibold text-foreground">
              {headlineLines.map((line, i) => (
                <span key={line} className="block">
                  {line}
                  {i === headlineLines.length - 1 && (
                    <span className="text-primary"> {pickText(HERO_CONTENT.accentWord, locale)}</span>
                  )}
                </span>
              ))}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {pickText(HERO_CONTENT.body, locale)}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={localeHref("/start", locale)}
                className="n3-flip inline-flex h-12 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:h-13 sm:text-base"
              >
                <FlipLabel className="gap-2">
                  <span>{pickText(HERO_CONTENT.primaryCta, locale)}</span>
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                </FlipLabel>
              </Link>
              <Link
                href={localeHref("/guides", locale)}
                className="n3-flip inline-flex h-12 items-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent sm:h-13 sm:text-base"
              >
                <FlipLabel className="gap-2">
                  <Terminal className="size-4 text-primary" aria-hidden="true" />
                  <span>{pickText(HERO_CONTENT.secondaryCta, locale)}</span>
                </FlipLabel>
              </Link>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-border pt-7 sm:mt-14">
              {HERO_CONTENT.metrics.map((metric, i) => {
                const Icon = metricIcons[i] ?? Sparkles;
                return (
                  <div
                    key={metric.value}
                    className={cn(
                      "flex flex-col items-start gap-1.5",
                      i > 0 && "border-s border-border ps-4",
                    )}
                  >
                    <Icon className="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    <dd className="font-mono text-lg font-semibold text-foreground sm:text-xl" dir="ltr">
                      {metric.value}
                    </dd>
                    <dt className="text-xs leading-snug text-muted-foreground">
                      {pickText(metric.label, locale)}
                    </dt>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* 3D Isometric Interactive Core Column (always LTR internally so card geometry stays mathematically exact) */}
          <LazyMotion features={domAnimation}>
            <div dir="ltr" className="relative">
              <div
                ref={visualRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                className="@container relative mx-auto aspect-square w-full max-w-[560px] lg:max-w-none"
              >
                <div className="absolute inset-0">
                  <m.div style={{ opacity: orbitOpacity }} className="pointer-events-none absolute inset-0">
                    <OrbitalRingsAndBeads
                      half="back"
                      animateBeads={!reduce}
                      paused={beadsPaused}
                      className="absolute inset-0 size-full overflow-visible"
                    />
                  </m.div>

                  <div className="pointer-events-none absolute inset-0 [perspective:1400px]">
                    <m.div style={{ rotateX, rotateY }} className="absolute inset-0">
                      <div className="n3-float absolute inset-0">
                        <m.div style={{ opacity: restOpacity }} className="absolute inset-0">
                          <RestingCoreSvg className="absolute inset-0 size-full overflow-visible" />
                        </m.div>
                        <m.div style={{ opacity: explodedOpacity }} className="absolute inset-0">
                          <ExplodedCoreSvg
                            progress={progress}
                            className="absolute inset-0 size-full overflow-visible"
                          />
                        </m.div>
                        <div className="pointer-events-none absolute inset-0 hidden md:block">
                          {ENGINEERING_PILLARS.map((pillar, i) => {
                            const side = STAGE_SIDES[i];
                            const { edge, width } = STAGE_CARD_LAYOUT[side];
                            const cardEdge = side === "left" ? (edge + width) * 10 : (100 - edge - width) * 10;
                            return (
                              <StageConnector
                                key={pillar.id}
                                plate={tipX(i, side)}
                                card={cardEdge}
                                y={cornerY(i)}
                                side={side}
                                index={i}
                                lit={hovered === i}
                                active={open && !reduce}
                                progress={progress}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </m.div>
                  </div>

                  <m.div style={{ opacity: orbitOpacity }} className="pointer-events-none absolute inset-0">
                    <OrbitalRingsAndBeads
                      half="front"
                      animateBeads={!reduce}
                      paused={beadsPaused}
                      className="absolute inset-0 size-full overflow-visible"
                    />
                  </m.div>

                  {/* Exploded 5 Pillar Floating Cards (tablet+) */}
                  <div className="pointer-events-none absolute inset-0 hidden md:block">
                    <ul
                      aria-label="5 Engineering Pillars"
                      aria-hidden={!open}
                      className="m-0 list-none p-0 text-[clamp(10px,1.75cqw,13.5px)]"
                    >
                      {ENGINEERING_PILLARS.map((pillar, i) => {
                        const side = STAGE_SIDES[i];
                        const { edge, width } = STAGE_CARD_LAYOUT[side];
                        const leftPct = side === "left" ? edge : 100 - edge - width;
                        const Icon = PILLAR_ICONS[i] ?? Layers;
                        const items = locale === "ar" ? pillar.shortItems.ar : pillar.shortItems.en;
                        return (
                          <ExplodedStageCard
                            key={pillar.id}
                            index={i}
                            side={side}
                            topPct={`${(cornerY(i) / ARTBOARD) * 100}%`}
                            leftPct={`${leftPct}%`}
                            widthPct={`${width}%`}
                            progress={progress}
                            open={open}
                            lit={hovered === i}
                            onHover={(idx) => {
                              setHovered(idx);
                              if (idx !== null && !reduce) setOpen(true);
                            }}
                            dir={dir}
                            number={pillar.number}
                            title={pickText(pillar.title, locale)}
                            subtitle={items.join(" · ")}
                            isCore={pillar.isCore}
                            coreLabel={locale === "ar" ? "النواة" : "CORE"}
                            Icon={Icon}
                          />
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Hover / Tap Invitation */}
                <m.p
                  aria-hidden
                  style={{ opacity: hintOpacity }}
                  dir={dir}
                  className="pointer-events-none absolute top-[84%] left-1/2 m-0 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs whitespace-nowrap text-muted-foreground"
                >
                  <MousePointer2 className="size-3.5 text-primary" strokeWidth={1.8} />
                  <span className="[@media(hover:none)]:hidden">
                    {pickText(HERO_CONTENT.hoverHintDesktop, locale)}
                  </span>
                  <span className="hidden [@media(hover:none)]:inline">
                    {pickText(HERO_CONTENT.hoverHintTouch, locale)}
                  </span>
                </m.p>

                {/* Interactive Hit Target */}
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label="Inspect 7lol.online 5 engineering layers"
                  onPointerDown={(e) => {
                    pointerType.current = e.pointerType;
                  }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse" && !reduce) setOpen(true);
                  }}
                  onClick={(e: MouseEvent<HTMLButtonElement>) => {
                    if (e.detail === 0 || pointerType.current !== "mouse") setOpen((v) => !v);
                  }}
                  onBlur={() => setOpen(false)}
                  className="absolute top-[28%] left-[20%] h-[46%] w-[60%] cursor-pointer rounded-[3rem] focus-visible:outline-2 focus-visible:outline-primary"
                />
              </div>

              {/* Mobile Compact 5-Layer Grid */}
              <ul
                dir={dir}
                className="mt-4 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 md:hidden"
              >
                {ENGINEERING_PILLARS.map((pillar, i) => {
                  const Icon = PILLAR_ICONS[i] ?? Layers;
                  const items = locale === "ar" ? pillar.shortItems.ar : pillar.shortItems.en;
                  return (
                    <li
                      key={pillar.id}
                      className={cn(
                        "n3-stage-card flex items-start gap-3 p-3.5",
                        pillar.isCore && "border-primary",
                      )}
                    >
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-primary">
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">{pillar.number}</span>
                          <p className="truncate text-sm font-semibold text-foreground">
                            {pickText(pillar.title, locale)}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{items.join(" · ")}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </LazyMotion>
        </div>
      </section>
    </>
  );
}

function ExplodedStageCard({
  index,
  side,
  topPct,
  leftPct,
  widthPct,
  progress,
  open,
  lit,
  onHover,
  dir,
  number,
  title,
  subtitle,
  isCore,
  coreLabel,
  Icon,
}: {
  index: number;
  side: "left" | "right";
  topPct: string;
  leftPct: string;
  widthPct: string;
  progress: MotionValue<number>;
  open: boolean;
  lit: boolean;
  onHover: (idx: number | null) => void;
  dir: "rtl" | "ltr";
  number: string;
  title: string;
  subtitle: string;
  isCore?: boolean;
  coreLabel: string;
  Icon: typeof Layers;
}) {
  const opacity = useTransform(progress, [0.35, 0.9], [0, 1]);
  const dirSign = side === "left" ? -1 : 1;
  const x = useTransform(progress, [0, 1], [-dirSign * STAGE_CARD_LAYOUT.restInset, dirSign * STAGE_CARD_LAYOUT.outward]);

  return (
    <li style={{ top: topPct, left: leftPct, width: widthPct }} className="absolute -translate-y-1/2">
      <m.div
        dir={dir}
        style={{ opacity, x }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") onHover(index);
        }}
        onPointerLeave={() => onHover(null)}
        className={cn(
          "n3-stage-card p-[0.85em]",
          open && "pointer-events-auto",
          (lit || isCore) && "n3-stage-card-lit",
        )}
      >
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded border border-border bg-muted text-primary">
            <Icon className="size-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[0.78em] text-muted-foreground">{number}</span>
              {isCore && (
                <span className="rounded bg-primary px-1.5 py-0.5 text-[0.68em] font-semibold text-primary-foreground">
                  {coreLabel}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[0.98em] leading-snug font-semibold text-foreground">{title}</p>
            <p className="mt-0.5 text-[0.82em] leading-snug text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </m.div>
    </li>
  );
}

export default SyntraHero;
