import * as THREE from 'three';
import { rng } from './kit.ts';

/* Walls, floors and stains, drawn from numbers. */
/** Shared by all walls and floors, so one change of the hour reaches every one of them. `Base` fills in the noise. */
export const hour = { night: { value: 0 }, wet: { value: 0 }, t: { value: 0 }, noise: { value: null as THREE.Texture | null } };
export const NOISE = `float h1(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.77 + p.y); }
uniform sampler2D uN; float n2(vec2 p){ return texture2D(uN, p / 64.0).r; } float fb(vec2 p){ return texture2D(uN, p / 64.0).g; }`;
/** Soft noise in a picture that repeats every 64 units: plain in red, three layers in green. Reading it is much quicker than working it out for every dot. */
export function noiseMap(): THREE.DataTexture {
  const n = 512, d = new Uint8Array(n * n * 4), r = new Float32Array(128 * 128), rnd = rng(77); for (let i = 0; i < r.length; i++) r[i] = rnd();
  const at = (x: number, y: number, m: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p: number, o: number) => r[(((o % m) + m) % m) * 128 + (((p % m) + m) % m)]!; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / 8, Y = y / 8, k = (y * n + x) * 4, one = at(X, Y, 64); d[k] = one * 255; d[k + 1] = (one * 0.55 + at(X * 2 + 7, Y * 2 + 7, 128) * 0.3 + at(X * 4 + 3, Y * 4 + 3, 128) * 0.15) * 255; d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Styles of walls: which number the shader knows them by, and the size of one window with its wall. */
export const styles = { hotel: [0, 3.6, 3.3], old: [1, 2.7, 3.2], glass: [2, 1.7, 3.6], shed: [3, 5, 4], tin: [4, 3.2, 3], bank: [5, 4, 5], plain: [6, 4, 4], box: [7, 12, 2.6] } as const;
/** Walls with windows, shops, dirt and lights that come on in the evening. All drawn from numbers, so they stay sharp from any distance. */
export function wallMat(o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms['uN'] = hour.noise; s.uniforms['uNight'] = hour.night; s.uniforms['uWet'] = hour.wet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wall; varying vec4 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = wall;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vW; uniform float uNight, uWet; vec3 gGlow; float gR, gM;\n${NOISE}
      float inBox(vec2 f, vec2 lo, vec2 hi, vec2 w){ vec2 a = smoothstep(lo - w, lo + w, f) * (1.0 - smoothstep(hi - w, hi + w, f)); return a.x * a.y; }
      void facade(inout vec3 c){
        gGlow = vec3(0.0); gR = 0.9; gM = 0.0; float st = floor(vW.z + 0.5), sd = vW.w; vec2 m = vW.xy; if (st < -0.5 || m.y < -0.01) { return; }
        vec3 base = c; float grime = fb(m * vec2(0.9, 0.22) + sd * 9.0);
        if (st > 6.5) { float rib = abs(fract(m.x * 2.4) - 0.5) * 2.0, k = clamp(fwidth(m.x) * 3.0, 0.0, 1.0); c *= mix(0.72 + 0.4 * smoothstep(0.25, 0.75, rib), 0.94, k); c = mix(c, vec3(0.3, 0.16, 0.09), smoothstep(0.62, 0.86, fb(m * vec2(1.3, 0.8) + sd * 31.0)) * 0.55); gR = 0.62; gM = 0.15; return; }
        if (st > 2.5 && st < 4.5) { float rib = abs(fract(m.x * 1.9) - 0.5) * 2.0, k = clamp(fwidth(m.x) * 2.6, 0.0, 1.0); c *= mix(0.74 + 0.36 * rib, 0.92, k); c = mix(c, vec3(0.36, 0.2, 0.12), smoothstep(0.55, 0.85, grime) * (st > 3.5 ? 0.6 : 0.35)); gR = 0.7; gM = 0.1; vec2 q = vec2(m.x / (st > 3.5 ? 3.2 : 5.0), m.y), f = vec2(fract(q.x), q.y); float w = fwidth(q.x) * 0.7, id = h1(vec2(floor(q.x), sd * 57.0)); if (st < 3.5) { float o = inBox(f, vec2(0.12, 4.4), vec2(0.88, 5.6), vec2(w, fwidth(m.y))); c = mix(c, vec3(0.16, 0.2, 0.24), o); gR = mix(gR, 0.2, o); gGlow += o * step(0.55, id) * vec3(1.0, 0.72, 0.4) * uNight * 1.1; } else { float o = inBox(f, vec2(0.3, 1.0), vec2(0.62, 2.1), vec2(w, fwidth(m.y))), d = inBox(f, vec2(0.7, 0.0), vec2(0.94, 2.1), vec2(w, fwidth(m.y))); c = mix(c, vec3(0.2, 0.32, 0.34), d * step(0.4, id)); c = mix(c, vec3(0.1), o); gGlow += o * step(0.35, id) * vec3(1.0, 0.66, 0.3) * uNight * 1.3; } return; }
        vec2 cs = st < 0.5 ? vec2(3.6, 3.3) : st < 1.5 ? vec2(2.7, 3.2) : st < 2.5 ? vec2(1.7, 3.6) : vec2(4.0, 5.0); float g0 = st < 0.5 ? 3.6 : st < 1.5 ? 3.5 : st < 2.5 ? 5.0 : 0.0; vec2 q = vec2(m.x, m.y - g0) / cs, id = floor(q), f = fract(q), w = fwidth(vec2(m.x, m.y) / cs) * 0.75; float away = clamp(max(w.x, w.y) * 1.7 - 0.25, 0.0, 1.0), r = h1(id + sd * 113.0), r2 = h1(id * 1.7 + sd * 71.0 + 4.0);
        vec2 lo = st < 0.5 ? vec2(0.1, 0.2) : st < 1.5 ? vec2(0.26, 0.26) : st < 2.5 ? vec2(0.05, 0.12) : vec2(0.3, 0.15), hi = st < 0.5 ? vec2(0.9, 0.8) : st < 1.5 ? vec2(0.74, 0.82) : st < 2.5 ? vec2(0.95, 0.95) : vec2(0.7, 0.85); float up = step(g0, m.y), win = inBox(f, lo, hi, w) * up, area = (hi.x - lo.x) * (hi.y - lo.y);
        if (st < 1.5) { c *= 0.8 + 0.3 * grime; c *= 1.0 - 0.35 * smoothstep(1.4, 0.0, m.y) * grime; }
        if (st < 0.5) { c = mix(c, c * 0.62, (1.0 - smoothstep(0.0, 0.12, f.y)) * up * (1.0 - away)); c = mix(c, vec3(0.95), smoothstep(0.9, 0.93, f.y) * up * (1.0 - away) * 0.7); }
        else if (st < 1.5) { float shut = inBox(f, vec2(0.12, 0.24), vec2(0.88, 0.84), w) * up * step(0.35, r2); c = mix(c, mix(vec3(0.1, 0.32, 0.27), vec3(0.42, 0.18, 0.12), step(0.5, h1(vec2(sd * 91.0, 2.0)))) * (0.7 + 0.5 * step(0.5, fract(f.y * 14.0)) * (1.0 - away)), shut * 0.9); c = mix(c, c * 0.45, smoothstep(0.55, 0.9, fb(vec2(m.x * 0.8, m.y * 0.16) + sd * 5.0)) * 0.55); c = mix(c, vec3(0.9, 0.85, 0.76), smoothstep(0.955, 0.965, f.y) * up * 0.5 * (1.0 - away)); }
        float lit = step(1.0 - (st < 0.5 ? 0.56 : st < 1.5 ? 0.5 : 0.42) * uNight, r); vec3 lamp = mix(vec3(1.0, 0.68, 0.34), st > 1.5 ? vec3(0.72, 0.9, 1.0) : vec3(1.0, 0.86, 0.62), step(0.55, r2)), pane = mix(vec3(0.1, 0.15, 0.2), vec3(0.26, 0.34, 0.4), st > 1.5 ? 0.8 : 0.35);
        float inner = 0.55 + 0.45 * smoothstep(lo.y, hi.y, f.y), cur = st < 1.5 ? smoothstep(0.0, 0.05, abs(f.x - mix(lo.x, hi.x, 0.25 + 0.5 * r2)) - 0.09) : step(0.25, h1(id + floor(f.x * 3.0) + 9.0)) * 0.6 + 0.4; float W = mix(win, area * up, away), L = mix(lit, 0.42 * uNight, away);
        c = mix(c, pane, W); gR = mix(gR, 0.07, W); gM = mix(gM, st > 1.5 && st < 2.5 ? 0.92 : 0.7, W); gGlow += W * L * lamp * mix(inner * cur, 0.6, away) * 1.15;
        if (st > 1.5 && st < 2.5) { float band = up * (1.0 - smoothstep(0.02, 0.1, f.y)) * (1.0 - away); c = mix(c, base * 0.7, band); }
        if (m.y < g0 && st < 2.5) { float sw = st < 0.5 ? 5.4 : st < 1.5 ? 4.05 : 6.8; float qx = m.x / sw, fx = fract(qx), sid = h1(vec2(floor(qx) + 3.0, sd * 201.0)), wx = fwidth(qx); vec2 F = vec2(fx, m.y / g0), ww = vec2(wx, fwidth(m.y) / g0); float o = inBox(F, vec2(0.07, 0.02), vec2(0.93, 0.74), ww); bool open = st < 0.5 || st > 1.5 || sid > 0.36; if (open) { vec3 li = mix(vec3(1.0, 0.75, 0.45), vec3(0.8, 0.95, 1.0), step(0.75, sid)), room = li * (0.5 + 0.3 * F.y); float haze_ = clamp(fwidth(m.x) * 6.0, 0.0, 1.0);
          if (st > 0.5 && st < 1.5) { vec2 S = vec2(m.x * 4.6, (m.y - 0.75) * 2.3), I = floor(S), G = fract(S); float a1 = h1(I + sd * 17.0), it = step(abs(G.x - 0.5), 0.26 + 0.2 * a1) * step(0.1, G.y) * step(G.y, 0.35 + 0.55 * h1(I * 1.3 + 5.0)) * step(0.0, S.y); vec3 goods = 0.3 + 0.55 * cos(6.283 * (a1 * 1.7 + vec3(0.0, 0.33, 0.62)) + 0.6); room = mix(room, max(goods, 0.05) * li, it * 0.85 * (1.0 - haze_)); room *= 1.0 - 0.6 * step(G.y, 0.08) * step(0.0, S.y) * (1.0 - haze_); room *= mix(0.45, 1.0, step(0.75, m.y)); }
          else { float mu = fract(m.x / 1.36); room *= 0.75 + 0.55 * smoothstep(0.35, 1.0, F.y) + 0.8 * smoothstep(0.06, 0.0, abs(fract(m.x / 2.72 + 0.25) - 0.5) - 0.07) * smoothstep(0.86, 0.9, F.y / 0.74); room *= 1.0 - 0.75 * (smoothstep(0.03, 0.02, mu) + smoothstep(0.97, 0.98, mu)) * (1.0 - haze_ * 0.6); }
          c = mix(c, vec3(0.09, 0.09, 0.1) + 0.3 * room, o); gR = mix(gR, 0.22, o); gGlow += o * room * (0.14 + 0.92 * uNight); } else c = mix(c, mix(vec3(0.3, 0.42, 0.5), vec3(0.5, 0.36, 0.22), sid * 2.5) * (0.6 + 0.4 * step(0.5, fract(m.y * 6.0)) * (1.0 - away)), o); }
      }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfacade(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * gR; roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, uWet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(metalness, gM);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;');
  }; m.customProgramCacheKey = () => 'salt-wall'; return m;
}
export type Style = keyof typeof styles; const C = new THREE.Color();
/** Collects walls with their own window grid. One mesh for each part of the city, so what is out of sight costs nothing. */
export class Walls {
  private sets = new Map<string, { p: number[]; n: number[]; c: number[]; w: number[] }>(); private seed = 1;
  private quad(key: string, v: number[][], n: number[], w: number[][], c: string, st: number, dark = 1) { let s = this.sets.get(key); if (!s) this.sets.set(key, (s = { p: [], n: [], c: [], w: [] })); C.set(c).multiplyScalar(dark); for (const i of [0, 1, 2, 0, 2, 3]) { s.p.push(...v[i]!); s.n.push(...n); s.c.push(C.r, C.g, C.b); s.w.push(w[i]![0]!, w[i]![1]!, st, this.seed); } }
  /** `st` null makes plain sides. `up` is how high the lower edge is above its street, so that upper floors do not get shop fronts. */
  box(key: string, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, c: string, st: Style | null, top = c, up = 0) {
    this.seed = ((this.seed * 1.618034) % 1) + 0.0137; const [id, cw] = st ? styles[st] : [-1, 4], h = y1 - y0 + up, fit = (w: number) => (st ? Math.max(1, Math.round(w / cw)) * cw : w), a = fit(x1 - x0), b = fit(z1 - z0);
    this.quad(key, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[0, up], [a, up], [a, h], [0, h]], c, id); this.quad(key, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[0, up], [a, up], [a, h], [0, h]], c, id); this.quad(key, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[0, up], [b, up], [b, h], [0, h]], c, id); this.quad(key, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[0, up], [b, up], [b, h], [0, h]], c, id); this.quad(key, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], top, -1, 0.75);
    if (y0 > 1) this.quad(key, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c, -1, 0.5);
  }
  done() { return [...this.sets.values()].map((s) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', s.p, 3], ['normal', s.n, 3], ['color', s.c, 3], ['wall', s.w, 4]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.computeBoundingSphere(); return g; }); }
}
/** Gives a plain coloured material the small stains, streaks and worn spots of real things. */
export function grit<T extends THREE.Material>(m: T, k = 1): T {
  m.onBeforeCompile = (s) => {
    s.uniforms['uN'] = hour.noise; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn; uniform sampler2D uN; float gG;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a = abs(vGn); bool up = a.y > a.x && a.y > a.z; vec2 p = up ? vGp.xz : a.x > a.z ? vGp.zy : vGp.xy; vec4 one = texture2D(uN, p / 21.0 + 0.37), two = texture2D(uN, (up ? p : p * vec2(1.0, 0.22)) / 5.5 + 0.11); gG = one.g * 0.5 + two.g * 0.5; float f = (gG - 0.5) * ${(0.62 * k).toFixed(3)} + (two.r - 0.5) * ${(0.1 * k).toFixed(3)}; diffuseColor.rgb *= 1.0 + f; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (gG - 0.5) * 0.5, 0.04, 1.0);');
  }; m.customProgramCacheKey = () => `grit${k}`; return m;
}
const floors = {
  tile: 'vec2 q = p / 1.25, f = abs(fract(q) - 0.5); float e = smoothstep(0.468 - w, 0.482 + w, max(f.x, f.y)), r = h1(floor(q)); c = mix(A, B, mod(floor(q.x) + floor(q.y), 2.0)) * (0.88 + 0.2 * r) * (0.76 + 0.4 * a); vec2 m = fract(q) - 0.5; float d = abs(length(m) - 0.3), petal = smoothstep(0.05 + w, 0.03, abs(length(m) - 0.2 - 0.07 * abs(sin(atan(m.x, m.y) * 4.0)))); c = mix(c, C, petal * 0.42 * (1.0 - clamp(w * 9.0, 0.0, 1.0))); c = mix(c, c * 0.42, e); c = mix(c, c * 0.62, smoothstep(0.56, 0.74, big) * 0.8); gR = 0.72 - 0.25 * r;',
  concrete: 'vec2 q = p / 3.0, f = abs(fract(q) - 0.5); c = mix(A, B, a) * (0.84 + 0.24 * fine); c *= 1.0 - 0.34 * smoothstep(0.488 - w, 0.494 + w, max(f.x, f.y)); c *= 1.0 - 0.4 * smoothstep(0.03, 0.0, abs(fb(p * 0.42 + 11.0) - 0.5)) * near; c = mix(c, C, smoothstep(0.6, 0.78, big) * 0.6); gR = 0.92;',
  road: 'c = mix(A, B, a * 0.6) * (0.85 + 0.3 * fine); c = mix(c, A * 0.7, smoothstep(0.6, 0.7, fb(p * 0.12 + 40.0)) * 0.8); c *= 1.0 - 0.45 * smoothstep(0.03, 0.0, abs(fb(p * 0.32 + 11.0) - 0.5)) * near; gR = 0.9;',
  brick: 'vec2 q = p / vec2(0.5, 0.25); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float gap = max(smoothstep(0.44, 0.49, f.x), smoothstep(0.38, 0.47, f.y)) * near; c = mix(A, B, mix(h1(floor(q)), 0.5, 1.0 - near)) * (0.72 + 0.42 * a); c *= 1.0 - 0.45 * gap; c = mix(c, C, smoothstep(0.58, 0.75, big) * 0.55); gR = 0.9;',
  soil: 'c = mix(A, B, smoothstep(0.35, 0.65, a * 0.6 + big * 0.4)) * (0.78 + 0.4 * fine); float peb = smoothstep(0.8, 0.88, n2(p * 5.0)) * near; c = mix(c, C, peb * 0.6); gR = 0.96;',
  grass: 'float blade = n2(p * vec2(11.0, 7.0)) * near + 0.5 * (1.0 - near); c = mix(A, B, a * 0.55 + blade * 0.45) * (0.76 + 0.42 * big); c = mix(c, C, smoothstep(0.64, 0.8, fb(p * 0.2 + 9.0)) * 0.55); gR = 0.95;',
  sand: 'float rip = sin(p.x * 2.4 + fb(p * 0.3) * 9.0) * near; c = mix(A, B, a) * (0.9 + 0.12 * fine + 0.05 * rip); c = mix(c, C, smoothstep(0.62, 0.8, big) * 0.5); gR = 0.96;',
  wood: 'vec2 q = vec2(p.x / 0.32, p.y / 2.6 + h1(vec2(floor(p.x / 0.32), 3.0))); vec2 f = abs(fract(q) - 0.5); float r = h1(floor(q)); c = mix(A, B, r) * (0.7 + 0.5 * texture2D(uN, vec2(p.x * 1.6, p.y * 0.12) + r).g); c *= 1.0 - 0.6 * max(smoothstep(0.45, 0.48, f.x), smoothstep(0.494, 0.499, f.y)) * near; gR = 0.7;',
} as const;
export type Floor = keyof typeof floors;
/** Floors and roads drawn from numbers in world space, so they stay sharp and never repeat. `extra` may change the colour `c` at the point `p` (x and z, in metres): lines on a road, a path in grass. With `lane`, the shape brings its own place on a road in the attribute `lane` (metres across, metres along), and `extra` finds it in `vLn`. `vNm` is the way the ground faces. */
export function floorMat(kind: Floor, A: string, B: string, C: string, o: { extra?: string; wet?: number; key?: string; lane?: boolean } & THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const { extra = '', wet = 0, key = '', lane = false, ...rest } = o, m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...rest }), col = [A, B, C].map((c) => ({ value: new THREE.Color(c) })), W = { value: wet }; m.userData['wet'] = W; m.userData['colours'] = col.map((c) => c.value);
  m.onBeforeCompile = (s) => {
    s.uniforms['uN'] = hour.noise; s.uniforms['uT'] = hour.t; s.uniforms['A'] = col[0]!; s.uniforms['B'] = col[1]!; s.uniforms['C'] = col[2]!; s.uniforms['uW'] = W;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNm;${lane ? ' attribute vec2 lane; varying vec2 vLn;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n${lane ? 'vLn = lane;' : ''} vNm = normal; { vec4 gp = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ngp = instanceMatrix * gp;\n#endif\nvP = (modelMatrix * gp).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vNm;${lane ? ' varying vec2 vLn;' : ''} uniform vec3 A, B, C; uniform float uW, uT; float gR;\n${NOISE}
      float ln(float d, float half_, float w){ return 1.0 - smoothstep(half_ - w, half_ + w, abs(d)); }
      vec3 land(){ vec2 p = vP.xz; float w = max(fwidth(p.x), fwidth(p.y)) * 0.8, near = 1.0 - clamp(w * 4.0, 0.0, 1.0), a = fb(p * 0.9), big = fb(p * 0.07 + 3.0), fine = mix(n2(p * 9.0), 0.5, 1.0 - near); vec3 c = A; ${floors[kind]} ${extra}
        float pud = smoothstep(0.55, 0.66, fb(p * 0.16 + 3.0)) * uW, damp = uW * (0.6 + 0.4 * a); c *= 1.0 - 0.42 * damp; gR = mix(gR, 0.32, damp); gR = mix(gR, 0.035, pud); return mix(c, c * 0.25, pud * 0.8); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= land();').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * gR;');
  }; m.customProgramCacheKey = () => `floor-${kind}-${key || extra.length}${lane ? '-lane' : ''}`; return m;
}
/** A flat sheet of ground around a point. */
export function ground(w: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.receiveShadow = true; return o; }
