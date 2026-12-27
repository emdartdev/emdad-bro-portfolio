import * as THREE from 'three';
import type { Two } from '../guides.ts';
import { hour, noiseMap } from './facade.ts';
import { Fx } from './fx.ts';
import { el, Input, put, Stage } from './kit.ts';
import { Sound } from './sound.ts';
import { Talk, type Said, type Teller } from './talk.ts';
import type { GameContext, GameHandle } from './types.ts';
import { reading, Voice } from './voice.ts';

type Opts = { keys: Record<string, string>; buttons: readonly (readonly [string, string])[]; fov?: number; far?: number; lock?: boolean; free?: boolean; sun?: Partial<Light> };
type Light = { sun: string; power: number; sky: string; ground: string; fill: number; at: readonly [number, number, number]; reach: number };
const V = new THREE.Vector3();
/** What every one of the newer games needs: a stage, controls, effects, sound, a HUD, menus and clean closing. */
export class Base {
  st: Stage; input: Input; fx: Fx; snd: Sound; hud = el('div', 'g-hud'); panel: HTMLElement | null = null; running = false; low: boolean; sun = new THREE.DirectionalLight('#fff', 2); hemi = new THREE.HemisphereLight('#fff', '#888', 1); private sunAt = new THREE.Vector3(1, 2, 1); private notes = el('div', 'g-note'); private noteT = 0; private tags: { e: HTMLElement; p: THREE.Vector3; t: number; up: number }[] = []; private layer = el('div', 'g-tags');
  /** What the loading screen still waits for, such as the scene behind the first menu. */
  before: Promise<unknown> | null = null; onClose: (() => void)[] = []; voice: Voice; private talk: Talk | null = null;
  constructor(public root: HTMLElement, public ctx: GameContext, private o: Opts) {
    this.st = new Stage(root, ctx, o.fov ?? 55, o.far ?? 400); this.low = ctx.quality === 'low'; this.input = new Input(root, { keys: o.keys, buttons: o.buttons, ...(o.lock ? { lock: true } : {}), ...(o.free ? { free: true } : {}) }, ctx); this.fx = new Fx(this.st.scene, ctx.reduced); this.snd = new Sound(ctx.audio); this.voice = new Voice(ctx.audio, ctx.slug);
    hour.noise.value = this.st.own(noiseMap()); hour.night.value = hour.wet.value = 0;
    const r = this.st.renderer; r.shadowMap.enabled = !this.low; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; this.sun.castShadow = true; this.sun.shadow.mapSize.setScalar(ctx.quality === 'high' ? 2048 : 1024); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.st.scene.add(this.sun, this.sun.target, this.hemi); this.light(o.sun ?? {}); this.hud.append(this.layer, this.notes); root.append(this.hud);
  }
  light(o: Partial<Light>) { const s = this.sun, c = s.shadow.camera, k = o.reach ?? 22; s.color.set(o.sun ?? '#fff1d8'); s.intensity = o.power ?? 2.4; this.hemi.color.set(o.sky ?? '#cfe6ff'); this.hemi.groundColor.set(o.ground ?? '#8d7a62'); this.hemi.intensity = o.fill ?? 1.5; this.sunAt.set(...(o.at ?? [0.5, 1, 0.4])).normalize().multiplyScalar(k * 2.2); c.left = c.bottom = -k; c.right = c.top = k; c.near = 1; c.far = k * 5; c.updateProjectionMatrix(); }
  private mirror: THREE.WebGLRenderTarget | null = null;
  /** Lets shiny things and faces show the sky around them. `k` is how strongly. */
  air(s: THREE.Mesh, ground: string, k = 0.55) {
    if (this.low) return; const g = new THREE.PMREMGenerator(this.st.renderer), e = new THREE.Scene(), b = s.clone(); b.onBeforeRender = () => {}; const f = new THREE.Mesh(new THREE.CircleGeometry(250, 24).rotateX(-Math.PI / 2).translate(0, -9, 0), new THREE.MeshBasicMaterial({ color: ground })); e.add(b, f);
    const old = this.mirror; this.mirror = g.fromScene(e, 0.03, 1, 1200); old?.dispose(); if (!old) this.st.own({ dispose: () => { this.mirror?.dispose(); this.st.scene.environment = null; } }); this.st.scene.environment = this.mirror.texture; this.st.scene.environmentIntensity = k; f.geometry.dispose(); f.material.dispose(); g.dispose();
  }
  /** Keeps the shadows around what the player looks at. */
  follow(x: number, y: number, z: number) { this.sun.target.position.set(Math.round(x), y, Math.round(z)); this.sun.position.copy(this.sun.target.position).add(this.sunAt); }
  /** The words for the chosen language. */
  t(w: Two): string { return w[this.ctx.lang === 'bn' ? 1 : 0]; }
  tr(en: string, bn: string): string { return this.ctx.lang === 'bn' ? bn : en; }
  /** A number, in Bangla digits when the game speaks Bangla. */
  n(v: number | string): string { return this.ctx.lang === 'bn' ? String(v).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!) : String(v); }
  /** Tells a part of the story, then goes on. The game waits, as it does for any open panel. */
  tell(who: Record<string, Teller>, lines: readonly Said[] | undefined, done: () => void) { if (!lines?.length) { done(); return; } const d = this.open('', 'g-talk'); this.talk = new Talk(this, d, who, lines, done); }
  /** One spoken call during play, with its words on the screen. */
  call(l: Said, s = 2.4) { this.say(this.t(l.text), s); this.voice.say(l, this.ctx.lang); }
  private card: HTMLElement | null = null; private cardT = 0;
  /** Somebody on the radio during play: their face and words in a corner. The game goes on. */
  radio(w: Teller, l: Said, s = 0) { this.card?.remove(); const e = el('div', 'g-radio'), im = el('img'), d = el('div'), t = this.t(l.text); im.src = `/games/people/face/${w.face}.webp`; im.alt = ''; e.style.setProperty('--who', w.c); d.append(el('b', '', this.t(w.name)), el('p', '', t)); e.append(im, d); this.hud.append(e); this.card = e; this.cardT = s || reading(t, this.ctx.lang) + 0.8; this.voice.say(l, this.ctx.lang); }
  hush() { this.card?.remove(); this.card = null; }
  /** Opens a menu and returns the part to fill. */
  open(title: string, cls = ''): HTMLElement { if (this.talk) { this.talk = null; this.voice.stop(); } this.panel?.remove(); const p = el('div', `g-panel ${cls}`), d = el('div'); if (title) d.append(el('h2', '', title)); p.append(d); this.root.append(p); this.panel = p; this.input.active = false; this.input.clear(); this.input.unlock(); this.hud.hidden = true; if (this.input.ui) this.input.ui.hidden = true; queueMicrotask(() => { if (this.running) p.querySelector<HTMLElement>('.btn-main')?.focus(); }); return d; }
  close() { this.talk = null; this.panel?.remove(); this.panel = null; this.input.active = this.running; this.hud.hidden = false; if (this.input.ui) this.input.ui.hidden = false; if (this.running) this.input.lock(); }
  /** A short line in the middle of the screen. */
  say(t: string, s = 2.5) { this.notes.textContent = t; this.noteT = s; }
  /** Words that float up from a place in the world. */
  tag(t: string, x: number, y: number, z: number, cls = '', life = 0.8) { if (this.tags.length > 26) this.tags.shift()!.e.remove(); const e = el('b', cls, t); this.layer.append(e); this.tags.push({ e, p: new THREE.Vector3(x, y, z), t: life, up: 1.2 }); }
  /** Where a place in the world is on the screen, in CSS pixels, or null behind the camera. */
  screen(x: number, y: number, z: number): { x: number; y: number } | null { V.set(x, y, z).project(this.st.camera); return V.z > 1 ? null : { x: (V.x * 0.5 + 0.5) * this.root.clientWidth, y: (0.5 - V.y * 0.5) * this.root.clientHeight }; }
  /** Last thing in every drawn frame. */
  after(dt: number) {
    hour.t.value = (hour.t.value + dt) % 3600; this.talk?.step(dt); if (this.card && !this.panel && (this.cardT -= dt) <= 0) this.hush(); if (this.noteT > 0 && (this.noteT -= dt) <= 0) put(this.notes, ''); this.st.camera.updateMatrixWorld();
    this.tags = this.tags.filter((g) => { if ((g.t -= dt) <= 0) { g.e.remove(); return false; } g.p.y += g.up * dt; const s = this.screen(g.p.x, g.p.y, g.p.z); g.e.style.transform = s ? `translate(${s.x | 0}px,${s.y | 0}px) translate(-50%,-50%)` : 'translate(-999px)'; g.e.style.opacity = String(Math.min(1, g.t * 4)); return true; }); this.fx.draw(dt, this.st.camera);
  }
  handle(): GameHandle {
    return {
      warm: async () => { await this.before; await this.st.warm(); },
      pause: () => { this.voice.pause(); this.running = false; this.input.active = false; this.input.clear(); this.input.unlock(); this.st.stop(); },
      resume: () => { this.voice.resume(); this.running = true; this.input.active = !this.panel; if (!this.panel) this.input.lock(); this.st.start(); this.panel?.querySelector<HTMLElement>('.btn-main')?.focus(); },
      dispose: () => { this.running = false; this.st.findLut(); for (const f of this.onClose) f(); this.voice.dispose(); this.input.dispose(); this.snd.dispose(); this.st.dispose(); this.hud.remove(); this.panel?.remove(); },
    };
  }
  /** Lets the picture helper and the tests reach the running game. */
  expose(o: object) { if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) (window as unknown as { __game: unknown }).__game = Object.assign(o, { stage: this.st, base: this }); }
}

/** A sky with a sun, soft clouds and an optional night. It follows the camera. */
export function sky(o: { top: string; low: string; mid?: string; sun?: readonly [number, number, number]; sunC?: string; cloud?: number; stars?: number; r?: number }): THREE.Mesh {
  const c = (s: string) => new THREE.Color(s), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: c(o.top) }, m: { value: c(o.mid ?? o.low) }, b: { value: c(o.low) }, s: { value: new THREE.Vector3(...(o.sun ?? [0.4, 0.5, -0.8])).normalize() }, sc: { value: c(o.sunC ?? '#fff3c8') }, cl: { value: o.cloud ?? 0.5 }, st: { value: o.stars ?? 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }', // behind everything, and drawn last, so hidden parts of the sky cost nothing
    fragmentShader: `varying vec3 d; uniform vec3 a, m, b, s, sc; uniform float cl, st; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main(){ vec3 v = normalize(d); float y = max(v.y, 0.0); vec3 c = mix(b, m, smoothstep(0.0, 0.22, y)); c = mix(c, a, smoothstep(0.12, 0.75, y)); float k = max(dot(v, s), 0.0); c += sc * (pow(k, 500.0) * 1.2 + pow(k, 24.0) * 0.28 + pow(k, 5.0) * 0.12);
    if (v.y > 0.02) { vec2 p = v.xz / (v.y + 0.18) * 1.7; float f = n(p) * 0.55 + n(p * 2.3) * 0.28 + n(p * 5.1) * 0.17; c = mix(c, mix(vec3(1.0), sc, 0.35) * (0.72 + 0.35 * f), smoothstep(0.52, 0.8, f) * cl * smoothstep(0.02, 0.2, v.y)); if (st > 0.0) { vec2 q = floor(v.xz / (v.y + 0.3) * 160.0); c += step(0.9965, h(q)) * h(q + 3.0) * st; } }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(o.r ?? 300, 32, 20), m); s.renderOrder = 8; s.frustumCulled = false; s.onBeforeRender = (_r, _s, cam) => { s.position.setFromMatrixPosition(cam.matrixWorld); s.updateMatrixWorld(); s.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, s.matrixWorld); }; return s;
}
/** A bar for health, fuel and so on. */
export function bar(cls = '', label = ''): { e: HTMLElement; set: (k: number, text?: string) => void } { const e = el('div', `g-meter ${cls}`), i = el('i'), s = el('span', '', label); e.append(i, s); let was = -1; return { e, set(k, t) { k = Math.max(0, Math.min(1, k)); if (Math.abs(k - was) > 0.002) { was = k; i.style.transform = `scaleX(${k.toFixed(3)})`; } if (t !== undefined) put(s, t); } }; }
/** A drawing sheet for maps and pointers. */
export function sheet(w: number, h: number, cls: string): { e: HTMLCanvasElement; g: CanvasRenderingContext2D } { const e = el('canvas', cls); e.width = w; e.height = h; e.setAttribute('aria-hidden', 'true'); return { e, g: e.getContext('2d')! }; }
export function row(...b: HTMLElement[]) { const r = el('div', 'row'); r.append(...b); return r; }
/** A choice shown as a card. */
export function card(title: string, sub: string, f: () => void, o: { on?: boolean; done?: boolean; off?: boolean; art?: HTMLElement } = {}) { const b = el('button', `g-card${o.done ? ' done' : ''}`); b.type = 'button'; if (o.art) b.append(o.art); b.append(el('strong', '', title), el('small', '', sub)); b.onclick = f; if (o.off) b.disabled = true; if (o.on !== undefined) b.setAttribute('aria-pressed', String(o.on)); return b; }
export const starText = (n: number, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
