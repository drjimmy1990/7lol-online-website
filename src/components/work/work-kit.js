/* Project page kit: shared scroll, hero constellation, reveals and the pinned scene.
 * Ported from the approved prototype (work.js). runWorkPage() returns a teardown that kills
 * every trigger, tween, ticker, listener and GL context the page created.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS, createField } from '@/lib/visuals/constellations';
import { goTo, initMenu } from '../site-menu';
import { onPageResize, stick } from '../stick';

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
/** Calls fn when the page's real size changes (see stick.js). */
const onResize = (fn) => cleanups.push(onPageResize(fn));
/** Holds a section on screen for `screens` more screens of scroll; returns what ScrollTrigger needs to follow it. */
const hold = (el, screens) => { const h = stick(el, `${screens * 100}svh`); cleanups.push(h.release); return { trigger: h.track, start: 'top top', end: h.end }; };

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
  // from the screen's edge, so a fast scroll doesn't meet an empty section
  gsap.utils.toArray('.rv').forEach(el => gsap.from(el, { opacity: 0, y: 26, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 97%' } }));
  // the feature track and the tools stack animate their own cards
  gsap.utils.toArray('.rv-list').filter(l => !l.closest('.w-does, .w-tools')).forEach(list => gsap.from(list.children, { opacity: 0, y: 22, duration: .8, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: list, start: 'top 97%' } }));
}

/* the signature scene: held on screen, driven by scroll progress (0..1) */
function pinScene(sel, vh, onP) {
  const el = $(sel); if (!el) return null;
  const bar = el.querySelector('.scene-bar i');
  const run = (p) => { onP(p); if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`; };
  if (REDUCED) { el.classList.add('static'); requestAnimationFrame(() => run(1)); return null; }
  return ScrollTrigger.create({ ...hold(el, vh),
    onUpdate: (s) => run(s.progress), onRefresh: (s) => run(s.progress) });
}
/* «بيعمل إيه»: the feature cards ride a pinned track sideways; the card in the middle wakes up and lists what it does */
function doesTrack() {
  const sec = $('.w-does'), track = sec && sec.querySelector('.feat-grid');
  if (!track || REDUCED) return;
  sec.classList.add('anim');
  const cards = [...track.children], n = cards.length;
  const items = cards.map(c => [...c.querySelectorAll('li, p')]);
  const rail = document.createElement('div'); rail.className = 'does-rail'; rail.setAttribute('aria-hidden', 'true'); rail.innerHTML = '<i></i>';
  const ghost = document.createElement('span'); ghost.className = 'does-ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.textContent = (sec.querySelector('h2') || {}).textContent || '';
  track.prepend(rail); sec.prepend(ghost);
  const fill = rail.firstChild;
  cleanups.push(() => { rail.remove(); ghost.remove(); sec.classList.remove('anim'); gsap.set([track, ...cards, ...items.flat()], { clearProps: 'transform,opacity' }); });
  let dist = 0;
  const measure = () => {
    if (n < 2) return;
    const a = cards[0], b = cards[n - 1]; // right to left: the first card sits on the right
    dist = Math.abs(a.offsetLeft - b.offsetLeft);
    rail.style.left = (Math.min(a.offsetLeft, b.offsetLeft) + b.offsetWidth / 2) + 'px'; rail.style.width = dist + 'px';
  };
  const render = (p) => {
    track.style.transform = `translate3d(${(p * dist).toFixed(1)}px,0,0)`;
    const pos = p * (n - 1);
    cards.forEach((c, i) => {
      const f = clamp(1 - Math.abs(pos - i));
      c.style.transform = `scale(${(.86 + .14 * f).toFixed(3)})`;
      c.style.opacity = (.32 + .68 * f).toFixed(3);
      c.classList.toggle('on', f > .5);
      const rev = clamp((pos - i + .6) / .55), m = items[i].length;
      items[i].forEach((el, j) => { const t = clamp(rev * (m + 1) - j); el.style.opacity = t.toFixed(3); el.style.transform = `translateX(${((1 - t) * 16).toFixed(1)}px)`; });
    });
    fill.style.transform = `scaleX(${p.toFixed(4)})`;
    ghost.style.transform = `translateX(${(p * 14).toFixed(2)}vw)`;
  };
  measure(); render(0);
  ScrollTrigger.create({ ...hold(sec, .6 * n),
    onUpdate: (s) => render(s.progress), onRefresh: (s) => { measure(); render(s.progress); } });
}

/* the tools: the project's stack opens up, and layer by layer its tools drop into their sockets */
function toolsScene() {
  const sec = $('.w-tools');
  if (!sec || REDUCED) return;
  sec.classList.add('anim');
  const rig = sec.querySelector('.tl-rig'), cnt = sec.querySelector('.tl-count b');
  const plates = [...sec.querySelectorAll('.tl-plate')];
  const cards = new Map([...sec.querySelectorAll('.tl')].map(c => [+c.dataset.k, c]));
  const segs = plates.map((pl, k) => ({ pl, k, glow: pl.querySelector('.glow'), chips: [...pl.querySelectorAll('.chip')], card: cards.get(k) })).filter(s => s.chips.length);
  cleanups.push(() => { sec.classList.remove('anim'); gsap.set([rig, ...plates, ...sec.querySelectorAll('.chip, .glow, .tl')], { clearProps: 'transform,opacity' }); });
  const S0 = .1, S1 = .86, SEG = (S1 - S0) / segs.length, box = sec.querySelector('.tl-3d');
  // how far apart the plates can open, and how much the rig shrinks, so the whole stack fits its box
  let gapMax = 62, fit = 1;
  const measure = () => {
    const mob = isMob(), H = box.clientHeight * .9, lift = mob ? 18 : 26, n = plates.length - 1, sx = Math.sin(56 * Math.PI / 180);
    const w = rig.offsetWidth, h = rig.offsetHeight, plate = (w * Math.sin(42 * Math.PI / 180) + h * Math.cos(42 * Math.PI / 180)) * Math.cos(56 * Math.PI / 180);
    gapMax = clamp((H - plate - lift) / (n * sx), mob ? 34 : 40, mob ? 58 : 70);
    fit = Math.min(1, H / (n * gapMax * sx + plate + lift));
  };
  const render = (p) => {
    const mob = isMob(), open = ss(0, S0, p); // opens and stays open: every layer keeps its tools in sight
    const gap = lerp(mob ? 10 : 14, gapMax, open), rx = 58 - 5 * p;
    // the plates rise toward the viewer, so the rig sits lower by half the stack's height to stay centred
    const lift = (plates.length - 1) * gap * Math.sin(rx * Math.PI / 180) / 2;
    rig.style.transform = `translateY(${(lift * fit).toFixed(1)}px) scale(${fit.toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateZ(${(-46 + 12 * p).toFixed(2)}deg)`;
    plates.forEach((pl, k) => { pl.style.transform = `translateZ(${(k * gap).toFixed(1)}px)`; });
    let landed = 0;
    segs.forEach((s, i) => {
      const a = S0 + i * SEG, t = clamp((p - a) / SEG), last = i === segs.length - 1;
      // the outgoing layer's card is gone before the next one comes in, so the two never overlap
      const inn = ss(a - .004, a + .026, p), act = inn * (last ? 1 - ss(S1, S1 + .04, p) : 1 - ss(a + SEG - .034, a + SEG - .004, p));
      s.pl.style.transform = `translateZ(${(s.k * gap + act * (mob ? 18 : 26)).toFixed(1)}px)`;
      s.glow.style.opacity = Math.max(act, inn * .3 + ss(S1 + .03, 1, p) * .7).toFixed(3);
      s.chips.forEach((c, j) => {
        const d = ss(.06 + j * .17, .36 + j * .17, t);
        c.style.transform = `translateZ(${((1 - d) * 170).toFixed(1)}px)`; c.style.opacity = d.toFixed(3);
        if (d > .6) landed++;
      });
      if (s.card) { const v = last ? inn : act; s.card.style.opacity = v.toFixed(3); s.card.style.transform = `translateY(${((1 - v) * 12).toFixed(1)}px)`; s.card.style.visibility = v > .01 ? 'visible' : 'hidden'; }
    });
    if (cnt.textContent !== String(landed)) cnt.textContent = landed;
  };
  measure(); render(0);
  ScrollTrigger.create({ ...hold(sec, 2.6),
    onUpdate: (s) => render(s.progress), onRefresh: (s) => { measure(); render(s.progress); } });
}

/* the sections every project page shares after its signature scene, pinned in page order */
function extras() { doesTrack(); toolsScene(); }

/* step list beside the scene: which step is on, which are done */
function steps(list, p, edges) {
  const lis = list.querySelectorAll('li'); let cur = 0;
  edges.forEach((e, i) => { if (p >= e) cur = i; });
  lis.forEach((li, i) => { li.classList.toggle('on', i === cur); li.classList.toggle('done', i < cur); });
}

function chrome() {
  ScrollTrigger.create({ trigger: '.w-hero', start: 'bottom ' + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 72) + 'px', end: 'max', onToggle: (s) => $('.hdr').classList.toggle('solid', s.isActive) });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { $('#prog').style.transform = `scaleX(${s.progress})`; } });
  document.querySelectorAll('[data-go]').forEach(a => on(a, 'click', (e) => { const t = $(a.dataset.go); if (!t) return; e.preventDefault(); goTo(t, { lenis, duration: 1.4 }); }));
  cleanups.push(initMenu({ on, lenis }));
  onResize(() => { clearTimeout(rT); rT = setTimeout(() => ScrollTrigger.refresh(), 150); });
}

return { $, REDUCED, clamp, lerp, ss, ar, isMob, heroField, heroIn, reveals, pinScene, extras, steps, chrome, on, onResize, FD, FB, get lenis() { return lenis; },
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
