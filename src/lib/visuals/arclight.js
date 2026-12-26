/* Plain-JS port of the project's own src/components/showcases/atelier/arc-light-webgl.tsx
 * (itself a port of 21st.dev #44683 — origin license still to verify before production).
 * Molten light ribbons: WebGL2 advection field + Catmull-Rom energy splines + film grain.
 */
// Ported from the approved prototype (arclight.js), with a destroy() for React unmounts.

const RIBBONS = [
  { spine: [[-0.08,0.38],[0,0.5],[0.1,0.64],[0.2,0.73],[0.3,0.79],[0.4,0.84],[0.5,0.875],[0.6,0.9],[0.7,0.895],[0.8,0.85],[0.9,0.75],[1,0.66],[1.1,0.57]], widths: [0.0285,0.0935,0.1073], core: [1.346,0.99,13.6], glow: [1.144,0.82,0.013], halo: [0,0,3.634], fade: [-0.19,0.8,0.72,0.92], sway: 0.8 },
  { spine: [[0.32,0.36],[0.45,0.47],[0.58,0.57],[0.7,0.64],[0.82,0.66],[0.95,0.62],[1.08,0.55]], widths: [0.0576,0.1044,1.1821], core: [0.4,0.22,1.87], glow: [0.45,0.46,2.92], halo: [0,0.12,0.99], fade: [0,0.47,0.75,0.94], sway: 1 },
  { spine: [[0.85,-0.15],[0.98,0.15],[1.03,0.4],[1,0.56],[0.9,0.7]], widths: [0.0153,0.2563,0.3132], core: [0,0,2.303], glow: [0,1.08,11.88], halo: [4.299,2.07,10.28], fade: [0.4,0.48,0.3,1.6], sway: 0.6 }
];
const REF_ASPECT = 1.405, SAMPLES = 28, RC = RIBBONS.length, GLOW_SCALE = 0.5, FIELD_HEIGHT = 160, MAX_DPR = 1.5;
const SMEAR_HALF_LIFE = 0.4, SMEAR_ADVECT = 2, SMEAR_MAX = 0.4;
const QUAD_VS = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos,0.0,1.0); }`;
const FIELD_FS = `#version 300 es
precision highp float;
uniform sampler2D uField; uniform vec2 uRes; uniform vec2 uToUv; uniform float uAdvect; uniform float uDecay; uniform vec2 uPointer; uniform vec2 uStir; uniform float uRadius; uniform float uAspect;
out vec4 outColor;
void main(){
vec2 uv = gl_FragCoord.xy / uRes; vec2 v = texture(uField, uv).xy;
vec2 carried = texture(uField, uv - v*uToUv*uAdvect).xy * uDecay;
vec2 d = (uv - uPointer) * vec2(uAspect, 1.0);
float s = exp(-dot(d,d)/(uRadius*uRadius));
float across = dot(d, normalize(vec2(-uStir.y, uStir.x) + 1e-6)) / max(uRadius, 1e-3);
vec2 swirl = vec2(-uStir.y, uStir.x) * across * 0.2;
vec2 next = carried + (uStir + swirl) * s;
float m = length(next); if (m > ${SMEAR_MAX.toFixed(2)}) next *= ${SMEAR_MAX.toFixed(2)} / m;
outColor = vec4(next, 0.0, 1.0);
}`;
const GLOW_FS = `#version 300 es
precision highp float;
#define N ${SAMPLES}
#define R ${RC}
uniform vec2 uRes; uniform float uAspect; uniform float uScale; uniform vec2 uPts[R*N]; uniform float uE[R*N];
uniform vec3 uWidths[R]; uniform vec3 uCoreE[R]; uniform vec3 uGlowE[R]; uniform vec3 uHaloE[R]; uniform vec3 uBg;
uniform sampler2D uField; uniform float uSmear;
out vec4 outColor;
void main(){
vec2 uv = gl_FragCoord.xy / uRes;
vec2 drag = uSmear > 0.0 ? texture(uField, uv).xy : vec2(0.0);
vec2 p = vec2((uv.x-0.5)*uAspect, uv.y-0.5) / uScale - drag;
vec3 light = vec3(0.0);
for (int r = 0; r < R; r++) {
  float CW = uWidths[r].x, GW = uWidths[r].y, HW = uWidths[r].z;
  float minD = 1e3, minE = 0.0, glow = 0.0, halo = 0.0;
  for (int j = 0; j < N-1; j++) {
    int i = r*N + j; vec2 a = uPts[i]; vec2 ab = uPts[i+1] - a;
    float h = clamp(dot(p-a, ab)/max(dot(ab,ab),1e-6), 0.0, 1.0);
    float d = length(p - a - ab*h);
    if (d < minD) { minD = d; minE = mix(uE[i], uE[i+1], h); }
    float len = length(ab); vec2 q = p - (a + ab*0.5); float d2 = dot(q,q);
    float e = 0.5*(uE[i]+uE[i+1])*len;
    glow += e*exp(-d2/(GW*GW)); halo += e*exp(-d2/(HW*HW));
  }
  glow /= GW*1.7725; halo /= HW*1.7725;
  float core = minE*exp(-(minD*minD)/(CW*CW));
  light += core*uCoreE[r] + glow*uGlowE[r] + halo*uHaloE[r];
}
light *= 1.0 + uSmear*min(length(drag)*2.5, 0.5);
vec3 col = 1.0 - (1.0-uBg)*exp(-light);
outColor = vec4(col, 1.0);
}`;
const GRAIN_FS = `#version 300 es
precision highp float;
uniform sampler2D uGlow; uniform vec2 uRes; uniform float uGrain; uniform float uSeed; uniform float uHue; uniform float uSaturation;
out vec4 outColor;
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec3 grade(vec3 c){ vec3 yiq = mat3(0.299,0.596,0.211,0.587,-0.274,-0.523,0.114,-0.322,0.312)*c; float cs=cos(uHue), sn=sin(uHue); yiq.yz = mat2(cs,sn,-sn,cs)*yiq.yz*uSaturation; return mat3(1.0,1.0,1.0,0.956,-0.272,-1.106,0.621,-0.647,1.703)*yiq; }
void main(){
vec2 uv = gl_FragCoord.xy / uRes; vec3 col = grade(texture(uGlow, uv).rgb);
float n = hash(gl_FragCoord.xy + uSeed*91.7) + hash(gl_FragCoord.xy*1.37 - uSeed*47.3) - 1.0;
float lum = dot(col, vec3(0.299,0.587,0.114));
col += n*uGrain*(0.35 + lum*(1.0-lum)*2.6);
outColor = vec4(col, 1.0);
}`;
const hexToRgb = (hex) => { let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const gradeFor = (color) => { const [r, g, b] = hexToRgb(color); const i = .596 * r - .274 * g - .322 * b, q = .211 * r - .523 * g + .312 * b; return { turn: Math.atan2(q, i) - 2.311, chroma: Math.min(Math.hypot(i, q) / .2, 1) }; };
const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
const wave = (t, ph) => Math.sin(t + ph) - Math.sin(ph);
const ss = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

export function ArcLight(root, canvas, cfg) {
  cfg = Object.assign({ backgroundColor: '#14161A', color: '#C8F031', saturation: 1, intensity: .92, softness: 1.05, speed: .5, flow: .9, grain: .05, interactive: true, smearStrength: 1, smearRadius: .1, reducedMotion: false }, cfg || {});
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const floatTargets = !!gl.getExtension('EXT_color_buffer_float');
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const link = (fs) => { const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, QUAD_VS)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  let fieldP, glowP, grainP;
  try { fieldP = link(FIELD_FS); glowP = link(GLOW_FS); grainP = link(GRAIN_FS); } catch (e) { console.warn('ArcLight', e); return null; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const mk = () => { const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); return { tex, fbo }; };
  const size = (t, w, h, f) => { gl.bindTexture(gl.TEXTURE_2D, t.tex); if (f) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const glowT = mk(); let fR = mk(), fW = mk();
  const u = (p, n) => gl.getUniformLocation(p, n);
  const FU = {}; ['uField','uRes','uToUv','uAdvect','uDecay','uPointer','uStir','uRadius','uAspect'].forEach(n => FU[n] = u(fieldP, n));
  const GU = {}; ['uRes','uAspect','uScale','uPts','uE','uWidths','uCoreE','uGlowE','uHaloE','uBg','uField','uSmear'].forEach(n => GU[n] = u(glowP, n));
  const RU = {}; ['uGlow','uRes','uGrain','uSeed','uHue','uSaturation'].forEach(n => RU[n] = u(grainP, n));
  const coreE = new Float32Array(RIBBONS.flatMap(r => r.core)), glowE = new Float32Array(RIBBONS.flatMap(r => r.glow)), haloE = new Float32Array(RIBBONS.flatMap(r => r.halo));
  const widths = new Float32Array(RC * 3), pts = new Float32Array(RC * SAMPLES * 2), energy = new Float32Array(RC * SAMPLES);
  const ctrl = RIBBONS.map(r => r.spine.map(([x, y]) => [(x - .5) * REF_ASPECT, .5 - y])), moved = ctrl.map(c => c.map(p => [p[0], p[1]]));
  let width = 1, height = 1, gW = 1, gH = 1, fWd = 1, fHt = 1, aspect = 1, scale = 1, stirred = false, settle = 0;
  const resize = () => { const r = root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    width = Math.max(1, Math.round(r.width * dpr)); height = Math.max(1, Math.round(r.height * dpr)); canvas.width = width; canvas.height = height;
    aspect = width / height; scale = Math.max(aspect / REF_ASPECT, 1); gW = Math.max(1, Math.round(width * GLOW_SCALE)); gH = Math.max(1, Math.round(height * GLOW_SCALE));
    fHt = Math.min(FIELD_HEIGHT, gH); fWd = Math.max(1, Math.round(fHt * aspect)); size(glowT, gW, gH, false); if (floatTargets) { size(fR, fWd, fHt, true); size(fW, fWd, fHt, true); } stirred = false; };
  const ptr = { u: .5, v: .5, x: 0, y: 0, dx: 0, dy: 0, inside: false, fresh: true };
  let clock = 0, last = 0;
  const shape = (time) => { for (let r = 0; r < RC; r++) { const rb = RIBBONS[r], sway = cfg.flow * rb.sway, base = ctrl[r], out = moved[r];
      for (let i = 0; i < base.length; i++) { out[i][0] = base[i][0] + sway * (.04 * wave(time * .38, i * .5 + r * 2.1) + .02 * wave(time * .61, i * .85 + r * 1.3)); out[i][1] = base[i][1] + sway * (.035 * wave(time * .33, i * .6 + r * 1.7 + .6) + .015 * wave(time * .57, i * 1.05 + r)); }
      const segs = out.length - 1, off = r * SAMPLES;
      for (let s = 0; s < SAMPLES; s++) { const f = (s / (SAMPLES - 1)) * segs, i = Math.min(Math.floor(f), segs - 1), t = f - i, p0 = out[Math.max(i - 1, 0)], p1 = out[i], p2 = out[i + 1], p3 = out[Math.min(i + 2, out.length - 1)];
        pts[(off + s) * 2] = cr(p0[0], p1[0], p2[0], p3[0], t); pts[(off + s) * 2 + 1] = cr(p0[1], p1[1], p2[1], p3[1], t);
        const k = s / (SAMPLES - 1), [a0, a1, b0, b1] = rb.fade, swell = .9 + .1 * Math.sin(k * 7 - time * .8 + r * 2);
        energy[off + s] = ss(a0, a1, k) * (1 - ss(b0, b1, k)) * swell * cfg.intensity; } } };
  const stir = (dt) => { const active = floatTargets && cfg.interactive && !cfg.reducedMotion, moving = active && ptr.inside && (ptr.dx || ptr.dy);
    if (moving) { stirred = true; settle = 0; } else if (stirred) { settle += dt; if (settle > SMEAR_HALF_LIFE * 8 || !active) { stirred = false; size(fR, fWd, fHt, true); } }
    if (!stirred) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fW.fbo); gl.viewport(0, 0, fWd, fHt); gl.useProgram(fieldP); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fR.tex);
    gl.uniform1i(FU.uField, 0); gl.uniform2f(FU.uRes, fWd, fHt); gl.uniform2f(FU.uToUv, scale / aspect, scale); gl.uniform1f(FU.uAdvect, SMEAR_ADVECT * dt); gl.uniform1f(FU.uDecay, Math.pow(.5, dt / SMEAR_HALF_LIFE));
    gl.uniform2f(FU.uPointer, ptr.u, ptr.v); const gain = moving ? cfg.smearStrength * .9 : 0; gl.uniform2f(FU.uStir, ptr.dx * gain, ptr.dy * gain); gl.uniform1f(FU.uRadius, cfg.smearRadius * scale); gl.uniform1f(FU.uAspect, aspect);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); [fR, fW] = [fW, fR]; };
  const draw = (time) => { const soft = Math.max(cfg.softness, .2); shape(time); for (let r = 0; r < RC; r++) for (let k = 0; k < 3; k++) widths[r * 3 + k] = RIBBONS[r].widths[k] * soft;
    gl.bindFramebuffer(gl.FRAMEBUFFER, glowT.fbo); gl.viewport(0, 0, gW, gH); gl.useProgram(glowP); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fR.tex);
    gl.uniform1i(GU.uField, 0); gl.uniform1f(GU.uSmear, stirred ? 1 : 0); gl.uniform2f(GU.uRes, gW, gH); gl.uniform1f(GU.uAspect, aspect); gl.uniform1f(GU.uScale, scale);
    gl.uniform2fv(GU.uPts, pts); gl.uniform1fv(GU.uE, energy); gl.uniform3fv(GU.uWidths, widths); gl.uniform3fv(GU.uCoreE, coreE); gl.uniform3fv(GU.uGlowE, glowE); gl.uniform3fv(GU.uHaloE, haloE); gl.uniform3fv(GU.uBg, hexToRgb(cfg.backgroundColor));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.useProgram(grainP); gl.bindTexture(gl.TEXTURE_2D, glowT.tex);
    gl.uniform1i(RU.uGlow, 0); gl.uniform2f(RU.uRes, width, height); gl.uniform1f(RU.uGrain, cfg.grain); const g = gradeFor(cfg.color); gl.uniform1f(RU.uHue, g.turn); gl.uniform1f(RU.uSaturation, cfg.saturation * g.chroma);
    gl.uniform1f(RU.uSeed, cfg.reducedMotion ? 0 : Math.floor(time * 24) % 97); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  let raf = 0, onscreen = false, dead = false;
  const frame = (now) => { raf = 0; const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 60; last = now; clock += dt * cfg.speed; stir(dt); ptr.dx = 0; ptr.dy = 0; draw(clock); schedule(); };
  const schedule = () => { if (dead || raf || !onscreen || document.hidden || cfg.reducedMotion) return; raf = requestAnimationFrame(frame); };
  const onMove = (e) => { const r = root.getBoundingClientRect(); let ux = (e.clientX - r.left) / r.width; const uy = 1 - (e.clientY - r.top) / r.height; if (cfg.mirror) ux = 1 - ux;
    ptr.inside = ux >= 0 && ux <= 1 && uy >= 0 && uy <= 1; if (!ptr.inside) { ptr.fresh = true; return; }
    const x = ((ux - .5) * aspect) / scale, y = (uy - .5) / scale; if (!ptr.fresh) { ptr.dx += x - ptr.x; ptr.dy += y - ptr.y; } ptr.fresh = false; ptr.u = ux; ptr.v = uy; ptr.x = x; ptr.y = y; };
  window.addEventListener('pointermove', onMove, { passive: true });
  const io = new IntersectionObserver((es) => { onscreen = es.some(e => e.isIntersecting); last = 0; schedule(); }, { rootMargin: '160px' }); io.observe(root);
  const ro = new ResizeObserver(() => { if (!dead) { resize(); draw(clock); } }); ro.observe(root);
  const onVis = () => { last = 0; schedule(); };
  document.addEventListener('visibilitychange', onVis);
  resize(); draw(clock); schedule();
  return { cfg, redraw: () => draw(clock),
    destroy() { dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; io.disconnect(); ro.disconnect();
      window.removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
      const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } };
}
