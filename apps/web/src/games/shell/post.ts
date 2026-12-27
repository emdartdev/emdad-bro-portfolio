import * as THREE from 'three';
import { askPasses } from './warm.ts';

/** The look of one game. Colours are gentle multipliers around white. */
export type Grade = { /** Tint of the dark and the bright parts. */ shade?: string; light?: string; contrast?: number; colour?: number; glow?: number; /** Brightness from which light spreads, 0 to 1. */ from?: number; edge?: number; exposure?: number; aces?: boolean };
const VERT = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', LEVELS = 4;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });

/** Finishes the picture of every game: smooth edges, light that spreads, the game's own colours and a soft dark edge. Low quality skips all of it. */
export class Post {
  private main: THREE.WebGLRenderTarget; private down: THREE.WebGLRenderTarget[] = []; private up: THREE.WebGLRenderTarget[] = []; private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private bright; private blur; private rise; private last;
  /** 0 to 1. Games raise these for a moment: a hit, a boost, slow motion. */
  hurt = 0; rush = 0; fade = 0; private time = 0;
  constructor(samples: number, g: Grade = {}) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false } as const; this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
    for (let i = 0; i < LEVELS; i++) { this.down.push(new THREE.WebGLRenderTarget(4, 4, o)); if (i < LEVELS - 1) this.up.push(new THREE.WebGLRenderTarget(4, 4, o)); }
    const px = () => ({ value: new THREE.Vector2() }), tex = () => ({ value: null as THREE.Texture | null });
    this.bright = pass('varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float from; vec3 s(vec2 o){ vec3 c = min(texture2D(t, v + o * px).rgb, vec3(6.0)); float m = max(c.r, max(c.g, c.b)); return c * smoothstep(from, from + 0.35, m) / (1.0 + m * 0.25); } void main(){ gl_FragColor = vec4((s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0))) * 0.25, 1.0); }', { t: tex(), px: px(), from: { value: 0.72 } });
    this.blur = pass('varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, v).rgb * 4.0; c += texture2D(t, v - px).rgb + texture2D(t, v + px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(c / 8.0, 1.0); }', { t: tex(), px: px() });
    this.rise = pass('varying vec2 v; uniform sampler2D t, u; uniform vec2 px; void main(){ vec3 c = texture2D(t, v + vec2(-2.0, 0.0) * px).rgb + texture2D(t, v + vec2(2.0, 0.0) * px).rgb + texture2D(t, v + vec2(0.0, 2.0) * px).rgb + texture2D(t, v - vec2(0.0, 2.0) * px).rgb + 2.0 * (texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v + vec2(-px.x, px.y)).rgb); gl_FragColor = vec4(c / 12.0 + texture2D(u, v).rgb, 1.0); }', { t: tex(), u: tex(), px: px() });
    this.last = pass(`varying vec2 v; uniform sampler2D t, b; uniform vec3 shade, light; uniform float contrast, colour, glow, edge, exposure, aces, hurt, rush, fade, time;
      vec3 film(vec3 x){ x *= 0.82; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      vec3 soft(vec3 x){ vec3 over = max(x - 0.8, 0.0); return min(x, 0.8) + 0.2 * (1.0 - exp(-over * 3.2)); }
      vec3 toS(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(0.41666)) - 0.055, step(0.0031308, c)); }
      void main(){ vec2 d = v - 0.5; float r = dot(d, d); vec3 c;
        if (rush > 0.01) { c = vec3(0.0); for (int i = 0; i < 7; i++) c += texture2D(t, 0.5 + d * (1.0 - rush * 0.055 * float(i) / 6.0 * smoothstep(0.02, 0.3, r))).rgb; c /= 7.0; } else c = texture2D(t, v).rgb;
        c = c * exposure + texture2D(b, v).rgb * glow; c = aces > 0.5 ? film(c) : soft(c); c = toS(c);
        float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, colour); c *= mix(shade, light, smoothstep(0.08, 0.85, l)); c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
        c *= 1.0 - edge * smoothstep(0.12, 0.62, r); c = mix(c, vec3(0.62, 0.05, 0.04), hurt * smoothstep(0.05, 0.45, r)); c *= 1.0 - fade;
        c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 160.0; gl_FragColor = vec4(c, 1.0); }`, { t: tex(), b: tex(), shade: { value: new THREE.Vector3(1, 1, 1) }, light: { value: new THREE.Vector3(1, 1, 1) }, ...Object.fromEntries(['contrast', 'colour', 'glow', 'edge', 'exposure', 'aces', 'hurt', 'rush', 'fade', 'time'].map((k) => [k, { value: 0 }])) });
    this.look(g); this.quad.frustumCulled = false;
  }
  /** The picture the scene is drawn to. */
  get target() { return this.main; }
  /** Lets the graphics card build the passes ahead of time. */
  ask(r: THREE.WebGLRenderer) { askPasses(r, this.quad, this.cam, [this.bright, this.blur, this.rise], this.down[0]!); askPasses(r, this.quad, this.cam, [this.last], null); }
  look(g: Grade) { const u = this.last.uniforms, rgb = (c: string, to: THREE.IUniform) => { const n = parseInt(c.slice(1), 16); (to.value as THREE.Vector3).set((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255).multiplyScalar(1.02); }; rgb(g.shade ?? '#f4f3ff', u['shade']!); rgb(g.light ?? '#fffaf2', u['light']!); u['contrast']!.value = g.contrast ?? 0.28; u['colour']!.value = g.colour ?? 1.1; u['glow']!.value = g.glow ?? 0.32; u['edge']!.value = g.edge ?? 0.42; u['exposure']!.value = g.exposure ?? 1; u['aces']!.value = g.aces ? 1 : 0; this.bright.uniforms['from']!.value = g.from ?? 0.72; }
  size(w: number, h: number) { this.main.setSize(w, h); this.down.forEach((d, i) => { const k = 2 ** (i + 1), a = Math.max(2, Math.round(w / k)), b = Math.max(2, Math.round(h / k)); d.setSize(a, b); this.up[i]?.setSize(a, b); }); }
  private put(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(to); r.render(this.quad, this.cam); }
  render(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, dt = 0) {
    r.setRenderTarget(this.main); r.render(scene, cam); const info = { ...r.info.render }, shadows = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const step = (m: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) => { m.uniforms['t']!.value = from.texture; (m.uniforms['px']!.value as THREE.Vector2).set(1 / from.width, 1 / from.height); this.put(r, m, to); };
    if (this.last.uniforms['glow']!.value > 0) { step(this.bright, this.main, this.down[0]!); for (let i = 1; i < LEVELS; i++) step(this.blur, this.down[i - 1]!, this.down[i]!); for (let i = LEVELS - 2; i >= 0; i--) { this.rise.uniforms['u']!.value = this.down[i]!.texture; step(this.rise, this.up[i + 1] ?? this.down[i + 1]!, this.up[i]!); } }
    const u = this.last.uniforms; this.time = (this.time + dt) % 10; u['t']!.value = this.main.texture; u['b']!.value = this.up[0]!.texture; u['hurt']!.value = this.hurt; u['rush']!.value = this.rush; u['fade']!.value = this.fade; u['time']!.value = this.time; this.put(r, this.last, null); r.shadowMap.autoUpdate = shadows; Object.assign(r.info.render, info);
  }
  dispose() { for (const t of [this.main, ...this.down, ...this.up]) t.dispose(); for (const m of [this.bright, this.blur, this.rise, this.last]) m.dispose(); this.quad.geometry.dispose(); }
}

/** Each game's own colours, from its story: hot asphalt, monsoon green, evening gold. */
export const grades: Record<string, Grade> = {
  'emd-theft-auto': { shade: '#e2dcff', light: '#fff0e2', colour: 1.12, contrast: 0.26, glow: 0.42, from: 0.82, edge: 0.4, aces: true, exposure: 0.95 },
  'highway-hungama': { shade: '#e8eaff', light: '#fff4e0', colour: 1.14, contrast: 0.28, glow: 0.3, from: 0.82, edge: 0.42, aces: true, exposure: 0.95 },
  'potka-panic': { shade: '#efe8ff', light: '#fff6e6', colour: 1.16, contrast: 0.24, glow: 0.3, from: 0.86, edge: 0.34, aces: true, exposure: 0.98 },
  'goli-runner': { shade: '#e8e6ff', light: '#fff4dc', colour: 1.16, contrast: 0.26, glow: 0.32, from: 0.84, edge: 0.36, aces: true, exposure: 1 },
  blockwright: { shade: '#eef4ff', light: '#fffaf0', colour: 1.14, contrast: 0.24, glow: 0.16, from: 0.86, edge: 0.3 },
  'cube-friends': { shade: '#f6f0ff', light: '#fff8f2', colour: 1.16, contrast: 0.2, glow: 0.12, from: 0.94, edge: 0.26, exposure: 0.9 },
  'checkpoint-city': { shade: '#e4e6ff', light: '#fff6ec', colour: 1.06, contrast: 0.22, glow: 0.3, from: 0.88, edge: 0.4, aces: true, exposure: 0.88 },
  'monsoon-nitro': { shade: '#e4eeff', light: '#fff5e6', colour: 1.18, contrast: 0.32, glow: 0.4, from: 0.74, edge: 0.4 },
  'rooftop-kings': { shade: '#f0e4ff', light: '#fff4e8', colour: 1.14, contrast: 0.28, glow: 0.3, from: 0.92, edge: 0.4, exposure: 0.95 },
  'rickshaw-raptors': { shade: '#ebe2ff', light: '#fff3ea', colour: 1.16, contrast: 0.28, glow: 0.36, from: 0.84, edge: 0.42 },
  'steel-delta': { shade: '#e2ecff', light: '#fff1e4', colour: 1.08, contrast: 0.34, glow: 0.46, from: 0.68, edge: 0.5 },
  'last-island': { shade: '#e8f2ff', light: '#fffaf0', colour: 1.14, contrast: 0.26, glow: 0.2, from: 0.86, edge: 0.32 },
  'bamboo-fort': { shade: '#eef6ea', light: '#fffaec', colour: 1.16, contrast: 0.24, glow: 0.18, from: 0.86, edge: 0.34 },
  'golden-paddy': { shade: '#f2f6e8', light: '#fff9e6', colour: 1.18, contrast: 0.22, glow: 0.2, from: 0.84, edge: 0.32 },
};
