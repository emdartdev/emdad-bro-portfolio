import * as THREE from 'three';
import { sky, type Base } from './base.ts';
import { hour, NOISE } from './facade.ts';
import { rain } from './weather.ts';

/** One hour of a day: the sky, the sun, the air, the sea and how the whole picture is coloured. */
export type Hour = { top: string; mid: string; low: string; at: readonly [number, number, number]; sun: string; power: number; sky: string; ground: string; fill: number; night: number; wet: number; cloud: number; stars: number; fog: number; deep: string; up: string; shade: string; light: string; exposure: number; glow: number; drops: number };
export const hours = {
  dawn: { top: '#5a86c4', mid: '#f3bfae', low: '#ffe2b8', at: [0.86, 0.3, 0.35], sun: '#ffcf9a', power: 3.4, sky: '#f0ccc6', ground: '#7d6a70', fill: 1.05, night: 0.2, wet: 0.3, cloud: 0.7, stars: 0.05, fog: 430, deep: '#2f6480', up: '#f2b8a0', shade: '#e8ecff', light: '#fff6e8', exposure: 0.95, glow: 0.32, drops: 0 },
  morning: { top: '#3b8ed0', mid: '#93cdec', low: '#e6f1ea', at: [0.62, 0.55, 0.42], sun: '#fff0d2', power: 3.6, sky: '#c6e4f6', ground: '#a08a6c', fill: 0.95, night: 0, wet: 0.08, cloud: 0.7, stars: 0, fog: 600, deep: '#12667e', up: '#6fb4d8', shade: '#eaf0ff', light: '#fffaf0', exposure: 0.95, glow: 0.24, drops: 0 },
  noon: { top: '#2a7cc8', mid: '#74bce6', low: '#d6ecf0', at: [-0.35, 0.86, 0.36], sun: '#fff6e2', power: 3.7, sky: '#bfe0f5', ground: '#a48f70', fill: 0.95, night: 0, wet: 0, cloud: 0.62, stars: 0, fog: 660, deep: '#0d6078', up: '#5fa8d0', shade: '#eaf1ff', light: '#fffbf2', exposure: 0.92, glow: 0.2, drops: 0 },
  gold: { top: '#3f74b4', mid: '#f0b880', low: '#ffe0a4', at: [-0.86, 0.36, -0.36], sun: '#ffc070', power: 4.1, sky: '#d8c4c0', ground: '#8a6a50', fill: 0.9, night: 0.12, wet: 0, cloud: 0.75, stars: 0, fog: 520, deep: '#2a5470', up: '#f0b070', shade: '#ece6ff', light: '#fff4e0', exposure: 0.95, glow: 0.34, drops: 0 },
  dusk: { top: '#2e2c6c', mid: '#bd5a92', low: '#ffa870', at: [-0.92, 0.24, -0.3], sun: '#ff9f68', power: 3.5, sky: '#ae9ed6', ground: '#5c5068', fill: 1.2, night: 0.66, wet: 0.1, cloud: 0.85, stars: 0.15, fog: 460, deep: '#2c2f66', up: '#d0689c', shade: '#e2dcff', light: '#fff0e2', exposure: 0.97, glow: 0.42, drops: 0 },
  night: { top: '#060a1e', mid: '#142048', low: '#352f66', at: [0.5, 0.62, 0.45], sun: '#93aaff', power: 0.95, sky: '#6274c8', ground: '#3a3252', fill: 1.65, night: 1, wet: 0.35, cloud: 0.35, stars: 1, fog: 400, deep: '#07132c', up: '#1d2a58', shade: '#d6e0ff', light: '#fff4e6', exposure: 1.2, glow: 0.6, drops: 0 },
  rain: { top: '#28333f', mid: '#4a5a66', low: '#8596a0', at: [0.4, 0.75, 0.4], sun: '#c0d0dc', power: 1.1, sky: '#9ab0c0', ground: '#4a4a4c', fill: 1.55, night: 0.45, wet: 1, cloud: 1, stars: 0, fog: 290, deep: '#1c3440', up: '#566a78', shade: '#dce8f6', light: '#fbf8f0', exposure: 1.05, glow: 0.42, drops: 1 },
  storm: { top: '#0d131c', mid: '#28343e', low: '#505c62', at: [0.3, 0.8, -0.4], sun: '#a8c0c4', power: 0.9, sky: '#7f969e', ground: '#3c403e', fill: 1.55, night: 0.9, wet: 1, cloud: 1, stars: 0, fog: 220, deep: '#14272e', up: '#465559', shade: '#dce8ec', light: '#f8f6ea', exposure: 1.14, glow: 0.52, drops: 1.6 },
} satisfies Record<string, Hour>;
export type HourId = keyof typeof hours;

/** The sea in one picture: waves, the path of the sun and foam. `shore` is where the land ends (x) and between which z. */
export function sea(shore?: readonly [x: number, z0: number, z1: number], size = 3200): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({ uniforms: { uN: hour.noise, t: hour.t, deep: { value: new THREE.Color('#0c3550') }, up: { value: new THREE.Color('#ff9a78') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color('#fff') }, haze: { value: new THREE.Color('#fff') }, far: { value: 500 }, rough: { value: 0.2 }, shine: { value: 0.85 }, shore: { value: new THREE.Vector3(...(shore ?? [1e5, 0, 0])) } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t, far, rough, shine; uniform vec3 deep, up, sun, sunC, haze, shore; varying vec3 w;\n${NOISE}
      float H(vec2 p){ return n2(p * 0.11 + vec2(t * 0.16, t * 0.1)) * 1.6 + n2(p * 0.33 - vec2(t * 0.34, -t * 0.21)) * 0.6 + n2(p * 0.95 + vec2(-t * 0.6, t * 0.5)) * 0.22; }
      void main(){ vec3 v = cameraPosition - w; float d = length(v); v /= d; float e = 0.35 + d * 0.006, k = (0.34 + rough * 0.7) / (1.0 + d * 0.006); vec2 p = w.xz; float a = H(p); vec3 n = normalize(vec3((a - H(p + vec2(e, 0.0))) / e * k * 2.0, 1.0, (a - H(p + vec2(0.0, e))) / e * k * 2.0)); float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0); vec3 rf = reflect(-v, n); vec3 air = mix(haze, up, clamp(rf.y * 1.4, 0.0, 1.0));
        float off = shore.x - w.x, side = step(shore.y, w.z) * step(w.z, shore.z); vec3 low = mix(deep, vec3(0.16, 0.62, 0.62) * (0.25 + 0.75 * haze.g), smoothstep(46.0, 0.0, off) * side * step(0.0, off) * 0.8); vec3 c = mix(low * (0.75 + a * 0.22), air, min(fr, shine)); float s = max(dot(rf, sun), 0.0); c += sunC * (pow(s, 260.0) * 3.0 + pow(s, 30.0) * 0.16);
        if (side > 0.5 && off > -2.0) { float q = off + sin(t * 0.7 + w.z * 0.05) * 2.0 + (n2(p * 0.7) - 0.5) * 5.0, f = smoothstep(7.0, 0.0, q) + 0.7 * smoothstep(1.6, 0.0, abs(q - 12.0 - 3.0 * sin(t * 0.35 + w.z * 0.02))) * smoothstep(0.35, 0.6, n2(p * 0.4)); c = mix(c, vec3(0.92, 0.95, 0.94) * (0.35 + 0.65 * max(haze.g, 0.3)), min(f, 1.0) * 0.78); }
        float cap = smoothstep(1.72 - rough * 0.35, 1.95, a) * rough; c = mix(c, vec3(0.85), cap * 0.5 * max(haze.g, 0.12)); gl_FragColor = vec4(mix(c, haze, 1.0 - exp(-pow(d / far, 2.0) * 1.6)), 1.0);
      }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m); o.renderOrder = 4; return o;
}
/** Changes the hour of a whole game, at once or slowly, and lets rain and lightning come and go. */
export class Daylight {
  look: Hour = structuredClone(hours.noon) as Hour; id: HourId = 'noon'; dome: THREE.Mesh; sea: THREE.ShaderMaterial | null; onThunder: () => void = () => {}; onChange: ((h: Hour) => void)[] = []; private want: Hour = hours.noon; private going = 0; private drops: THREE.LineSegments; private flash = 0; private next = 5; private V = new THREE.Vector3();
  constructor(private b: Base, private o: { reach?: number; sea?: THREE.ShaderMaterial; r?: number; env?: number; near?: number; /** How much farther than usual one can see. */ clear?: number; /** Small changes to some hours, for one game. */ tune?: Partial<Record<HourId, Partial<Hour>>> } = {}) {
    const s = b.st.scene; s.fog = new THREE.Fog('#fff', 40, 500); this.dome = sky({ top: '#000', low: '#000', cloud: 0.7, stars: 0.01, r: o.r ?? 900 }); this.sea = o.sea ?? null; this.drops = rain(b.low ? 500 : 1400, '#b4c8e0', { len: 0.8, speed: 27, wind: 5, alpha: 0.34 }); this.drops.visible = false; s.add(this.dome, this.drops); this.set('noon', true);
  }
  get night() { return this.look.night; }
  set(k: HourId, now = false) { if (k === this.id && !now) return; this.id = k; this.want = { ...hours[k], ...this.o.tune?.[k] } as Hour; this.going = now ? 0 : 2.4; if (now) { this.look = structuredClone(this.want); this.apply(true); } }
  private apply(env: boolean) {
    const L = this.look, b = this.b, u = (this.dome.material as THREE.ShaderMaterial).uniforms, f = b.st.scene.fog as THREE.Fog, C = (k: string, v: string) => (u[k]!.value as THREE.Color).set(v); C('a', L.top); C('m', L.mid); C('b', L.low); C('sc', L.sun); (u['s']!.value as THREE.Vector3).set(...L.at).normalize(); u['cl']!.value = L.cloud; u['st']!.value = L.stars; f.color.set(L.low); f.near = L.fog * (this.o.near ?? 0.12); f.far = L.fog * (this.o.clear ?? 1);
    b.light({ sun: L.sun, power: L.power, sky: L.sky, ground: L.ground, fill: L.fill * (b.low ? 1.7 : 1), at: [L.at[0], Math.max(0.3, L.at[1]), L.at[2]], reach: this.o.reach ?? 55 }); hour.night.value = L.night; hour.wet.value = L.wet; const w = this.sea?.uniforms; if (w) { (w['deep']!.value as THREE.Color).set(L.deep); (w['up']!.value as THREE.Color).set(L.up); (w['haze']!.value as THREE.Color).set(L.low); (w['sun']!.value as THREE.Vector3).set(...L.at).normalize(); (w['sunC']!.value as THREE.Color).set(L.sun).multiplyScalar(Math.min(1, L.power / 2)); w['far']!.value = L.fog * 0.85; w['rough']!.value = L.wet; }
    this.drops.visible = L.drops > 0.1; ((this.drops.material as THREE.ShaderMaterial).uniforms['k']!.value as THREE.Vector4).set(0.8, 27, 4 + L.drops * 6, 0.24 * Math.min(1.5, L.drops)); b.st.post?.look({ shade: L.shade, light: L.light, colour: 1.12, contrast: 0.26, glow: L.glow, from: 0.82, edge: 0.4, aces: true, exposure: L.exposure }); for (const f2 of this.onChange) f2(L); if (env) b.air(this.dome, `#${new THREE.Color(L.ground).multiplyScalar(0.5).getHexString()}`, this.o.env ?? 0.6);
  }
  private blend(k: number) { const a = this.look as unknown as Record<string, unknown>, b = this.want as unknown as Record<string, unknown>, c = new THREE.Color(), d = new THREE.Color(); for (const key of Object.keys(b)) { const v = b[key], w = a[key]; if (typeof v === 'number') a[key] = (w as number) + (v - (w as number)) * k; else if (typeof v === 'string') a[key] = `#${c.set(w as string).lerp(d.set(v), k).getHexString()}`; else a[key] = (v as number[]).map((x, i) => (w as number[])[i]! + (x - (w as number[])[i]!) * k); } }
  /** Moves the hour on and keeps the shadows around a place. */
  step(dt: number, x: number, y: number, z: number) {
    if (this.going > 0) { this.going -= dt; this.blend(1 - Math.exp(-dt * 2.2)); if (this.going <= 0) this.look = structuredClone(this.want); this.apply(this.going <= 0); } this.b.follow(x, y, z); void this.V;
    if (this.look.drops > 1.2) { this.next -= dt; if (this.next < 0) { this.next = 5 + Math.random() * 9; this.flash = 1; this.onThunder(); } } if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 2.6); this.b.hemi.intensity = this.look.fill + (this.b.ctx.reduced ? 0.6 * this.flash : this.flash > 0.55 || (this.flash > 0.2 && this.flash < 0.36) ? 3.2 : 0); }
  }
}
