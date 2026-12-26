/* «أنا مين»: his photo, tinted from charcoal to the site's light ink, seen through a grid of big squares.
 * Each square is as big as that spot of the photo is bright, and shows the photo itself inside it,
 * so the eyes, brows and beard keep their detail instead of turning into flat blocks.
 * As the card comes up the screen the squares fly in and lock into the face, shoulders first, hair last.
 * Once it is built a scan line passes now and then, and under a mouse the squares shrink away from the pointer. */
import gsap from 'gsap';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const LIME = [200, 240, 49];
const COLS = 25; // big squares: the card is always 25 across, whatever its width
const GAP = .18, MINF = .45; // a bright square fills 82% of its cell, a dark one 45%
// a floor under the darks so they stay charcoal, never black, and a soft knee over the highlights
// so the lit side of the face keeps its shading instead of going flat
const FLOOR = .1, KNEE = .6, lift = (v) => { v = clamp(v); if (v > KNEE) v = KNEE + (v - KNEE) * .65; return FLOOR + (1 - FLOOR) * v; };
// brightness 0..255 → charcoal, grey, light ink
const STOPS = [[0, 27, 30, 35], [.38, 92, 99, 110], [.74, 204, 209, 200], [1, 242, 244, 236]];
const TONE = new Uint8ClampedArray(256 * 3);
for (let k = 0; k < 256; k++) {
  const v = k / 255; let j = 1;
  while (j < STOPS.length - 1 && v > STOPS[j][0]) j++;
  const a = STOPS[j - 1], b = STOPS[j], f = (v - a[0]) / (b[0] - a[0]);
  for (let c = 0; c < 3; c++) TONE[k * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
}

/** The photo's brightness, softened a little (two box passes each way), so the features read gently. */
function softLight(p, W, H, r) {
  const N = W * H, a = new Float32Array(N), b = new Float32Array(N);
  for (let i = 0; i < N; i++) a[i] = (.2126 * p[i * 4] + .7152 * p[i * 4 + 1] + .0722 * p[i * 4 + 2]) / 255;
  const pass = (src, dst, step, len, lines, lineStep) => {
    for (let l = 0; l < lines; l++) {
      const base = l * lineStep; let acc = 0, n = 0;
      for (let k = -r; k <= r; k++) if (k >= 0 && k < len) { acc += src[base + k * step]; n++; }
      for (let k = 0; k < len; k++) {
        dst[base + k * step] = acc / n;
        const out = k - r, inn = k + r + 1;
        if (out >= 0) { acc -= src[base + out * step]; n--; }
        if (inn < len) { acc += src[base + inn * step]; n++; }
      }
    }
  };
  for (let t = 0; t < 2; t++) { pass(a, b, 1, W, H, W); pass(b, a, W, H, W, 1); }
  return a;
}

/** Draws into a canvas over the figure's <img>. Returns a teardown. */
export function squarePortrait(fig, { ScrollTrigger, REDUCED, isMob }) {
  const img = fig.querySelector('img');
  if (!img) return () => {};
  const cv = document.createElement('canvas');
  cv.className = 'fd-sq'; cv.setAttribute('aria-hidden', 'true');
  fig.prepend(cv);
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, n = 0, cell = 7, pat = null;
  let X, Y, S, C, D, OX, OY, R; // per square: home, size, its average colour, delay, start offset, start turn
  let q = REDUCED ? 1 : 0, qd = q, vis = false, dirty = true, alive = true;
  const mouse = { x: -1e4, y: -1e4, a: 0, to: 0 }, t0 = performance.now();

  function sample() {
    const r = fig.getBoundingClientRect();
    if (!r.width || !img.naturalWidth) return;
    W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cell = Math.max(10, W / COLS);
    const cols = Math.floor(W / cell), rows = Math.floor(H / cell), ox = (W - cols * cell) / 2, oy = (H - rows * cell) / 2;
    // object-fit: cover, anchored at the top so the head stays in frame
    const ir = img.naturalWidth / img.naturalHeight, cr = cols / rows;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0;
    if (ir > cr) { sw = sh * cr; sx = (img.naturalWidth - sw) / 2; } else sh = sw / cr;

    // one value per cell, for the square sizes
    const sc = document.createElement('canvas'); sc.width = cols; sc.height = rows;
    const sg = sc.getContext('2d', { willReadFrequently: true });
    sg.imageSmoothingQuality = 'high';
    sg.drawImage(img, sx, 0, sw, sh, 0, 0, cols, rows);
    const d = sg.getImageData(0, 0, cols, rows).data, M = cols * rows;
    const L = new Float32Array(M), seen = [];
    for (let i = 0; i < M; i++) {
      L[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
      if (d[i * 4 + 3] > 128) seen.push(L[i]);
    }
    seen.sort((a, b) => a - b);
    const lo = seen[Math.floor(seen.length * .03)] || 0, hi = seen[Math.floor(seen.length * .985)] || 1, span = hi - lo || 1;

    // the photo itself at full resolution, tinted, with the shoulders warming to lime; the squares show it through
    const PW = cv.width, PH = cv.height;
    const tc = document.createElement('canvas'); tc.width = PW; tc.height = PH;
    const tg = tc.getContext('2d', { willReadFrequently: true });
    tg.imageSmoothingQuality = 'high';
    tg.drawImage(img, sx, 0, sw, sh, ox * dpr, oy * dpr, cols * cell * dpr, rows * cell * dpr);
    const px = tg.getImageData(0, 0, PW, PH), p = px.data;
    const sum = new Float32Array(M * 4); // per cell: r, g, b, weight
    const cpx = cell * dpr, Lb = softLight(p, PW, PH, Math.max(1, Math.round(dpr)));
    for (let y = 0; y < PH; y++) {
      const warm = clamp((y / PH - .66) * 1.8, 0, .55), cy = Math.floor((y - oy * dpr) / cpx);
      for (let x = 0; x < PW; x++) {
        const o = (y * PW + x) * 4, al = p[o + 3];
        if (!al) continue;
        const v = lift((Lb[y * PW + x] - lo) / span), k = Math.round(v * 255) * 3;
        const w = warm * (.35 + .65 * v);
        const rr = TONE[k] * (1 - warm) + LIME[0] * w, gg = TONE[k + 1] * (1 - warm) + LIME[1] * w, bb = TONE[k + 2] * (1 - warm) + LIME[2] * w;
        p[o] = rr; p[o + 1] = gg; p[o + 2] = bb;
        const cx = Math.floor((x - ox * dpr) / cpx);
        if (cx >= 0 && cx < cols && cy >= 0 && cy < rows) { const j = (cy * cols + cx) * 4, a = al / 255; sum[j] += rr * a; sum[j + 1] += gg * a; sum[j + 2] += bb * a; sum[j + 3] += a; }
      }
    }
    tg.putImageData(px, 0, 0);
    pat = g.createPattern(tc, 'no-repeat');
    pat.setTransform(new DOMMatrix().scale(1 / dpr)); // the pattern lands pixel for pixel under the dpr transform

    X = new Float32Array(M); Y = new Float32Array(M); S = new Float32Array(M); C = new Array(M);
    D = new Float32Array(M); OX = new Float32Array(M); OY = new Float32Array(M); R = new Float32Array(M);
    let s = 23; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    n = 0;
    for (let i = 0; i < M; i++) {
      const a = d[i * 4 + 3] / 255;
      if (a < .2) continue;
      const cx = i % cols, cy = Math.floor(i / cols), v = lift((L[i] - lo) / span);
      const size = cell * (MINF + (1 - GAP - MINF) * Math.pow(v, .8)) * Math.min(1, a * 1.3);
      if (size < .7) continue;
      X[n] = ox + (cx + .5) * cell; Y[n] = oy + (cy + .5) * cell; S[n] = size;
      const j = i * 4, wt = sum[j + 3] || 1;
      C[n] = `rgb(${Math.round(sum[j] / wt)},${Math.round(sum[j + 1] / wt)},${Math.round(sum[j + 2] / wt)})`; // flying squares wear this, so landing doesn't flash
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
    const landed = new Path2D();
    for (let i = 0; i < n; i++) {
      const t = clamp((qd - D[i]) / .4), e = 1 - Math.pow(1 - t, 3);
      if (e <= .001) continue;
      let x = X[i] + OX[i] * (1 - e), y = Y[i] + OY[i] * (1 - e), size = S[i] * e;
      if (scan) { const k = (Y[i] / H - band) / bw, b = Math.exp(-k * k); if (b > .01) size = Math.min(cell, size * (1 + .3 * b)); }
      if (ma > .01) {
        const dx = x - mx, dy = y - my, dist = Math.hypot(dx, dy);
        if (dist < rad) { const m = ma * (1 - dist / rad); size *= 1 - .8 * m; x += (dx / (dist || 1)) * m * 9; y += (dy / (dist || 1)) * m * 9; }
      }
      if (e < .999) { // still flying: a plain square in its own colour, turning as it comes
        g.globalAlpha = Math.min(1, e * 1.4); g.fillStyle = C[i];
        const c = Math.cos(R[i] * (1 - e)), sn = Math.sin(R[i] * (1 - e));
        g.setTransform(dpr * c, dpr * sn, -dpr * sn, dpr * c, dpr * x, dpr * y);
        g.fillRect(-size / 2, -size / 2, size, size);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else landed.rect(x - size / 2, y - size / 2, size, size);
    }
    g.globalAlpha = 1;
    if (pat) { g.fillStyle = pat; g.fill(landed); }
    // lime light on the squares only: the scan band, and a glow under the pointer
    g.globalCompositeOperation = 'source-atop';
    if (scan) {
      const yy = band * H, h = bw * H * 2.2;
      if (yy > -h && yy < H + h) {
        const gr = g.createLinearGradient(0, yy - h, 0, yy + h);
        gr.addColorStop(0, 'rgba(200,240,49,0)'); gr.addColorStop(.5, 'rgba(200,240,49,.5)'); gr.addColorStop(1, 'rgba(200,240,49,0)');
        g.fillStyle = gr; g.fillRect(0, yy - h, W, 2 * h);
      }
    }
    if (ma > .01) {
      const gr = g.createRadialGradient(mx, my, 0, mx, my, rad);
      gr.addColorStop(0, `rgba(200,240,49,${(.45 * ma).toFixed(3)})`); gr.addColorStop(1, 'rgba(200,240,49,0)');
      g.fillStyle = gr; g.fillRect(mx - rad, my - rad, rad * 2, rad * 2);
    }
    g.globalCompositeOperation = 'source-over';
    if (scan) { // the line itself, faint
      const yy = band * H;
      if (yy > 0 && yy < H) { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(200,240,49,0)'); gr.addColorStop(.5, 'rgba(200,240,49,.55)'); gr.addColorStop(1, 'rgba(200,240,49,0)'); g.fillStyle = gr; g.fillRect(0, yy, W, 1); }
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
