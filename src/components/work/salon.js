/* salon-os: the page's signature scene. Ported from the approved prototype (work-salon.html). */
export function setup(W, ScrollTrigger) {
const { $, clamp, lerp, ss, ar } = W;
const STAFF = ['سارة', 'نورة', 'ريم'], TIMES = ['٤:٠٠', '٤:٣٠', '٥:٠٠', '٥:٣٠', '٦:٠٠'];
const PRE = [[0, 0, 'قص'], [2, 1, 'مانيكير'], [1, 3, 'بروتين'], [2, 3, 'سشوار']];
const SRC = { site: 'الموقع', wa: 'واتساب', ig: 'إنستجرام' };
// bookings: fly = [start, land] in scene progress; c = staff column, r = time row
const BK = [
  { src: 'site', svc: 'صبغة', c: 0, r: 2, fly: [.07, .13] },
  { src: 'wa', svc: 'قص', c: 1, r: 1, fly: [.15, .21] },
  { src: 'ig', svc: 'سشوار', c: 2, r: 4, fly: [.22, .28] },
  { src: 'wa', svc: 'صبغة', c: 0, r: 2, fly: [.33, .38], clash: [.38, .45], to: 3, move: [.47, .515] },
  { src: 'site', svc: 'مساج', c: 1, r: 0, fly: [.56, .61], pend: [.61, .68, 600, 452] },
  { src: 'site', svc: 'قص', c: 2, r: 2, fly: null, pend: [.56, .7, 130, 0], gone: [.7, .74] }
];
const WAVE = '<i class="wave">' + [5, 9, 13, 7, 11, 4, 9, 6].map(h => `<i style="height:${h}px"></i>`).join('') + '</i>';
const BUB = [
  { src: 'site', at: [.015, .1], html: 'حجز من الموقع<small>صبغة · سارة · ٥:٠٠ م</small>' },
  { src: 'wa', at: [.1, .18], html: WAVE + 'فويس نوت ٠:٠٧<small>"عايزة أقص بكرة الساعة ٤ ونص"</small>' },
  { src: 'ig', at: [.18, .26], html: 'فيه معاد سشوار بكرة الساعة ٦؟<small>رسالة على إنستجرام</small>' },
  { src: 'wa', at: [.29, .37], html: 'عايزة صبغة مع سارة الساعة ٥<small>رسالة على واتساب</small>' },
  { src: 'wa', at: [.385, .445], out: true, html: 'الساعة ٥ اتحجزت. المتاح مع سارة: ٤:٣٠ · ٥:٣٠ · ٦:٠٠<small>رد المساعد</small>' },
  { src: 'wa', at: [.445, .51], html: 'خلّيها ٥:٣٠<small>رسالة على واتساب</small>' },
  { src: 'site', at: [.52, .6], html: 'حجز من الموقع<small>مساج · نورة · ٤:٠٠ م · عربون</small>' },
  { src: 'wa', at: [.69, .78], out: true, html: 'اتأكد حجزك ✓ كود الحجز وصلك<small>مساج مع نورة · بكرة ٤:٠٠ م · العربون اتدفع</small>' }
];

const stage = $('#stage'), grid = $('#grid');
grid.innerHTML = '<span></span>' + STAFF.map(n => `<span class="h">${n}</span>`).join('') +
  TIMES.map((t, r) => `<span class="t">${t}</span>` + STAFF.map((_, c) => {
    const pre = PRE.find(([pc, pr]) => pc === c && pr === r);
    return pre ? `<span class="cell pre" data-c="${c}" data-r="${r}">${pre[2]}</span>` : `<span class="cell" data-c="${c}" data-r="${r}"><i>رجع متاح</i></span>`;
  }).join('')).join('');
const cell = (c, r) => grid.querySelector(`.cell[data-c="${c}"][data-r="${r}"]`);
BK.forEach(b => {
  b.el = document.createElement('div'); b.el.className = 'bk';
  b.el.innerHTML = `<b>${b.svc}</b><small><i class="dot ${b.src}"></i><span class="meta">${SRC[b.src]}</span></small>`;
  b.meta = b.el.querySelector('.meta'); stage.appendChild(b.el);
});
BUB.forEach(u => {
  u.el = document.createElement('div'); u.el.className = 'bub' + (u.out ? ' out' : '');
  u.el.innerHTML = `<i class="dot ${u.src}"></i>${u.html}`;
  stage.appendChild(u.el);
});
const srcEl = {}; stage.querySelectorAll('.src').forEach(e => { srcEl[e.dataset.src] = e; });

const box = (el) => { const a = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height }; };
const mmss = (sec) => ar(String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0'));
const ease = (t) => 1 - Math.pow(1 - t, 3);

function render(p) {
  const SW = stage.clientWidth;
  // incoming messages, one at a time, under their channel
  const hot = { site: 0, wa: 0, ig: 0 };
  BUB.forEach(u => {
    const o = ss(u.at[0], u.at[0] + .02, p) * (1 - ss(u.at[1] - .02, u.at[1], p));
    u.el.style.opacity = o.toFixed(3); if (o > .05) hot[u.src] = 1;
    if (o <= 0) return;
    const s = box(srcEl[u.src]), w = u.el.offsetWidth, x = clamp(s.x + s.w / 2 - w / 2, 0, SW - w);
    const ln = box($('#lane')), y = ln.y + (ln.h - u.el.offsetHeight) / 2 + (1 - o) * 6; // bubbles live in their own lane, never over the board
    u.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  });
  const all = ss(.78, .84, p);
  Object.keys(srcEl).forEach(k => srcEl[k].classList.toggle('hot', !!hot[k] || all > .5));
  // bookings flying into the schedule
  let count = PRE.length, paid = 0;
  BK.forEach(b => {
    const el = b.el, tgt = box(cell(b.c, b.r));
    let x = tgt.x, y = tgt.y, sc = 1, op = 1, cls = '';
    if (b.fly) {
      const t = ease(clamp((p - b.fly[0]) / (b.fly[1] - b.fly[0])));
      const s = box(srcEl[b.src]);
      x = lerp(s.x + s.w / 2 - tgt.w / 2, tgt.x, t); y = lerp(s.y, tgt.y, t) - Math.sin(Math.PI * t) * 26; sc = lerp(.55, 1, t);
      op = p < b.fly[0] ? 0 : ss(0, .25, t);
    }
    let meta = SRC[b.src];
    if (b.clash) {
      const k = clamp((p - b.clash[0]) / (b.clash[1] - b.clash[0]));
      if (p >= b.clash[0] && p < b.move[0]) { cls = 'clash'; meta = 'المعاد ده محجوز'; x += Math.sin(k * 40) * 5 * (1 - k); y += 8; }
      if (p >= b.move[0]) {
        const t2 = ease(clamp((p - b.move[0]) / (b.move[1] - b.move[0]))), to = box(cell(b.c, b.to));
        x = lerp(tgt.x, to.x, t2); y = lerp(tgt.y + 8, to.y, t2); meta = SRC[b.src] + ' · ٥:٣٠';
      }
    }
    if (b.pend) {
      const [a0, a1, s0, s1] = b.pend, k = clamp((p - a0) / (a1 - a0));
      if (b.gone ? p < b.gone[0] : p < a1) { cls = 'pend'; meta = `<span class="tm">${mmss(lerp(s0, s1, k))}</span> مستني العربون`; }
      else if (!b.gone) { cls = 'paid'; meta = '✓ العربون اتدفع'; paid++; }
      if (b.gone) { const g = ss(b.gone[0], b.gone[1], p); op *= 1 - g; sc *= 1 - g * .15; if (g > 0) meta = '<span class="tm">' + mmss(0) + '</span> العربون مادفعش'; cell(b.c, b.r).firstChild.style.opacity = ss(b.gone[0] + .02, b.gone[1] + .02, p).toFixed(3); }
    }
    if (b.fly && p >= b.fly[1] && !b.gone) count++;
    el.className = 'bk ' + cls;
    if (b.meta.dataset.v !== meta) { b.meta.dataset.v = meta; b.meta.innerHTML = meta; }
    el.style.width = tgt.w + 'px'; el.style.height = tgt.h + 'px';
    el.style.opacity = op.toFixed(3);
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sc.toFixed(3)})`;
  });
  // the salon's view
  $('#board').classList.toggle('lit', all > .5);
  const st = $('#salStat'); st.style.opacity = all.toFixed(3);
  const txt = `${ar(count)} حجوزات · ${paid === 1 ? 'عربون واحد اتدفع' : ar(paid) + ' عربون اتدفع'} · مفيش تعارض`; if (st.textContent !== txt) st.textContent = txt;
  W.steps($('#steps'), p, [0, .29, .52, .78]);
}

let lastP = 0;
function boot() {
  W.chrome(); W.heroField('salon-os'); W.heroIn(); W.reveals();
  render(0);
  W.pinScene('#scene', 3.6, (p) => { lastP = p; render(p); });
  W.extras();
  W.on(window, 'resize', () => render(lastP));
  ScrollTrigger.refresh();
}
return boot;
}

export const FONT_TEXT = 'صالون';
