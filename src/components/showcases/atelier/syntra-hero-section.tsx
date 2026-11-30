"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type {
  CSSProperties,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactElement,
  ReactNode,
  SVGProps,
} from "react";
import Link from "next/link";
import {
  AnimatePresence,
  LazyMotion,
  animate,
  domAnimation,
  m,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Cable,
  ChartNoAxesColumnIncreasing,
  FilePen,
  Layers,
  MousePointer2,
  Play,
  ShieldCheck,
  Star,
  Users,
  Workflow,
} from "lucide-react";
import { useLanguage } from "@/components/providers/app-providers";
import { localeHref } from "@/lib/seo/config";
import { cn } from "@/lib/utils";

/* ============================================================================
 * SCOPED SYNTRA #46638 STYLES — Warm Paper Alabaster (#F8F7F3) + Ember (#FF7A2F)
 * ============================================================================ */
const BLOCK_CSS = `
.n3-root {
  --color-n3-page: #F8F7F3;
  --color-n3-ink: #171717;
  --color-n3-grey: #6B6862;
  --color-n3-line: #D9D6D0;
  --color-n3-accent: #FF7A2F;
  --n3-gutter: 20px;
}

@media (min-width: 640px) {
  .n3-root {
    --n3-gutter: 32px;
  }
}

@media (min-width: 1024px) {
  .n3-root {
    --n3-gutter: 56px;
  }
}

.n3-frame {
  padding-left: var(--n3-gutter);
  padding-right: var(--n3-gutter);
}

.n3-hero {
  min-height: calc(100dvh - 64px);
}

@media (max-width: 1023px) {
  .n3-hero {
    min-height: 0;
  }
}

.n3-h1 {
  font-size: clamp(2.1rem, 1.05rem + 2.75vw, 3.65rem);
  line-height: 1.1;
  letter-spacing: -0.03em;
}

.n3-bg {
  background:
    radial-gradient(ellipse 62% 72% at 74% 52%, rgb(255 255 255 / 0.96) 0%, rgb(255 255 255 / 0) 70%),
    radial-gradient(ellipse 42% 48% at 78% 58%, rgb(255 122 47 / 0.085) 0%, rgb(255 122 47 / 0) 70%),
    radial-gradient(ellipse 52% 42% at 100% 0%, rgb(233 230 223 / 0.72) 0%, rgb(233 230 223 / 0) 70%),
    #F8F7F3;
}

[dir="rtl"] .n3-bg {
  background:
    radial-gradient(ellipse 62% 72% at 26% 52%, rgb(255 255 255 / 0.96) 0%, rgb(255 255 255 / 0) 70%),
    radial-gradient(ellipse 42% 48% at 22% 58%, rgb(255 122 47 / 0.085) 0%, rgb(255 122 47 / 0) 70%),
    radial-gradient(ellipse 52% 42% at 0% 0%, rgb(233 230 223 / 0.72) 0%, rgb(233 230 223 / 0) 70%),
    #F8F7F3;
}

.n3-halo {
  border-radius: 9999px;
  background: radial-gradient(closest-side, rgb(255 255 255 / 0.92), rgb(255 255 255 / 0));
}

.n3-floor,
.n3-floor-lit {
  --n3-floor-area: radial-gradient(ellipse 75% 80% at 72% 70%, #000 20%, transparent 100%);
  --n3-floor-edges:
    linear-gradient(to left, transparent 0%, #000 22%), linear-gradient(to top, transparent 0%, #000 28%);
  -webkit-mask-image: var(--n3-floor-area), var(--n3-floor-edges);
  mask-image: var(--n3-floor-area), var(--n3-floor-edges);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}

[dir="rtl"] .n3-floor,
[dir="rtl"] .n3-floor-lit {
  --n3-floor-area: radial-gradient(ellipse 75% 80% at 28% 70%, #000 20%, transparent 100%);
  --n3-floor-edges:
    linear-gradient(to right, transparent 0%, #000 22%), linear-gradient(to top, transparent 0%, #000 28%);
}

.n3-floor {
  opacity: 0.38;
}

.n3-floor-spot {
  position: absolute;
  top: 0;
  left: 0;
  opacity: 0;
  transition: opacity 400ms ease;
  will-change: transform, opacity;
  -webkit-mask-image: radial-gradient(closest-side, #000 0%, transparent 100%);
  mask-image: radial-gradient(closest-side, #000 0%, transparent 100%);
}

.n3-floor-lit {
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform;
}

[data-spot='on'] > .n3-floor-spot {
  opacity: 0.72;
}

@media (max-width: 1023px) {
  .n3-floor,
  .n3-floor-lit {
    --n3-floor-area: radial-gradient(ellipse 90% 60% at 50% 75%, #000 20%, transparent 100%);
  }
}

.n3-fade-edge {
  -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 14%);
  mask-image: linear-gradient(to right, transparent 0%, #000 14%);
}

@media (max-width: 1023px) {
  .n3-fade-edge {
    -webkit-mask-image: none;
    mask-image: none;
  }
}

/* ---------- 3D Cube Flip Buttons ---------- */
.n3-flip {
  perspective: 600px;
}

.n3-flip-box {
  --d: 0.75em;
  display: inline-grid;
  transform-style: preserve-3d;
  transform: translateZ(calc(var(--d) * -1)) rotateX(0deg);
  transition: transform 550ms cubic-bezier(0.22, 1, 0.36, 1);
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

@media (prefers-reduced-motion: reduce) {
  .n3-flip-box {
    transition: none;
  }
  .n3-flip:hover .n3-flip-box,
  .n3-flip:focus-visible .n3-flip-box {
    transform: translateZ(calc(var(--d) * -1));
  }
}

.n3-dot {
  box-shadow: 0 0 0 4px rgb(255 122 47 / 0.16);
}

.n3-rise {
  animation: n3-rise 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

.n3-enter {
  animation: n3-enter 1100ms cubic-bezier(0.22, 1, 0.36, 1) 250ms backwards;
}

@keyframes n3-rise {
  from {
    opacity: 0;
    translate: 0 18px;
  }
}

@keyframes n3-enter {
  from {
    opacity: 0;
    scale: 0.97;
  }
}

@keyframes n3-float {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(calc(var(--n3-float, 6) * -1px));
  }
}

.n3-float {
  animation: n3-float var(--n3-float-seconds, 6.5s) ease-in-out infinite alternate;
}

@keyframes n3-seam {
  from {
    opacity: 0.78;
  }
  to {
    opacity: 1;
  }
}

.n3-seam-pulse {
  animation: n3-seam 4.8s ease-in-out infinite alternate;
}

@media (prefers-reduced-motion: reduce) {
  .n3-rise,
  .n3-enter,
  .n3-float,
  .n3-seam-pulse {
    animation: none;
  }
}

.n3-stage-card {
  border: 1px solid rgb(23 23 23 / 0.08);
  border-radius: 1.25em;
  background: rgb(255 255 255 / 0.88);
  box-shadow:
    0 1px 2px rgb(60 50 40 / 0.04),
    0 14px 34px -18px rgb(90 78 62 / 0.32),
    inset 0 1px 0 rgb(255 255 255 / 0.94);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  transition:
    border-color 300ms ease,
    box-shadow 300ms ease;
}

.n3-stage-card-lit {
  border-color: rgb(255 122 47 / 0.45);
  box-shadow:
    0 1px 2px rgb(60 50 40 / 0.04),
    0 18px 38px -18px rgb(255 122 47 / 0.42),
    inset 0 1px 0 rgb(255 255 255 / 0.95);
}

@container (max-width: 640px) {
  .n3-stage-apps {
    display: none;
  }
}
`;

/* ============================================================================
 * ISOMETRIC GEOMETRY & CONFIG
 * ============================================================================ */
const ISO_X = 0.866;
const ISO_Y = 0.5;
const CX = 500;
const CY = 500;
const RING_FLATTEN = 0.57;
const RING_RX = [400, 530] as const;

type SlabType = {
  half: number;
  radius: number;
  top: number;
  depth: number;
};

const BASE: SlabType = { half: 168, radius: 40, top: 475, depth: 34 };
const SEAM_GAP = 9;
const MID: SlabType = { half: 151, radius: 36, top: BASE.top - SEAM_GAP - 28, depth: 28 };
const CAP: SlabType = { half: 101, radius: 28, top: MID.top - 14, depth: 14 };

type Point = [number, number];
const round = (n: number) => Math.round(n * 100) / 100;

const project = (x: number, y: number, cx = CX, cy = CY): Point => [
  cx + (x - y) * ISO_X,
  cy + (x + y) * ISO_Y,
];

const footprint = (half: number, radius: number, steps = 14): Point[] => {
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
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) {
        out.pop();
      }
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

const LEAF = "M11 0H19A3 3 0 0 1 22 3V11A11 11 0 0 1 11 22H3A3 3 0 0 1 0 19V11A11 11 0 0 1 11 0Z";
const TURNS = [0, 90, 180, 270];
const LEAF_OPACITY = [1, 0.9, 0.8, 0.9];

const SyntraLeaves = ({ fill, fades = false, stroke }: { fill: string; fades?: boolean; stroke?: string }) => (
  <>
    {TURNS.map((turn, i) => (
      <path
        key={turn}
        d={LEAF}
        transform={`rotate(${turn}) translate(-25 -25)`}
        fill={fill}
        stroke={stroke}
        strokeWidth={stroke ? 0.6 : undefined}
        opacity={fades ? LEAF_OPACITY[i] : 1}
      />
    ))}
  </>
);

/* ============================================================================
 * SHARED CORE SVG PARTS (Namespaced IDs to prevent duplicate DOM collisions)
 * ============================================================================ */
const ORANGE = "#FF7A2F";
const LOGO_SIDE = ["#B24C19", "#C3531C", "#D15A1F", "#DC6022", "#E46525", "#EA6A28"];
const LOGO_SCALE = 1.42;

const FaceMark = ({
  slab,
  side,
  u,
  v,
  w,
  h,
  fill,
  glow,
  blurSmId,
}: {
  slab: SlabType;
  side: "left" | "right";
  u: number;
  v: number;
  w: number;
  h: number;
  fill: string;
  glow?: boolean;
  blurSmId: string;
}) => {
  const [x, y] = facePoint(slab, side, u, v);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) matrix(${FACE_MATRIX[side]} 0 0)`}>
      {glow && (
        <rect
          x={-w / 2 - 2}
          y={-h / 2 - 3}
          width={w + 4}
          height={h + 6}
          rx={h}
          fill={fill}
          filter={`url(#${blurSmId})`}
          opacity="0.75"
        />
      )}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} />
    </g>
  );
};

const PanelLine = ({
  slab,
  side,
  v,
  from = 0.14,
  to = 0.86,
}: {
  slab: SlabType;
  side: "left" | "right";
  v: number;
  from?: number;
  to?: number;
}) => {
  const [x1, y1] = facePoint(slab, side, from, v);
  const [x2, y2] = facePoint(slab, side, to, v);
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#A7A298" strokeWidth="0.9" opacity="0.55" />;
};

const Fastener = ({ slab, x, y, holeId }: { slab: SlabType; x: number; y: number; holeId: string }) => {
  const [px, py] = project(x, y, CX, slab.top);
  return (
    <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) matrix(${FACE_MATRIX.top} 0 0)`}>
      <circle r="6.5" fill={`url(#${holeId})`} stroke="#C9C5BB" strokeWidth="1" />
    </g>
  );
};

const SlabBody = ({ slab, p }: { slab: SlabType; p: string }) => (
  <g>
    <path d={bodyPath(slab)} fill={`url(#${p}-side)`} />
    <path d={bodyPath(slab)} fill={`url(#${p}-side-shade)`} />
    <path d={bodyPath(slab)} fill="none" stroke="#CFCBC1" strokeWidth="1" opacity="0.85" />
  </g>
);

const SlabTop = ({ slab, groove, p }: { slab: SlabType; groove?: number; p: string }) => (
  <g>
    <path d={topPath(slab)} fill={`url(#${p}-bevel)`} stroke="#D9D6D0" strokeWidth="1" />
    <path d={topPath(slab, 4.5)} fill={`url(#${p}-top)`} stroke="#fff" strokeWidth="1" opacity="1" />
    {groove !== undefined && (
      <path d={topPath(slab, groove)} fill="none" stroke="#DAD6CE" strokeWidth="1.2" />
    )}
  </g>
);

const CoreLogo = ({ x, y, p }: { x: number; y: number; p: string }) => {
  const plane = (lift: number) =>
    `translate(${x} ${y - lift}) matrix(${FACE_MATRIX.top} 0 0) scale(${LOGO_SCALE})`;
  const top = LOGO_SIDE.length;
  return (
    <g>
      <g transform={`${plane(0)} translate(2.4 2.4)`} opacity="0.22" filter={`url(#${p}-blur-sm)`}>
        <SyntraLeaves fill="#6E6556" />
      </g>
      {LOGO_SIDE.map((fill, k) => (
        <g key={fill} transform={plane(k)}>
          <SyntraLeaves fill={fill} />
        </g>
      ))}
      <g transform={plane(top)}>
        <rect
          x="-27"
          y="-27"
          width="54"
          height="54"
          fill={`url(#${p}-logo-top)`}
          clipPath={`url(#${p}-mark-clip)`}
        />
        <SyntraLeaves fill="none" stroke="#FFD3B4" />
      </g>
    </g>
  );
};

const CoreDefs = ({ p }: { p: string }) => (
  <defs>
    <linearGradient id={`${p}-side`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#F3F1EB" />
      <stop offset="0.46" stopColor="#E9E6DF" />
      <stop offset="0.5" stopColor="#DAD6CD" />
      <stop offset="1" stopColor="#E3DFD7" />
    </linearGradient>
    <linearGradient id={`${p}-side-shade`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.45" stopColor="#7C7566" stopOpacity="0" />
      <stop offset="1" stopColor="#7C7566" stopOpacity="0.16" />
    </linearGradient>
    <linearGradient id={`${p}-bevel`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="1" stopColor="#E6E2DA" />
    </linearGradient>
    <linearGradient id={`${p}-top`} x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="1" stopColor="#F2EFE9" />
    </linearGradient>
    <linearGradient id={`${p}-inlay`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#EFEBE4" />
      <stop offset="1" stopColor="#FFFFFF" />
    </linearGradient>
    <linearGradient id={`${p}-seam`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#FFC59F" />
      <stop offset="0.5" stopColor={ORANGE} />
      <stop offset="1" stopColor="#FFA470" />
    </linearGradient>
    <linearGradient id={`${p}-slot`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5F5A52" />
      <stop offset="1" stopColor="#8E897F" />
    </linearGradient>
    <linearGradient id={`${p}-logo-top`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFB07C" />
      <stop offset="0.55" stopColor="#FF8442" />
      <stop offset="1" stopColor="#FF6E24" />
    </linearGradient>
    <clipPath id={`${p}-mark-clip`}>
      <SyntraLeaves fill="#000" />
    </clipPath>
    <radialGradient id={`${p}-hole`} cx="0.5" cy="0.4" r="0.7">
      <stop offset="0" stopColor="#D9D5CC" />
      <stop offset="1" stopColor="#F3F1EB" />
    </radialGradient>
    <filter id={`${p}-blur-sm`} x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="3.5" />
    </filter>
    <filter id={`${p}-blur-glow`} x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="9" />
    </filter>
    <filter id={`${p}-blur-spill`} x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="18" />
    </filter>
  </defs>
);

const SyntraCoreObject = (props: SVGProps<SVGSVGElement>) => {
  const uid = useId().replace(/[^\w-]/g, "");
  const p = `${uid}-rest`;
  const seam: SlabType = {
    half: MID.half - 2,
    radius: MID.radius - 2,
    top: MID.top + MID.depth - 1,
    depth: SEAM_GAP + 1,
  };
  const spillDy = BASE.top - MID.top;
  return (
    <svg viewBox="0 0 1000 1000" role="img" aria-label="7lol.online Engineering Core" {...props}>
      <CoreDefs p={p} />
      <SlabBody slab={BASE} p={p} />
      <SlabTop slab={BASE} groove={10} p={p} />
      <PanelLine slab={BASE} side="left" v={0.3} />
      <PanelLine slab={BASE} side="right" v={0.3} />
      <FaceMark slab={BASE} side="right" u={0.5} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={BASE} side="right" u={0.58} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={BASE} side="right" u={0.66} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={BASE} side="left" u={0.32} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={BASE} side="left" u={0.4} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />

      <g className="n3-seam-pulse">
        <path d={topPath(MID, 4, CX, spillDy)} fill={ORANGE} opacity="0.24" filter={`url(#${p}-blur-spill)`} />
        <path d={bodyPath(seam)} fill={ORANGE} opacity="0.6" filter={`url(#${p}-blur-glow)`} />
      </g>
      <path d={bodyPath(seam)} fill={`url(#${p}-seam)`} />

      <SlabBody slab={MID} p={p} />
      <SlabTop slab={MID} groove={11} p={p} />
      <PanelLine slab={MID} side="left" v={0.78} />
      <PanelLine slab={MID} side="right" v={0.78} />
      <FaceMark slab={MID} side="left" u={0.62} v={0.42} w={34} h={7.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={MID} side="left" u={0.34} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={MID} side="left" u={0.42} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={MID} side="right" u={0.44} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={MID} side="right" u={0.52} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <FaceMark slab={MID} side="right" u={0.68} v={0.42} w={22} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      <g className="n3-seam-pulse">
        <FaceMark slab={MID} side="left" u={0.2} v={0.42} w={7} h={2.6} fill={ORANGE} glow blurSmId={`${p}-blur-sm`} />
      </g>

      <Fastener slab={MID} x={0} y={-MID.half + 28} holeId={`${p}-hole`} />
      <Fastener slab={MID} x={-MID.half + 28} y={0} holeId={`${p}-hole`} />
      <Fastener slab={MID} x={MID.half - 28} y={0} holeId={`${p}-hole`} />
      <Fastener slab={MID} x={0} y={MID.half - 28} holeId={`${p}-hole`} />

      <SlabBody slab={CAP} p={p} />
      <SlabTop slab={CAP} p={p} />
      <path d={topPath(CAP, 19)} fill={`url(#${p}-inlay)`} stroke="#DDD9D1" strokeWidth="1.2" />
      <path d={topPath(CAP, 20.5)} fill="none" stroke="#fff" strokeWidth="1" opacity="0.9" />
      <CoreLogo x={CX} y={CAP.top} p={p} />
    </svg>
  );
};

/* ============================================================================
 * EXPLODED PLATES + STAGE DATA (Mapped cleanly to 7lol.online's 5 pillars)
 * ============================================================================ */
type AppName =
  | "Slack"
  | "GitHub"
  | "Notion"
  | "Google Drive"
  | "Zapier"
  | "OpenAI"
  | "Gemini"
  | "Claude"
  | "Google Sheets"
  | "Google Analytics";

type StageConfig = {
  titleAr: string;
  titleEn: string;
  itemsAr: string[];
  itemsEn: string[];
  apps: readonly AppName[];
  icon?: "sources" | "context" | "automation" | "outcomes";
  side: "left" | "right";
  main?: boolean;
};

const STAGES: readonly StageConfig[] = [
  {
    titleAr: "المواقع والمتاجر",
    titleEn: "Web & Storefronts",
    itemsAr: ["واجهات فائقة السرعة", "بحث ذكي", "تحويل أعلى"],
    itemsEn: ["Fast SSR", "Smart Search", "Conversion"],
    apps: ["Google Analytics", "GitHub", "Notion"],
    icon: "sources",
    side: "right",
  },
  {
    titleAr: "تطبيقات الموبايل",
    titleEn: "Mobile Apps",
    itemsAr: ["إشعارات فورية", "متابعة التجار", "ربط مباشر"],
    itemsEn: ["iOS & Android", "Push Alerts", "Live Sync"],
    apps: ["Google Drive", "Notion", "Slack"],
    icon: "context",
    side: "left",
  },
  {
    titleAr: "أنظمة الإدارة المخصصة",
    titleEn: "Custom Business OS",
    itemsAr: ["مطاعم", "عيادات ومحاماة", "صلاحيات RBAC"],
    itemsEn: ["Restaurant POS", "Clinics & Legal", "RBAC Core"],
    apps: ["OpenAI", "Gemini", "Claude"],
    side: "right",
    main: true,
  },
  {
    titleAr: "بوتات واتساب والأتمتة",
    titleEn: "AI Bots & n8n Flows",
    itemsAr: ["رد بالعامية المصرية", "استقبال الطلبات", "تأكيد تلقائي"],
    itemsEn: ["Egyptian Dialect", "Auto Orders", "Webhooks"],
    apps: ["Zapier", "Slack", "Google Sheets"],
    icon: "automation",
    side: "left",
  },
  {
    titleAr: "ذكاء اصطناعي و R&D",
    titleEn: "Deep Tech & RAG",
    itemsAr: ["بحث بالمستندات", "استدعاء أدوات", "تقارير لحظية"],
    itemsEn: ["Hybrid RAG", "Tool Agents", "Telemetry"],
    apps: ["OpenAI", "Claude", "Google Analytics"],
    icon: "outcomes",
    side: "right",
  },
];

const MOTION = {
  floatDistance: 10,
  floatSeconds: 6.5,
  tiltDegrees: 3.5,
  ringParallax: 12,
  backdropParallax: 5,
  orbitSeconds: [70, 95],
  orbitOpenOpacity: 0.15,
};

const ARTBOARD = 1000;
const EXPLODE = {
  spring: { stiffness: 105, damping: 25, mass: 1 },
  gap: 94,
  aiLift: 12,
  topPlateY: 230,
  stagger: 0.05,
  scales: [0.63, 0.62, 0.7, 1.07, 1.06],
};

const STAGE_CARDS = {
  left: { edge: 1, width: 29 },
  right: { edge: 1, width: 29 },
  restInset: 10,
  outward: 2,
  beadSeconds: 1.6,
};

const PLATE_SLABS: SlabType[] = [
  { ...BASE, top: BASE.top + 17, depth: 17 },
  { ...BASE, top: BASE.top, depth: 17 },
  MID,
  { ...CAP, top: CAP.top + 7, depth: 7 },
  { ...CAP, top: CAP.top, depth: 7 },
];

const AI_PLATE = 2;
const TARGET_TOPS = PLATE_SLABS.map(
  (_, i) =>
    EXPLODE.topPlateY +
    (PLATE_SLABS.length - 1 - i) * EXPLODE.gap -
    (i === AI_PLATE ? EXPLODE.aiLift : 0)
);
const TRAVEL = PLATE_SLABS.map((slab, i) => TARGET_TOPS[i] - slab.top);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const plateProgress = (i: number, p: number) => {
  const delay = Math.abs(i - AI_PLATE) * EXPLODE.stagger;
  return clamp01((p - delay) / (1 - delay));
};
const plateY = (i: number, p: number) => TRAVEL[i] * plateProgress(i, p);
const plateScale = (i: number, p: number) => 1 + (EXPLODE.scales[i] - 1) * plateProgress(i, p);
const tipOffset = (i: number) => {
  const { half, radius } = PLATE_SLABS[i];
  return 0.866 * (2 * half - 0.586 * radius) * EXPLODE.scales[i];
};
const tipX = (i: number, side: "left" | "right") => CX + (side === "right" ? 1 : -1) * tipOffset(i);
const cornerY = (i: number) => TARGET_TOPS[i] + PLATE_SLABS[i].depth / 2;

const SKIRT = [0, 4, 0, 10, 10];

const Plate = ({
  index,
  progress,
  blurSpillId,
  p,
  children,
}: {
  index: number;
  progress: MotionValue<number>;
  blurSpillId: string;
  p: string;
  children: ReactNode;
}) => {
  const y = useTransform(progress, (v) => plateY(index, v));
  const scale = useTransform(progress, (v) => plateScale(index, v));
  const apart = useTransform(progress, (v) => plateProgress(index, v));
  const shadow = useTransform(apart, (v) => v * 0.16);
  const slab = PLATE_SLABS[index];
  const skirt = SKIRT[index];

  return (
    <m.g style={{ y, scale }}>
      {index > 0 && (
        <m.path
          d={topPath(slab, -6, CX, slab.depth + 34)}
          fill="#6E6556"
          filter={`url(#${blurSpillId})`}
          style={{ opacity: shadow }}
        />
      )}
      {skirt > 0 && (
        <m.g style={{ opacity: apart }}>
          <SlabBody slab={{ ...slab, top: slab.top + slab.depth - 1, depth: skirt + 1 }} p={p} />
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
  const textProps = {
    textAnchor: "middle" as const,
    dominantBaseline: "central" as const,
    fontSize: 25,
    fontWeight: 600,
    letterSpacing: 2.5,
  };
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`} aria-hidden>
      <text {...textProps} transform={`translate(0 0.9) ${plane}`} fill="#FFFFFF" opacity="0.95">
        {label}
      </text>
      <text {...textProps} transform={plane} fill={main ? "#FF8C4D" : "#CBC6BC"}>
        {label}
      </text>
    </g>
  );
};

const AiEmphasis = ({
  progress,
  blurSpillId,
}: {
  progress: MotionValue<number>;
  blurSpillId: string;
}) => {
  const on = useTransform(progress, (v) => clamp01((v - 0.5) / 0.4));
  const rim = useTransform(on, (v) => v * 0.9);
  const halo = useTransform(on, (v) => v * 0.55);
  const spill = useTransform(halo, (v) => v * 0.35);

  return (
    <g transform={`translate(${CX} ${MID.top}) matrix(${FACE_MATRIX.top} 0 0)`}>
      <m.circle r="86" fill={ORANGE} filter={`url(#${blurSpillId})`} style={{ opacity: spill }} />
      <m.circle r="56" fill="none" stroke={ORANGE} strokeWidth="1.4" style={{ opacity: rim }} />
      <m.circle r="38" fill="none" stroke={ORANGE} strokeWidth="1" strokeDasharray="3 6" style={{ opacity: halo }} />
      <m.circle r="9" fill={ORANGE} style={{ opacity: rim }} />
    </g>
  );
};

const SyntraExplodedCore = ({
  progress,
  ...props
}: SVGProps<SVGSVGElement> & { progress: MotionValue<number> }) => {
  const uid = useId().replace(/[^\w-]/g, "");
  const p = `${uid}-exp`;
  const strongGlow = useTransform(progress, (v) => clamp01((v - 0.4) / 0.5) * 0.6);
  const seam = { half: MID.half - 2, radius: MID.radius - 2, top: MID.top + MID.depth - 1, depth: SEAM_GAP + 1 };

  const inlay = (slab: (typeof PLATE_SLABS)[number]) => (
    <>
      <path d={topPath(slab, 19)} fill={`url(#${p}-inlay)`} stroke="#DDD9D1" strokeWidth="1.2" />
      <path d={topPath(slab, 20.5)} fill="none" stroke="#fff" strokeWidth="1" opacity="0.9" />
    </>
  );

  return (
    <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
      <CoreDefs p={p} />
      <Plate index={0} progress={progress} blurSpillId={`${p}-blur-spill`} p={p}>
        <SlabBody slab={PLATE_SLABS[0]} p={p} />
        <SlabTop slab={PLATE_SLABS[0]} groove={10} p={p} />
        <PlateNumber slab={PLATE_SLABS[0]} n={1} />
        <FaceMark slab={BASE} side="right" u={0.5} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={BASE} side="right" u={0.58} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={BASE} side="right" u={0.66} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={BASE} side="left" u={0.32} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={BASE} side="left" u={0.4} v={0.62} w={4.5} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
      </Plate>

      <Plate index={1} progress={progress} blurSpillId={`${p}-blur-spill`} p={p}>
        <SlabBody slab={PLATE_SLABS[1]} p={p} />
        <SlabTop slab={PLATE_SLABS[1]} groove={10} p={p} />
        <PlateNumber slab={PLATE_SLABS[1]} n={2} />
        <PanelLine slab={BASE} side="left" v={0.3} />
        <PanelLine slab={BASE} side="right" v={0.3} />
      </Plate>

      <Plate index={AI_PLATE} progress={progress} blurSpillId={`${p}-blur-spill`} p={p}>
        <g className="n3-seam-pulse">
          <path d={topPath(MID, 4, CX, BASE.top - MID.top)} fill={ORANGE} opacity="0.24" filter={`url(#${p}-blur-spill)`} />
          <path d={bodyPath(seam)} fill={ORANGE} opacity="0.6" filter={`url(#${p}-blur-glow)`} />
        </g>
        <m.path d={bodyPath(seam)} fill={ORANGE} filter={`url(#${p}-blur-glow)`} style={{ opacity: strongGlow }} />
        <path d={bodyPath(seam)} fill={`url(#${p}-seam)`} />
        <SlabBody slab={MID} p={p} />
        <SlabTop slab={MID} groove={11} p={p} />
        <PlateNumber slab={MID} n={3} main />
        <PanelLine slab={MID} side="left" v={0.78} />
        <PanelLine slab={MID} side="right" v={0.78} />
        <FaceMark slab={MID} side="left" u={0.62} v={0.42} w={34} h={7.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={MID} side="left" u={0.34} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={MID} side="left" u={0.42} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={MID} side="right" u={0.44} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={MID} side="right" u={0.52} v={0.42} w={5} h={5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <FaceMark slab={MID} side="right" u={0.68} v={0.42} w={22} h={4.5} fill={`url(#${p}-slot)`} blurSmId={`${p}-blur-sm`} />
        <g className="n3-seam-pulse">
          <FaceMark slab={MID} side="left" u={0.2} v={0.42} w={7} h={2.6} fill={ORANGE} glow blurSmId={`${p}-blur-sm`} />
        </g>
        <Fastener slab={MID} x={0} y={-MID.half + 28} holeId={`${p}-hole`} />
        <Fastener slab={MID} x={-MID.half + 28} y={0} holeId={`${p}-hole`} />
        <Fastener slab={MID} x={MID.half - 28} y={0} holeId={`${p}-hole`} />
        <Fastener slab={MID} x={0} y={MID.half - 28} holeId={`${p}-hole`} />
        <AiEmphasis progress={progress} blurSpillId={`${p}-blur-spill`} />
      </Plate>

      <Plate index={3} progress={progress} blurSpillId={`${p}-blur-spill`} p={p}>
        <SlabBody slab={PLATE_SLABS[3]} p={p} />
        <SlabTop slab={PLATE_SLABS[3]} p={p} />
        {inlay(PLATE_SLABS[3])}
        <PlateNumber slab={PLATE_SLABS[3]} n={4} />
      </Plate>

      <Plate index={4} progress={progress} blurSpillId={`${p}-blur-spill`} p={p}>
        <SlabBody slab={PLATE_SLABS[4]} p={p} />
        <SlabTop slab={PLATE_SLABS[4]} p={p} />
        {inlay(CAP)}
        <CoreLogo x={CX} y={CAP.top} p={p} />
      </Plate>
    </svg>
  );
};

/* ============================================================================
 * ORBITS, SHADOW, BACKDROP & CRYSTALS
 * ============================================================================ */
const SyntraCoreShadow = (props: SVGProps<SVGSVGElement>) => {
  const uid = useId().replace(/[^\w-]/g, "");
  const floor = { ...BASE, top: BASE.top + BASE.depth + 30 };
  return (
    <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
      <defs>
        <filter id={`${uid}-lg`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <filter id={`${uid}-md`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <path d={topPath(floor, -14)} fill="#8A8377" opacity="0.2" filter={`url(#${uid}-lg)`} />
      <path d={topPath(floor, 6)} fill="#5D574D" opacity="0.22" filter={`url(#${uid}-md)`} />
    </svg>
  );
};

const BG_NODES: [number, number][] = [
  [118, 132], [318, 82], [690, 96], [884, 188],
  [936, 470], [70, 512], [150, 858], [850, 846],
];

const SyntraDepthBackdrop = (props: SVGProps<SVGSVGElement>) => {
  const uid = useId().replace(/[^\w-]/g, "");
  return (
    <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
      <defs>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <g fill={`url(#${uid}-glass)`} stroke="#E3E0D9" strokeWidth="1" opacity="0.35">
        <rect width="290" height="250" rx="22" transform="matrix(0.866 -0.5 0 1 232 300)" />
        <rect width="290" height="250" rx="22" transform="matrix(0.866 0.5 0 1 520 150)" />
      </g>
      <g fill="#fff" stroke="#CFCBC1" strokeWidth="1">
        {BG_NODES.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 4 : 3} opacity="0.85" />
        ))}
      </g>
    </svg>
  );
};

const DOTS = Array.from({ length: 26 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const r = 160 + ((i * 53) % 340);
  return [
    round(CX + r * Math.cos(a) * 1.02),
    round(CY + r * Math.sin(a) * RING_FLATTEN * 1.6),
    0.8 + (i % 3) * 0.5,
  ] as const;
});

const SyntraTechnicalBackdrop = (props: SVGProps<SVGSVGElement>) => {
  const uid = useId().replace(/[^\w-]/g, "");
  return (
    <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
      <defs>
        <linearGradient id={`${uid}-av`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C9C5BC" stopOpacity="0" />
          <stop offset="0.5" stopColor="#C9C5BC" stopOpacity="0.45" />
          <stop offset="1" stopColor="#C9C5BC" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-ah`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C9C5BC" stopOpacity="0" />
          <stop offset="0.5" stopColor="#C9C5BC" stopOpacity="0.7" />
          <stop offset="1" stopColor="#C9C5BC" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={CX - 0.5} y="110" width="1" height="780" fill={`url(#${uid}-av)`} />
      <rect x="70" y={CY - 0.5} width="860" height="1" fill={`url(#${uid}-ah)`} />
      <g fill="#C9C5BC">
        {DOTS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} opacity={0.35 + (i % 4) * 0.12} />
        ))}
      </g>
      <g stroke="#C9C5BC" strokeWidth="1" opacity="0.5">
        {([[212, 292], [790, 690], [860, 430], [150, 560]] as const).map(([x, y]) => (
          <path key={`${x}-${y}`} d={`M${x - 5} ${y}h10M${x} ${y - 5}v10`} />
        ))}
      </g>
    </svg>
  );
};

const SyntraOrbitalSystem = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 1000 1000" aria-hidden {...props}>
    <g fill="none" stroke="#D9D6D0" strokeWidth="1">
      <ellipse cx={CX} cy={CY} rx={RING_RX[0]} ry={RING_RX[0] * RING_FLATTEN} opacity="0.8" />
      <ellipse cx={CX} cy={CY} rx={RING_RX[1]} ry={RING_RX[1] * RING_FLATTEN} opacity="0.65" />
    </g>
  </svg>
);

const ORBIT_NODES = [
  { ring: 0 as const, angle: 20, size: 7 },
  { ring: 0 as const, angle: 110, size: 5.5 },
  { ring: 0 as const, angle: 200, size: 8 },
  { ring: 0 as const, angle: 290, size: 6 },
  { ring: 1 as const, angle: 60, size: 6 },
  { ring: 1 as const, angle: 132, size: 8 },
  { ring: 1 as const, angle: 204, size: 5.5 },
  { ring: 1 as const, angle: 276, size: 7 },
  { ring: 1 as const, angle: 348, size: 6.5 },
];

const Crystal = ({ size, prefix }: { size: number; prefix: string }) => (
  <g filter={`url(#${prefix}-sh)`}>
    <circle r={size * 1.55} fill={`url(#${prefix}-ha)`} />
    <circle r={size} fill={`url(#${prefix}-bo)`} />
    <circle r={size} fill={`url(#${prefix}-re)`} />
    <circle r={size - 0.5} fill="none" stroke={`url(#${prefix}-ri)`} strokeWidth="1" />
    <ellipse
      cx={-size * 0.32}
      cy={-size * 0.4}
      rx={size * 0.36}
      ry={size * 0.2}
      transform={`rotate(-30 ${-size * 0.32} ${-size * 0.4})`}
      fill="#FFFFFF"
      opacity="0.95"
    />
    <circle cx={size * 0.34} cy={-size * 0.5} r={Math.max(0.7, size * 0.07)} fill="#FFFFFF" opacity="0.85" />
  </g>
);

const SyntraParticles = ({
  half,
  animate: doAnimate,
  paused = false,
  ...props
}: SVGProps<SVGSVGElement> & { half: "back" | "front"; animate: boolean; paused?: boolean }) => {
  const ref = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^\w-]/g, "");
  const clipId = `${uid}-clip-${half}`;
  const prefix = `${uid}-cr`;

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
  }, [paused]);

  return (
    <svg ref={ref} viewBox="0 0 1000 1000" aria-hidden {...props}>
      <defs>
        <clipPath id={clipId}>
          {half === "back" ? (
            <rect x="-200" y="-200" width="1400" height={CY + 200} />
          ) : (
            <rect x="-200" y={CY} width="1400" height="700" />
          )}
        </clipPath>
        <linearGradient id={`${prefix}-bo`} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
          <stop offset="0" stopColor="#FFE7D8" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#FFA56E" stopOpacity="0.88" />
          <stop offset="1" stopColor="#F2661F" stopOpacity="0.95" />
        </linearGradient>
        <radialGradient id={`${prefix}-re`} cx="0.6" cy="0.78" r="0.45">
          <stop offset="0" stopColor="#FFF4EC" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFF4EC" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${prefix}-ri`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#C94F12" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${prefix}-ha`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.5" stopColor="#FF7A2F" stopOpacity="0.12" />
          <stop offset="1" stopColor="#FF7A2F" stopOpacity="0" />
        </radialGradient>
        <filter id={`${prefix}-sh`} x="-80%" y="-80%" width="260%" height="260%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#9A4A1E" floodOpacity="0.25" />
        </filter>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {ORBIT_NODES.map((node, i) => {
          const rx = RING_RX[node.ring];
          const [x, y] = ringPoint(rx, node.angle);
          const dur = MOTION.orbitSeconds[node.ring];
          const reverse = node.ring === 1;
          const start = node.angle / 360;
          const begin = -dur * (reverse ? 1 - start : start);

          return (
            <g key={i} transform={doAnimate ? undefined : `translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <Crystal size={node.size} prefix={prefix} />
              {doAnimate && (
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

/* ============================================================================
 * ECOSYSTEM LOGOS & STAGE CARDS
 * ============================================================================ */
const SyntraClaudeLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 257" aria-hidden {...props}>
    <path fill="#d97757" d="m50.228 170.321l50.357-28.257l.843-2.463l-.843-1.361h-2.462l-8.426-.518l-28.775-.778l-24.952-1.037l-24.175-1.296l-6.092-1.297L0 125.796l.583-3.759l5.12-3.434l7.324.648l16.202 1.101l24.304 1.685l17.629 1.037l26.118 2.722h4.148l.583-1.685l-1.426-1.037l-1.101-1.037l-25.147-17.045l-27.22-18.017l-14.258-10.37l-7.713-5.25l-3.888-4.925l-1.685-10.758l7-7.713l9.397.649l2.398.648l9.527 7.323l20.35 15.75L94.817 91.9l3.889 3.24l1.555-1.102l.195-.777l-1.75-2.917l-14.453-26.118l-15.425-26.572l-6.87-11.018l-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0l10.63 1.426l4.472 3.888l6.61 15.101l10.694 23.786l16.591 32.34l4.861 9.592l2.592 8.879l.973 2.722h1.685v-1.556l1.36-18.211l2.528-22.36l2.463-28.776l.843-8.1l4.018-9.722l7.971-5.25l6.222 2.981l5.12 7.324l-.713 4.73l-3.046 19.768l-5.962 30.98l-3.889 20.739h2.268l2.593-2.593l10.499-13.934l17.628-22.036l7.778-8.749l9.073-9.657l5.833-4.601h11.018l8.1 12.055l-3.628 12.443l-11.342 14.388l-9.398 12.184l-13.48 18.147l-8.426 14.518l.778 1.166l2.01-.194l30.46-6.481l16.462-2.982l19.637-3.37l8.88 4.148l.971 4.213l-3.5 8.62l-20.998 5.184l-24.628 4.926l-36.682 8.685l-.454.324l.519.648l16.526 1.555l7.065.389h17.304l32.21 2.398l8.426 5.574l5.055 6.805l-.843 5.184l-12.962 6.611l-17.498-4.148l-40.83-9.721l-14-3.5h-1.944v1.167l11.666 11.406l21.387 19.314l26.767 24.887l1.36 6.157l-3.434 4.86l-3.63-.518l-23.526-17.693l-9.073-7.972l-20.545-17.304h-1.36v1.814l4.73 6.935l25.017 37.59l1.296 11.536l-1.814 3.76l-6.481 2.268l-7.13-1.297l-14.647-20.544l-15.1-23.138l-12.185-20.739l-1.49.843l-7.194 77.448l-3.37 3.953l-7.778 2.981l-6.48-4.925l-3.436-7.972l3.435-15.749l4.148-20.544l3.37-16.333l3.046-20.285l1.815-6.74l-.13-.454l-1.49.194l-15.295 20.999l-23.267 31.433l-18.406 19.702l-4.407 1.75l-7.648-3.954l.713-7.064l4.277-6.286l25.47-32.405l15.36-20.092l9.917-11.6l-.065-1.686h-.583L44.07 198.125l-12.055 1.555l-5.185-4.86l.648-7.972l2.463-2.593l20.35-13.999z" />
  </svg>
);

const SyntraGeminiLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 16 16" aria-hidden {...props}>
    <path fill="#448aff" d="M15 8.014A7.457 7.457 0 0 0 8.014 15h-.028A7.456 7.456 0 0 0 1 8.014v-.028A7.456 7.456 0 0 0 7.986 1h.028A7.457 7.457 0 0 0 15 7.986z" />
  </svg>
);

const SyntraGithubLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 250" aria-hidden {...props}>
    <path fill="#161614" d="M128.001 0C57.317 0 0 57.307 0 128.001c0 56.554 36.676 104.535 87.535 121.46c6.397 1.185 8.746-2.777 8.746-6.158c0-3.052-.12-13.135-.174-23.83c-35.61 7.742-43.124-15.103-43.124-15.103c-5.823-14.795-14.213-18.73-14.213-18.73c-11.613-7.944.876-7.78.876-7.78c12.853.902 19.621 13.19 19.621 13.19c11.417 19.568 29.945 13.911 37.249 10.64c1.149-8.272 4.466-13.92 8.127-17.116c-28.431-3.236-58.318-14.212-58.318-63.258c0-13.975 5-25.394 13.188-34.358c-1.329-3.224-5.71-16.242 1.24-33.874c0 0 10.749-3.44 35.21 13.121c10.21-2.836 21.16-4.258 32.038-4.307c10.878.049 21.837 1.47 32.066 4.307c24.431-16.56 35.165-13.12 35.165-13.12c6.967 17.63 2.584 30.65 1.255 33.873c8.207 8.964 13.173 20.383 13.173 34.358c0 49.163-29.944 59.988-58.447 63.157c4.591 3.972 8.682 11.762 8.682 23.704c0 17.126-.148 30.91-.148 35.126c0 3.407 2.304 7.398 8.792 6.14C219.37 232.5 256 184.537 256 128.002C256 57.307 198.691 0 128.001 0" />
  </svg>
);

const SyntraGoogleAnalyticsLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 284" aria-hidden {...props}>
    <path fill="#f9ab00" d="M256.003 247.933a35.224 35.224 0 0 1-39.376 35.161c-18.044-2.67-31.266-18.371-30.826-36.606V36.845C185.365 18.591 198.62 2.881 216.687.24a35.22 35.22 0 0 1 39.316 35.16z" />
    <path fill="#e37400" d="M35.101 213.193c19.386 0 35.101 15.716 35.101 35.101c0 19.386-15.715 35.101-35.101 35.101S0 267.68 0 248.295s15.715-35.102 35.101-35.102m92.358-106.387c-19.477 1.068-34.59 17.406-34.137 36.908v94.285c0 25.588 11.259 41.122 27.755 44.433a35.16 35.16 0 0 0 42.146-34.56V142.089a35.22 35.22 0 0 0-35.764-35.282" />
  </svg>
);

const SyntraOpenaiLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 260" aria-hidden {...props}>
    <path fill="#171717" d="M239.184 106.203a64.72 64.72 0 0 0-5.576-53.103C219.452 28.459 191 15.784 163.213 21.74A65.586 65.586 0 0 0 52.096 45.22a64.72 64.72 0 0 0-43.23 31.36c-14.31 24.602-11.061 55.634 8.033 76.74a64.67 64.67 0 0 0 5.525 53.102c14.174 24.65 42.644 37.324 70.446 31.36a64.72 64.72 0 0 0 48.754 21.744c28.481.025 53.714-18.361 62.414-45.481a64.77 64.77 0 0 0 43.229-31.36c14.137-24.558 10.875-55.423-8.083-76.483m-97.56 136.338a48.4 48.4 0 0 1-31.105-11.255l1.535-.87l51.67-29.825a8.6 8.6 0 0 0 4.247-7.367v-72.85l21.845 12.636c.218.111.37.32.409.563v60.367c-.056 26.818-21.783 48.545-48.601 48.601" />
  </svg>
);

const SyntraNotionLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 268" aria-hidden {...props}>
    <path fill="#171717" d="M164.09.608L16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608" />
  </svg>
);

const SyntraSlackLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 256" aria-hidden {...props}>
    <path fill="#e01e5a" d="M53.841 161.32c0 14.832-11.987 26.82-26.819 26.82S.203 176.152.203 161.32c0-14.831 11.987-26.818 26.82-26.818H53.84zm13.41 0c0-14.831 11.987-26.818 26.819-26.818s26.819 11.987 26.819 26.819v67.047c0 14.832-11.987 26.82-26.82 26.82c-14.83 0-26.818-11.988-26.818-26.82z" />
    <path fill="#36c5f0" d="M94.07 53.638c-14.832 0-26.82-11.987-26.82-26.819S79.239 0 94.07 0s26.819 11.987 26.819 26.819v26.82zm0 13.613c14.832 0 26.819 11.987 26.819 26.819s-11.987 26.819-26.82 26.819H26.82C11.987 120.889 0 108.902 0 94.069c0-14.83 11.987-26.818 26.819-26.818z" />
    <path fill="#2eb67d" d="M201.55 94.07c0-14.832 11.987-26.82 26.818-26.82s26.82 11.988 26.82 26.82s-11.988 26.819-26.82 26.819H201.55zm-13.41 0c0 14.832-11.988 26.819-26.82 26.819c-14.831 0-26.818-11.987-26.818-26.82V26.82C134.502 11.987 146.489 0 161.32 0s26.819 11.987 26.819 26.819z" />
    <path fill="#ecb22e" d="M161.32 201.55c14.832 0 26.82 11.987 26.82 26.818s-11.988 26.82-26.82 26.82c-14.831 0-26.818-11.988-26.818-26.82V201.55zm0-13.41c-14.831 0-26.818-11.988-26.818-26.82c0-14.831 11.987-26.818 26.819-26.818h67.25c14.832 0 26.82 11.987 26.82 26.819s-11.988 26.819-26.82 26.819z" />
  </svg>
);

const SyntraZapierLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 256 256" aria-hidden {...props}>
    <path fill="#FF4A00" d="M128.08 0c7.231.013 14.343.624 21.256 1.78V76.3l52.831-52.696a128.425 128.425 0 0 1 16.34 13.789a128.468 128.468 0 0 1 13.84 16.312L179.513 106.4h74.715A127.58 127.58 0 0 1 256 127.587v.173c0 7.226-.613 14.306-1.772 21.2H179.5l52.847 52.682a129.615 129.615 0 0 1-13.824 16.312h-.015a128.254 128.254 0 0 1-16.326 13.789l-52.846-52.696v74.52a130.321 130.321 0 0 1-21.243 1.781h-.186a130.26 130.26 0 0 1-21.23-1.78v-74.52l-52.831 52.695a128.401 128.401 0 0 1-30.18-30.1L76.5 148.96H1.785A126.984 126.984 0 0 1 0 127.72v-.371c.012-1.875.135-4.166.311-6.536l.055-.713c.522-6.671 1.419-13.7 1.419-13.7H76.5L23.666 53.705a126.265 126.265 0 0 1 13.81-16.286l.026-.026a127.746 127.746 0 0 1 16.344-13.789L106.677 76.3V1.78A130.278 130.278 0 0 1 127.933 0h.147Z" />
  </svg>
);

const SyntraSheetsLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 74 100" aria-hidden {...props}>
    <rect x="4" y="4" width="66" height="92" rx="8" fill="#0f9d58" />
    <path fill="#f1f1f1" d="M18 48h38v32H18zm16 26H22v-5h12zm0-9H22v-5h12zm0-9H22v-5h12zm18 18H40v-5h12zm0-9H40v-5h12zm0-9H40v-5h12z" />
  </svg>
);

const SyntraDriveLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 88 78" aria-hidden {...props}>
    <polygon fill="#0066da" points="6,66 15,82 32,52 24,36" />
    <polygon fill="#00ac47" points="44,0 24,36 41,66 61,30" />
    <polygon fill="#ffba00" points="44,0 64,36 84,36 64,0" />
    <polygon fill="#2684fc" points="24,66 72,66 84,46 36,46" />
  </svg>
);

const APP_LOGOS: Record<AppName, (props: SVGProps<SVGSVGElement>) => ReactElement> = {
  Slack: SyntraSlackLogo,
  GitHub: SyntraGithubLogo,
  Notion: SyntraNotionLogo,
  "Google Drive": SyntraDriveLogo,
  Zapier: SyntraZapierLogo,
  OpenAI: SyntraOpenaiLogo,
  Gemini: SyntraGeminiLogo,
  Claude: SyntraClaudeLogo,
  "Google Sheets": SyntraSheetsLogo,
  "Google Analytics": SyntraGoogleAnalyticsLogo,
};

const STAGE_ICONS = {
  sources: Cable,
  context: FilePen,
  automation: Workflow,
  outcomes: ChartNoAxesColumnIncreasing,
};

const AppLogos = ({ stage, tiles, className }: { stage: StageConfig; tiles: boolean; className?: string }) => (
  <div className={cn("n3-stage-apps flex shrink-0 items-center", tiles ? "gap-[0.45em]" : "gap-[0.3em]", className)}>
    {stage.apps.map((app) => {
      const Logo = APP_LOGOS[app];
      return tiles ? (
        <span
          key={app}
          className="grid size-[2.1em] place-items-center rounded-[0.55em] border border-[#D9D6D0] bg-white shadow-[0_1px_2px_rgb(60_50_40/0.06)]"
        >
          <Logo className="size-[1.15em]" />
        </span>
      ) : (
        <Logo key={app} className="size-[1.35em]" />
      );
    })}
  </div>
);

const StageCardBody = ({ index, isAr }: { index: number; isAr: boolean }) => {
  const stage = STAGES[index];
  const main = Boolean(stage.main);
  const Icon = stage.icon ? STAGE_ICONS[stage.icon] : null;
  const title = isAr ? stage.titleAr : stage.titleEn;
  const items = isAr ? stage.itemsAr : stage.itemsEn;

  return (
    <div dir={isAr ? "rtl" : "ltr"} className="grid grid-cols-[1.35em_minmax(0,1fr)_auto] items-start gap-x-[0.5em]">
      <span className="col-start-1 row-start-1 flex h-[1.6em] items-center font-mono text-[0.78em] font-semibold text-[#6B6862] tabular-nums">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className={cn("col-start-2 row-start-1 flex flex-wrap items-baseline justify-between gap-x-[0.5em]", main && "col-span-2")}>
        <p className="text-[1em] leading-[1.25] font-bold tracking-[-0.015em] text-[#171717]">
          {title}
        </p>
        {main && (
          <span className="shrink-0 font-mono text-[0.68em] font-bold tracking-[0.1em] text-[#FF7A2F] uppercase">
            {isAr ? "النواة الرئيسية" : "MAIN CORE"}
          </span>
        )}
      </div>
      {Icon && (
        <span className="col-start-1 row-start-2 mt-[0.35em] flex h-[1.25em] items-center">
          <Icon className="size-[1.15em] text-[#FF7A2F]" strokeWidth={1.8} aria-hidden />
        </span>
      )}
      <div className={cn("col-start-2 row-start-2 mt-[0.35em]", main && "col-span-2")}>
        <p className="text-[0.84em] leading-[1.4] text-[#6B6862]">{items.join(" · ")}</p>
        {main && <AppLogos stage={stage} tiles className="mt-[0.65em] justify-end" />}
      </div>
      {!main && <AppLogos stage={stage} tiles={false} className="col-start-3 row-span-2 row-start-1 self-center" />}
    </div>
  );
};

const pct = (n: number) => `${(n / ARTBOARD) * 100}%`;
const cardDirection = (index: number) => (STAGES[index].side === "left" ? -1 : 1);

const StageCard = ({
  index,
  progress,
  open,
  lit,
  onHover,
  isAr,
}: {
  index: number;
  progress: MotionValue<number>;
  open: boolean;
  lit: boolean;
  onHover: (index: number | null) => void;
  isAr: boolean;
}) => {
  const opacity = useTransform(progress, [0.35, 0.9], [0, 1]);
  const x = useTransform(progress, [0, 1], [-cardDirection(index) * STAGE_CARDS.restInset, cardDirection(index) * STAGE_CARDS.outward]);
  const stage = STAGES[index];
  const { edge, width } = STAGE_CARDS[stage.side];
  const left = stage.side === "left" ? edge : 100 - edge - width;

  return (
    <li style={{ top: pct(cornerY(index)), left: `${left}%`, width: `${width}%` }} className="absolute -translate-y-1/2">
      <m.div
        style={{ opacity, x }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") onHover(index);
        }}
        onPointerLeave={() => onHover(null)}
        className={cn("n3-stage-card px-[0.85em] py-[0.8em]", open && "pointer-events-auto", lit && "n3-stage-card-lit")}
      >
        <StageCardBody index={index} isAr={isAr} />
      </m.div>
    </li>
  );
};

const lineEnds = (plate: number, card: number, side: "left" | "right") => {
  const dir = side === "right" ? 1 : -1;
  return { plateX: plate + dir * 7, nodeX: card - dir * 10 };
};

const SyntraStageConnector = ({
  plate,
  card,
  y,
  side,
  index,
  main,
  lit,
  active,
  progress,
  className,
}: {
  plate: number;
  card: number;
  y: number;
  side: "left" | "right";
  index: number;
  main: boolean;
  lit: boolean;
  active: boolean;
  progress: MotionValue<number>;
  className?: string;
}) => {
  const show = useTransform(progress, [0.55, 0.9], [0, 1]);
  const t = useMotionValue(0);
  const beadX = useTransform(t, (k) => {
    const ends = lineEnds(plate, card, side);
    return ends.nodeX + (ends.plateX - ends.nodeX) * k;
  });
  const beadOpacity = useTransform([t, show], ([k, s]: number[]) => s * Math.sin(Math.PI * k));
  const { plateX, nodeX } = lineEnds(plate, card, side);

  useEffect(() => {
    if (!active) return;
    const controls = animate(t, [0, 1], {
      duration: STAGE_CARDS.beadSeconds,
      ease: "easeInOut",
      repeat: Infinity,
      repeatDelay: 1.4,
      delay: 0.5 + index * 0.25,
    });
    return () => {
      controls.stop();
      t.set(0);
    };
  }, [active, index, t]);

  return (
    <m.svg aria-hidden viewBox={`0 0 ${ARTBOARD} ${ARTBOARD}`} style={{ opacity: show }} className={className}>
      <line x1={plateX} x2={nodeX} y1={y} y2={y} stroke="#CFCAC1" strokeWidth="1" />
      <m.line
        x1={plateX}
        x2={nodeX}
        y1={y}
        y2={y}
        stroke={ORANGE}
        strokeWidth="1.2"
        initial={false}
        animate={{ opacity: lit ? 0.9 : 0 }}
        transition={{ duration: 0.25 }}
      />
      <circle cx={plateX} cy={y} r="2.6" fill="#A8A399" />
      <m.circle
        cx={nodeX}
        cy={y}
        r={main ? 10 : 8}
        fill={ORANGE}
        initial={false}
        animate={{ opacity: lit || main ? 0.22 : 0.12 }}
        transition={{ duration: 0.25 }}
      />
      <circle cx={nodeX} cy={y} r="3.6" fill={ORANGE} />
      <m.circle cx={beadX} cy={y} r="2.6" fill={ORANGE} style={{ opacity: beadOpacity }} />
    </m.svg>
  );
};

/* ============================================================================
 * VISUAL LAYER & HERO CORE
 * ============================================================================ */
const subscribeToVisibility = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const isPageVisible = () => !document.hidden;
const isPageVisibleOnServer = () => true;

const ParallaxLayer = ({
  x,
  y,
  reach,
  children,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  reach: number;
  children: ReactNode;
}) => {
  const tx = useTransform(x, (v) => v * reach);
  const ty = useTransform(y, (v) => v * reach);
  return (
    <m.div style={{ x: tx, y: ty }} className="pointer-events-none absolute inset-0">
      {children}
    </m.div>
  );
};

const Tilted = ({
  rotateX,
  rotateY,
  children,
}: {
  rotateX: MotionValue<number>;
  rotateY: MotionValue<number>;
  children: ReactNode;
}) => (
  <div className="pointer-events-none absolute inset-0 [perspective:1400px]">
    <m.div style={{ rotateX, rotateY }} className="absolute inset-0">
      <div className="n3-float absolute inset-0">{children}</div>
    </m.div>
  </div>
);

const CoreVisual = ({
  isAr,
  scrollProgress,
}: {
  isAr: boolean;
  scrollProgress: MotionValue<number>;
}) => {
  const [manualOpen, setManualOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const pointerType = useRef("mouse");
  const visualRef = useRef<HTMLDivElement>(null);

  const reduce = useReducedMotion() ?? false;
  const onScreen = useInView(visualRef, { initial: true, margin: "40px" });
  const pageVisible = useSyncExternalStore(subscribeToVisibility, isPageVisible, isPageVisibleOnServer);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 55, damping: 18, mass: 0.9 });
  const y = useSpring(py, { stiffness: 55, damping: 18, mass: 0.9 });

  // Scroll-driven disassembly: starts exploding immediately on first scroll down (0.04 -> 0.56)
  const scrollExplode = useTransform(scrollProgress, [0.04, 0.56], [0, 1]);
  const scrollScale = useTransform(scrollProgress, [0, 0.48, 0.95], [1, 1.05, 0.95]);
  const scrollTiltX = useTransform(scrollProgress, [0, 0.7], [0, -5]);
  const scrollTiltY = useTransform(scrollProgress, [0, 0.7], [0, isAr ? 4 : -4]);
  const manualTarget = useMotionValue(0);

  useEffect(() => {
    manualTarget.set(manualOpen ? 1 : 0);
  }, [manualOpen, manualTarget]);

  // Combined 0..1 explosion value driven seamlessly by EITHER scroll OR pointer/button interaction
  const combinedTarget = useTransform([scrollExplode, manualTarget], ([s, m]: number[]) => Math.max(s, m));
  const progress = useSpring(combinedTarget, reduce ? { duration: 0.01 } : EXPLODE.spring);

  useMotionValueEvent(combinedTarget, "change", (v) => {
    const nextOpen = v > 0.25;
    setOpen((prev) => (prev === nextOpen ? prev : nextOpen));
  });

  const rotateY = useTransform([x, scrollTiltY], ([vx, sy]: number[]) => vx * MOTION.tiltDegrees + sy);
  const rotateX = useTransform([y, progress, scrollTiltX], ([vy, p, sx]: number[]) => vy * -MOTION.tiltDegrees + p * 4 + sx);
  const restOpacity = useTransform(progress, [0, 0.04], [1, 0]);
  const explodedOpacity = useTransform(progress, [0, 0.03], [0, 1]);
  const shadowOpacity = useTransform(progress, [0, 1], [1, 0.55]);
  const orbitOpacity = useTransform(progress, [0, 0.6], [1, MOTION.orbitOpenOpacity]);
  const hintOpacity = useTransform(progress, [0, 0.25], [1, 0]);
  const barWidth = useTransform(scrollExplode, (v) => `${Math.round(Math.min(1, Math.max(0, v)) * 100)}%`);

  const beadsPaused = open || !onScreen || !pageVisible;

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - box.left) / box.width - 0.5) * 2);
    py.set(((e.clientY - box.top) / box.height - 0.5) * 2);
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
    setManualOpen(false);
  };

  const handleCardHover = (index: number | null) => {
    setHovered(index);
    if (index !== null && !reduce) setManualOpen(true);
  };

  return (
    <LazyMotion features={domAnimation}>
      <m.div style={reduce ? undefined : { scale: scrollScale }}>
        <div
          ref={visualRef}
          dir="ltr"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="n3-enter @container relative -my-[6%] -ml-[12.5%] aspect-square w-[125%] max-w-none md:mx-auto md:my-0 md:w-full md:max-w-[780px] lg:mx-0 lg:w-[104%] lg:max-w-none"
        >
          <div className="absolute inset-0">
            <div aria-hidden className="n3-halo pointer-events-none absolute inset-[6%]" />
            <div className="n3-fade-edge absolute inset-0">
              <ParallaxLayer x={x} y={y} reach={-MOTION.backdropParallax}>
                <SyntraDepthBackdrop className="absolute inset-0 size-full overflow-visible" />
                <SyntraTechnicalBackdrop className="absolute inset-0 size-full overflow-visible" />
              </ParallaxLayer>
            </div>

            <ParallaxLayer x={x} y={y} reach={MOTION.ringParallax}>
              <m.div style={{ opacity: orbitOpacity }} className="absolute inset-0">
                <SyntraOrbitalSystem className="absolute inset-0 size-full overflow-visible" />
                <SyntraParticles half="back" animate={!reduce} paused={beadsPaused} className="absolute inset-0 size-full overflow-visible" />
              </m.div>
            </ParallaxLayer>

            <m.div style={{ opacity: shadowOpacity }} className="absolute inset-0">
              <SyntraCoreShadow className="pointer-events-none absolute inset-0 size-full overflow-visible" />
            </m.div>

            <Tilted rotateX={rotateX} rotateY={rotateY}>
              <m.div style={{ opacity: restOpacity }} className="absolute inset-0">
                <SyntraCoreObject className="absolute inset-0 size-full overflow-visible" />
              </m.div>
              <m.div style={{ opacity: explodedOpacity }} className="absolute inset-0">
                <SyntraExplodedCore progress={progress} className="absolute inset-0 size-full overflow-visible" />
              </m.div>
              <div className="pointer-events-none absolute inset-0 hidden md:block">
                {STAGES.map((stage, i) => {
                  const { edge, width } = STAGE_CARDS[stage.side];
                  const cardEdge = stage.side === "left" ? (edge + width) * 10 : (100 - edge - width) * 10;
                  return (
                    <SyntraStageConnector
                      key={stage.titleEn}
                      plate={tipX(i, stage.side)}
                      card={cardEdge}
                      y={cornerY(i)}
                      side={stage.side}
                      index={i}
                      main={Boolean(stage.main)}
                      lit={hovered === i}
                      active={open && !reduce}
                      progress={progress}
                      className="pointer-events-none absolute inset-0 size-full overflow-visible"
                    />
                  );
                })}
              </div>
            </Tilted>

            <ParallaxLayer x={x} y={y} reach={MOTION.ringParallax}>
              <m.div style={{ opacity: orbitOpacity }} className="absolute inset-0">
                <SyntraParticles half="front" animate={!reduce} paused={beadsPaused} className="absolute inset-0 size-full overflow-visible" />
              </m.div>
            </ParallaxLayer>

            <Tilted rotateX={rotateX} rotateY={rotateY}>
              <ul
                aria-label="7lol.online Engineering Layers"
                aria-hidden={!open}
                className="pointer-events-none absolute inset-0 m-0 hidden list-none p-0 text-[clamp(10px,1.65cqw,14.5px)] md:block"
              >
                {STAGES.map((stage, i) => (
                  <StageCard
                    key={stage.titleEn}
                    index={i}
                    progress={progress}
                    open={open}
                    lit={hovered === i}
                    onHover={handleCardHover}
                    isAr={isAr}
                  />
                ))}
              </ul>
            </Tilted>
          </div>

          <m.p
            aria-hidden
            dir={isAr ? "rtl" : "ltr"}
            style={{ opacity: hintOpacity }}
            className="pointer-events-none absolute top-[84%] left-1/2 m-0 flex -translate-x-1/2 items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap text-[#6B6862]"
          >
            <MousePointer2 className="size-3.5 text-[#FF7A2F]" strokeWidth={1.8} />
            <span className="[@media(hover:none)]:hidden">
              {isAr ? "اسكرول أو حرّك الماوس لتفكيك الطبقات الـ 5" : "Scroll down or hover core to explode 5 layers"}
            </span>
            <span className="hidden [@media(hover:none)]:inline">
              {isAr ? "اسكرول أو اضغط لتفكيك الطبقات الـ 5" : "Scroll or tap core to explode 5 layers"}
            </span>
          </m.p>

          <button
            type="button"
            aria-expanded={open}
            aria-label={isAr ? "عرض طبقات النظام الخمسة" : "Show 5 engineering stack layers"}
            onPointerDown={(e) => {
              pointerType.current = e.pointerType;
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse" && !reduce) setManualOpen(true);
            }}
            onClick={(e: MouseEvent<HTMLButtonElement>) => {
              if (e.detail === 0 || pointerType.current !== "mouse") setManualOpen((v) => !v);
            }}
            onBlur={() => setManualOpen(false)}
            className="absolute top-[30%] left-[22%] h-[44%] w-[56%] cursor-pointer rounded-[3rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF7A2F]"
          />
        </div>

        {/* Interactive toggle + real-time scroll disassembly HUD meter */}
        <div className="mt-2 flex flex-col items-center gap-2 md:mt-0">
          <button
            type="button"
            onClick={() => setManualOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[#D9D6D0] bg-white/85 px-4 py-1.5 text-xs font-semibold text-[#171717] shadow-xs transition-colors hover:border-[#FF7A2F] hover:text-[#FF7A2F]"
          >
            <Layers className="size-3.5 text-[#FF7A2F]" />
            <span>
              {open
                ? isAr
                  ? "الطبقات مفتوحة — استمر بالسكرول ↓"
                  : "Layers Expanded — Keep Scrolling ↓"
                : isAr
                ? "اسكرول لأسفل لتفكيك السيستم الـ 5 ↓"
                : "Scroll to Disassemble 5 Stack Layers ↓"}
            </span>
          </button>
          <div className="h-1 w-36 overflow-hidden rounded-full bg-[#D9D6D0]/70">
            <m.div style={{ width: barWidth }} className="h-full rounded-full bg-[#FF7A2F]" />
          </div>
        </div>

        {/* Mobile/tablet stacked stage list */}
        <AnimatePresence initial={false}>
          <m.ul
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="m-0 mt-5 grid list-none grid-cols-1 gap-2.5 p-0 text-[13px] sm:grid-cols-2 md:hidden"
          >
            {STAGES.map((stage, i) => (
              <li key={stage.titleEn} className="n3-stage-card px-[1.05em] py-[0.95em]">
                <StageCardBody index={i} isAr={isAr} />
              </li>
            ))}
          </m.ul>
        </AnimatePresence>
      </m.div>
    </LazyMotion>
  );
};

/* ============================================================================
 * ISOMETRIC SPOTLIGHT FLOOR & FLIP CTA
 * ============================================================================ */
const CELL = { w: 84, h: 48 };
const SPOT = 340;

const SyntraFloorGrid = ({
  id,
  stroke = "#D3CFC6",
  strokeWidth = 0.8,
  ...props
}: SVGProps<SVGSVGElement> & { id: string; stroke?: string; strokeWidth?: number }) => (
  <svg aria-hidden width="100%" height="100%" {...props}>
    <defs>
      <pattern id={id} width={CELL.w} height={CELL.h} patternUnits="userSpaceOnUse">
        <path
          d={`M0 ${CELL.h / 2}L${CELL.w / 2} 0L${CELL.w} ${CELL.h / 2}M0 ${CELL.h / 2}L${CELL.w / 2} ${CELL.h}L${CELL.w} ${CELL.h / 2}`}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${id})`} />
  </svg>
);

const HeroFloor = () => {
  const ref = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const litRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^\w-]/g, "");

  useEffect(() => {
    const el = ref.current;
    const spot = spotRef.current;
    const lit = litRef.current;
    const section = el?.parentElement;
    if (!el || !spot || !lit || !section) return;

    const resize = new ResizeObserver(([entry]) => {
      lit.style.width = `${entry.contentRect.width}px`;
      lit.style.height = `${entry.contentRect.height}px`;
    });
    resize.observe(section);

    let frame = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = section.getBoundingClientRect();
        const x = e.clientX - box.left - SPOT / 2;
        const y = e.clientY - box.top - SPOT / 2;
        spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        lit.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
        el.dataset.spot = "on";
      });
    };

    const handlePointerLeave = () => {
      cancelAnimationFrame(frame);
      el.dataset.spot = "off";
    };

    section.addEventListener("pointermove", handlePointerMove);
    section.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      section.removeEventListener("pointermove", handlePointerMove);
      section.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden data-spot="off" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <SyntraFloorGrid id={`${uid}-floor`} className="n3-floor absolute inset-0" />
      <div ref={spotRef} style={{ width: SPOT, height: SPOT }} className="n3-floor-spot">
        <div ref={litRef} className="n3-floor-lit">
          <SyntraFloorGrid id={`${uid}-lit`} stroke="#FF7A2F" strokeWidth={1.15} className="block size-full" />
        </div>
      </div>
    </div>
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

/* ============================================================================
 * EXPORTED SYNTRA #46638 HERO SECTION FOR 7LOL.ONLINE
 * ============================================================================ */
export function SyntraHeroSection({
  mode = "production",
}: {
  mode?: "production" | "showcase";
}) {
  const { locale, dir } = useLanguage();
  const isAr = locale === "ar";
  const isShowcase = mode === "showcase";
  const heroStageRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() ?? false;

  const { scrollYProgress } = useScroll({
    target: heroStageRef,
    offset: ["start start", "end end"],
  });

  // Parallax & exit choreography as the exploded stack completes and hands off to Obsidian Bento
  const copyY = useTransform(scrollYProgress, [0.58, 1], [0, -64]);
  const copyOpacity = useTransform(scrollYProgress, [0.65, 1], [1, 0.25]);
  const floorScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);

  const motionVars = {
    "--n3-float": MOTION.floatDistance,
    "--n3-float-seconds": `${MOTION.floatSeconds}s`,
  } as CSSProperties;

  const metrics = isAr
    ? [
        { value: "+10 أنظمة", label: "حقيقية في الإنتاج", icon: "users" as const },
        { value: "4.9/5", label: "تقييم أصحاب المشاريع", icon: "star" as const },
        { value: "99.9%", label: "استقرار وتشغيل دائم", icon: "shield" as const },
      ]
    : [
        { value: "10+ Systems", label: "Live in production", icon: "users" as const },
        { value: "4.9/5", label: "Client rating", icon: "star" as const },
        { value: "99.9%", label: "Verified uptime", icon: "shield" as const },
      ];

  const ICONS = { users: Users, star: Star, shield: ShieldCheck };

  return (
    <section
      id="atelier-hero"
      ref={heroStageRef}
      dir={dir}
      style={{ ...motionVars, overflowX: "clip" }}
      className="n3-root n3-bg relative isolate border-b border-[#D9D6D0] text-[#171717] lg:min-h-[225vh]"
    >
      <style>{BLOCK_CSS}</style>

      {/* Pinned Viewport Stage (desktop) — physically disassembles the 3D core on scroll */}
      <div className="relative flex min-h-screen items-center overflow-x-clip lg:sticky lg:top-0 lg:min-h-screen">
        <LazyMotion features={domAnimation}>
          <m.div style={reduce ? undefined : { scale: floorScale }} className="pointer-events-none absolute inset-0">
            <HeroFloor />
          </m.div>
        </LazyMotion>

        <div className="n3-frame relative z-10 mx-auto grid w-full max-w-7xl items-center gap-6 pt-22 pb-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10 lg:pt-18 lg:pb-8 xl:gap-14">
          {/* Copy Column with gentle scroll exit parallax */}
          <LazyMotion features={domAnimation}>
            <m.div
              style={reduce ? undefined : { y: copyY, opacity: copyOpacity }}
              className="flex flex-col justify-center"
            >
              <div
                style={{ animationDelay: "0.08s" }}
                className="n3-rise flex flex-wrap items-center gap-3"
              >
                <p className="flex items-center gap-2.5 text-[11.5px] font-semibold tracking-[0.16em] text-[#6B6862] uppercase">
                  <span aria-hidden className="n3-dot size-2.5 rounded-full bg-[#FF7A2F]" />
                  {isAr
                    ? "حلول أونلاين · استوديو هندسة الأنظمة والذكاء الاصطناعي"
                    : "7lol.online · Software, Systems & AI Studio"}
                </p>
                {isShowcase && (
                  <Link
                    href={localeHref("/showcases/master", locale)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#D9D6D0] bg-white/85 px-3 py-1 text-[11px] font-bold text-[#171717] transition-colors hover:border-[#FF7A2F] hover:text-[#FF7A2F]"
                  >
                    <span>{isAr ? "★ الماستر المحفوظة" : "★ Saved Master"}</span>
                  </Link>
                )}
              </div>

              <h1
                style={{ animationDelay: "0.16s" }}
                className="n3-rise n3-h1 font-heading mt-5 font-extrabold text-[#171717]"
              >
                {isAr ? (
                  <>
                    <span className="block">نبني أنظمة وتطبيقات</span>
                    <span className="block">ومساعدات ذكاء اصطناعي</span>
                    <span className="block">
                      تدير شغلك <span className="text-[#FF7A2F]">أوتوماتيك.</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block">We engineer systems,</span>
                    <span className="block">apps &amp; AI workflows</span>
                    <span className="block">
                      running on <span className="text-[#FF7A2F]">autopilot.</span>
                    </span>
                  </>
                )}
              </h1>

              <p
                style={{ animationDelay: "0.28s" }}
                className="n3-rise mt-4 max-w-[33rem] text-[15.5px] leading-[1.65] text-[#6B6862] lg:text-[17.5px]"
              >
                {isAr
                  ? "بدلاً من المواقع المكررة والأدوات المتفرقة: نبني لك منظومة متكاملة تربط متجرك أو مطعمك أو مكتبك مع بوت واتساب ذكي ولوحة تقارير واضحة على مقاس شغلك بالضبط."
                  : "Zero bloated templates: bespoke Next.js platforms, mobile apps, business OS portals, and Egyptian-dialect WhatsApp AI bots wired straight into your live operations."}
              </p>

              <div style={{ animationDelay: "0.38s" }} className="n3-rise mt-6 flex flex-wrap items-center gap-3.5">
                <Link
                  href={localeHref(isShowcase ? "/start?concept=atelier" : "/start", locale)}
                  className="n3-flip inline-flex h-12 items-center rounded-full bg-[#FF7A2F] px-7 text-[15px] font-bold text-white shadow-[0_12px_30px_-10px_rgba(255,122,47,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] sm:h-13"
                >
                  <FlipLabel className="gap-2.5">
                    {isAr ? "ابدأ مشروعك الآن" : "Start Your Project"}
                    {isAr ? <ArrowLeft className="size-4" /> : <ArrowRight className="size-4" />}
                  </FlipLabel>
                </Link>

                <button
                  type="button"
                  onClick={() => document.getElementById("atelier-pipeline")?.scrollIntoView({ behavior: "smooth" })}
                  className="n3-flip inline-flex h-12 items-center rounded-full border border-[#D9D6D0] bg-white/80 px-6 text-[14.5px] font-semibold text-[#171717] backdrop-blur-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A2F] sm:h-13"
                >
                  <FlipLabel className="gap-3">
                    <span className="grid size-5 place-items-center rounded-full border border-[#171717]">
                      <Play className="size-2.5 fill-current" strokeWidth={0} aria-hidden />
                    </span>
                    {isAr ? "شاهد تجربة النظام حيّة" : "Try Live Pipeline"}
                  </FlipLabel>
                </button>
              </div>

              <dl style={{ animationDelay: "0.52s" }} className="n3-rise mt-8 grid grid-cols-3 sm:flex sm:items-stretch lg:mt-10">
                {metrics.map(({ value, label, icon }, i) => {
                  const Icon = ICONS[icon];
                  return (
                    <div
                      key={label}
                      className={cn(
                        "flex flex-col items-start gap-2 pe-3 sm:flex-row sm:items-center sm:gap-3 sm:pe-8",
                        i > 0 && "border-s border-[#D9D6D0] ps-3.5 sm:ps-8"
                      )}
                    >
                      <Icon className="size-7 shrink-0 text-[#171717]" strokeWidth={1.3} aria-hidden />
                      <div>
                        <dd className="text-[14px] leading-5 font-bold text-[#171717]">{value}</dd>
                        <dt className="text-[12.5px] leading-5 text-[#6B6862]">{label}</dt>
                      </div>
                    </div>
                  );
                })}
              </dl>
            </m.div>
          </LazyMotion>

          {/* Exploding Isometric 3D Core Column */}
          <CoreVisual isAr={isAr} scrollProgress={scrollYProgress} />
        </div>
      </div>
    </section>
  );
}
