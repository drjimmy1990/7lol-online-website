/* legal-tech: the page's signature scene. Ported from the approved prototype (work-legal.html). */
export function setup(W, ScrollTrigger) {
const { $, clamp, lerp, ss, isMob } = W;

/* ---------- the library: clusters of articles, principles and rules, linked ---------- */
const CL = [
  { name: 'نظام العمل', x: .06, y: .04, n: 170, s: .12 },
  { name: 'المبادئ القضائية', x: -.28, y: -.46, n: 150, s: .12 },
  { name: 'اللوايح والقرارات', x: .5, y: -.34, n: 120, s: .11 },
  { name: 'نظام المعاملات المدنية', x: -.52, y: .22, n: 140, s: .12 },
  { name: 'نظام الشركات', x: .56, y: .34, n: 110, s: .1 },
  { name: 'نظام الإثبات', x: -.08, y: .56, n: 90, s: .09 },
  { name: 'المرافعات الشرعية', x: -.66, y: -.2, n: 90, s: .09 }
];
let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const gauss = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const nodes = [], edges = [], first = [];
CL.forEach((c, ci) => {
  const start = nodes.length, n = isMob() ? Math.round(c.n * .6) : c.n; first.push(start);
  for (let i = 0; i < n; i++) {
    nodes.push({ x: c.x + gauss() * c.s, y: c.y + gauss() * c.s * .8, c: ci, r: r() < .1 ? 1.9 : 1.15 });
    if (i > 0) { edges.push([start + i, start + Math.floor(r() * i)]); if (r() < .3) edges.push([start + i, start + Math.floor(r() * i)]); }
  }
});
for (let k = 0; k < 80; k++) { const a = Math.floor(r() * nodes.length), b = Math.floor(r() * nodes.length); if (nodes[a].c !== nodes[b].c) edges.push([a, b]); }
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const nearest = (ci, pt, skip = []) => { let best = -1, bd = 1e9; nodes.forEach((n, i) => { if (n.c !== ci || skip.includes(i)) return; const d = d2(n, pt); if (d < bd) { bd = d; best = i; } }); return best; };
// the walk: A (the article) -> B (a decision that amended it), A -> C (a principle that explains it), C -> D (a ruling that relied on it)
const A = nearest(0, { x: CL[0].x - .02, y: CL[0].y - .06 });
const B = nearest(2, { x: CL[2].x - .14, y: CL[2].y + .08 });
const C = nearest(1, { x: CL[1].x + .1, y: CL[1].y + .08 });
const D = nearest(1, { x: CL[1].x - .12, y: CL[1].y - .04 }, [C]);
const PATH = [[A, B], [A, C], [C, D]];
// meaning hits: the article's neighbours in its own law + a few principles and decisions
const byDist = (ci, pt, k) => nodes.map((n, i) => [i, n]).filter(([, n]) => n.c === ci).sort((a, b) => d2(a[1], pt) - d2(b[1], pt)).slice(0, k).map(([i]) => i);
const HITS = new Set([...byDist(0, nodes[A], isMob() ? 10 : 16), ...byDist(1, nodes[C], 4), ...byDist(2, nodes[B], 3), C, B]);
const TAGS = [[A, 'مادة في <em>نظام العمل</em>', 'a'], [B, 'قرار <em>عدّلها</em>'], [C, 'مبدأ قضائي <em>فسّرها</em>'], [D, 'حكم <em>استند عليها</em>']];
const tagsEl = $('#libTags'); tagsEl.innerHTML = TAGS.map(([, t, c]) => `<span class="lib-tag ${c || ''}">${t}</span>`).join('');
const tagEls = [...tagsEl.children];

const cv = $('#lib'), g = cv.getContext('2d');
let W_ = 0, H_ = 0, dpr = 1, sx = 1, sy = 1, cx = 0, cy = 0;
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2); W_ = cv.clientWidth; H_ = cv.clientHeight;
  cv.width = Math.round(W_ * dpr); cv.height = Math.round(H_ * dpr);
  const mob = isMob();
  cx = mob ? W_ * .5 : W_ * .36; cy = mob ? H_ * .45 : H_ * .53;
  sx = mob ? W_ * .46 : Math.min(W_ * .34, H_ * .6); sy = mob ? Math.min(H_ * .27, sx * .95) : sx * .78;
}
const X = (n) => cx + n.x * sx, Y = (n) => cy + n.y * sy;
const Q = 'ينفع أنهي عقد موظف وهو لسه في فترة التجربة؟'.split(' ');
let lastP = -1;
function render(p) {
  lastP = p;
  if (cv.clientWidth !== W_ || cv.clientHeight !== H_) size(); // the box changes when the scene goes static
  const s1 = ss(.02, .15, p), s2 = ss(.17, .42, p), s3 = ss(.45, .7, p), s4 = ss(.72, .86, p);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W_, H_);
  // links between texts
  g.lineWidth = 1; g.strokeStyle = `rgba(255,138,76,${(.085 * (1 - s2 * .55) * (1 - s4 * .4)).toFixed(3)})`;
  g.beginPath(); for (const [a, b] of edges) { g.moveTo(X(nodes[a]), Y(nodes[a])); g.lineTo(X(nodes[b]), Y(nodes[b])); } g.stroke();
  // law names
  g.font = `500 ${isMob() ? 10.5 : 12}px ${W.FB}`; g.textAlign = 'center'; g.direction = 'rtl';
  g.fillStyle = `rgba(163,151,135,${(.6 * (1 - s3 * .75)).toFixed(3)})`;
  CL.forEach(c => g.fillText(c.name, cx + c.x * sx, cy + (c.y - c.s * 1.9) * sy));
  // the search ring, spreading from the meaning of the question
  const R = s2 * sx * .72, ax = X(nodes[A]), ay = Y(nodes[A]);
  if (s2 > 0 && s2 < 1) { g.strokeStyle = `rgba(255,90,31,${((1 - s2) * .7).toFixed(3)})`; g.lineWidth = 1.4; g.beginPath(); g.arc(ax, ay, R, 0, Math.PI * 2); g.stroke(); }
  // texts
  const dimA = .5 * (1 - s2 * .6) * (1 - s4 * .3);
  g.fillStyle = `rgba(255,120,60,${dimA.toFixed(3)})`; g.beginPath();
  nodes.forEach((n, i) => { if (HITS.has(i) && s2 > 0) return; g.moveTo(X(n) + n.r, Y(n)); g.arc(X(n), Y(n), n.r, 0, Math.PI * 2); });
  g.fill();
  nodes.forEach((n, i) => {
    if (!HITS.has(i) || s2 <= 0) return;
    const x = X(n), y = Y(n), inR = Math.hypot(x - ax, y - ay) <= R + 2 || s2 >= 1;
    const on = inR ? 1 : 0, isPath = i === A || i === B || i === C || i === D;
    const a = on ? (isPath ? 1 : 1 - s3 * .45) : dimA;
    g.fillStyle = on ? `rgba(255,${isPath ? 214 : 160},${isPath ? 170 : 110},${a.toFixed(3)})` : `rgba(255,120,60,${a.toFixed(3)})`;
    g.shadowColor = 'rgba(255,90,31,.9)'; g.shadowBlur = on ? 10 : 0;
    g.beginPath(); g.arc(x, y, on ? n.r + .9 : n.r, 0, Math.PI * 2); g.fill();
  });
  g.shadowBlur = 0;
  // walking the links
  PATH.forEach(([a, b], k) => {
    const t = ss(.47 + k * .075, .55 + k * .075, p); if (t <= 0) return;
    const x0 = X(nodes[a]), y0 = Y(nodes[a]), x1 = lerp(x0, X(nodes[b]), t), y1 = lerp(y0, Y(nodes[b]), t);
    g.strokeStyle = 'rgba(255,138,76,.95)'; g.lineWidth = 1.8; g.shadowColor = 'rgba(255,90,31,.9)'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.shadowBlur = 0;
  });
  [A, B, C, D].forEach((i, k) => {
    const show = k === 0 ? ss(.3, .4, p) : ss(.53 + (k - 1) * .075, .58 + (k - 1) * .075, p);
    if (show <= 0) return; const x = X(nodes[i]), y = Y(nodes[i]);
    g.strokeStyle = `rgba(244,236,226,${(show * .8).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 6 + (1 - show) * 8, 0, Math.PI * 2); g.stroke();
  });
  // DOM: question, tags, answer
  const qn = Math.round(s1 * Q.length), qEl = $('#libQ'); if (qEl.dataset.n != qn) { qEl.dataset.n = qn; qEl.textContent = Q.slice(0, qn).join(' '); }
  const placed = [];
  tagEls.forEach((el, k) => {
    const i = TAGS[k][0], show = k === 0 ? ss(.32, .4, p) : ss(.54 + (k - 1) * .075, .6 + (k - 1) * .075, p);
    el.style.opacity = (show * (1 - s4 * .15)).toFixed(3);
    const w = el.offsetWidth, h = el.offsetHeight, x = clamp(X(nodes[i]) - w / 2, 8, W_ - w - 8);
    let y = Y(nodes[i]) - 34;
    // keep tags apart: a tag that lands on an earlier one moves up, or below its node
    for (let tries = 0; tries < 4 && placed.some(r => x < r.x + r.w + 6 && r.x < x + w + 6 && y < r.y + r.h + 4 && r.y < y + h + 4); tries++) y = tries === 1 ? Y(nodes[i]) + 14 : y - h - 6;
    placed.push({ x, y, w, h });
    el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  });
  const ans = $('#libAns'); ans.style.opacity = s4.toFixed(3); ans.style.transform = `translateY(${((1 - s4) * 16).toFixed(1)}px)`;
  W.steps($('#steps'), p, [0, .17, .45, .72]);
}

function boot() {
  W.chrome(); W.heroField('legal-tech'); W.heroIn(); W.reveals();
  size(); render(0);
  W.pinScene('#scene', 3.4, render);
  W.extras();
  W.on(window, 'resize', () => { size(); render(lastP < 0 ? 0 : lastP); });
  ScrollTrigger.refresh();
}
return boot;
}

export const FONT_TEXT = 'منصة';
