/* «العدّة»: our tools as a circuit board that powers on with the scroll.
 * Ported from the approved prototype (stack-v2.html). journey.js owns the pin and passes in the
 * scroll progress; this module builds the SVG and maps progress onto one paused timeline.
 * The camera is worked out from the time on every frame, so a resize never leaves it stale.
 */
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { LAYERS, TRIP, MONO, T, TOOL_COUNT } from './stack-layers';
import { ICONS } from './stack-icons';

gsap.registerPlugin(DrawSVGPlugin);

const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const inOut = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const hexLum = (h) => { const n = parseInt(h, 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255; return .2126 * r + .7152 * g + .0722 * b; };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Orthogonal traces with 45° corners, as points. */
function corners(pts, c = 18) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), r = Math.min(c, l1 / 2, l2 / 2);
    out.push([bx - (bx - ax) / l1 * r, by - (by - ay) / l1 * r], [bx + (cx - bx) / l2 * r, by + (cy - by) / l2 * r]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const chamfer = (pts, c) => 'M' + corners(pts, c).map((p) => p.join(',')).join('L');

/** Points along a trace. The browser's own getPointAtLength walks the whole path on every call, and the
 * packet and its tail ask eight times per frame. */
function walker(pts) {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { L: at[at.length - 1], point(d) {
    let i = 1; while (i < pts.length - 1 && at[i] < d) i++;
    const f = clamp((d - at[i - 1]) / (at[i] - at[i - 1] || 1)), a = pts[i - 1], b = pts[i];
    return { x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f) };
  } };
}

/**
 * Builds the board inside `root` (the #act-stack section) and returns
 * { mobile, render(progress), still(time), resize(), destroy() }.
 * `mobile` picks the tall layout; the section gets the class `tall` so the CSS follows it.
 */
export function createBoard(root, { mobile }) {
  const svg = root.querySelector('#stBoard');
  const $ = (id) => root.querySelector('#' + id);
  const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };
  const FX = innerWidth > 760; // blur filters are costly on phones while the camera moves
  root.classList.toggle('tall', mobile);
  const toolColor = (name, fallback) => { const ic = ICONS[name]; const hex = ic && !MONO[name] ? ic.hex : (fallback || '#DDF77A').replace('#', ''); return hexLum(hex) < .14 ? '#F2F4EC' : '#' + hex; };

  /* ---------- layout: one for wide screens, one for phones ---------- */
  const ZW = 420, ZH = 220, CW = 124, CH = 70, GAP = 12;
  let B, ZONES, CHIP;
  if (!mobile) {
    B = { w: 1600, h: 900 };
    CHIP = { x: 680, y: 375, w: 240, h: 150 };
    ZONES = LAYERS.map((_, k) => ({ x: k < 3 ? 50 : B.w - 50 - ZW, y: 40 + (k % 3) * 300, side: k < 3 ? 'L' : 'R' }));
  } else {
    B = { w: 700, h: 1820 };
    CHIP = { x: 230, y: 845, w: 240, h: 130 };
    const ys = [40, 300, 560, 1040, 1300, 1560];
    ZONES = ys.map((y, k) => ({ x: 140, y, side: k < 3 ? 'U' : 'D' }));
  }
  ZONES.forEach((z, k) => { z.cx = z.x + ZW / 2; z.cy = z.y + ZH / 2; z.k = k; });

  /** Each layer's bus: polylines from the main chip to the layer (index 0, the middle one, carries the trip). */
  function buses(k) {
    const z = ZONES[k];
    if (!mobile) {
      const left = z.side === 'L', row = k % 3, sy = CHIP.y + 35 + row * 40, ty = z.cy + 14;
      const sx = left ? CHIP.x : CHIP.x + CHIP.w, tx = left ? z.x + ZW : z.x, vx = left ? 575 : 1025;
      const sgn = Math.sign(ty - sy);
      return [0, -13, 13].map((o) => {
        const vxo = vx + (left ? 1 : -1) * o * sgn;
        return Math.abs(ty - sy) < 2 ? [[sx, sy + o], [tx, sy + o]] : [[sx, sy + o], [vxo, sy + o], [vxo, ty + o], [tx, ty + o]];
      });
    }
    const up = k < 3, near = up ? 2 - k : k - 3; // 0 = nearest the chip
    const sx = up ? CHIP.x + CHIP.w : CHIP.x, sy = up ? CHIP.y + 30 + near * 32 : CHIP.y + CHIP.h - 30 - near * 32;
    const vx = up ? 600 + near * 22 : 100 - near * 22, tx = up ? z.x + ZW : z.x, ty = z.cy + 14;
    return [[[sx, sy], [vx, sy], [vx, ty], [tx, ty]]];
  }

  /* ---------- build the board ---------- */
  svg.innerHTML = '';
  const defs = el('defs', {}, svg);
  defs.innerHTML = `
    <pattern id="stDots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1" fill="#2B2F37"/></pattern>
    <radialGradient id="stCore" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#C8F031" stop-opacity=".55"/><stop offset="1" stop-color="#C8F031" stop-opacity="0"/></radialGradient>
    <filter id="stGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>`;
  const glow = FX ? { filter: 'url(#stGlow)' } : {};
  el('rect', { x: -2000, y: -2000, width: B.w + 4000, height: B.h + 4000, fill: '#14161A' }, svg);
  el('rect', { x: -2000, y: -2000, width: B.w + 4000, height: B.h + 4000, fill: 'url(#stDots)' }, svg);
  // the board itself: outline, mounting holes and silkscreen
  const brd = el('g', {}, svg);
  el('rect', { x: 14, y: 14, width: B.w - 28, height: B.h - 28, rx: 26, fill: 'none', stroke: '#262A31', 'stroke-width': 2 }, brd);
  [[40, 40], [B.w - 40, 40], [40, B.h - 40], [B.w - 40, B.h - 40]].forEach(([x, y]) => { el('circle', { cx: x, cy: y, r: 9, fill: 'none', stroke: '#353A42', 'stroke-width': 2 }, brd); el('circle', { cx: x, cy: y, r: 3.5, fill: '#353A42' }, brd); });
  el('text', { x: B.w - 64, y: B.h - 30, 'text-anchor': 'end', class: 'mono', 'font-size': 12, fill: '#4A515B' }, brd).textContent = '7LOL-ONLINE · MAIN BOARD · REV 2026';

  // faint background traces, so the board reads as dense circuitry
  const bgT = el('g', { stroke: '#272B31', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }, svg);
  const r = rng(mobile ? 77 : 33);
  const inZone = (x, y) => ZONES.some((z) => x > z.x - 16 && x < z.x + ZW + 16 && y > z.y - 16 && y < z.y + ZH + 16) || (x > CHIP.x - 30 && x < CHIP.x + CHIP.w + 30 && y > CHIP.y - 30 && y < CHIP.y + CHIP.h + 30);
  for (let i = 0, made = 0; i < 900 && made < (mobile ? 46 : 70); i++) {
    let x = Math.round(r() * B.w / 20) * 20, y = Math.round(r() * B.h / 20) * 20; if (inZone(x, y)) continue;
    const pts = [[x, y]]; let ok = true;
    for (let s = 0; s < 3; s++) { const horiz = (s % 2 === 0) === (r() > .5); const len = (2 + Math.floor(r() * 5)) * 20 * (r() > .5 ? 1 : -1); x += horiz ? len : 0; y += horiz ? 0 : len; if (x < 30 || y < 30 || x > B.w - 30 || y > B.h - 30 || inZone(x, y)) { ok = false; break; } pts.push([x, y]); }
    if (!ok || pts.length < 3) continue;
    el('path', { d: chamfer(pts, 10) }, bgT); el('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 3, fill: '#272B31', stroke: 'none' }, bgT); made++;
  }

  // buses: a dim copy underneath, a lit copy drawn on top
  const busG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
  const BUS = ZONES.map((z, k) => buses(k).map((pts, i) => {
    const d = chamfer(pts);
    el('path', { d, stroke: '#353A42', 'stroke-width': i ? 2 : 3 }, busG);
    const halo = el('path', { d, stroke: '#C8F031', 'stroke-width': FX ? 7 : 6, opacity: 0, ...glow }, busG);
    const lit = el('path', { d, stroke: '#D0F249', 'stroke-width': i ? 2 : 3 }, busG);
    [pts[0], pts[pts.length - 1]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: i ? 3.5 : 4.5, fill: '#353A42' }, busG));
    return { pts, lit, halo };
  }));

  // the main chip
  const chipG = el('g', {}, svg);
  const coreGlow = el('ellipse', { cx: CHIP.x + CHIP.w / 2, cy: CHIP.y + CHIP.h / 2, rx: CHIP.w * .9, ry: CHIP.h * 1.1, fill: 'url(#stCore)', opacity: 0 }, chipG);
  const pins = el('g', { fill: '#4A515B' }, chipG);
  for (let i = 0; i < 9; i++) { const px = CHIP.x + 20 + i * (CHIP.w - 40) / 8; el('rect', { x: px - 3, y: CHIP.y - 10, width: 6, height: 10, rx: 1.5 }, pins); el('rect', { x: px - 3, y: CHIP.y + CHIP.h, width: 6, height: 10, rx: 1.5 }, pins); }
  for (let i = 0; i < 5; i++) { const py = CHIP.y + 22 + i * (CHIP.h - 44) / 4; el('rect', { x: CHIP.x - 10, y: py - 3, width: 10, height: 6, rx: 1.5 }, pins); el('rect', { x: CHIP.x + CHIP.w, y: py - 3, width: 10, height: 6, rx: 1.5 }, pins); }
  const chipBody = el('rect', { x: CHIP.x, y: CHIP.y, width: CHIP.w, height: CHIP.h, rx: 14, fill: '#1B1E23', stroke: '#4A515B', 'stroke-width': 2 }, chipG);
  el('circle', { cx: CHIP.x + 18, cy: CHIP.y + 18, r: 4, fill: '#353A42' }, chipG);
  // the site's mark (layout/brand-mark.tsx): the 7, then the bowl of «ح»
  const mark = el('g', { transform: `translate(${CHIP.x + CHIP.w / 2 - 27} ${CHIP.y + 16}) scale(.75) translate(-17.7 -17.5)` }, chipG);
  const markA = el('path', { d: 'M18 17.5H84.01L52.96 54.2 43.04 45.8 55.99 30.5H18Z', fill: '#4A515B' }, mark);
  const markP = el('path', { d: 'M43.04 45.8A26.5 26.5 0 1 0 89.37 67.52L76.56 65.26A13.5 13.5 0 1 1 52.96 54.2Z', fill: '#4A515B' }, mark);
  const chipTxt = el('text', { x: CHIP.x + CHIP.w / 2, y: CHIP.y + CHIP.h - 22, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, fill: '#5F666E' }, chipG);
  chipTxt.textContent = 'حلول أونلاين';

  // the six layers and their chips
  const ZG = ZONES.map((z, k) => {
    const L = LAYERS[k], g = el('g', {}, svg);
    const frame = el('rect', { x: z.x, y: z.y, width: ZW, height: ZH, rx: 18, fill: '#171A1E', stroke: '#353A42', 'stroke-width': 2, 'stroke-dasharray': '6 6' }, g);
    const frameLit = el('rect', { x: z.x, y: z.y, width: ZW, height: ZH, rx: 18, fill: 'none', stroke: '#C8F031', 'stroke-width': 2, opacity: 0 }, g);
    const led = el('circle', { cx: z.x + 22, cy: z.y + 24, r: 5, fill: '#353A42' }, g);
    const ledGlow = el('circle', { cx: z.x + 22, cy: z.y + 24, r: FX ? 12 : 9, fill: '#C8F031', opacity: 0, ...glow }, g);
    const tagEn = el('text', { x: z.x + 38, y: z.y + 30, class: 'mono', 'font-size': 14, fill: '#5F666E', 'font-weight': 500 }, g);
    tagEn.textContent = `0${k + 1} · ${L.en}`;
    const tagAr = el('text', { x: z.x + ZW - 18, y: z.y + 31, 'text-anchor': 'end', 'font-size': 17, 'font-weight': 700, fill: '#5F666E' }, g);
    tagAr.textContent = L.ar;
    const chips = L.tools.map(([name, col], i) => {
      const cx = z.x + 12 + (i % 3) * (CW + GAP), cy = z.y + 50 + Math.floor(i / 3) * (CH + GAP), color = toolColor(name, col);
      const c = el('g', {}, g);
      const halo = el('rect', { x: cx - 2, y: cy - 2, width: CW + 4, height: CH + 4, rx: 12, fill: color, opacity: 0, ...glow }, c);
      el('rect', { x: cx, y: cy, width: CW, height: CH, rx: 10, fill: '#1D2025', stroke: '#353A42', 'stroke-width': 1.5 }, c);
      const icon = (fill) => {
        const ic = ICONS[name], gi = el('g', { transform: `translate(${cx + CW / 2 - 13} ${cy + 10}) scale(${26 / 24})` });
        if (ic && !MONO[name]) el('path', { d: ic.path, fill }, gi);
        else {
          el('rect', { x: 0, y: 0, width: 24, height: 24, rx: 6, fill: 'none', stroke: fill, 'stroke-width': 1.8 }, gi);
          el('text', { x: 12, y: 16.5, 'text-anchor': 'middle', class: 'mono', 'font-size': 10.5, 'font-weight': 600, fill }, gi).textContent = MONO[name] || name.slice(0, 2);
        }
        return gi;
      };
      c.appendChild(icon('#4A515B'));
      el('text', { x: cx + CW / 2, y: cy + CH - 12, 'text-anchor': 'middle', 'font-size': 14.5, 'font-weight': 600, fill: '#515967' }, c).textContent = name;
      const lit = el('g', { opacity: 0 }, c);
      el('rect', { x: cx, y: cy, width: CW, height: CH, rx: 10, fill: '#202328', stroke: color, 'stroke-width': 1.6, 'stroke-opacity': .75 }, lit);
      lit.appendChild(icon(color));
      el('text', { x: cx + CW / 2, y: cy + CH - 12, 'text-anchor': 'middle', 'font-size': 14.5, 'font-weight': 600, fill: '#F2F4EC' }, lit).textContent = name;
      el('circle', { cx: cx + CW - 10, cy: cy + 10, r: 3, fill: color }, lit);
      return { lit, halo };
    });
    return { frame, frameLit, led, ledGlow, tagEn, tagAr, chips };
  });

  // the packet that carries the request, with a short tail
  const pkG = el('g', { opacity: 0 }, svg);
  const tail = [0, 1, 2, 3, 4, 5, 6].map((i) => el('circle', { r: 7 - i * .8, fill: '#DDF77A', opacity: (1 - i / 7) * .55 }, pkG));
  const pkGlow = el('circle', { r: FX ? 20 : 14, fill: '#C8F031', opacity: FX ? .55 : .3, ...glow }, pkG);
  const pk = el('circle', { r: 7, fill: '#F9FDE8' }, pkG);

  // the trip's path: layer → its bus → through the main chip → the next bus → layer
  const C0 = [CHIP.x + CHIP.w / 2, CHIP.y + CHIP.h / 2];
  const legs = [];
  for (let s = 1; s < TRIP.length; s++) {
    const a = TRIP[s - 1][0], b = TRIP[s][0], pa = BUS[a][0].pts, pb = BUS[b][0].pts;
    const pts = [[ZONES[a].cx, ZONES[a].cy + 14], ...pa.slice().reverse(), C0, ...pb, [ZONES[b].cx, ZONES[b].cy + 14]];
    legs.push(walker(corners(pts, 18)));
  }

  /* ---------- camera: a viewBox worked out from the time, framed below the header ---------- */
  let F = null;
  function measure() {
    const W = svg.clientWidth || innerWidth, H = svg.clientHeight || innerHeight;
    const top = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 72;
    F = { W, H, top, ah: W / Math.max(1, H - top) };
  }
  const fullCam = () => ({ w: mobile ? Math.max(B.w + 40, (B.h + 40) * F.ah) : Math.max(B.w + 60, (B.h + 60) * F.ah), cx: B.w / 2, cy: B.h / 2 });
  function zoneCam(k) {
    const z = ZONES[k];
    if (!mobile) { const w = Math.max(1000, ZW * 2.35); return { w, cx: z.side === 'L' ? z.x - 40 + w / 2 : z.x + ZW + 40 - w / 2, cy: z.cy }; }
    const w = ZW + 60, h = w / F.ah; return { w, cx: z.cx, cy: z.y - 110 + h / 2 }; // room for the meter under the header
  }
  function camAt(t) {
    let from = fullCam(), to = from, f = 0;
    if (t >= T.TRIP0 - 1.2) { from = zoneCam(ZONES.length - 1); f = clamp((t - (T.TRIP0 - 1.2)) / 1); }
    else {
      const k = Math.min(ZONES.length - 1, Math.floor((t - T.ZT0) / T.ZD));
      if (k >= 0) { from = k ? zoneCam(k - 1) : from; to = zoneCam(k); f = clamp((t - T.ZT0 - k * T.ZD) / .9); }
    }
    const e = inOut(f);
    return { w: lerp(from.w, to.w, e), cx: lerp(from.cx, to.cx, e), cy: lerp(from.cy, to.cy, e) };
  }
  function applyCam(c) {
    const s = c.w / F.W, yc = F.top + (F.H - F.top) / 2;
    svg.setAttribute('viewBox', `${(c.cx - c.w / 2).toFixed(1)} ${(c.cy - yc * s).toFixed(1)} ${c.w.toFixed(1)} ${(F.H * s).toFixed(1)}`);
  }
  measure();

  /* ---------- timeline ---------- */
  const intro = $('stIntro'), outro = $('stOutro'), meter = $('stMeter');
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  tl.set({}, {}, T.END);

  // boot: intro out, main chip on, every bus drawn faint
  tl.to(intro, { opacity: 0, y: -40, duration: .7, ease: 'power1.in' }, .6)
    .to(coreGlow, { opacity: 1, duration: .8 }, 1.1)
    .to(chipBody, { attr: { stroke: '#C8F031' }, duration: .5 }, 1.1)
    .to(markP, { attr: { fill: '#C8F031' }, duration: .5 }, 1.2)
    .to(markA, { attr: { fill: '#F2F4EC' }, duration: .5 }, 1.25)
    .to(chipTxt, { attr: { fill: '#F2F4EC' }, duration: .5 }, 1.3)
    .to(pins.children, { attr: { fill: '#D0F249' }, duration: .25, stagger: .015 }, 1.2)
    // the meter only shows while the camera is in close: on the whole board it would sit on a layer's chips
    .to(meter, { opacity: 1, duration: .4 }, T.ZT0 + .2)
    .to(meter, { opacity: 0, duration: .4 }, T.TRIP0 - 1.2);
  BUS.forEach((lines, k) => lines.forEach((b, i) => {
    tl.fromTo(b.lit, { drawSVG: '0%', opacity: .35 }, { drawSVG: '100%', duration: .9, ease: 'power1.inOut' }, 1.5 + k * .1 + i * .05);
  }));

  // each layer: the camera moves in (camAt), its bus brightens, then its chips switch on one by one
  ZONES.forEach((z, k) => {
    const t0 = T.ZT0 + k * T.ZD, G = ZG[k];
    BUS[k].forEach((b) => tl.to(b.lit, { opacity: 1, duration: .35 }, t0 + .35).to(b.halo, { opacity: .5, duration: .35 }, t0 + .35));
    tl.to(G.frame, { attr: { stroke: '#424954' }, duration: .3 }, t0 + .55)
      .to(G.frameLit, { opacity: .8, duration: .3 }, t0 + .6)
      .to(G.led, { attr: { fill: '#C8F031' }, duration: .2 }, t0 + .6)
      .to(G.ledGlow, { opacity: .8, duration: .3 }, t0 + .6)
      .to([G.tagEn, G.tagAr], { attr: { fill: '#F2F4EC' }, duration: .3 }, t0 + .6);
    G.chips.forEach((c, i) => {
      tl.to(c.lit, { opacity: 1, duration: .18 }, t0 + .75 + i * .13)
        .fromTo(c.halo, { opacity: 0 }, { opacity: .55, duration: .12 }, t0 + .75 + i * .13)
        .to(c.halo, { opacity: .16, duration: .35 }, t0 + .9 + i * .13);
    });
    tl.to(G.frameLit, { opacity: .35, duration: .4 }, t0 + T.ZD - .3)
      .to(BUS[k].map((b) => b.halo), { opacity: .18, duration: .4 }, t0 + T.ZD - .3);
  });

  // back out to the whole board (camAt), then the request runs across it
  tl.to(pkG, { opacity: 1, duration: .3 }, T.TRIP0 + .1);
  const trip = { p: 0 };
  legs.forEach((leg, i) => tl.to(trip, { p: i + 1, duration: T.LEG, ease: 'power1.inOut' }, T.TRIP0 + .5 + i * (T.LEG + T.DWELL)));
  tl.to(pkG, { opacity: 0, duration: .3 }, T.OUT0 - .2);

  // the end: everything glows once, and the line lands
  const allHalos = ZG.flatMap((G) => G.chips.map((c) => c.halo));
  tl.to(allHalos, { opacity: .5, duration: .3, stagger: { each: .012, from: 'center' } }, T.OUT0)
    .to(allHalos, { opacity: .14, duration: .5 }, T.OUT0 + .9)
    .to(ZG.map((G) => G.frameLit), { opacity: .7, duration: .3 }, T.OUT0)
    .to(svg, { opacity: .28, duration: .6 }, T.OUT0 + .7)
    .fromTo(outro, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'power2.out' }, T.OUT0 + .8);

  /* ---------- the HTML layer follows the timeline time ---------- */
  const cap = $('stCap'), hud = $('stHud'), scrim = $('stScrim'), meterN = $('stMeterN'), meterB = $('stMeterB');
  $('stHudS').innerHTML = TRIP.map(() => '<i></i>').join('');
  let capK = -1, hudK = -1, capBg = '';
  function packetAt(p) {
    const i = Math.min(legs.length - 1, Math.floor(p)), f = p - i, leg = legs[i];
    return (d) => leg.point(clamp(f - d) * leg.L);
  }
  function sync(t) {
    applyCam(camAt(t));
    // caption: which layer, and how visible
    const k = Math.floor((t - T.ZT0) / T.ZD), local = t - T.ZT0 - k * T.ZD;
    const inLayer = k >= 0 && k < LAYERS.length;
    const show = inLayer ? ss(.45, .85, local) * (1 - ss(T.ZD - .45, T.ZD - .1, local)) : 0;
    if (inLayer && k !== capK) {
      capK = k; const L = LAYERS[k];
      $('stCapN').textContent = `0${k + 1} / 0${LAYERS.length}`; $('stCapEn').textContent = L.en; $('stCapAr').textContent = L.ar;
      $('stCapT').textContent = L.title; $('stCapU').textContent = L.use;
      $('stCapL').innerHTML = L.tools.map((x) => `<li>${x[0]}</li>`).join('');
      const side = mobile ? 'right' : (ZONES[k].side === 'L' ? 'right' : 'left');
      cap.className = 'st-cap ' + side;
      capBg = mobile ? '' : `linear-gradient(to ${side === 'right' ? 'left' : 'right'}, rgba(20,22,26,.92) 0%, rgba(20,22,26,.75) 34%, rgba(20,22,26,0) 52%)`;
    }
    cap.style.opacity = show.toFixed(3); cap.style.translate = `0 ${((1 - show) * 16).toFixed(1)}px`;

    // chips that are powered
    let lit = 0; ZG.forEach((G) => G.chips.forEach((c) => { if (+gsap.getProperty(c.lit, 'opacity') > .5) lit++; }));
    const said = `${lit} / ${TOOL_COUNT}`; if (meterN.textContent !== said) meterN.textContent = said;
    meterB.style.width = (lit / TOOL_COUNT * 100).toFixed(1) + '%';

    // the trip
    const inTrip = t > T.TRIP0 && t < T.OUT0;
    const hs = inTrip ? ss(T.TRIP0, T.TRIP0 + .4, t) * (1 - ss(T.OUT0 - .4, T.OUT0, t)) : 0;
    hud.style.opacity = hs.toFixed(3);
    // the dimming: behind the caption while a layer is shown, behind the HUD during the trip
    if (t < T.TRIP0 - .3) { scrim.style.background = capBg; scrim.style.opacity = (mobile ? 0 : show).toFixed(3); }
    else { scrim.style.background = 'linear-gradient(180deg, rgba(20,22,26,0) 58%, rgba(20,22,26,.88) 88%)'; scrim.style.opacity = hs.toFixed(3); }
    if (hs > 0) {
      const step = Math.min(TRIP.length - 1, Math.floor(trip.p + .04));
      if (step !== hudK) {
        hudK = step; const [, msg, tool] = TRIP[step];
        $('stHudN').textContent = `${step + 1}/${TRIP.length}`; $('stHudM').textContent = msg; $('stHudT').textContent = tool;
        [...$('stHudS').children].forEach((n, i) => n.classList.toggle('on', i <= step));
      }
      const at = packetAt(Math.min(trip.p, legs.length - .0001));
      const P = at(0);
      pk.setAttribute('cx', P.x); pk.setAttribute('cy', P.y); pkGlow.setAttribute('cx', P.x); pkGlow.setAttribute('cy', P.y);
      tail.forEach((c, i) => { const q = at(.012 * (i + 1)); c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); });
      // the layer the packet is in pulses
      ZG.forEach((G, j) => G.frameLit.setAttribute('stroke-width', TRIP[hudK][0] === j ? 4 : 2));
    }
  }

  let last = -1;
  return {
    mobile,
    /** p: 0..1 through the act. */
    render(p) { const t = clamp(p) * T.END; if (t === last) return; last = t; tl.time(t); sync(t); },
    /** Seek to a time in timeline seconds (the reduced-motion still). */
    still(t) { last = t; tl.time(t); sync(t); },
    resize() { measure(); if (last >= 0) sync(last); },
    destroy() {
      tl.revert(); tl.kill();
      svg.innerHTML = ''; svg.removeAttribute('viewBox');
      gsap.set([cap, hud, scrim, intro, outro, meter, svg], { clearProps: 'all' });
      root.classList.remove('tall');
    },
  };
}
