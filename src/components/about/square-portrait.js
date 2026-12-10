/* «أنا مين»: his photo as a grid of squares, each as big as that spot of the photo is bright.
 * As the card comes up the screen the squares fly in and lock into the face, shoulders first, hair last.
 * Once it is built a scan line passes now and then, and under a mouse the squares shrink away from the pointer. */
import gsap from 'gsap';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const CREAM = [245, 233, 218], EMBER = [255, 98, 40];
const SHADES = 12; // fill colours from cream to ember, made once
const PALETTE = Array.from({ length: SHADES + 1 }, (_, k) => {
  const t = k / SHADES, c = CREAM.map((v, i) => Math.round(v + (EMBER[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
});

/** Draws into a canvas over the figure's <img>. Returns a teardown. */
export function squarePortrait(fig, { ScrollTrigger, REDUCED, isMob }) {
  const img = fig.querySelector('img');
  if (!img) return () => {};
  const cv = document.createElement('canvas');
  cv.className = 'fd-sq'; cv.setAttribute('aria-hidden', 'true');
  fig.prepend(cv);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, n = 0, cell = 7;
  let X, Y, S, A, T, D, OX, OY, R; // per square: home, size, alpha, ember tint, delay, start offset, start turn
  let q = REDUCED ? 1 : 0, qd = q, vis = false, dirty = true, alive = true;
  const mouse = { x: -1e4, y: -1e4, a: 0, to: 0 }, t0 = performance.now();

  function sample() {
    const r = fig.getBoundingClientRect();
    if (!r.width || !img.naturalWidth) return;
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cell = isMob() ? 6 : 7;
    const cols = Math.floor(W / cell), rows = Math.floor(H / cell), ox = (W - cols * cell) / 2, oy = (H - rows * cell) / 2;
    const sc = document.createElement('canvas'); sc.width = cols; sc.height = rows;
    const sg = sc.getContext('2d', { willReadFrequently: true });
    // object-fit: cover, anchored at the top so the head stays in frame
    const ir = img.naturalWidth / img.naturalHeight, cr = cols / rows;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0;
    if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2; } else sh = sw / cr;
    sg.imageSmoothingQuality = 'high';
    sg.drawImage(img, sx, 0, sw, sh, 0, 0, cols, rows);
    const d = sg.getImageData(0, 0, cols, rows).data, M = cols * rows;
    const L = new Float32Array(M), seen = [];
    for (let i = 0; i < M; i++) {
      L[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
      if (d[i * 4 + 3] > 128) seen.push(L[i]);
    }
    seen.sort((a, b) => a - b);
    const lo = seen[Math.floor(seen.length * .04)] || 0, hi = seen[Math.floor(seen.length * .97)] || 1;
    X = new Float32Array(M); Y = new Float32Array(M); S = new Float32Array(M); A = new Float32Array(M); T = new Float32Array(M);
    D = new Float32Array(M); OX = new Float32Array(M); OY = new Float32Array(M); R = new Float32Array(M);
    let s = 23; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    n = 0;
    for (let i = 0; i < M; i++) {
      const a = d[i * 4 + 3] / 255;
      if (a < .2) continue;
      const cx = i % cols, cy = Math.floor(i / cols), v = clamp((L[i] - lo) / (hi - lo || 1)), size = cell * (.12 + .84 * Math.pow(v, .85)) * Math.min(1, a * 1.3);
      if (size < .7) continue;
      X[n] = ox + (cx + .5) * cell; Y[n] = oy + (cy + .5) * cell; S[n] = size;
      A[n] = .42 + .58 * v;
      T[n] = clamp(Math.max(0, cy / rows - .64) * 1.6 + (1 - v) * .12); // the shoulders lean ember, the face stays cream
      D[n] = (1 - cy / rows) * .42 + rnd() * .18; // bottom first, then up to the hair
      const ang = rnd() * Math.PI * 2, far = 60 + rnd() * 200;
      OX[n] = Math.cos(ang) * far; OY[n] = Math.sin(ang) * far + 40; R[n] = (rnd() - .5) * Math.PI;
      n++;
    }
    fig.classList.add('sq-on');
    dirty = true;
  }

  function draw(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const built = qd > .995, scan = built && !REDUCED;
    // a scan band runs down the face every few seconds
    const sp = ((now - t0) % 6000) / 6000, band = -.2 + sp * 1.5, bw = .07;
    const ma = mouse.a, mx = mouse.x, my = mouse.y, rad = 92;
    for (let i = 0; i < n; i++) {
      const t = clamp((qd - D[i]) / .4), e = 1 - Math.pow(1 - t, 3);
      if (e <= .001) continue;
      let x = X[i] + OX[i] * (1 - e), y = Y[i] + OY[i] * (1 - e), size = S[i] * e, tint = T[i];
      if (scan) { const k = (Y[i] / H - band) / bw, b = Math.exp(-k * k); if (b > .01) { size *= 1 + .45 * b; tint = Math.max(tint, b * .9); } }
      if (ma > .01) {
        const dx = x - mx, dy = y - my, dist = Math.hypot(dx, dy);
        if (dist < rad) { const m = ma * (1 - dist / rad); size *= 1 - .8 * m; x += (dx / (dist || 1)) * m * 9; y += (dy / (dist || 1)) * m * 9; tint = Math.max(tint, m * .5); }
      }
      g.globalAlpha = A[i] * Math.min(1, e * 1.4);
      g.fillStyle = PALETTE[Math.round(tint * SHADES)];
      if (e < .999) {
        const c = Math.cos(R[i] * (1 - e)), sn = Math.sin(R[i] * (1 - e));
        g.setTransform(dpr * c, dpr * sn, -dpr * sn, dpr * c, dpr * x, dpr * y);
        g.fillRect(-size / 2, -size / 2, size, size);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else g.fillRect(x - size / 2, y - size / 2, size, size);
    }
    g.globalAlpha = 1;
    if (scan) { // the line itself, faint
      const yy = band * H;
      if (yy > 0 && yy < H) { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,90,31,0)'); gr.addColorStop(.5, 'rgba(255,90,31,.55)'); gr.addColorStop(1, 'rgba(255,90,31,0)'); g.fillStyle = gr; g.fillRect(0, yy, W, 1); }
    }
  }

  const tick = () => {
    if (!alive || !vis || !n) return;
    const now = performance.now();
    const moving = Math.abs(q - qd) > .0005 || Math.abs(mouse.to - mouse.a) > .002;
    qd += (q - qd) * .14; mouse.a += (mouse.to - mouse.a) * .12;
    if (moving || dirty || (qd > .995 && !REDUCED) || mouse.a > .01) { draw(now); dirty = false; }
  };

  const sts = [];
  if (!REDUCED) {
    sts.push(ScrollTrigger.create({ trigger: fig, start: 'top 95%', end: 'top 20%', onUpdate: (st) => { q = st.progress; } }));
    const mv = (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.to = 1; };
    const lv = () => { mouse.to = 0; };
    if (matchMedia('(hover: hover)').matches) { fig.addEventListener('pointermove', mv); fig.addEventListener('pointerleave', lv); }
    sts.push({ kill() { fig.removeEventListener('pointermove', mv); fig.removeEventListener('pointerleave', lv); } });
  }
  sts.push(ScrollTrigger.create({ trigger: fig, start: 'top bottom', end: 'bottom top', onToggle: (st) => { vis = st.isActive; dirty = true; } }));
  gsap.ticker.add(tick);
  const ro = new ResizeObserver(() => { sample(); if (REDUCED) draw(performance.now()); });
  const ready = () => { if (!alive) return; sample(); ro.observe(fig); if (REDUCED) draw(performance.now()); };
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true });
  if (img.loading === 'lazy') img.loading = 'eager'; // the canvas needs the pixels before the card is on screen

  return () => {
    alive = false; gsap.ticker.remove(tick); ro.disconnect(); sts.forEach((s) => s.kill());
    img.removeEventListener('load', ready); cv.remove(); fig.classList.remove('sq-on');
  };
}
