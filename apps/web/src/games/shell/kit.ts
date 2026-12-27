import * as THREE from 'three';
import { grades, Post, type Grade } from './post.ts';
import type { GameContext } from './types.ts';
import { allBuilt, askPrograms, programsReady } from './warm.ts';

export const STEP = 1 / 60;
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
export const button = (text: string, f: () => void, cls = 'btn') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
/** Changes text only when it differs, so the page does no extra layout work. */
export const put = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };

type InputOpts = { keys: Record<string, string>; buttons: readonly (readonly [action: string, label: string])[]; lock?: boolean; /** Without a locked pointer, plain mouse movement looks around and a press fires. */ free?: boolean };
/** One set of named actions, fed by keyboard, mouse or touch. */
export class Input {
  move = { x: 0, y: 0 }; lookX = 0; lookY = 0; wheel = 0; active = false; locked = false;
  private down = new Map<string, Set<string>>(); private hits = new Set<string>(); private off = new AbortController();
  private stick: { id: number; x: number; y: number } | null = null; private look: { id: number; x: number; y: number; far: number } | null = null; private aim: { x: number; y: number } | null = null; private noLock = false; private was = false; private pad: HTMLElement | null = null; private knob: HTMLElement | null = null; ui: HTMLElement | null = null;
  constructor(private root: HTMLElement, private o: InputOpts, private ctx: GameContext) {
    const s = { signal: this.off.signal }, touch = ctx.input === 'touch';
    window.addEventListener('keydown', (e) => { if (!this.active || (e.target as HTMLElement).closest?.('input,select')) return; const a = o.keys[e.code]; if (!a) return; e.preventDefault(); if (!e.repeat) this.press(a, e.code); }, s);
    window.addEventListener('keyup', (e) => { const a = o.keys[e.code]; if (a) this.release(a, e.code); }, s);
    window.addEventListener('blur', () => this.clear(), s);
    root.addEventListener('contextmenu', (e) => e.preventDefault(), s);
    root.addEventListener('wheel', (e) => { if (this.active) this.wheel += Math.sign(e.deltaY); }, { ...s, passive: true });
    root.addEventListener('pointerdown', (e) => {
      if (!this.active || (e.target as HTMLElement).closest('button,.g-panel')) return;
      if (e.pointerType === 'touch') {
        const r = root.getBoundingClientRect(); if (e.clientX - r.x < r.width * 0.42) { if (!this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; const k = root.clientWidth / r.width; this.showPad((e.clientX - r.x) * k, (e.clientY - r.y) * k); } } else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
        root.setPointerCapture(e.pointerId); return;
      }
      if (o.lock && !this.locked && !this.noLock) { this.lock(); return; }
      if (this.locked || o.free) this.press(`mouse${e.button}`, `m${e.button}`); else { this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; if (e.button) this.press(`mouse${e.button}`, `m${e.button}`); root.setPointerCapture(e.pointerId); }
    }, s);
    root.addEventListener('pointermove', (e) => {
      if (this.locked || (o.free && this.noLock && this.active && e.pointerType === 'mouse')) { this.lookX += e.movementX; this.lookY += e.movementY; return; }
      if (this.stick?.id === e.pointerId) { const dx = (e.clientX - this.stick.x) / 52, dy = (e.clientY - this.stick.y) / 52, k = Math.max(1, Math.hypot(dx, dy)); this.move = { x: dx / k, y: -dy / k }; if (this.knob) this.knob.style.transform = `translate(${(dx / k) * 34}px, ${(dy / k) * 34}px)`; }
      if (this.look?.id === e.pointerId) { const dx = e.clientX - this.look.x, dy = e.clientY - this.look.y; this.look.far += Math.hypot(dx, dy); this.lookX += dx * 1.6; this.lookY += dy * 1.6; this.look.x = e.clientX; this.look.y = e.clientY; }
    }, s);
    const up = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) { this.stick = null; this.move = { x: 0, y: 0 }; this.pad?.remove(); this.pad = null; }
      if (this.look?.id === e.pointerId) { if (this.look.far < 5 && e.pointerType === 'mouse' && e.button === 0) this.hits.add('mouse0'); this.look = null; }
      this.release(`mouse${e.button}`, `m${e.button}`);
    };
    root.addEventListener('pointerup', up, s); root.addEventListener('pointercancel', up, s);
    document.addEventListener('pointerlockchange', () => { if (this.free) { this.locked = false; root.removeAttribute('data-lock'); if (document.pointerLockElement === root) document.exitPointerLock(); return; } const was = this.locked; this.locked = document.pointerLockElement === root; root.toggleAttribute('data-lock', this.locked); /* the Menu button then shows its key: the mouse cannot reach it */ if (this.locked) this.was = true; if (was && !this.locked) { this.clear(); if (this.active) ctx.pause(); } }, s);
    document.addEventListener('pointerlockerror', () => { if (!this.was) this.noLock = true; }, s); // after one success a refusal is only the browser's short wait after Esc
    if (touch && o.buttons.length) { this.ui = el('div', 'g-touch'); for (const [a, l] of o.buttons) { const b = el('button', 'g-key', l); b.type = 'button'; b.dataset['a'] = a; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.press(a, 't'); if (a === 'fire') this.aim = { x: e.clientX, y: e.clientY }; }); if (a === 'fire') b.addEventListener('pointermove', (e) => { if (!this.aim) return; this.lookX += (e.clientX - this.aim.x) * 1.4; this.lookY += (e.clientY - this.aim.y) * 1.4; this.aim = { x: e.clientX, y: e.clientY }; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(n, () => { this.release(a, 't'); if (a === 'fire') this.aim = null; }); this.ui.append(b); } root.append(this.ui); }
  }
  private showPad(x: number, y: number) { this.pad = el('div', 'g-pad'); this.knob = el('i'); this.pad.append(this.knob); this.pad.style.left = `${x}px`; this.pad.style.top = `${y}px`; this.root.append(this.pad); }
  /** True while the mouse should stay free, as in a scene with a Skip button. */
  free = false;
  lock() { if (this.free || !this.o.lock || this.noLock || this.ctx.input === 'touch') return; try { void Promise.resolve(this.root.requestPointerLock()).catch(() => { if (!this.was) this.noLock = true; }); } catch { this.noLock = true; } }
  /** Lets go of the mouse without pausing the game, as Esc does. */
  unlock() { if (document.pointerLockElement === this.root) { this.locked = false; document.exitPointerLock(); } }
  press(a: string, by = 'x') { let s = this.down.get(a); if (!s) this.down.set(a, (s = new Set())); if (!s.size) this.hits.add(a); s.add(by); }
  release(a: string, by = 'x') { this.down.get(a)?.delete(by); }
  held(a: string) { return !!this.down.get(a)?.size; }
  hit(a: string) { return this.hits.has(a); }
  /** Left/right and forward/back, from keys or the touch stick. */
  axis(): { x: number; y: number } { const k = (a: string) => (this.held(a) ? 1 : 0), x = k('right') - k('left'), y = k('up') - k('down'), n = Math.hypot(x, y); return n ? { x: x / Math.max(1, n), y: y / Math.max(1, n) } : this.move; }
  /** Called once a step has used the presses. */
  endStep() { this.hits.clear(); this.wheel = 0; }
  takeLook() { const l = { x: this.lookX, y: this.lookY }; this.lookX = this.lookY = 0; return l; }
  clear() { this.down.clear(); this.hits.clear(); this.stick = null; this.look = null; this.move = { x: 0, y: 0 }; this.lookX = this.lookY = 0; this.pad?.remove(); this.pad = null; }
  dispose() { this.active = false; this.clear(); this.unlock(); this.off.abort(); this.ui?.remove(); }
}

type Disposable = { dispose(): void };
/** Last game's GPU memory after it was cleaned up; the memory test reads it. */
export const lastMemory = { geometries: 0, textures: 0, opened: 0 };
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('test')) (globalThis as unknown as { __mem: unknown }).__mem = lastMemory;
export class Stage {
  /** The finished picture. Null on low quality, where the scene goes straight to the screen. */
  post: Post | null = null; /** True once the game is closed. */ dead = false; private top: number; private good = 0; private fell = 0;
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera; fps = 60; frames = 0;
  private owned: Disposable[] = []; private raf = 0; private last = 0; private acc = 0; private slow = 0; private ro: ResizeObserver; private dpr: number; private stepFn: (dt: number) => void = () => {}; private drawFn: (alpha: number, dt: number) => void = () => {};
  constructor(private root: HTMLElement, public ctx: GameContext, fov = 60, far = 400, grade: Grade = grades[ctx.slug] ?? {}) {
    if (ctx.quality !== 'low') this.post = new Post(ctx.quality === 'high' ? 4 : 2, grade); this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); this.renderer.debug.checkShaderErrors = import.meta.env.DEV; /* asking for errors makes the page wait for the graphics card */ this.dpr = Math.min(devicePixelRatio, { high: 2, medium: 1.5, low: 1 }[ctx.quality]); this.top = this.dpr;
    const c = this.renderer.domElement; c.className = 'g-canvas'; c.setAttribute('aria-hidden', 'true'); root.prepend(c); this.camera = new THREE.PerspectiveCamera(fov, 1, 0.08, far);
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.raf) ctx.pause(); });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(root); this.size(); lastMemory.opened++;
  }
  private size() { const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.post?.size(this.renderer.domElement.width, this.renderer.domElement.height); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  own<T extends Disposable>(x: T): T { this.owned.push(x); return x; }
  loop(step: (dt: number) => void, draw: (alpha: number, dt: number) => void) { this.stepFn = step; this.drawFn = draw; }
  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick); if (this.hold) { if (t < this.hold && !allBuilt(this.renderer)) { this.last = t; return; } this.hold = 0; } const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; if (dt <= 0) return; this.fps += (1 / dt - this.fps) * 0.05;
    // Fewer pixels when a computer cannot keep up, more again once it can. It climbs back at most twice, so the picture never flickers between sizes.
    this.slow = this.fps < 46 ? this.slow + dt : 0; this.good = this.fps > 57 ? this.good + dt : 0; if (this.slow > 2 && this.dpr > 0.7) { this.dpr = Math.max(0.7, this.dpr - 0.25); this.slow = 0; this.fell++; this.size(); } else if (this.good > 12 && this.dpr < this.top && this.fell < 3) { this.dpr = Math.min(this.top, this.dpr + 0.25); this.good = 0; this.size(); }
    this.acc += dt; let n = 0; while (this.acc >= STEP && n++ < 6) { this.stepFn(STEP); this.acc -= STEP; } if (n > 6) this.acc = 0; this.drawFn(this.acc / STEP, dt); if (this.news()) { this.hold = t + 3000; return; } if (this.post) this.post.render(this.renderer, this.scene, this.camera, dt); else this.renderer.render(this.scene, this.camera); this.frames++;
  };
  /** Prepares everything in the scene for the graphics card while the loading screen still moves. */
  async warm() { this.news(); this.post?.ask(this.renderer); await programsReady(this.renderer); }
  /** Asks for the programs of everything that is new in the scene, all together. Says whether the next picture has to wait for them. */
  private news(): boolean {
    const l: THREE.Object3D[] = []; this.scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m && this.known.get(o) !== m) { this.known.set(o, m); l.push(o); } }); if (!l.length) return false;
    const n = this.renderer.info.programs?.length ?? 0; this.stand.push(...askPrograms(this.renderer, l, this.scene, this.camera, this.post?.target ?? null)); return this.renderer.info.programs!.length > n && !allBuilt(this.renderer);
  }
  private known = new WeakMap<THREE.Object3D, THREE.Material | THREE.Material[]>(); private stand: THREE.Material[] = []; private hold = 0;
  start() { if (this.raf) return; this.last = performance.now(); this.acc = 0; this.raf = requestAnimationFrame(this.tick); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  private lut: THREE.Texture | null = null;
  /** three.js keeps one small lighting table for everything it draws. Look for it while the scene is still full, so that it can be freed. */
  findLut() { if (!this.lut) this.scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) this.lut ??= (this.renderer.properties.get(m) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value ?? null; }); }
  dispose() {
    this.dead = true; this.stop(); this.ro.disconnect();
    // three.js shares one lookup texture between all renderers. Left alone, it would keep every closed game's renderer alive.
    this.findLut(); this.lut?.dispose();
    for (const m of this.stand) m.dispose(); clean(this.scene); this.scene.clear(); this.post?.dispose(); for (const o of this.owned) o.dispose(); this.renderer.renderLists.dispose();
    lastMemory.geometries = this.renderer.info.memory.geometries; lastMemory.textures = this.renderer.info.memory.textures; this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}
/** Frees everything below a node. */
export function clean(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of m.material ? [m.material].flat() : []) { for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose(); if (x instanceof THREE.ShaderMaterial) for (const u of Object.values(x.uniforms)) if (u.value instanceof THREE.Texture) u.value.dispose(); x.dispose(); }
    if (o instanceof THREE.InstancedMesh) o.dispose(); if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); const l = o as THREE.DirectionalLight; if (l.isLight) l.dispose();
  });
}
/** A repeatable random number source. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const turn = (from: number, to: number) => { const d = (to - from) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
