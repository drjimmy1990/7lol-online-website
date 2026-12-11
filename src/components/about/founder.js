/* /about: the founder's page. His portrait drawn in dots; on scroll the same dots become the code of the work,
 * one project at a time, then the word for the next one. */
import gsap from 'gsap';
import { PROJECTS, createField } from '@/lib/visuals/constellations';
import { squarePortrait } from './square-portrait';

export function setup(W, ScrollTrigger) {
const { $, REDUCED, clamp, lerp, ss, isMob, FD } = W;
const sec = $('#scene'), cv = $('#field'), intro = $('#fdIntro'), hint = sec.querySelector('.hint');
const caps = [...sec.querySelectorAll('.fd-cap')], totBox = $('#fdTotalBox'), tot = $('#fdTotal');
const keys = caps.map(c => c.dataset.key).filter(Boolean);
const parts = keys.map(k => +caps.find(c => c.dataset.key === k).dataset.parts);
const NSEG = keys.length + 1; // the portrait, then each project, then the last word
const fmt = (n) => n.toLocaleString('en-US');
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };

/** The photo as points: where it is (alpha), how lit it is, thinner toward the frame. */
function portraitShape(img, N) {
  const w = 220, h = Math.round(w * img.naturalHeight / img.naturalWidth);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, M = w * h;
  const raw = (i) => (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
  // stretch the light over the photo's own range, so the face reads whatever the exposure
  const seen = []; for (let i = 0; i < M; i += 3) if (d[i * 4 + 3] > 128) seen.push(raw(i));
  seen.sort((a, b) => a - b);
  const lo = seen[Math.floor(seen.length * .04)] || 0, hi = seen[Math.floor(seen.length * .97)] || 1;
  const lum = (i) => clamp((raw(i) - lo) / (hi - lo || 1));
  // dots follow the light, with a floor so the shadowed side (the eyes, the beard) never empties out
  const cdf = new Float32Array(M); let acc = 0;
  for (let i = 0; i < M; i++) {
    const px = (i % w) / w - .5, py = Math.floor(i / w) / h - .5, vig = clamp(1.3 - Math.hypot(px * 1.1, py) * 1.6);
    acc += (d[i * 4 + 3] / 255) * (.16 + Math.pow(lum(i), 1.6)) * vig; cdf[i] = acc;
  }
  let s = 17; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  // evenly spread draws (one in each 1/N slice of the light), so the face reads clean instead of clumpy;
  // then shuffled, so the dots that leave for a smaller shape later come from all over the face
  const draws = new Float32Array(N);
  for (let k = 0; k < N; k++) draws[k] = (k + r()) / N * acc;
  for (let k = N - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)), t = draws[k]; draws[k] = draws[j]; draws[j] = t; }
  const pos = new Float32Array(N * 3), br = new Float32Array(N), S = 1.7 / h; // 1.7 units tall
  for (let k = 0; k < N; k++) {
    const u = draws[k]; let lo = 0, hi = M - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; }
    const L = lum(lo), x = (lo % w) + r() - .5, y = Math.floor(lo / w) + r() - .5;
    pos[k * 3] = (x - w / 2) * S; pos[k * 3 + 1] = -(y - h / 2) * S; pos[k * 3 + 2] = (L - .5) * .18 + (r() - .5) * .02;
    br[k] = .28 + 1.3 * L;
  }
  return { pos, br, lines: [], gain: .9, real: N };
}

let f = null, seq = [], dust = -1, face = -1, t0 = 0, p = 0, pos = 0, pinST = null;
function build() {
  const mob = isMob();
  f = createField(cv, { maxPoints: mob ? 7000 : 15000, px: 1.6 });
  if (!f) { cv.style.display = 'none'; return; }
  dust = f.addDust(mob ? 700 : 1600);
  const projs = keys.map(k => f.addProject(PROJECTS.findIndex(q => q.key === k)));
  seq = [dust, ...projs, f.addWord('مشروعك', `900 300px ${FD}`)];
  f.setPair(dust, dust);
  const img = new Image(); img.decoding = 'async';
  img.onload = () => { if (!f) return; face = f.shapes.push(portraitShape(img, f.N)) - 1; seq[0] = face; t0 = performance.now(); };
  img.src = sec.dataset.portrait;
  t0 = performance.now();
}

function frame() {
  if (!f) return;
  const now = performance.now(), y = W.lenis ? W.lenis.scroll : scrollY;
  if (pinST && y > pinST.end + innerHeight * .5) return; // gone by
  const mob = isMob(), st = f.state;
  if (pos <= 0) { // before the work: the portrait assembles out of the dust
    f.setPair(dust, face < 0 ? dust : face);
    st.mix = face < 0 ? 0 : REDUCED ? 1 : ss(0, 1, (now - t0 - 150) / 2400);
  } else {
    const k = Math.min(Math.floor(pos), NSEG - 1);
    f.setPair(seq[k], seq[k + 1]); st.mix = ss(.3, .82, pos - k);
  }
  const P = 1 - ss(0, 1, pos), E = ss(NSEG - 1, NSEG, pos), spin = (1 - P) * (1 - E);
  st.rotY = spin * (.5 + now * .00008 + p * 4) + (REDUCED ? 0 : P * Math.sin(now * .0004) * .08);
  st.rotX = spin * -.34;
  st.scale = mob ? lerp(lerp(.5, .34, E), .9, P) : lerp(lerp(.64, .48, E), .95, P);
  st.offX = mob ? 0 : lerp(-.44, -.4, E);
  st.offY = mob ? lerp(.36, .4, P) : 0;
  st.px = (mob ? .7 : 1) * lerp(2.3, 1.8, P);
  st.lineAlpha = 1;
  f.draw(now);
}

function render(pp) {
  p = pp; pos = clamp((p - .08) / .86) * NSEG;
  const out = ss(.02, .08, p);
  intro.style.opacity = (1 - out).toFixed(3); intro.style.visibility = out > .99 ? 'hidden' : 'visible';
  intro.style.transform = `translateY(${(-out * 30).toFixed(1)}px)`;
  if (hint) hint.style.opacity = (1 - ss(0, .02, p)).toFixed(3);
  caps.forEach((c, i) => {
    let o; // 0: the line into the work; 1..n: the projects; the last: the word for the next one
    if (i === 0) o = ss(.02, .15, pos) * (1 - ss(.55, .72, pos));
    else if (i <= keys.length) o = ss(i - .2, i - .04, pos) * (1 - ss(i + .25, i + .4, pos));
    else o = ss(NSEG - .2, NSEG - .02, pos);
    c.style.opacity = o.toFixed(3); c.style.visibility = o < .01 ? 'hidden' : 'visible';
    c.style.transform = `translateY(${((1 - o) * 18).toFixed(1)}px)`;
  });
  let sum = 0; parts.forEach((v, k) => { sum += v * ss(k + .75, k + .96, pos); });
  set(tot, fmt(Math.round(sum)));
  totBox.style.opacity = (ss(.7, 1, pos) * (1 - ss(NSEG - .5, NSEG - .2, pos))).toFixed(3);
}

function boot() {
  W.chrome(); W.heroIn(); W.reveals();
  build();
  if (REDUCED) { sec.classList.add('static'); render(0); }
  else {
    render(0);
    pinST = W.pinScene('#scene', NSEG + 1, render);
    // «إزاي بشتغل»: a card settles back only while the next one slides over it: from the moment the next
    // card's top reaches this card's bottom edge, to the moment it sticks in place
    const cards = gsap.utils.toArray('.fd-card'), stick = (el) => parseFloat(getComputedStyle(el).top) || 0;
    cards.slice(0, -1).forEach((c, k) => gsap.to(c, { scale: .94, filter: 'brightness(.45)', ease: 'none',
      scrollTrigger: { trigger: cards[k + 1], start: () => `top ${Math.round(stick(c) + c.offsetHeight)}px`, end: () => `top ${Math.round(stick(cards[k + 1]))}px`, scrub: true, invalidateOnRefresh: true } }));
    // «العدّة»: the two rows of logos slide past each other while the section crosses the screen
    gsap.utils.toArray('.fd-row').forEach((r, k) => gsap.fromTo(r, { xPercent: k ? 20 : 0 }, { xPercent: k ? 0 : 20, ease: 'none',
      scrollTrigger: { trigger: '.fd-kit', start: 'top bottom', end: 'bottom top', scrub: true } }));
  }
  const fig = $('.fd-photo'), unSq = fig ? squarePortrait(fig, { ScrollTrigger, REDUCED, isMob }) : null;
  gsap.ticker.add(frame);
  W.on(window, 'resize', () => render(p));
  ScrollTrigger.refresh();
  return () => { gsap.ticker.remove(frame); if (unSq) unSq(); if (f) f.destroy(); f = null; };
}
return boot;
}

export const FONT_TEXT = 'محمد جمال مشروعك';
