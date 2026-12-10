/* gcc-hiring: the page's signature scene. A CV is read, the seeker picks and pays once, then it goes out
 * to the HR inboxes it matches while the tracking page counts; the job board keeps adding inboxes. */
export function setup(W, ScrollTrigger) {
const { $, clamp, lerp, ss, ar } = W;

// the directory, drawn as one cluster per country (a picture of it, not its real sizes)
// at: [x, y, radius] as parts of the field; radius of its shorter side. Wide fields and tall ones get their own map.
const CL = [
  { name: 'الإمارات', n: 300, pick: 220, wide: [.6, .42, .27], tall: [.5, .37, .36] },
  { name: 'السعودية', n: 110, pick: 80, wide: [.17, .3, .17], tall: [.27, .77, .2] },
  { name: 'قطر', n: 66, pick: 0, wide: [.25, .8, .13], tall: [.78, .71, .13] },
  { name: 'الكويت', n: 48, pick: 0, wide: [.86, .86, .11], tall: [.6, .885, .1] }
];
const S0 = .43, S1 = .64, FLY = .03;
const N = CL.reduce((s, c) => s + c.pick, 0);
const JOBS = [
  { at: .85, c: 0, t: 'محاسب', city: 'دبي' },
  { at: .9, c: 1, t: 'مهندس مبيعات', city: 'الرياض' },
  { at: .945, c: 2, t: 'مشرف موارد بشرية', city: 'الدوحة' }
];
const ROWS = [{ n: 10, open: .55 }, { n: 70, open: 2 }, { n: 150, open: .7 }];
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const dots = [];
CL.forEach((c, ci) => { for (let i = 0; i < c.n; i++) dots.push({ c: ci, i, pick: i < c.pick, f: i / Math.max(1, c.pick) }); });
const sent = dots.filter(d => d.pick).sort((a, b) => a.f - b.f);
sent.forEach((d, k) => { d.t = S0 + (k / N) * (S1 - S0); d.o = rnd() < .3 ? d.t + .03 + rnd() * .1 : 2; });

const stage = $('#stage'), field = $('#ghField'), cv = $('#ghCanvas'), ctx = cv.getContext('2d');
const cvCard = $('#ghCv'), pickCard = $('#ghPick'), trackCard = $('#ghTrack');
const beam = $('#ghBeam'), doc = beam.parentElement, xs = [...$('#ghX').children], ring = $('#ghRing');
const chips = [...$('#ghChips').children], pks = [...$('#ghPk').children], ex = $('#ghEx'), pay = $('#ghPay');
const rows = [...$('#ghRows').children], csv = $('#ghCsv'), bar = $('#ghBar'), dir = $('#ghDir');
const RC = 2 * Math.PI * 19; ring.style.strokeDasharray = RC.toFixed(1);
const labels = CL.map(c => { const s = document.createElement('span'); s.className = 'gh-cl'; s.textContent = c.name; field.appendChild(s); return s; });
JOBS.forEach(j => {
  j.el = document.createElement('div'); j.el.className = 'gh-job';
  j.el.innerHTML = `<small>وظيفة جديدة</small><b>${j.t}</b><span>${j.city}</span>`; field.appendChild(j.el);
});

let FW = 0, FH = 0, DPR = 1, DOT = 2, O = { x: 0, y: 0 };
function layout() {
  DPR = Math.min(2, devicePixelRatio || 1);
  FW = field.clientWidth; FH = field.clientHeight;
  cv.width = Math.round(FW * DPR); cv.height = Math.round(FH * DPR);
  const m = Math.min(FW, FH);
  DOT = clamp(m / 170, 1.6, 2.7);
  const tall = FH > FW * 1.25;
  CL.forEach((c, ci) => {
    const [x, y, r] = tall ? c.tall : c.wide;
    c.cx = x * FW; c.cy = y * FH; c.R = r * m;
    labels[ci].style.transform = `translate(${c.cx.toFixed(0)}px,${(c.cy + c.R + 6).toFixed(0)}px) translateX(-50%)`;
  });
  dots.forEach(d => {
    const c = CL[d.c], rr = c.R * Math.sqrt((d.i + .5) / c.n), th = d.i * 2.39996 + d.c;
    d.x = c.cx + rr * Math.cos(th); d.y = c.cy + rr * Math.sin(th);
  });
  JOBS.forEach((j, k) => { const c = CL[j.c], th = -2.2 + k * 1.3; j.tx = c.cx + (c.R + 7) * Math.cos(th); j.ty = c.cy + (c.R + 7) * Math.sin(th); });
  // the CV leaves from the side the cards are on: the field's right edge, or its top on phones
  const row = stage.clientWidth > stage.clientHeight * .9;
  O = row ? { x: FW + 6, y: FH * .4 } : { x: FW / 2, y: -6 };
}

const EMBER = '255,90,31', BONE = '244,236,226', ASH = '163,151,135';
const dot = (x, y, r, rgb, a) => { ctx.fillStyle = `rgba(${rgb},${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
const card = (el, a, b, p) => {
  const o = ss(a, a + .025, p) * (b > 1 ? 1 : 1 - ss(b - .025, b, p));
  el.style.opacity = o.toFixed(3); el.style.visibility = o < .01 ? 'hidden' : 'visible';
  el.style.transform = `translateY(${((1 - o) * 14).toFixed(1)}px)`;
};
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };

function render(p) {
  if (field.clientWidth !== FW || field.clientHeight !== FH) layout(); // e.g. the still version, laid out after boot
  // side cards: the CV, then the choice and the payment, then the tracking page
  card(cvCard, -1, .21, p); card(pickCard, .2, .43, p); card(trackCard, .42, 2, p);
  const sc = ss(.03, .14, p);
  beam.style.opacity = (ss(.02, .04, p) * (1 - ss(.14, .16, p))).toFixed(3);
  beam.style.transform = `translateY(${(sc * (doc.clientHeight - 30)).toFixed(1)}px)`;
  xs.forEach((x, k) => { const o = ss(.05 + .025 * k, .07 + .025 * k, p); x.style.opacity = o.toFixed(3); x.style.transform = `translateY(${((1 - o) * 6).toFixed(1)}px)`; });
  const at = ss(.13, .19, p);
  ring.style.strokeDashoffset = (RC * (1 - .82 * at)).toFixed(1); set($('#ghAts'), ar(Math.round(82 * at)));
  chips[0].classList.toggle('on', p >= .245); chips[1].classList.toggle('on', p >= .275);
  pks.forEach((s, k) => s.classList.toggle('on', k === (p < .305 ? -1 : p < .325 ? 0 : 1)));
  ex.classList.toggle('on', p >= .35); pay.classList.toggle('done', p >= .385);

  // the field: the directory, the countries picked, the 300 inboxes, and each CV on its way
  const dirIn = .3 + .7 * ss(.19, .27, p), sel = [ss(.235, .255, p), ss(.265, .285, p), 0, 0], pickIn = ss(.31, .34, p);
  const focus = ss(.66, .7, p) * (1 - ss(.82, .86, p)), base = 1 - focus * .5;
  labels.forEach((l, k) => { l.style.opacity = (dirIn * (.55 + .45 * sel[k]) * base).toFixed(3); l.classList.toggle('on', sel[k] > .5); });
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, FW, FH);
  let nSent = 0, nOpen = 0;
  if (dirIn > 0) dots.forEach(d => {
    const s = sel[d.c];
    if (d.pick && p >= d.t) {
      nSent++;
      const flash = 1 - ss(d.t, d.t + .02, p), op = p >= d.o;
      if (op) nOpen++;
      dot(d.x, d.y, DOT * (1 + flash * 1.3), op ? BONE : EMBER, base);
      if (op) { ctx.strokeStyle = `rgba(${BONE},${.35 * base})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(d.x, d.y, DOT * 2.3, 0, 6.2832); ctx.stroke(); }
      return;
    }
    dot(d.x, d.y, DOT * .85, ASH, (.2 + .3 * s) * dirIn * base);
    if (d.pick && pickIn > 0) { ctx.strokeStyle = `rgba(${EMBER},${.75 * pickIn * base})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(d.x, d.y, DOT * 1.5, 0, 6.2832); ctx.stroke(); }
  });
  ctx.fillStyle = `rgb(${EMBER})`;
  sent.forEach(d => {
    if (p <= d.t - FLY || p >= d.t) return;
    const u = (p - (d.t - FLY)) / FLY, k = 1 - u;
    const cx = (O.x + d.x) / 2, cy = Math.min(O.y, d.y) - 50;
    const x = k * k * O.x + 2 * k * u * cx + u * u * d.x, y = k * k * O.y + 2 * k * u * cy + u * u * d.y;
    ctx.globalAlpha = Math.min(1, u * 4); ctx.fillRect(x - 3, y - 2, 6, 4); ctx.globalAlpha = 1;
  });
  // the job board: a new job, and its HR inbox joins the directory
  let fresh = 0;
  JOBS.forEach(j => {
    const o = ss(j.at, j.at + .012, p) * (1 - ss(j.at + .03, j.at + .04, p));
    j.el.style.opacity = o.toFixed(3);
    j.el.style.transform = `translate(${(FW / 2).toFixed(0)}px,${(44 - (1 - o) * 10).toFixed(1)}px) translateX(-50%)`;
    const u = ss(j.at + .018, j.at + .038, p); if (u <= 0) return;
    const sx = FW / 2, sy = 74, x = lerp(sx, j.tx, u), y = lerp(sy, j.ty, u) - Math.sin(Math.PI * u) * 30;
    if (u >= 1) fresh++;
    dot(x, y, DOT * (u < 1 ? 1.4 : 1.2 + .6 * (1 - ss(j.at + .038, j.at + .06, p))), BONE, 1);
    if (u >= 1) { ctx.strokeStyle = `rgba(${EMBER},.8)`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, DOT * 2.6, 0, 6.2832); ctx.stroke(); }
  });
  dir.style.opacity = ss(.19, .27, p).toFixed(3);
  const dt = 'الدليل: +٢٬٨٠٠ إيميل توظيف' + (fresh ? ` · ${ar('+' + fresh)} جديد` : '');
  if (dir.dataset.v !== dt) { dir.dataset.v = dt; dir.innerHTML = fresh ? dt.replace(/ · (.+)$/, ' · <em>$1</em>') : dt; }

  // the tracking page
  bar.style.transform = `scaleX(${(nSent / N).toFixed(3)})`;
  set($('#ghSent'), ar(nSent)); set($('#ghOpen'), ar(nOpen));
  rows.forEach((li, k) => {
    li.classList.toggle('on', nSent >= ROWS[k].n);
    const em = li.querySelector('em'), op = p >= ROWS[k].open;
    em.classList.toggle('op', op); set(em, op ? 'اتفتح' : 'اتبعت');
  });
  csv.style.opacity = ss(.72, .76, p).toFixed(3);
  trackCard.classList.toggle('lit', focus > .5);
  W.steps($('#steps'), p, [0, .2, .42, .66, .84]);
}

let lastP = 0;
function boot() {
  W.chrome(); W.heroField('gcc-hiring'); W.heroIn(); W.reveals();
  layout(); render(0);
  W.pinScene('#scene', 4, (p) => { lastP = p; render(p); });
  W.extras();
  W.on(window, 'resize', () => { layout(); render(lastP); });
  ScrollTrigger.refresh();
}
return boot;
}

export const FONT_TEXT = 'سي في واحد';
