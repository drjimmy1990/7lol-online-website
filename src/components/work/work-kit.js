/* Project page kit: shared scroll, hero constellation, reveals and the pinned scene.
 * Ported from the approved prototype (work.js). runWorkPage() returns a teardown that kills
 * every trigger, tween, ticker, listener and GL context the page created.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS, createField } from '@/lib/visuals/constellations';

gsap.registerPlugin(ScrollTrigger);

/** next/font renames families; canvas text and font loading need the real name. */
const cssFamily = (v, fallback) => (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || fallback);

function createKit() {
const cleanups = [];
let rT = 0;
const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); cleanups.push(() => el.removeEventListener(type, fn, opts)); };
const FD = cssFamily('--font-alexandria', 'Alexandria'), FB = cssFamily('--font-plex-arabic', '"IBM Plex Sans Arabic"');
const $ = (s, r = document) => r.querySelector(s);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]rm=1/.test(location.search);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const AR = '٠١٢٣٤٥٦٧٨٩', ar = (v) => String(v).replace(/\d/g, d => AR[d]);
const isMob = () => innerWidth < 760;

let lenis = null;
if (!REDUCED) {
  lenis = new Lenis({ lerp: .085, smoothWheel: true });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lenisTick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(lenisTick); cleanups.push(() => gsap.ticker.remove(lenisTick));
  gsap.ticker.lagSmoothing(0);
}
const scrollY_ = () => (lenis ? lenis.scroll : scrollY);

/* hero: the project's own constellation assembles out of the dust, then drifts */
function heroField(key) {
  const cv = $('#field'), C = { PROJECTS, createField }; if (!cv) return;
  const P = C.PROJECTS, pi = P.findIndex(p => p.key === key); if (pi < 0) return;
  const mob = isMob(), big = P[pi].n > 20000;
  const f = C.createField(cv, { maxPoints: big ? (mob ? 6000 : 15000) : (mob ? 5000 : 9000), px: 1.6 });
  if (!f) { cv.style.display = 'none'; return; }
  cleanups.push(() => f.destroy());
  const d = f.addDust(mob ? 700 : 1600), s = f.addProject(pi); f.setPair(d, s);
  const st = f.state, t0 = performance.now();
  Object.assign(st, { offX: mob ? 0 : -.44, offY: mob ? .36 : 0, scale: mob ? .5 : .64, px: (mob ? .66 : 1) * (big ? 2.2 : 2.3), lineAlpha: 1 });
  const heroTick = () => {
    const now = performance.now(), y = scrollY_();
    if (y > innerHeight * 1.3) return;
    st.mix = REDUCED ? 1 : ss(0, 1, (now - t0 - 250) / 2600);
    st.rotY = .5 + (REDUCED ? 0 : now * .00009) + y * .0011;
    st.rotX = -.4 + Math.sin(y * .002) * .07;
    f.draw(now);
  };
  gsap.ticker.add(heroTick); cleanups.push(() => gsap.ticker.remove(heroTick));
}

/* headline: line-by-line mask reveal (never split Arabic into letters) */
function heroIn() {
  const lines = document.querySelectorAll('.w-hero h1 .ln>span');
  const rest = document.querySelectorAll('.w-hero .back, .w-hero .eyebrow, .w-hero .lede, .w-hero .fact, .w-hero .lock');
  if (REDUCED) return;
  gsap.from(lines, { yPercent: 145, duration: 1, ease: 'expo.out', stagger: .09, delay: .15 });
  gsap.from(rest, { opacity: 0, y: 16, duration: .9, ease: 'expo.out', stagger: .06, delay: .35 });
}

/* reveals + count-ups as sections arrive */
function reveals() {
  const fmt = (n) => n.toLocaleString('en-US');
  document.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, pre = el.dataset.pre || '';
    if (REDUCED) { el.textContent = pre + fmt(to); return; }
    const o = { v: 0 }; el.textContent = pre + '0';
    gsap.to(o, { v: to, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.textContent = pre + fmt(Math.round(o.v)); } });
  });
  if (REDUCED) return;
  gsap.utils.toArray('.rv').forEach(el => gsap.from(el, { opacity: 0, y: 26, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 86%' } }));
  gsap.utils.toArray('.rv-list').forEach(list => gsap.from(list.children, { opacity: 0, y: 22, duration: .8, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: list, start: 'top 84%' } }));
}

/* the signature scene: pinned, driven by scroll progress (0..1) */
function pinScene(sel, vh, onP) {
  const el = $(sel); if (!el) return null;
  const bar = el.querySelector('.scene-bar i');
  const run = (p) => { onP(p); if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`; };
  if (REDUCED) { el.classList.add('static'); requestAnimationFrame(() => run(1)); return null; }
  return ScrollTrigger.create({ trigger: el, start: 'top top', end: () => '+=' + Math.round(innerHeight * vh), pin: true, anticipatePin: 1,
    onUpdate: (s) => run(s.progress), onRefresh: (s) => run(s.progress) });
}
/* step list beside the scene: which step is on, which are done */
function steps(list, p, edges) {
  const lis = list.querySelectorAll('li'); let cur = 0;
  edges.forEach((e, i) => { if (p >= e) cur = i; });
  lis.forEach((li, i) => { li.classList.toggle('on', i === cur); li.classList.toggle('done', i < cur); });
}

function chrome() {
  ScrollTrigger.create({ trigger: '.w-hero', start: 'bottom ' + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 72) + 'px', end: 'max', onToggle: (s) => $('.hdr').classList.toggle('solid', s.isActive) });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { $('#prog').style.transform = `scaleX(${s.progress})`; } });
  document.querySelectorAll('[data-go]').forEach(a => on(a, 'click', (e) => { const t = $(a.dataset.go); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { duration: 1.4 }) : t.scrollIntoView(); }));
  on(window, 'resize', () => { clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 150); });
}

return { $, REDUCED, clamp, lerp, ss, ar, isMob, heroField, heroIn, reveals, pinScene, steps, chrome, on, FD, FB, get lenis() { return lenis; },
  destroy() { clearTimeout(rT); cleanups.splice(0).reverse().forEach((f) => f()); if (lenis) lenis.destroy(); if (window.lenis === lenis) delete window.lenis; } };
}

/** setup(W) builds the page's scene and returns its boot(); boot runs once the fonts are in. */
export function runWorkPage(setup, fontText) {
  const W = createKit();
  let dead = false, ctx = null;
  const boot = setup(W, ScrollTrigger);
  window.__work = { ScrollTrigger }; // for overlap audits in the browser
  const go = () => { if (!dead) ctx = gsap.context(boot); };
  Promise.all([document.fonts.load(`900 60px ${W.FD}`, fontText), document.fonts.ready]).then(go, go);
  return () => { dead = true; if (ctx) ctx.revert(); W.destroy(); delete window.__work; };
}
