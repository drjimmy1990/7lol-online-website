/* Homepage scroll journey («بنبني على المقاس»): chaos -> work -> stack -> lab -> start. It sits under the page's
 * first section, and home-journey.tsx loads this file only when the visitor gets near it.
 * Ported from the approved prototype (scroll-journey-v2.html). The markup comes from
 * home-markup.ts and is rendered on the server; this file only animates it.
 * initJourney() returns a teardown that kills every trigger, loop, listener and GL context.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS, createField } from '@/lib/visuals/constellations';
import { ArcLight } from '@/lib/visuals/arclight';
import { panelsHTML, workItems } from './work-panels';
import { T as STACK_T } from './stack-layers';
import { goTo, initMenu } from '../site-menu';
import { onPageResize, stick, topOf } from '../stick';

gsap.registerPlugin(ScrollTrigger);

/** next/font renames families; canvas and font loading need the real name. */
const cssFamily = (v, fallback) => (getComputedStyle(document.documentElement).getPropertyValue(v).trim() || fallback);

export function initJourney(data) {
// from here on every act is laid out, on screen or not: the acts are measured below (home.css keeps them unbuilt until now)
document.querySelector('.journey')?.classList.add('live');
let dead = false, ctx = null, arc = null, dealRaf = 0, rT = 0;
const cleanups = [];
const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); cleanups.push(() => el.removeEventListener(type, fn, opts)); };
const FD = cssFamily('--font-alexandria', 'Alexandria'), FH = cssFamily('--font-aref-ruqaa', '"Aref Ruqaa"');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]rm=1/.test(location.search);
const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = (n) => Math.round(n).toLocaleString('en-US');
/** Sets an element's text only when it changes: the same text written again still costs a phone a layout. */
const say = (el, v) => { v = String(v); if (el.textContent !== v) el.textContent = v; };
/** Work that can wait until the page is up: one piece at a time, between frames, so a phone keeps
 * answering the finger while the scenes further down get ready. */
const later = []; let idleId = 0;
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 30);
const unidle = window.cancelIdleCallback ? (id) => cancelIdleCallback(id) : (id) => clearTimeout(id);
function nextPiece() { idleId = 0; if (dead) return; const job = later.shift(); if (job) job(); if (later.length) idleId = idle(nextPiece); }
function whenIdle(...jobs) { later.push(...jobs); if (!idleId) idleId = idle(nextPiece); }

/* =========================================================
   ACT 1 — the deck of real-life chaos
   lane: o orders · p payments · b bookings · x noise (dissolves)
   ========================================================= */
const DECK = [
 {t:'wa',l:'o',m:1,c:'ممكن ٢ كشري وسط وواحد كبير؟',r:['#1041','كشري ×3','150 ج','في المطبخ']},
 {t:'wa',l:'o',m:1,c:'الأوردر بتاعي فين؟؟ بقالي ساعة',r:['#1038','تتبّع طلب','—','مع المندوب']},
 {t:'voice',l:'o',m:0,c:'٠:٤٧',r:['#1042','رسالة صوتية → نص','220 ج','اتسجّل']},
 {t:'wa',l:'o',m:0,c:'عايز نفس طلب امبارح بالظبط',r:['#1043','تكرار طلب','210 ج','اتأكد']},
 {t:'call',l:'o',m:1,c:'مكالمة فائتة',n:'×٣',r:['#1044','مكالمة → طلب','180 ج','اتسجّل']},
 {t:'wa',l:'o',m:0,c:'عندكم راوتر يغطي دورين؟',r:['#1045','ترشيح منتج','3 اختيارات','اترد']},
 {t:'wa',l:'o',m:1,c:'العنوان: ٩ ش ٢٣٣ المعادي',r:['#1046','توصيل','30 ج','المعادي']},
 {t:'note',l:'o',m:0,c:'طلب الحاج محمود — ماتنساش!!',r:['#1047','طلب يدوي','340 ج','اتسجّل']},
 {t:'wa',l:'o',m:0,c:'فيه عرض لو أخدت كمية؟',r:['#1048','عرض كمية','−10٪','اتبعت']},
 {t:'wa',l:'o',m:1,c:'كنسل الأوردر لو سمحت',r:['#1039','إلغاء طلب','—','اترد']},
 {t:'wa',l:'o',m:0,c:'٣ بيتزا مارجريتا للمكتب',r:['#1049','بيتزا ×3','270 ج','في المطبخ']},
 {t:'wa',l:'o',m:0,c:'ابعتلي المنيو',r:['#1050','المنيو','—','اتبعت لوحده']},
 {t:'rcpt',l:'p',m:1,c:'500.14',k:'فودافون كاش',r:['#P-771','تحويل محفظة','500.14 ج','اتطابق']},
 {t:'wa',l:'p',m:0,c:'حوّلتلك، شوف كده',r:['#P-772','تأكيد تحويل','—','بيتراجع']},
 {t:'rcpt',l:'p',m:1,c:'1,250.00',k:'إنستاباي',r:['#P-773','إنستاباي','1,250 ج','اتطابق']},
 {t:'cell',l:'p',m:0,ref:'D17',c:'مدفوع؟؟',r:['#INV-220','فاتورة','860 ج','مدفوعة']},
 {t:'wa',l:'p',m:1,c:'الفلوس وصلت ولا لأ؟',r:['#P-774','استعلام دفع','—','وصلت']},
 {t:'rcpt',l:'p',m:0,c:'3,400.00',k:'تحويل بنكي',r:['#P-775','تحويل بنكي','3,400 ج','اتطابق']},
 {t:'wa',l:'b',m:1,c:'فيه معاد بكرة الساعة ٥؟',r:['#B-310','حجز','الخميس 5:00','اتأكد']},
 {t:'call',l:'b',m:1,c:'مكالمة فائتة — العيادة',n:'',r:['#B-311','كشف','السبت 11:00','اترد لوحده']},
 {t:'wa',l:'b',m:1,c:'عايزة أحجز صبغة وقص',r:['#B-312','صالون','السبت 2:30','اتأكد']},
 {t:'note',l:'b',m:0,c:'معاد الدكتور ٧ ولا ٨؟',r:['#B-313','متابعة','7:00 م','اتأكد']},
 {t:'wa',l:'b',m:0,c:'ينفع أأجّل الميعاد؟',r:['#B-314','تأجيل','الأحد 4:00','اتنقل']},
 {t:'wa',l:'b',m:1,c:'محتاج أحجز استشارة في عقد إيجار',r:['#B-317','استشارة قانونية','الاتنين 1:00','اتأكد']},
 {t:'wa',l:'b',m:0,c:'فيه مكان لـ ٤ أفراد النهارده؟',r:['#B-315','ترابيزة','4 أفراد · 9م','اتحجزت']},
 {t:'wa',l:'b',m:0,c:'عايز أحجز كشف أطفال',r:['#B-316','كشف أطفال','الأحد 11:00','اتأكد']},
 {t:'cell',l:'x',m:1,ref:'B14',c:'#REF!'},
 {t:'file',l:'x',m:1,c:'حسابات_نهائي_٢_الأخير.xlsx'},
 {t:'wa',l:'x',m:0,c:'؟؟؟'},
 {t:'note',l:'x',m:1,c:'مين مسؤول عن الشيت ده؟'},
 {t:'wa',l:'x',m:1,c:'السيستم واقع تاني 😩'},
 {t:'call',l:'x',m:0,c:'٤ مكالمات فائتة',n:''},
 {t:'cell',l:'x',m:0,ref:'F02',c:'#N/A'},
 {t:'wa',l:'x',m:1,c:'حد يرد يا جماعة 🙏'},
 {t:'file',l:'x',m:0,c:'النسخة_الأخيرة_بجد.xlsx'},
 {t:'cell',l:'x',m:0,ref:'H9',c:'=SUM(B2:B99)'},
 {t:'wa',l:'x',m:0,c:'الرد اتأخر ليه؟'}
];
const LANES = [{k:'o',name:'الطلبات',sub:'واتساب · ماسنجر · مكالمات'},{k:'p',name:'المدفوعات',sub:'محافظ · إنستاباي · بنوك'},{k:'b',name:'الحجوزات',sub:'صالون · عيادة · استشارات'}];
const AR = '٠١٢٣٤٥٦٧٨٩';
const arNum = (s) => String(s).replace(/\d/g, d => AR[d]);

const pile = $('#pile'), stage = $('#stage'), wires = $('#wires');
const isMobile = () => innerWidth < 760;
let frags = [], laneEls = [], wirePaths = [], packets = [];
let G = {}; // geometry

function chaosFace(d, r) {
  const h = (Math.floor(r() * 3) + 9), mi = Math.floor(r() * 50) + 10;
  const time = arNum(h + ':' + mi) + ' م';
  switch (d.t) {
    case 'wa': return `<div class="f-wa"><p style="margin:0">${d.c}</p><time>${time}</time></div>`;
    case 'voice': { let bars = ''; for (let i = 0; i < 26; i++) bars += `<i style="height:${4 + Math.round(Math.abs(Math.sin(i * 1.7) * 16) + r() * 4)}px"></i>`; return `<div class="f-voice"><span class="pl"></span><span class="wv">${bars}</span><small>${d.c}</small></div>`; }
    case 'call': return `<div class="f-call"><i>↙</i><b>${d.c}</b><span>${d.n || ''}</span></div>`;
    case 'cell': return `<div class="f-cell"><span class="ref">${d.ref}</span><span class="v ${d.c.startsWith('#') ? 'err' : ''}" dir="ltr">${d.c}</span></div>`;
    case 'file': return `<div class="f-file"><i>XLSX</i><span>${d.c}</span></div>`;
    case 'note': return `<div class="f-note">${d.c}</div>`;
    case 'rcpt': return `<div class="f-rcpt"><div class="k"><span>${d.k}</span><b>تم التحويل</b></div><div class="a">${d.c}<small>EGP</small></div></div>`;
  }
}
function recFace(d) { return d.r ? `<div class="face rec"><span class="rid">${d.r[0]}</span><span class="rt">${d.r[1]}</span><span class="rv">${d.r[2]}</span><span class="rs">${d.r[3]}</span></div>` : ''; }

function buildDeck() {
  pile.innerHTML = ''; frags = [];
  const mob = isMobile(), r = rng(7);
  const deck = DECK.filter(d => !mob || d.m);
  deck.forEach((d, i) => {
    const el = document.createElement('div');
    el.className = 'frag t-' + d.t;
    el.innerHTML = `<div class="face chaos">${chaosFace(d, r)}</div>${recFace(d)}`;
    pile.appendChild(el);
    frags.push({ d, el, chaos: el.firstElementChild, rec: el.querySelector('.rec'), rs: el.querySelector('.rs'), rot: (r() - .5) * 20 + (r() < .15 ? (r() - .5) * 16 : 0), sc: .86 + r() * .36, rx: r(), ry: r(), dealt: false });
  });
  // lane headers
  stage.querySelectorAll('.lane-h').forEach(e => e.remove());
  laneEls = LANES.map(L => { const e = document.createElement('div'); e.className = 'lane-h'; e.innerHTML = `<span><b>${L.name}</b><small>${L.sub}</small></span><span class="c">0</span>`; stage.insertBefore(e, $('#scrim')); return e; });
}

function layoutDeck() {
  const W = stage.clientWidth, H = stage.clientHeight, mob = W < 760, wide = W >= 1100;
  const hdr = mob ? 62 : 72;
  G = { W, H, mob, wide };
  const byLane = { o: [], p: [], b: [], x: [] };
  frags.forEach(f => byLane[f.d.l].push(f));
  if (!mob) {
    const side = wide ? 200 : 32, gap = wide ? 22 : 16;
    const avail = W - side * 2 - (wide ? 120 : 0);
    const laneW = Math.min(320, (avail - gap * 2) / 3);
    const total = laneW * 3 + gap * 2;
    const right = W / 2 + total / 2;
    const busTop = hdr + 108, headY = busTop + 34, rowsTop = headY + 50;
    const rowsBottom = H - (wide ? 118 : 70);
    const maxRows = Math.max(byLane.o.length, byLane.p.length, byLane.b.length);
    const pitch = Math.min(46, (rowsBottom - rowsTop) / maxRows);
    const rowH = Math.max(24, pitch - 6);
    G.lane = LANES.map((L, i) => ({ x: right - (i + 1) * laneW - i * gap, w: laneW }));
    G.headY = headY; G.rowsTop = rowsTop; G.pitch = pitch; G.rowH = rowH; G.busTop = busTop;
    G.rowsBottom = rowsTop + maxRows * pitch;
    LANES.forEach((L, i) => byLane[L.k].forEach((f, row) => { f.fx = G.lane[i].x; f.fy = rowsTop + row * pitch; f.fw = laneW; f.fh = rowH; f.rank = row * 3 + i; }));
    laneEls.forEach((e, i) => Object.assign(e.style, { left: G.lane[i].x + 'px', top: headY + 'px', width: laneW + 'px' }));
  } else {
    const x = 16, w = W - 32, rowH = 27, pitch = 31; let y = hdr + 92;
    G.lane = [];
    LANES.forEach((L, i) => {
      laneEls[i].style.cssText += `;left:${x}px;top:${y}px;width:${w}px`;
      G.lane.push({ x, w, y });
      y += 38;
      byLane[L.k].forEach((f, row) => { f.fx = x; f.fy = y + row * pitch; f.fw = w; f.fh = rowH; f.rank = row * 3 + i; });
      y += byLane[L.k].length * pitch + 12;
    });
  }
  // chaos positions (random over the stage, z = arrival order)
  const mx = mob ? 20 : 60, top = mob ? 80 : 96;
  frags.forEach(f => {
    f.cx = mx + f.rx * (W - mx * 2); f.cy = top + f.ry * (H - top - (mob ? 90 : 70));
    if (f.d.l === 'x') { f.fw = mob ? 160 : 220; f.fh = 40; f.fx = f.cx - f.fw / 2; f.fy = f.cy - f.fh / 2; }
    Object.assign(f.el.style, { left: f.fx + 'px', top: f.fy + 'px', width: f.fw + 'px', height: f.fh + 'px' });
    f.dx = f.cx - (f.fx + f.fw / 2); f.dy = f.cy - (f.fy + f.fh / 2);
  });
  // ranks -> windows
  const sorted = frags.filter(f => f.d.l !== 'x').sort((a, b) => a.rank - b.rank);
  sorted.forEach((f, k) => { f.a = .08 + (k / Math.max(1, sorted.length - 1)) * .32; f.b = f.a + .13; f.k = k; });
  const noise = frags.filter(f => f.d.l === 'x');
  noise.forEach((f, k) => { f.a = .05 + (k / Math.max(1, noise.length - 1)) * .2; f.b = f.a + .12; });
  G.sortedCount = sorted.length;
  layoutWires();
  renderChaos(chaosP);
}

function layoutWires() {
  wires.innerHTML = ''; wirePaths = []; packets = [];
  const src = $('#nodeSrc'), out = $('#nodeOut');
  if (G.mob || !G.wide) { src.style.display = out.style.display = 'none'; return; }
  src.style.display = out.style.display = '';
  const W = G.W, sx = W - 32 - 168, sy = G.busTop - 40;
  Object.assign(src.style, { left: sx + 'px', top: sy + 'px' });
  const outY = G.rowsBottom + 26;
  Object.assign(out.style, { left: '32px', top: (outY - 30) + 'px' });
  const ns = 'http://www.w3.org/2000/svg', R = 14;
  wires.setAttribute('viewBox', `0 0 ${W} ${G.H}`);
  const busY = G.busTop, srcX = sx, outR = 32 + 168;
  const mk = (d) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); wires.appendChild(p); wirePaths.push(p); return p; };
  G.lane.forEach(L => {
    const cx = L.x + L.w / 2;
    mk(`M ${srcX} ${busY} H ${cx + R} Q ${cx} ${busY} ${cx} ${busY + R} V ${G.headY - 4}`);
  });
  G.lane.forEach(L => {
    const cx = L.x + L.w / 2, y0 = G.rowsBottom + 2, yb = G.rowsBottom + 26;
    mk(`M ${cx} ${y0} V ${yb - R} Q ${cx} ${yb} ${cx - R} ${yb} H ${outR}`);
  });
  wirePaths.forEach((p, i) => { for (let j = 0; j < 2; j++) { const c = document.createElementNS(ns, 'circle'); c.setAttribute('r', '3.2'); wires.appendChild(c); packets.push({ c, p, len: p.getTotalLength(), off: (j * .5 + i * .17) % 1 }); } });
}

/* dealing (cumulative emergence: no entrance animation, z = arrival) */
let dealt = 0, z = 0, unanswered = 0, nextAt = 0, frozen = null, dealOrder = [];
const cnt = $('#cnt'), cntL = $('#cntL');
function deal(n = 1) {
  if (dealOrder.length !== frags.length) shuffleDeal(); // the deck was rebuilt (resize across the mobile breakpoint)
  for (let i = 0; i < n && dealt < frags.length; i++) {
    const f = frags[dealOrder[dealt++]]; if (!f) continue; f.dealt = true; f.el.classList.add('on'); f.el.style.zIndex = ++z;
    unanswered += 2 + Math.floor(Math.random() * 6);
  }
}
function shuffleDeal() {
  dealOrder = frags.map((_, i) => i); const r = rng(31); for (let i = dealOrder.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [dealOrder[i], dealOrder[j]] = [dealOrder[j], dealOrder[i]]; }
}
function startDeal() {
  shuffleDeal();
  if (REDUCED) { deal(frags.length); unanswered = 147; say(cnt, '0147'); return; }
  deal(6);
  let idleAt = 0;
  const TICK = 150;
  const loop = (now) => {
    if (chaosP < .002) {
      if (dealt < frags.length) { if (now >= nextAt) { deal(1); const sk = Math.random() < .34 ? (Math.random() < .3 ? 3 : 2) : 1; nextAt = now + TICK * sk; } }
      else if (now >= idleAt) { unanswered += 1 + Math.floor(Math.random() * 2); idleAt = now + 700 + Math.random() * 900; }
      say(cnt, String(unanswered).padStart(4, '0'));
    }
    if (!dead) dealRaf = requestAnimationFrame(loop);
  };
  dealRaf = requestAnimationFrame(loop);
}

/* the scroll-scrubbed sort: one linear timeline, an easing per element */
let chaosP = 0;
const hero = $('#hero'), scrim = $('#scrim'), cue = $('#cue'), cap1 = $('#cap1'), cap2 = $('#cap2'), finale = $('#finale'), nodeSrc = $('#nodeSrc'), nodeOut = $('#nodeOut');
function renderChaos(p) {
  if (!frags.length || G.W === undefined) return;
  if (p > .002 && dealt < frags.length) deal(frags.length);
  if (p > .002 && frozen === null) frozen = unanswered;
  if (p <= .002) frozen = null;
  // hero out
  const ho = ss(0, .09, p);
  hero.style.opacity = 1 - ho; hero.style.transform = `translateY(calc(-52% - ${ho * 70}px))`;
  scrim.style.opacity = 1 - ss(.02, .12, p);
  cue.style.opacity = 1 - ss(0, .04, p);
  // fragments
  let landed = 0; const landedLane = [0, 0, 0];
  frags.forEach(f => {
    const t = ease(clamp((p - f.a) / (f.b - f.a)));
    if (f.d.l === 'x') {
      const fall = t;
      f.el.style.transform = `translate(${0}px, ${fall * G.H * .28}px) rotate(${f.rot + fall * 25}deg) scale(${f.sc * (1 - fall * .35)})`;
      f.el.style.opacity = 1 - fall; f.el.style.filter = fall > .01 && !G.mob ? `blur(${fall * 6}px)` : ''; // a blur per card per frame is too much for a phone
      return;
    }
    const lift = Math.sin(t * Math.PI) * (G.mob ? 30 : 60);
    f.el.style.transform = `translate(${f.dx * (1 - t)}px, ${f.dy * (1 - t) - lift}px) rotate(${f.rot * (1 - t)}deg) scale(${lerp(f.sc, 1, t)})`;
    f.chaos.style.opacity = 1 - ss(.5, .82, t);
    f.rec.style.opacity = ss(.55, .92, t);
    if (t > .9) { landed++; landedLane[LANES.findIndex(L => L.k === f.d.l)]++; }
    // live: statuses confirm in sequence
    const ok = p > .70 + (f.k / G.sortedCount) * .14;
    f.rs.classList.toggle('ok', ok);
    f.el.style.zIndex = t > 0 ? 100 + f.k : '';
  });
  laneEls.forEach((e, i) => { e.style.opacity = ss(.07, .15, p) * (1 - ss(.85, .9, p) * .97); say(e.lastElementChild, landedLane[i]); });
  // counter answers itself
  if (frozen !== null) {
    const left = Math.round(frozen * (1 - landed / G.sortedCount));
    say(cnt, String(left).padStart(4, '0'));
    cnt.classList.toggle('zero', left === 0);
    say(cntL, left === 0 ? 'كل الرسايل اترد عليها ✓' : 'رسالة مستنية رد');
  } else { cnt.classList.remove('zero'); say(cntL, 'رسالة مستنية رد'); }
  $('#counter').style.opacity = 1 - ss(.55, .6, p);
  // captions
  cap1.style.opacity = ss(.1, .16, p) * (1 - ss(.46, .52, p));
  cap2.style.opacity = ss(.54, .6, p) * (1 - ss(.84, .88, p));
  // wires + nodes
  const wp = ss(.52, .68, p);
  wirePaths.forEach((w, i) => { const local = clamp(wp * 1.6 - (i % 3) * .2 - (i >= 3 ? .35 : 0)); w.style.strokeDashoffset = 1 - local; });
  nodeSrc.style.opacity = ss(.5, .56, p) * (1 - ss(.85, .9, p) * .97);
  nodeOut.style.opacity = ss(.62, .68, p) * (1 - ss(.85, .9, p) * .97);
  G.packets = p > .66 && p < .95 && !REDUCED;
  // finale
  const fo = ss(.895, .955, p); // starts once the lanes are gone: one after the other, never on top of each other
  pile.style.opacity = 1 - fo * .96; wires.style.opacity = 1 - fo * .96;
  stage.style.transform = '';
  finale.style.opacity = fo; finale.firstElementChild.style.transform = `translateY(${(1 - fo) * 40}px)`;
  finale.firstElementChild.style.opacity = 1; $('.chapter').style.opacity = ''; // renderWork fades these on the way out
}
function tickPackets(now) {
  if (G.packets && packets.length) {
    packets.forEach(k => { const u = ((now * .00018) + k.off) % 1; const pt = k.p.getPointAtLength(u * k.len); k.c.setAttribute('cx', pt.x); k.c.setAttribute('cy', pt.y); k.c.style.opacity = Math.sin(u * Math.PI); });
  } else packets.forEach(k => k.c.style.opacity = 0);
}

/* =========================================================
   ACT 2 — the work: real code graphs, anonymous by design
   ========================================================= */
const WORK = workItems(data.work);
let field = null, shapes = [], workS = 0, workActive = false, mobN = false, panelEls = [], tickEls = [];
const panelsEl = $('#panels'), ticksEl = $('#ticks'), readN = $('#readN'), readL = $('#readL');
const cmEl = $('#codemap'), cmN = ['#cmP', '#cmF', '#cmR'].map($); let cmTw = null;
/** The code map's three counts climb when a project lands, so the drawing reads as real code. */
function countCode(c) {
  const to = [c.parts, c.files, c.flows], o = { t: REDUCED ? 1 : 0 };
  const paint = () => cmN.forEach((el, k) => { el.textContent = fmt(to[k] * o.t); });
  if (cmTw) cmTw.kill();
  cmTw = REDUCED ? null : gsap.to(o, { t: 1, duration: 1.2, ease: 'power2.out', onUpdate: paint });
  paint();
}
const U = WORK.length - 1 + .5; // scroll units

function buildPanels() {
  if (!panelsEl.children.length) panelsEl.innerHTML = panelsHTML(WORK); // the server already sent them
  panelEls = [...panelsEl.querySelectorAll('.panel')];
  ticksEl.innerHTML = WORK.slice(1, -1).map((w, i) => `<li><button data-j="${i + 1}" aria-label="${w.title}"><i></i>${String(i + 1).padStart(2, '0')}</button></li>`).join('');
  ticksEl.querySelectorAll('button').forEach(b => on(b, 'click', () => { const j = +b.dataset.j; const st = workST; if (!st) return; const y = st.start + ((j + .25) / U) * (st.end - st.start); lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo(0, y); }));
  tickEls = [...ticksEl.children];
}

function shapeParams(j) {
  const mob = G.mob;
  if (j === 0) return { offX: mob ? 0 : -.28, offY: mob ? .36 : 0, scale: mob ? .56 : .74, px: mob ? 1.4 : 2.2 };
  if (j === WORK.length - 1) return { offX: 0, offY: mob ? .3 : .14, scale: mob ? .55 : .82, px: mob ? 1.3 : 1.7 };
  const big = !!WORK[j] && WORK[j].key === 'legal-tech';
  return { offX: mob ? 0 : -.3, offY: mob ? .4 : 0, scale: (mob ? .5 : .84) * (big ? 1.1 : 1), px: (mob ? .62 : 1) * (big ? 2.2 : 2.3) };
}

/** The dots, shape by shape: each project's drawing is laid out on its own, so none of them holds up the page. */
function fieldPieces() {
  const shape = (add) => () => { if (field) shapes.push(add()); };
  return [
    () => {
      const cv = $('#field');
      mobN = innerWidth < 760;
      field = createField(cv, { maxPoints: mobN ? 7000 : 16000, px: 1.6 });
      if (!field) cv.style.display = 'none';
    },
    shape(() => field.addDust(mobN ? 900 : 2400)),
    ...WORK.slice(1, -1).map((w) => shape(() => field.addProject(PROJECTS.findIndex((p) => p.key === w.key)))),
    shape(() => field.addWord('حلول', `900 380px ${FD}`)),
  ];
}
let lastSeg = -1, lastPanelState = '';
function renderWork(now) {
  const s = clamp(workS, 0, U);
  const j = Math.min(Math.floor(s), WORK.length - 2), f = s - j;
  let mix = ss(.5, 1, f);
  if (REDUCED) mix = f < .75 ? 0 : 1;
  if (s >= WORK.length - 1) mix = 1;
  if (field && shapes.length > j + 1) drawField(now, s, j, mix);
  // panels. On a phone the words sit under the drawing, so one project can take over from the next sooner;
  // with the wide screen's timing, half of the scroll between two projects had nothing to read
  const [in0, in1, out0, out1] = G.mob ? [.3, .16, .58, .7] : [.2, .03, .5, .62];
  panelEls.forEach((el, k) => {
    const o = (k === 0 ? 1 : ss(k - in0, k - in1, s)) * (k === WORK.length - 1 ? 1 : 1 - ss(k + out0, k + out1, s));
    el.style.opacity = o;
    el.style.visibility = o < .01 ? 'hidden' : 'visible';
    const lift = (1 - o) * 18;
    if (!el.classList.contains('outro')) el.style.translate = `0 ${(k > 0 && s < k ? lift : -lift * .5).toFixed(1)}px`;
  });
  renderWorkUI(s, j, mix);
}
function drawField(now, s, j, mix) {
  field.setPair(j, j + 1);
  const A = shapeParams(j), B = shapeParams(j + 1), st = field.state;
  st.mix = mix; st.offX = lerp(A.offX, B.offX, mix); st.offY = lerp(A.offY, B.offY, mix); st.scale = lerp(A.scale, B.scale, mix); st.px = lerp(A.px, B.px, mix);
  const drift = REDUCED ? 0 : now * .00011;
  let ry = .5 + s * .55 + drift, rx = -.42 + Math.sin(s * .9) * .1;
  const wk = ss(WORK.length - 1.5, WORK.length - 1, s);
  const tgt = Math.round(ry / (Math.PI * 2)) * Math.PI * 2;
  st.rotY = lerp(ry, tgt, wk); st.rotX = lerp(rx, 0, wk);
  field.draw(now);
}
/** Everything around the drawing: the project's number, its code map, the cue and the ticks. */
function renderWorkUI(s, j, mix) {
  panelsEl.style.setProperty('--bg', 1 - ss(WORK.length - 1.45, WORK.length - 1.1, s));
  // readout: the project's headline fact (swaps while the dots are mid-morph)
  const cur = mix > .5 ? j + 1 : j, fw = WORK[cur], fa = fw && fw.fact;
  if (fa && readN.dataset.k !== fw.key) { readN.textContent = fa[0]; readL.textContent = fa[1]; readN.dataset.k = fw.key; }
  const swap = REDUCED ? 1 : ss(0, .35, Math.abs(mix - .5) * 2);
  $('.readout').style.opacity = (fa ? 1 : 0) * swap * ss(.15, .4, s) * (1 - ss(WORK.length - 1.45, WORK.length - 1.2, s));
  const cc = fw && fw.code;
  if (cc && cmEl.dataset.k !== fw.key) { cmEl.dataset.k = fw.key; countCode(cc); }
  cmEl.style.opacity = (cc ? 1 : 0) * swap * ss(.15, .4, s) * (1 - ss(WORK.length - 1.45, WORK.length - 1.2, s));
  // cue: visible while the section slides in, gone once the intro settles
  const yy = lenis ? lenis.scroll : scrollY, enter = workST ? clamp((yy - (workST.start - innerHeight)) / innerHeight) : 1;
  $('#workCue').style.opacity = ss(.12, .45, enter) * (1 - ss(.03, .14, s));
  // the finale line fades before it reaches the header, and the chapter tag steps aside while the first panel slides in
  $('#finale').firstElementChild.style.opacity = (1 - ss(.03, .24, enter)).toFixed(3);
  $('.chapter').style.opacity = (1 - ss(.04, .16, enter) * (1 - ss(.9, 1, enter))).toFixed(3);
  // ticks
  const active = Math.round(s - .25);
  tickEls.forEach((li, i) => li.classList.toggle('on', i + 1 === active));
  ticksEl.style.opacity = ss(.3, .6, s) * (1 - ss(WORK.length - 1.6, WORK.length - 1.2, s));
}

/* =========================================================
   ACT 3 — «العدّة»: the tools as a board that powers on. The board module (and its icons)
   loads after the page is up; the pin is set from the start so every act below measures right.
   ========================================================= */
let board = null, createBoard = null, stackST = null, stackP = 0;
// the tall board (one column of layers) for phones and for any screen taller than it is wide, like a tablet held upright
const boardMobile = () => innerWidth <= 760 || innerWidth / innerHeight < .85;
function makeBoard() {
  if (board) board.destroy();
  board = createBoard($('#act-stack'), { mobile: boardMobile() });
  if (REDUCED) board.still(STACK_T.STILL); else board.render(stackP);
}
function loadBoard() {
  import('./stack-board').then((m) => { if (dead) return; createBoard = m.createBoard; makeBoard(); }).catch(() => {});
}

/* =========================================================
   ACT 4 — lab: posts slide by; each one runs a small experiment as it passes.
   Scenes are keyed by category, so a new post from the dashboard gets one too.
   ========================================================= */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LAB = data.lab.map((a) => ({ ...a, title: esc(a.title), label: esc(a.label), href: esc(a.href) }));
const LAB_SITE = data.labSite || null;
const SCENES = {
  bots: {
    html: () => `<div class="sc sc-bots"><div class="msg">عايز <mark>٢</mark> <mark>كشري</mark> <mark>وسط</mark> وواحد <mark>كبير</mark> على <mark>المعادي</mark><small>٩:١٣ م</small></div><i class="ar"></i><div class="tk"><div class="hd">#1041 · أوردر جديد</div><div class="r"><span>الصنف</span><b>كشري × ٣</b></div><div class="r"><span>التوصيل</span><b>المعادي</b></div><div class="r ok"><span>الحالة</span><b>في المطبخ ✓</b></div></div></div>`,
    run(el, p) {
      el.querySelectorAll('mark').forEach((m, k) => m.classList.toggle('on', p > .08 + k * .07));
      el.querySelector('.ar').style.transform = `scaleY(${ss(.42, .52, p)})`;
      el.querySelector('.tk').style.opacity = ss(.48, .56, p);
      el.querySelectorAll('.r').forEach((r, k) => { const o = ss(.55 + k * .1, .65 + k * .1, p); r.style.opacity = o; r.style.transform = `translateY(${(1 - o) * 5}px)`; });
    }
  },
  systems: {
    html: () => { const v = ['1,250', '980', '#REF!', '2,410', '—', '640', '#N/A', '1,120', '75', '3,300', '410', '2,015', '88', '#REF!', '930', '—', '1,760', '505', '1,090', '260'];
      return `<div class="sc sc-sys"><div class="grid">${v.map(x => `<i${x[0] === '#' ? ' class="bad"' : ''}>${x}</i>`).join('')}</div><span class="tag">حسابات_نهائي_٢_الأخير.xlsx</span><div class="dash"><div class="bars">${[.35, .5, .42, .66, .58, .8, .92].map(h => `<i data-h="${h}"></i>`).join('')}</div><div class="kpi"><b>▲ 18%</b><span>الأسبوع ده</span></div></div></div>`; },
    run(el, p) {
      el.querySelectorAll('.grid i').forEach((c, k) => { const d = (k % 5) * .025 + Math.floor(k / 5) * .02, o = 1 - ss(.26 + d, .4 + d, p); c.style.opacity = o; c.style.transform = `translateY(${(1 - o) * 14}px) rotate(${(1 - o) * ((k % 3) - 1) * 8}deg)`; });
      el.querySelector('.tag').style.opacity = 1 - ss(.25, .38, p);
      el.querySelector('.dash').style.opacity = ss(.42, .55, p);
      el.querySelectorAll('.bars i').forEach((b, k) => { b.style.transform = `scaleY(${(ss(.5 + k * .035, .72 + k * .03, p) * b.dataset.h).toFixed(3)})`; });
      el.querySelector('.kpi').style.opacity = ss(.8, .92, p);
    }
  },
  web: {
    html: () => `<div class="sc sc-web"><svg aria-hidden="true"></svg><div class="dev d1"><span>الموقع</span><b>12</b></div><div class="dev d2"><span>التطبيق</span><b>12</b></div><div class="dev d3"><span>الكاشير</span><b>12</b></div><div class="db"><i></i>قاعدة بيانات واحدة</div><i class="pk"></i><i class="pk"></i><i class="pk"></i><span class="lbl">المخزون · كشري كبير</span></div>`,
    run(el, p) {
      const { W, D, A, B, K } = sizeOf(el, () => {
        const c = (q) => { const e = el.querySelector(q); return [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2]; };
        return { W: el.clientWidth, D: c('.db'), A: c('.d1'), B: c('.d2'), K: c('.d3') };
      });
      if (!W) return;
      const svg = el.querySelector('svg'); if (svg.dataset.w != W) { svg.dataset.w = W; svg.innerHTML = [A, B, K].map(([x, y]) => `<line x1="${D[0]}" y1="${D[1]}" x2="${x}" y2="${y}"/>`).join(''); }
      const sold = p > .22, synced = p > .66, pk = el.querySelectorAll('.pk');
      el.querySelector('.d3 b').textContent = sold ? 11 : 12;
      el.querySelector('.d1 b').textContent = synced ? 11 : 12; el.querySelector('.d2 b').textContent = synced ? 11 : 12;
      el.querySelector('.d3').classList.toggle('hit', p > .16 && p < .4);
      el.querySelector('.db').classList.toggle('hit', p > .4 && p < .62);
      el.querySelector('.d1').classList.toggle('hit', p > .64 && p < .86); el.querySelector('.d2').classList.toggle('hit', p > .64 && p < .86);
      const go = (dot, from, to, t) => { dot.style.opacity = t > 0 && t < 1 ? 1 : 0; dot.style.transform = `translate(${lerp(from[0], to[0], t)}px,${lerp(from[1], to[1], t)}px)`; };
      const t1 = clamp((p - .26) / .16), t2 = clamp((p - .48) / .18);
      go(pk[0], K, D, t1); go(pk[1], D, A, t2); go(pk[2], D, B, t2);
    }
  },
  ai: {
    html: () => `<div class="sc sc-ai"><div class="q">ينفع أرجّع منتج اتفتح؟</div><div class="docs"><i>سياسة ٣.١</i><i>سياسة ٣.٢</i><i>شروط الشحن</i><i>الضمان</i><i>أسئلة شائعة</i></div><div class="ans"><span class="lbl">الإجابة</span><span class="typ"></span><i class="cite">سياسة ٣.٢</i></div></div>`,
    run(el, p) {
      const hit = [1, 2]; el.querySelectorAll('.docs i').forEach((d, k) => { const scan = p > .14 + k * .05 && p < .3 + k * .05; d.classList.toggle('on', scan || (hit.includes(k) && p > .42)); });
      const words = 'أيوه، خلال ١٤ يوم لو المنتج سليم وفي علبته، ومصاريف الشحن على العميل.'.split(' ');
      const n = Math.round(ss(.5, .86, p) * words.length), typ = el.querySelector('.typ');
      if (typ.dataset.n != n) { typ.dataset.n = n; typ.textContent = words.slice(0, n).join(' '); }
      el.querySelector('.cite').classList.toggle('on', p > .88);
    }
  },
  site: {
    html: (m) => `<div class="sc sc-site"><canvas></canvas><div class="nums"><div><b data-n="${m.parts}">0</b><span>جزء في الكود</span></div><div><b data-n="${m.links}">0</b><span>علاقة بينهم</span></div><div><b data-n="${m.flows}">0</b><span>مسار تشغيل</span></div></div></div>`,
    run(el, p) {
      const cv = el.querySelector('canvas'), { W, H } = sizeOf(el, () => ({ W: cv.clientWidth, H: cv.clientHeight })); if (!W) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const g = cv.getContext('2d');
      if (p <= 0) { g.clearRect(0, 0, cv.width, cv.height); return; } // nothing drawn yet, so no need to lay the graph out
      const S = siteGraph(), x0 = 18, y0 = 14, w = W - 36, h = H - 24;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const at = (n) => [x0 + n.x * w, y0 + n.y * h];
      // links draw in after their parts show up
      g.lineWidth = .8;
      S.edges.forEach(([a, b, wt], k) => {
        const t = ss(.3 + .42 * k / S.edges.length, .38 + .42 * k / S.edges.length, p); if (!t) return;
        const [ax, ay] = at(S.nodes[a]), [bx, by] = at(S.nodes[b]);
        g.strokeStyle = `rgba(208,242,73,${(.16 + Math.min(wt, 6) * .05).toFixed(3)})`;
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + (bx - ax) * t, ay + (by - ay) * t); g.stroke();
      });
      S.nodes.forEach((n, k) => {
        const o = ss(.04 + .36 * k / S.nodes.length, .1 + .36 * k / S.nodes.length, p); if (!o) return;
        const [x, y] = at(n);
        n.sat.forEach(([dx, dy]) => { g.fillStyle = `rgba(213,244,91,${(.45 * o).toFixed(3)})`; g.fillRect(x + dx * o, y + dy * o, 1.3, 1.3); });
        const r = 1.4 + Math.sqrt(n.size) * .55;
        g.fillStyle = `rgba(200,240,49,${(.22 * o).toFixed(3)})`; g.beginPath(); g.arc(x, y, r * 3, 0, 7); g.fill();
        g.fillStyle = n.size > 12 ? `rgba(245,252,217,${o})` : `rgba(216,244,101,${o})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      });
      const c = ss(.12, .86, p);
      el.querySelectorAll('.nums b').forEach((b) => { const v = fmt(+b.dataset.n * c); if (b.textContent !== v) b.textContent = v; });
    }
  }
};
let siteG = null;
function siteGraph() {
  if (siteG) return siteG;
  const P = PROJECTS.find((x) => x.key === 'this-site'), r = rng(4242), idx = {};
  const nodes = P.sizes.map((size) => ({ size, x: r(), y: r(), vx: 0, vy: 0, sat: Array.from({ length: Math.min(9, size) }, () => { const a = r() * 6.283, d = 4 + r() * (5 + Math.sqrt(size) * 2.2); return [Math.cos(a) * d, Math.sin(a) * d * .8]; }) }));
  P.ids.forEach((id, i) => { idx[id] = i; });
  const m = new Map(), E = P.E || [[], [], []];
  for (let i = 0; i < Math.min(E[0].length, E[1].length); i++) { const a = idx[E[0][i]], b = idx[E[1][i]]; if (a === undefined || b === undefined || a === b || a >= nodes.length || b >= nodes.length) continue; const k = a < b ? a + '_' + b : b + '_' + a; m.set(k, (m.get(k) || 0) + (+E[2][i] || 1)); }
  const edges = [...m.entries()].map(([k, w]) => { const [a, b] = k.split('_').map(Number); return [a, b, w]; }).sort((p, q) => q[2] - p[2]).slice(0, 90);
  for (let it = 0; it < 260; it++) {
    const cool = 1 - it / 260;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y; const d2 = dx * dx + dy * dy + .0004, f = .0007 / d2; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    for (const [i, j, w] of edges) { const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, f = .012 * Math.min(w, 5); a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    for (const n of nodes) { n.vx += (.5 - n.x) * .006; n.vy += (.5 - n.y) * .006; n.x += n.vx * cool; n.y += n.vy * cool; n.vx *= .6; n.vy *= .6; }
  }
  // fit the middle 90% to the card, so one stray cluster can't squash the rest into a line
  const q = (a, t) => a.slice().sort((u, v) => u - v)[Math.floor(t * (a.length - 1))];
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y), mx = q(xs, .05), Mx = q(xs, .95), my = q(ys, .05), My = q(ys, .95);
  nodes.forEach((n) => { n.x = clamp(.06 + .88 * (n.x - mx) / (Mx - mx || 1), 0, 1); n.y = clamp(.06 + .88 * (n.y - my) / (My - my || 1), 0, 1); });
  return (siteG = { nodes, edges });
}
let labCards = [], labST = null;
/** What a lab scene measures, read once and kept until the page is laid out again (freshSizes): reading it
 * on every frame, between the writes, made the browser lay the cards out several times per frame. */
let sizes = new WeakMap();
const sizeOf = (el, read) => { let s = sizes.get(el); if (!s) sizes.set(el, s = read()); return s; };
const freshSizes = () => { sizes = new WeakMap(); labCards.forEach((c) => { c.p = null; }); };
function buildLab() {
  const items = LAB.map(a => ({ ...a, kind: SCENES[a.cat] ? a.cat : 'ai' })).concat(LAB_SITE ? [{ ...LAB_SITE, kind: 'site' }] : []);
  const tr = $('#labTrack');
  tr.innerHTML = items.map(a => a.kind === 'site'
    ? `<div class="lab-card wide"><div class="vis">${SCENES.site.html(a)}</div><div class="meta"><span class="cat">من جوه الكود</span><span class="fmt">الموقع ده نفسه</span></div><h4>الموقع اللي إنت فيه، من جوه.</h4><p class="sub">دي خريطة كود الموقع ده: كل نقطة مجموعة أجزاء بتشتغل سوا، وكل خط علاقة بينهم.</p></div>`
    : `<a class="lab-card" href="${a.href}"><div class="vis">${SCENES[a.kind].html(a)}</div><div class="meta"><span class="cat">${a.label}</span><span class="fmt">${a.fmt} · ${a.mins} دقايق</span></div><h4>${a.title}</h4><span class="rd">اقرا <span aria-hidden="true">←</span></span></a>`).join('');
  labCards = [...tr.children].map((el, i) => ({ el, item: items[i], sc: el.querySelector('.sc') }));
  $('#labT').textContent = String(labCards.length).padStart(2, '0');
}
function renderLab(P) {
  const n = labCards.length; if (!n) return;
  if (REDUCED) { labCards.forEach(c => SCENES[c.item.kind].run(c.sc, 1, c.item)); return; }
  const f = -.5 + clamp(P) * n, vp = $('#labVp'), tr = $('#labTrack'); // f = which card is in front
  const { max } = sizeOf(tr, () => ({ max: Math.max(0, tr.offsetWidth - vp.clientWidth * .95) })); // RTL: the track overflows to the left; slide it right
  tr.style.transform = `translateX(${(clamp(f / Math.max(1, n - 1)) * max).toFixed(1)}px)`;
  labCards.forEach((c, i) => {
    const d = Math.min(1, Math.abs(clamp(f, 0, n - 1) - i)); // the first and last cards sit in focus at the ends
    const p = clamp(f - i + .8);
    if (c.p !== p) { c.p = p; SCENES[c.item.kind].run(c.sc, p, c.item); }
    c.el.classList.toggle('cur', d < .5);
    c.el.style.setProperty('--fs', (1 - .07 * d).toFixed(3)); c.el.style.setProperty('--fo', (1 - .42 * d).toFixed(3));
  });
  say($('#labI'), String(clamp(Math.floor(f + .5), 0, n - 1) + 1).padStart(2, '0'));
  $('#labBar').style.setProperty('--lp', clamp(P).toFixed(3));
}

/* =========================================================
   wiring: Lenis + ScrollTrigger on one clock
   ========================================================= */
let lenis = null, workST = null;
if (!REDUCED) {
  lenis = new Lenis({ lerp: .11, smoothWheel: true });
  window.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  const lenisTick = (t) => lenis.raf(t * 1000);
  gsap.ticker.add(lenisTick); cleanups.push(() => gsap.ticker.remove(lenisTick));
  gsap.ticker.lagSmoothing(0);
}
document.querySelectorAll('[data-go]').forEach(a => on(a, 'click', (e) => { const t = $(a.dataset.go); if (!t) return; e.preventDefault(); goTo(t, { lenis, duration: 1.6 }); }));
cleanups.push(initMenu({ on, lenis }));

const CH = [['01', 'الفوضى'], ['02', 'الشغل'], ['03', 'العدّة'], ['04', 'الشروحات'], ['05', 'ابدأ']];
// the header marks the act on screen; the first act has no link of its own
const SEC = [null, 'act-work', 'act-stack', 'act-lab', 'act-start'];
let chap = -1;
function setChapter(i) {
  if (i === chap) return; chap = i;
  $('#chN').textContent = CH[i][0]; $('#chT').textContent = CH[i][1];
  document.querySelectorAll('[data-sec]').forEach(a => a.classList.toggle('on', a.dataset.sec === SEC[i]));
}
// the act is read from where the page is, not from which trigger fired last, so a fast jump names the right one
const acts = [];
function syncChapter() {
  const y = lenis ? lenis.scroll : scrollY; let i = 0;
  acts.forEach((st, k) => { if (st && y >= st.start - 1) i = k; });
  setChapter(i);
  // the tag names the journey's acts, so it shows only once the journey is on screen
  $('.chapter').classList.toggle('on', !!acts[0] && y >= acts[0].start - 1);
}

function boot() {
  // first everything that changes the page, then everything that measures it: taken in turns, a phone
  // lays the whole page out again for every act
  buildDeck(); buildPanels(); buildLab();
  // every act that plays on scroll is held on screen by the browser; the triggers below only read how far it got
  const hold = (sel, extra) => { const h = stick($(sel), extra); cleanups.push(h.release); return { trigger: h.track, start: 'top top', end: h.end }; };
  const chaosAt = hold('#act-chaos', '290svh'), workAt = hold('#act-work', `${50 * U}svh`);
  const stackAt = REDUCED ? null : hold('#act-stack', `${STACK_T.END} * max(170px, 22svh)`);
  const labAt = REDUCED ? null : hold('#act-lab', `${58 * labCards.length}svh`);
  if (REDUCED) { $('#act-stack').classList.add('static'); $('#act-lab').classList.add('static'); }
  layoutDeck(); startDeal();
  acts[0] = ScrollTrigger.create({ ...chaosAt,
    onUpdate: (self) => { chaosP = REDUCED ? (self.progress < .35 ? 0 : self.progress < .8 ? .8 : 1) : self.progress; renderChaos(chaosP); },
    onToggle: syncChapter });
  workST = ScrollTrigger.create({ ...workAt,
    onUpdate: (self) => { workS = self.progress * U; },
    onToggle: syncChapter });
  if (REDUCED) acts[2] = ScrollTrigger.create({ trigger: '#act-stack', start: 'top 60%', end: 'bottom 40%', onToggle: syncChapter });
  else stackST = ScrollTrigger.create({ ...stackAt,
    onUpdate: (self) => { stackP = self.progress; if (board) board.render(stackP); }, onToggle: syncChapter,
    onRefresh: (self) => { stackP = self.progress; if (board) { board.resize(); board.render(stackP); } } });
  if (REDUCED) acts[3] = ScrollTrigger.create({ trigger: '#act-lab', start: 'top 60%', end: 'bottom 40%', onToggle: syncChapter });
  else labST = ScrollTrigger.create({ ...labAt,
    onUpdate: (self) => renderLab(self.progress), onToggle: syncChapter, onRefresh: (self) => { freshSizes(); renderLab(self.progress); } });
  if (!REDUCED) {
    const rise = [...document.querySelectorAll('.lab-head > *')];
    ScrollTrigger.create({ trigger: labST.trigger, start: 'top bottom', end: 'top top', onUpdate: (self) => {
      const q = self.progress;
      rise.forEach((el, k) => { const o = ss(.25 + k * .08, .75 + k * .08, q); el.style.opacity = o.toFixed(3); el.style.transform = `translateY(${((1 - o) * 34).toFixed(1)}px)`; });
      labCards.forEach((c, k) => { const o = ss(.3 + k * .07, .85 + k * .05, q); c.el.style.setProperty('--in', ((1 - o) * 80).toFixed(1) + 'px'); });
    } });
  }
  acts[4] = ScrollTrigger.create({ trigger: '#act-start', start: 'top 60%', onToggle: syncChapter });
  acts[1] = workST; if (stackST) acts[2] = stackST; if (labST) acts[3] = labST;
  // the header is solid over the page's first section and from the board on; over the first two acts it clears, so the scenes fill the screen
  ScrollTrigger.create({ trigger: chaosAt.trigger, start: 'top top', endTrigger: stackST ? stackST.trigger : '#act-stack', end: 'top ' + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 72) + 'px', onToggle: (self) => $('.hdr').classList.toggle('solid', !self.isActive) });
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => { $('#prog').style.transform = `scaleX(${self.progress})`; syncChapter(); } });
  // single clock for canvas + packets
  const clockTick = () => { const now = performance.now(); tickPackets(now); const y = lenis ? lenis.scroll : scrollY; workActive = y > workST.start - innerHeight && y < workST.end + innerHeight; if (workActive) renderWork(now); };
  gsap.ticker.add(clockTick); cleanups.push(() => gsap.ticker.remove(clockTick));
  cleanups.push(onPageResize(() => { clearTimeout(rT); rT = setTimeout(() => { const wasMob = G.mob; if (isMobile() !== wasMob) { buildDeck(); shuffleDeal(); dealt = 0; z = 0; deal(frags.length); } layoutDeck(); if (board && board.mobile !== boardMobile()) makeBoard(); else if (board) board.resize(); ScrollTrigger.refresh(); }, 150); }));
  ScrollTrigger.refresh();
  renderChaos(0); workActive = true; renderWork(performance.now()); workActive = false; renderLab(0);
  const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  // the acts have their full length now, so the target's place is final; the browser's own jump came before that.
  // Lenis still has the page height from before; without resize() it stops short of anything below the first act.
  if (target) { const y = topOf(target); if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y); ScrollTrigger.update(); }
  syncChapter();
  // the scenes below the opening one, in the order the visitor meets them
  whenIdle(...fieldPieces(), loadBoard, siteGraph, () => {
    // finale field: the project's own ArcLight
    const arcRoot = $('#act-start');
    arc = ArcLight(arcRoot, $('#arc'), { backgroundColor: '#14161A', color: '#C8F031', speed: .45, intensity: .95, reducedMotion: REDUCED, mirror: true });
    if (arc) arcRoot.querySelector('.arc-fallback').style.opacity = 0;
  });
  window.__journey = { ScrollTrigger, renderChaos, renderWork, renderLab, STACK_T, get stackST() { return stackST; }, get board() { return board; }, get labST() { return labST; }, get G() { return G; }, get chaosP() { return chaosP; }, get workS() { return workS; } };

}

Promise.all([document.fonts.load(`900 120px ${FD}`, 'حلول'), document.fonts.load(`400 20px ${FH}`, 'مين'), document.fonts.ready])
  .then(start, start);
function start() { if (!dead) ctx = gsap.context(boot); }

return function destroy() {
  dead = true;
  cancelAnimationFrame(dealRaf); clearTimeout(rT); if (idleId) unidle(idleId); later.length = 0;
  if (cmTw) cmTw.kill();
  if (board) board.destroy();
  cleanups.splice(0).reverse().forEach((f) => f());
  if (ctx) ctx.revert();
  if (lenis) lenis.destroy();
  if (field) field.destroy();
  if (arc) arc.destroy();
  if (window.lenis === lenis) delete window.lenis;
  delete window.__journey;
  document.querySelector('.journey')?.classList.remove('live');
};
}
