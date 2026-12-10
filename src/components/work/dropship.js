/* dropship: the page's signature scene. Three panels on a conveyor: the suppliers' products, the price with
 * its profit, and the merchant's store, where the product lands and, later, an order from it. */
export function setup(W, ScrollTrigger) {
const { $, clamp, lerp, ss, ar } = W;

const stage = $('#stage'), track = $('#dsTrack'), pans = [...track.children];
const tiles = [...$('#dsGrid').children], fly = $('#dsFly'), q = $('#dsQ');
const QTXT = q.dataset.q;
let shifts = [0, 0, 0], fit = 1;
function layout() {
  const SW = stage.clientWidth, SH = stage.clientHeight;
  shifts = pans.map(el => SW / 2 - (el.offsetLeft + el.offsetWidth / 2));
  // short screens: the panels shrink to fit the stage instead of losing their bottom
  fit = SH ? Math.min(1, ...pans.map(el => (SH - 12) / el.offsetHeight)) : 1;
}
const box = (el) => { const a = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 }; };
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const ease = (t) => 1 - Math.pow(1 - t, 3);

function render(p) {
  const still = stage.closest('.static');
  // the conveyor: one panel in front, the others waiting at the sides
  const pos = ss(.235, .3, p) + ss(.495, .56, p);
  const x = pos <= 1 ? lerp(shifts[0], shifts[1], pos) : lerp(shifts[1], shifts[2], pos - 1);
  track.style.transform = still ? '' : `translate3d(${x.toFixed(1)}px,0,0)`;
  pans.forEach((el, k) => {
    const f = clamp(1 - Math.abs(pos - k));
    el.style.opacity = still ? '' : (.26 + .74 * f).toFixed(3);
    el.style.transform = still ? '' : `scale(${(fit * (.92 + .08 * f)).toFixed(3)})`;
    el.classList.toggle('on', f > .5);
  });
  // 1. the suppliers' products
  set(q, QTXT.slice(0, Math.round(ss(.02, .08, p) * QTXT.length)));
  tiles.forEach((t, k) => { const o = ss(.07 + .014 * k, .1 + .014 * k, p); t.style.opacity = o.toFixed(3); t.style.transform = `translateY(${((1 - o) * 10).toFixed(1)}px)`; });
  tiles[0].classList.toggle('pick', p >= .15);
  $('#dsShip').style.opacity = ss(.17, .2, p).toFixed(3);
  // 2. the price and the profit
  $('#dsSlot').style.opacity = ss(.3, .31, p).toFixed(3);
  const pr = ss(.33, .45, p), price = Math.round(60 + 69 * pr);
  set($('#dsPrice'), ar(price) + ' ر.س'); set($('#dsProfit'), ar(price - 60) + ' ر.س');
  $('#dsFill').style.transform = `scaleX(${pr.toFixed(3)})`;
  $('#dsKnob').style.insetInlineStart = `calc(${(pr * 100).toFixed(1)}% - 8px)`;
  $('#dsProfitBox').classList.toggle('up', pr > .1);
  $('#dsGo').classList.toggle('go', p >= .47);
  // 3. the store: the product lands with its options, then stays in step
  const item = $('#dsItem');
  item.style.opacity = ss(.58, .59, p).toFixed(3);
  item.classList.toggle('live', p >= .62);
  $('#dsVar').style.opacity = ss(.63, .66, p).toFixed(3);
  $('#dsSync').style.opacity = ss(.68, .71, p).toFixed(3);
  // 4. an order from the store comes in
  const ord = $('#dsOrd'), oi = ss(.8, .84, p);
  ord.style.opacity = oi.toFixed(3); ord.style.transform = `translateY(${((1 - oi) * -18).toFixed(1)}px)`;
  $('#dsOk').style.opacity = ss(.87, .9, p).toFixed(3);
  $('#dsGain').style.opacity = ss(.91, .94, p).toFixed(3);
  // the product, carried from panel to panel
  const legs = [[.255, .31, tiles[0], $('#dsSlot')], [.505, .58, $('#dsSlot'), item]];
  const leg = still ? null : legs.find(([a, b]) => p > a && p < b);
  fly.style.opacity = leg ? '1' : '0';
  if (leg) {
    const [a, b, from, to] = leg, t = ease((p - a) / (b - a)), A = box(from), B = box(to);
    fly.style.transform = `translate(${lerp(A.x, B.x, t).toFixed(1)}px,${(lerp(A.y, B.y, t) - Math.sin(Math.PI * t) * 46).toFixed(1)}px) translate(-50%,-50%) scale(${(1 + Math.sin(Math.PI * t) * .08).toFixed(3)})`;
  }
  W.steps($('#steps'), p, [0, .25, .5, .76]);
}

let lastP = 0;
function boot() {
  W.chrome(); W.heroField('dropship'); W.heroIn(); W.reveals();
  layout(); render(0);
  W.pinScene('#scene', 3.6, (p) => { lastP = p; render(p); });
  W.extras();
  W.on(window, 'resize', () => { layout(); render(lastP); });
  ScrollTrigger.refresh();
}
return boot;
}

export const FONT_TEXT = 'متجر بيبيع';
