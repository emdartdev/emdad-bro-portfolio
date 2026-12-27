import * as THREE from 'three';
import { hour } from './facade.ts';
import { Mold, type At } from './mold.ts';

/* Village buildings of bamboo mats, straw, clay tiles and tin. The patterns are worked out in the shader from the shape itself, so a whole house is still one draw call. */
const stuffs = { plain: 0, mat: 1, thatch: 2, tile: 3, tin: 4, glow: 5, cloth: 6, clay: 7, cane: 8, plank: 9 } as const;
export type Stuff = keyof typeof stuffs;
const D = 180 / Math.PI, CANE = ['#d8bc62', '#c4a850', '#e2cc7a'] as const;
export class Craft extends Mold {
  constructor() { super(); this.kind = 0; }
  as(s: Stuff): this { this.kind = stuffs[s]; return this; }
  /** A bamboo pole between two points, with its knots. */
  pole(a: readonly [number, number, number], b: readonly [number, number, number], r = 0.05, c?: string): this {
    const was = this.kind, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x / l, y / l, z / l)), put = (g: THREE.BufferGeometry, col: string) => this.add(g.applyQuaternion(q).translate(a[0], a[1], a[2]), col); this.as('cane');
    put(new THREE.CylinderGeometry(r * 0.92, r, l, 8).translate(0, l / 2, 0), c ?? CANE[Math.abs(Math.round(a[0] * 7 + a[2] * 3 + b[1] * 5)) % 3]!); for (let i = 0.42; i < l - 0.08; i += 0.55) put(new THREE.CylinderGeometry(r * 1.13, r * 1.13, 0.035, 8, 1).translate(0, i, 0), '#96803a'); this.kind = was; return this;
  }
  /** A rope wound around a place where poles meet. */
  knot(x: number, y: number, z: number, r = 0.08): this { const was = this.kind; this.as('plain'); this.cyl(r, r, r * 1.3, '#8a6a3e', x, y, z, {}, 8); this.kind = was; return this; }
  /** A wall of woven mat in a bamboo frame. `a` in degrees: the way its front looks. */
  panel(w: number, h: number, x: number, y: number, z: number, a = 0, c = '#d9bd7c'): this {
    const t = a / D, s = Math.sin(t), k = Math.cos(t), at = (u: number, v: number, f: number): [number, number, number] => [x + k * u + s * f, y + v, z - s * u + k * f], was = this.kind; this.as('mat').box(w, h, 0.05, c, x, y + h / 2, z, { r: [0, a, 0] }); for (const v of [0.03, h - 0.03]) this.pole(at(-w / 2, v, 0.035), at(w / 2, v, 0.035), 0.028); for (const u of [-w / 2, 0, w / 2]) this.pole(at(u, 0, 0.03), at(u, h, 0.03), 0.026); this.kind = was; return this;
  }
  /** The curved four-sided roof of Bengal: high in the middle of each edge, low at the corners. */
  chala(w: number, d: number, h: number, y: number, s: Stuff, c: string, o: { drop?: number; x?: number; z?: number; edge?: string; n?: number } = {}): this {
    const N = o.n ?? 8, drop = o.drop ?? 0.22, p: number[] = [], H = (a: number, b: number) => { const m = Math.max(Math.abs(a), Math.abs(b)), t = Math.min(Math.abs(a), Math.abs(b)); return h * (1 - m ** 1.25) - drop * t * t * m; }, V = (i: number, j: number, low = 0): [number, number, number] => { const a = (i / N) * 2 - 1, b = (j / N) * 2 - 1; return [(a * w) / 2, H(a, b) - low, (b * d) / 2]; }, tri = (...q: [number, number, number][]) => { for (const v of q) p.push(...v); }, was = this.kind;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = V(i, j), b = V(i + 1, j), e = V(i, j + 1), f = V(i + 1, j + 1), X = i + 0.5 - N / 2, Z = j + 0.5 - N / 2; if (X * Z > 0) tri(a, e, f, a, f, b); else tri(a, e, b, b, e, f); } const T = 0.09; for (let i = 0; i < N; i++) { tri(V(i, N), V(i, N, T), V(i + 1, N, T), V(i, N), V(i + 1, N, T), V(i + 1, N)); tri(V(i + 1, 0), V(i + 1, 0, T), V(i, 0, T), V(i + 1, 0), V(i, 0, T), V(i, 0)); tri(V(N, i + 1), V(N, i + 1, T), V(N, i, T), V(N, i + 1), V(N, i, T), V(N, i)); tri(V(0, i), V(0, i, T), V(0, i + 1, T), V(0, i), V(0, i + 1, T), V(0, i + 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); this.as(s).add(g, c, o.x ?? 0, y, o.z ?? 0); const E = o.edge ?? '#a8823e'; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { const a = V(i * N, j * N, -0.02); this.pole([(o.x ?? 0) + a[0] * 0.98, y + a[1], (o.z ?? 0) + a[2] * 0.98], [(o.x ?? 0), y + h + 0.03, (o.z ?? 0)], 0.035, E); } this.kind = was; return this;
  }
  /** Two slopes over a ridge along x, thick at the edge, with crossed poles at both ends. */
  gable(w: number, d: number, h: number, y: number, s: Stuff, c: string, o: { x?: number; z?: number; a?: number; ends?: string | null; thick?: number } = {}): this {
    const was = this.kind, A = o.a ?? 0, t = A / D, X = o.x ?? 0, Z = o.z ?? 0, T = o.thick ?? (s === 'thatch' ? 0.14 : 0.05), l = Math.hypot(d / 2, h), sl = Math.atan2(h, d / 2), at = (u: number, v: number, f: number): [number, number, number] => [X + Math.cos(t) * u + Math.sin(t) * f, y + v, Z - Math.sin(t) * u + Math.cos(t) * f]; this.as(s); for (const k of [-1, 1]) this.add(new THREE.BoxGeometry(w, T, l + 0.12, 1, 1, 1).translate(0, T / 2, 0).rotateX(k * sl).translate(0, h / 2 - 0.03, (k * d) / 4).rotateY(t), c, X, y, Z);
    if (o.ends !== null) { this.as('mat'); for (const k of [-1, 1]) { const g = new THREE.BufferGeometry(), q = w * 0.45 * k, e = d * 0.43; g.setAttribute('position', new THREE.Float32BufferAttribute(k > 0 ? [q, 0, e, q, 0, -e, q, h * 0.9, 0] : [q, 0, -e, q, 0, e, q, h * 0.9, 0], 3)); g.computeVertexNormals(); this.add(g.rotateY(t), o.ends ?? '#cfae6a', X, y, Z); } } this.pole(at(-w / 2 - 0.05, h + T * 0.9, 0), at(w / 2 + 0.05, h + T * 0.9, 0), 0.045); for (const k of [-1, 1]) for (const e of [-1, 1]) this.pole(at(k * w * 0.49, -0.02, (e * d) / 2), at(k * w * 0.49, h * 1.32 + T, -e * d * 0.14), 0.03); this.kind = was; return this;
  }
  /** A flag that moves in the wind, on a pole. */
  flag(x: number, y: number, z: number, h: number, c: string, w = 0.6): this { const was = this.kind; this.pole([x, y, z], [x, y + h, z], 0.03); this.as('cloth').add(new THREE.PlaneGeometry(w, w * 0.6, 5, 2).translate(w / 2, 0, 0), c, x, y + h - w * 0.32, z).add(new THREE.PlaneGeometry(w, w * 0.6, 5, 2).rotateY(Math.PI).translate(w / 2, 0, -0.004), c, x, y + h - w * 0.32, z); this.as('plain').ball(0.05, '#ffd45e', x, y + h + 0.03, z, {}, 8); this.kind = was; return this; }
  /** A lantern that shines at night. */
  lamp(x: number, y: number, z: number, r = 0.09, c = '#ffd27a'): this { const was = this.kind; this.as('glow').cyl(r * 0.8, r, r * 2, c, x, y, z, {}, 8); this.as('plain').cyl(r * 0.3, r * 1.1, r * 0.5, '#4a3626', x, y + r * 1.2, z, {}, 8).cyl(r * 0.9, r * 0.9, r * 0.25, '#4a3626', x, y - r * 1.05, z, {}, 8); this.kind = was; return this; }
  pot(x: number, y: number, z: number, r: number, c = '#b8603f'): this { const was = this.kind; this.as('clay').spin([[0, 0], [r * 0.6, 0], [r, r * 0.7], [r * 0.86, r * 1.3], [r * 0.5, r * 1.6], [r * 0.66, r * 1.8], [r * 0.5, r * 1.78]], c, x, y, z, {}, 12); this.kind = was; return this; }
  /** Leaves that do not need a picture: for small plants seen from above. */
  leaf(l: number, w: number, c: string, x: number, y: number, z: number, at: At = {}): this { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w / 2, l * 0.04, l * 0.4, 0, -l * 0.12, l, 0, 0, 0, 0, -l * 0.12, l, -w / 2, l * 0.04, l * 0.4, 0, 0, 0, 0, -l * 0.12, l, w / 2, l * 0.04, l * 0.4, 0, 0, 0, -w / 2, l * 0.04, l * 0.4, 0, -l * 0.12, l], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 1, 0.2]).flat(), 3)); return this.add(g, c, x, y, z, at); }
}
/** The material of everything made with `Craft`. Lamps and windows shine as `hour.night` rises. */
export function craftMat(o: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, ...o }); m.onBeforeCompile = (s) => {
    s.uniforms['uN'] = hour.noise; s.uniforms['uT'] = hour.t; s.uniforms['uDark'] = hour.night;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vK; varying vec3 vGp, vGn; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal; vK = kind; if (kind > 5.5 && kind < 6.5) { float q = uT * 4.0 + position.x * 5.0 + position.y * 2.0; transformed.z += sin(q) * 0.07; transformed.y += cos(q * 0.8) * 0.02; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp, vGn; varying float vK; uniform sampler2D uN; uniform float uDark; float gG, gRough;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a = abs(vGn); bool up = a.y > a.x && a.y > a.z; vec2 p = up ? vGp.xz : a.x > a.z ? vGp.zy : vGp.xy; vec4 one = texture2D(uN, p / 21.0 + 0.37), two = texture2D(uN, p / 5.5 + 0.11); gG = one.g * 0.5 + two.g * 0.5; gRough = 0.0; float f = (gG - 0.5) * 0.5; int k = int(vK + 0.5);
        vec2 d = vGn.xz; float dl = length(d); d = dl > 0.02 ? d / dl : vec2(0.0, 1.0); float u = a.y > 0.98 ? vGp.z : dot(vGp.xz, d) + (a.y < 0.3 ? -vGp.y : 0.0), v = a.y > 0.98 ? vGp.x : dot(vGp.xz, vec2(-d.y, d.x)); vec3 c = diffuseColor.rgb;
        if (k == 1) { vec2 q = p * 6.4; float n = 1.0 - clamp(max(fwidth(q.x), fwidth(q.y)) * 1.3, 0.0, 1.0); vec2 i = floor(q), e = fract(q) - 0.5; float o = mod(i.x + i.y, 2.0), x = mix(e.y, e.x, o), y = mix(e.x, e.y, o); c *= mix(0.88, (1.12 - 1.9 * x * x) * (1.05 - 1.7 * y * y) * (o > 0.5 ? 0.86 : 1.05), n); c *= 0.92 + 0.2 * texture2D(uN, vec2(o > 0.5 ? i.x : i.y, 3.0) / 37.0).r; }
        else if (k == 2) { float st = texture2D(uN, vec2(v * 2.6, u * 0.16)).g, s2 = texture2D(uN, vec2(v * 6.1, u * 0.4) + 0.3).r, r = fract(u * 2.7 + st * 0.55); c *= (0.6 + 0.62 * st + 0.24 * s2) * (1.06 - 0.42 * smoothstep(0.66, 0.98, r)); c = mix(c, c * vec3(0.72, 0.74, 0.7), smoothstep(0.52, 0.72, one.r) * 0.55); }
        else if (k == 3) { float r = u * 4.2, row = floor(r), q = v * 4.0 + 0.5 * mod(row, 2.0); vec2 e = vec2(fract(q) - 0.5, fract(r)); float n = 1.0 - clamp(max(fwidth(q), fwidth(r)) * 1.2, 0.0, 1.0), h = fract(sin(dot(vec2(floor(q), row), vec2(12.9, 78.2))) * 43758.5), lip = smoothstep(0.72, 0.98, e.y + e.x * e.x * 0.9); c *= mix(0.92, (0.8 + 0.36 * h) * (1.1 - 0.55 * lip) * (1.0 - 1.1 * e.x * e.x), n); gRough = -0.1; }
        else if (k == 4) { float q = v * 6.5, n = 1.0 - clamp(fwidth(q) * 1.4, 0.0, 1.0); c *= mix(0.94, 0.72 + 0.5 * abs(fract(q) - 0.5) * 2.0, n); float seam = step(0.96, fract(u * 0.9)); c *= 1.0 - 0.25 * seam * n; float rust = smoothstep(0.56, 0.78, texture2D(uN, vec2(v * 0.5, u * 0.16)).g); c = mix(c, vec3(0.3, 0.13, 0.06), rust * 0.6); gRough = -0.42 * (1.0 - rust); }
        else if (k == 7) { c *= 0.94 + 0.14 * sin(vGp.y * 34.0) * (1.0 - clamp(fwidth(vGp.y) * 26.0, 0.0, 1.0)); gRough = -0.14; }
        else if (k == 8) { c *= 0.86 + 0.34 * texture2D(uN, vec2((vGp.x + vGp.z) * 2.2, vGp.y * 0.24)).g; gRough = -0.28; }
        else if (k == 9) { float q = p.x * 3.4, n = 1.0 - clamp(fwidth(q) * 1.4, 0.0, 1.0); c *= (0.8 + 0.4 * texture2D(uN, vec2(p.x * 1.7, p.y * 0.13) + floor(q) * 0.17).g) * (1.0 - 0.45 * n * smoothstep(0.44, 0.49, abs(fract(q) - 0.5))); }
        diffuseColor.rgb = c * (1.0 + f); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gRough + (gG - 0.5) * 0.4, 0.06, 1.0);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vK > 4.5 && vK < 5.5) totalEmissiveRadiance += diffuseColor.rgb * (0.25 + 2.3 * uDark);');
  }; m.customProgramCacheKey = () => 'craft'; return m;
}
