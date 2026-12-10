/* ai-shop: the page's signature scene. A voice note comes in, the assistant searches the catalogue by meaning
 * and by word at once, takes the order with a payment link, and hands the chat to the team when asked. */
export function setup(W, ScrollTrigger) {
const { $, clamp, lerp, ss } = W;

// the catalogue, drawn as clusters of products by category (a picture of it, not its real shape)
// at: [x, y, spread] as parts of the map; spread of its shorter side. Wide maps and tall ones get their own layout.
const CATS = [
  { name: 'كاميرات مراقبة', n: 150, kw: .3, wide: [.3, .36, .1], tall: [.4, .3, .13] },
  { name: 'أجهزة تسجيل', n: 70, kw: .12, wide: [.12, .7, .06], tall: [.18, .53, .08] },
  { name: 'راوترات وواي فاي', n: 140, kw: 0, wide: [.72, .3, .1], tall: [.7, .52, .12] },
  { name: 'سويتشات', n: 100, kw: 0, wide: [.84, .68, .07], tall: [.3, .76, .09] },
  { name: 'كابلات وإكسسوارات', n: 150, kw: .06, wide: [.5, .8, .09], tall: [.72, .84, .1] },
  { name: 'أقفال وبصمة', n: 90, kw: 0, wide: [.5, .1, .06], tall: [.72, .15, .08] }
];
const Q = { wide: [.2, .5], tall: [.2, .41] }, MEAN = 30;
let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
const pts = [];
CATS.forEach((c, ci) => { for (let i = 0; i < c.n; i++) pts.push({ c: ci, gx: gauss(), gy: gauss() * .85, kw0: rnd() < c.kw, kr: rnd() }); });

const WAVE = '<i class="wave">' + [5, 9, 13, 7, 11, 4, 9, 6, 12, 5].map(h => `<i style="height:${h}px"></i>`).join('') + '</i>';
const MSG = [
  { at: .02, who: 'in', html: `${WAVE}<span class="num">٠:٠٦</span><small>«أبي كاميرا للمحل تصوّر زين بالليل، وما تكون غالية»</small>` },
  { at: .36, who: 'out', html: 'عندي لك كم خيار، وكلها فيها رؤية ليلية:<ol class="as-p"><li><b>كاميرا واي فاي ٤ ميجا، ليلي ملوّن</b><span>٢٨٩ ر.س · متوفرة</span></li><li><b>كاميرا خارجية ٣ ميجا، ضد الموية</b><span>٢٤٩ ر.س · متوفرة</span></li><li><b>كاميرا قبة ٢ ميجا</b><span>١٧٩ ر.س · متوفرة</span></li></ol>' },
  { at: .41, who: 'in', html: 'وريني صور الأولى' },
  { at: .45, who: 'out', html: '<span class="as-ph"><i></i><i></i><i></i></span><small>كاميرا واي فاي ٤ ميجا · صوت في الاتجاهين · كارت لحد ٢٥٦ جيجا</small>' },
  { at: .5, who: 'in', html: 'حلوة، أبي ثنتين' },
  { at: .55, who: 'out', html: 'تمام! أرسل لي اسمك وجوالك وعنوانك' },
  { at: .59, who: 'in', html: 'محمد · <span class="num">05•• ••• •••</span> · الرياض' },
  { at: .64, who: 'out', cls: 'order', html: '<small class="k">طلب #٤٨٣١</small><b>كاميرا واي فاي ٤ ميجا × ٢</b><span class="as-tot">٥٧٨ ر.س</span><span class="as-pay">ادفع الآن ←</span>' },
  { at: .79, who: 'in', html: 'أبي أكلم أحد بخصوص التركيب' },
  { at: .83, who: 'out', html: 'أكيد، حوّلتك لفريق خدمة العملاء.' },
  { at: .92, who: 'team', html: '<small class="k">من الفريق</small>أهلاً محمد، معك فريق الدعم. التركيب متاح في الرياض، يناسبك بكرة؟' }
];

const map = $('#asMap'), cv = $('#asCanvas'), ctx = cv.getContext('2d'), view = $('#asView'), feed = $('#asFeed');
const qEl = $('#asQ'), modes = [...$('#asMode').children], ai = $('#asAi'), toasts = [...map.querySelectorAll('.as-toast')];
MSG.forEach(m => {
  m.el = document.createElement('div'); m.el.className = `msg ${m.who} ${m.cls || ''}`; m.el.innerHTML = m.html; feed.appendChild(m.el);
});
const cats = CATS.map(c => { const s = document.createElement('span'); s.className = 'as-cat'; s.textContent = c.name; map.appendChild(s); return s; });
const rks = [0, 1, 2].map(k => { const s = document.createElement('span'); s.className = 'as-rk'; s.textContent = '١٢٣'[k]; map.appendChild(s); return s; });

let MW = 0, MH = 0, DPR = 1, DOT = 1.4, QX = 0, QY = 0, top3 = [], kwList = [];
function layout() {
  DPR = Math.min(2, devicePixelRatio || 1);
  MW = map.clientWidth; MH = map.clientHeight;
  cv.width = Math.round(MW * DPR); cv.height = Math.round(MH * DPR);
  const m = Math.min(MW, MH);
  DOT = clamp(m / 240, 1.1, 1.8);
  const L = MH > MW * 1.25 ? 'tall' : 'wide';
  pts.forEach(d => { const [x, y, s] = CATS[d.c][L]; d.x = x * MW + d.gx * s * m; d.y = y * MH + d.gy * s * m; });
  CATS.forEach((c, k) => { const [x, y, s] = c[L]; cats[k].style.transform = `translate(${(x * MW).toFixed(0)}px,${(y * MH + s * m * 2.1).toFixed(0)}px) translateX(-50%)`; });
  QX = Q[L][0] * MW; QY = Q[L][1] * MH;
  // by meaning: the products nearest the question; by word: the ones whose text says it; both: the three it recommends
  const near = pts.map((d, i) => [i, (d.x - QX) ** 2 + (d.y - QY) ** 2]).sort((a, b) => a[1] - b[1]);
  pts.forEach(d => { d.rank = 1e9; d.kw = d.kw0; });
  near.forEach(([i], r) => { pts[i].rank = r; });
  // the three it recommends sit inside the meaning ring, spread out so their numbers never collide
  top3 = [near[0][0]];
  for (let r = 1; r < MEAN && top3.length < 3; r++) {
    const d = pts[near[r][0]];
    if (top3.every(j => Math.hypot(pts[j].x - d.x, pts[j].y - d.y) > 26)) top3.push(near[r][0]);
  }
  for (let r = 1; top3.length < 3; r++) if (!top3.includes(near[r][0])) top3.push(near[r][0]);
  top3.forEach(i => { pts[i].kw = true; });
  kwList = pts.map((d, i) => i).filter(i => pts[i].kw).sort((a, b) => pts[a].kr - pts[b].kr);
  kwList.forEach((i, k) => { pts[i].ki = k / kwList.length; });
  qEl.style.transform = `translate(${QX.toFixed(0)}px,${(QY - 30).toFixed(0)}px) translateX(-50%)`;
}

const EMBER = '255,90,31', BONE = '244,236,226', ASH = '163,151,135', BLUE = '143,184,255';
const dot = (x, y, r, rgb, a) => { ctx.fillStyle = `rgba(${rgb},${a})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); };
const ring = (x, y, r, rgb, a, w = 1) => { ctx.strokeStyle = `rgba(${rgb},${a})`; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke(); };

function render(p) {
  if (map.clientWidth !== MW || map.clientHeight !== MH) layout();
  // the chat: the newest message sits at the bottom, older ones scroll up
  const H = view.clientHeight; let y = 0;
  MSG.forEach(m => {
    const k = ss(m.at, m.at + .025, p);
    m.el.style.opacity = k.toFixed(3); m.el.style.transform = `translateY(${((1 - k) * 12).toFixed(1)}px)`;
    if (k > 0) y = lerp(y, Math.min(0, H - (m.el.offsetTop + m.el.offsetHeight + 14)), k);
  });
  feed.style.transform = `translateY(${y.toFixed(1)}px)`;
  const off = p >= .885; ai.classList.toggle('off', off);
  const at = off ? 'المساعد واقف مع العميل ده' : 'المساعد شغال'; if (ai.lastChild.textContent !== at) ai.lastChild.textContent = at;

  // the search: the question lands, the meaning ring grows, the word matches light, then one ranking
  const qIn = ss(.08, .12, p), mR = ss(.12, .22, p), kIn = ss(.19, .27, p), merge = ss(.28, .34, p), pick = ss(.5, .53, p);
  const dim = 1 - ss(.62, .68, p) * .45 - ss(.79, .83, p) * .2;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, MW, MH);
  const R = Math.max(MW, MH) * .2;
  if (qIn > 0 && merge < 1) ring(QX, QY, mR * R * (1 - merge), EMBER, .35 * qIn * (1 - merge), 1.2);
  pts.forEach((d, i) => {
    const m = mR > 0 && d.rank < MEAN * mR, k = d.kw && kIn > d.ki, t = top3.indexOf(i);
    if (t >= 0 && merge > 0) {
      const chosen = t === 0 ? pick : 0;
      dot(d.x, d.y, DOT * (1.6 + .8 * merge + chosen), t === 0 && chosen > .5 ? BONE : EMBER, dim);
      ring(d.x, d.y, DOT * (4.5 + 2 * chosen), EMBER, .6 * merge * dim * (t === 0 || pick < .5 ? 1 : .4));
      return;
    }
    const fade = 1 - merge * .85;
    if (m && k) dot(d.x, d.y, DOT * 1.4, BONE, fade * dim);
    else if (m) dot(d.x, d.y, DOT * 1.3, EMBER, .95 * fade * dim);
    else if (k) dot(d.x, d.y, DOT * 1.3, BLUE, .9 * fade * dim);
    else dot(d.x, d.y, DOT, ASH, .32 * dim);
  });
  if (qIn > 0) { dot(QX, QY, DOT * 2.6, BONE, qIn * dim); ring(QX, QY, DOT * (5 + 6 * (1 - qIn)), BONE, .5 * qIn * dim); }
  qEl.style.opacity = (qIn * (1 - ss(.34, .38, p))).toFixed(3);
  cats.forEach(c => { c.style.opacity = (.75 * dim).toFixed(3); });
  top3.forEach((i, t) => {
    const d = pts[i], o = merge * (1 - ss(.6, .64, p)) * (t === 0 || pick < .5 ? 1 : .35);
    rks[t].style.opacity = o.toFixed(3);
    rks[t].style.transform = `translate(${(d.x + 12).toFixed(0)}px,${(d.y - 12).toFixed(0)}px)`;
  });
  modes[0].classList.toggle('on', mR > 0 && merge < .5);
  modes[1].classList.toggle('on', kIn > 0 && merge < .5);
  modes[2].classList.toggle('on', merge >= .5);
  // the team's dashboard: the new order, then the call for a person
  [[.665, .78], [.835, 2]].forEach(([a, b], k) => {
    const o = ss(a, a + .02, p) * (b > 1 ? 1 : 1 - ss(b - .02, b, p));
    toasts[k].style.opacity = o.toFixed(3); toasts[k].style.transform = `translateY(${((1 - o) * 14).toFixed(1)}px)`;
  });
  W.steps($('#steps'), p, [0, .08, .36, .53, .78]);
}

let lastP = 0;
function boot() {
  W.chrome(); W.heroField('ai-shop'); W.heroIn(); W.reveals();
  layout(); render(0);
  W.pinScene('#scene', 4, (p) => { lastP = p; render(p); });
  W.extras();
  W.on(window, 'resize', () => { layout(); render(lastP); });
  ScrollTrigger.refresh();
}
return boot;
}

export const FONT_TEXT = 'مساعد مبيعات';
