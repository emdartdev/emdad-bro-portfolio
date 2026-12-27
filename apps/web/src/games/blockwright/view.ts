import * as THREE from 'three';
import { B, defs, ID } from './blocks.ts';
import type { Cell, Site } from './blueprints.ts';
import type { Part, PartName } from './mesh.ts';
import { parts } from './mesh.ts';
import { blockMat, fill, ghostMat, layers, leafShade, model } from './render.ts';
import { NX, NZ, type World } from './world.ts';

/** Draws a world of blocks. A worker turns each piece of 16 x 16 x 16 into triangles, the nearest first. */
export class Land {
  root = new THREE.Group(); mats: Record<PartName, THREE.MeshStandardMaterial>; map: THREE.DataArrayTexture; private shade: THREE.Material; private bits = new Map<number, Partial<Record<PartName, THREE.Mesh>>>(); private worker = new Worker(new URL('./mesh.worker.ts', import.meta.url), { type: 'module' }); private want = new Map<number, number>(); private busy = new Set<number>(); private seq = 0; private gone = false; w: World | null = null;
  constructor(own: <T extends { dispose(): void }>(x: T) => T, private low: boolean, high: boolean) {
    this.map = layers(own, high ? 8 : 4); this.mats = Object.fromEntries(parts.map((k) => [k, own(blockMat(this.map, k, low))])) as Record<PartName, THREE.MeshStandardMaterial>; this.shade = own(leafShade(this.map));
    this.worker.onmessage = (e: MessageEvent<{ id: number; n: number; parts: Record<PartName, Part> }>) => { const d = e.data; this.busy.delete(d.id); if (this.gone || d.n !== this.want.get(d.id)) return; for (const k of parts) this.lay(d.id, k, d.parts[k]); };
  }
  private lay(id: number, k: PartName, p: Part) {
    let set = this.bits.get(id); if (!set) this.bits.set(id, (set = {})); let m = set[k]; if (!m) { if (!p.idx.length) return; m = new THREE.Mesh(new THREE.BufferGeometry(), this.mats[k]); m.position.set((id % NX) * 16, Math.floor(id / (NX * NZ)) * 16, (Math.floor(id / NX) % NZ) * 16); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = k === 'solid' || k === 'leaf'; m.receiveShadow = true; if (k === 'leaf') m.customDepthMaterial = this.shade; if (k === 'clear') m.renderOrder = 2; this.root.add(m); set[k] = m; } fill(m, p);
  }
  /** Shows another world from now on. */
  show(w: World) { this.w = w; this.want.clear(); for (const s of this.bits.values()) for (const m of Object.values(s)) m.visible = false; w.allDirty(); }
  /** Sends changed pieces to the worker. `x`, `z`: where the viewer is. */
  work(max: number, x: number, z: number) {
    const w = this.w; if (!w || !w.dirty.size) return; const far = (id: number) => Math.hypot((id % NX) * 16 + 8 - x, (Math.floor(id / NX) % NZ) * 16 + 8 - z), l = [...w.dirty].filter((i) => !this.busy.has(i)); if (l.length > max) l.sort((a, b) => far(a) - far(b)); let n = 0;
    for (const id of l) { if (n >= max) break; w.dirty.delete(id); if (w.empty(id)) { this.want.delete(id); for (const m of Object.values(this.bits.get(id) ?? {})) m.visible = false; continue; } n++; const p = w.padded(id); this.want.set(id, ++this.seq); this.busy.add(id); this.worker.postMessage({ id, n: this.seq, ...p }, [p.cells.buffer, p.tops.buffer]); }
  }
  get idle() { return !this.busy.size && !this.w?.dirty.size; }
  dispose() { this.gone = true; this.worker.terminate(); }
}
/** The plan in the air: the blocks wanted now, bright, and all that will follow, faint. */
export class Ghost {
  root = new THREE.Group(); private now: THREE.Group | null = null; private later: THREE.Group | null = null; private layer = -1; private a; private b; private bad: THREE.LineSegments; private aimed: THREE.LineSegments;
  constructor(map: THREE.DataArrayTexture) { this.a = ghostMat(map, { alpha: 0.62, tint: '#bff4ff' }); this.b = ghostMat(map, { alpha: 0.07, tint: '#9fe0ff' }); const line = (n: number, c: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 72), 3)); g.setDrawRange(0, 0); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.95 })); l.frustumCulled = false; l.renderOrder = 6; return l; }; this.bad = line(120, '#ff5a4d'); this.aimed = line(1, '#ffe9a8'); this.root.add(this.bad, this.aimed); }
  private box(l: THREE.LineSegments, cells: readonly { x: number; y: number; z: number }[], grow: number) { const a = l.geometry.getAttribute('position') as THREE.BufferAttribute, E = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7]; let i = 0; for (const c of cells) for (const k of E) a.setXYZ(i++, c.x + (k & 1 ? 1 + grow : -grow), c.y + (k & 2 ? 1 + grow : -grow), c.z + (k & 4 ? 1 + grow : -grow)); a.needsUpdate = true; l.geometry.setDrawRange(0, i); }
  aim(c: { x: number; y: number; z: number } | null) { this.box(this.aimed, c ? [c] : [], 0.008); }
  private drop(g: THREE.Group | null) { if (!g) return; g.removeFromParent(); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
  /** Draws the plan again after a change. */
  set(s: Site | null, w: World) {
    this.drop(this.now); this.now = null; if (!s || s.done) { this.drop(this.later); this.later = null; this.layer = -1; this.box(this.bad, [], 0); return; } const [ox, oy, oz] = s.origin, open = s.open(), here = (c: Cell) => ({ x: c.x - ox, y: c.y - oy, z: c.z - oz, v: c.v }), cur = open.filter((c) => s.wants(c.x, c.y, c.z)); this.now = model(cur.map(here), { solid: this.a }); this.now.position.set(ox, oy, oz); this.now.traverse((o) => { o.renderOrder = 5; }); this.root.add(this.now);
    if (this.layer !== s.layer) { this.layer = s.layer; this.drop(this.later); this.later = model(open.filter((c) => !s.wants(c.x, c.y, c.z)).map(here), { solid: this.b }); this.later.position.set(ox, oy, oz); this.later.traverse((o) => { o.renderOrder = 4; }); this.root.add(this.later); }
    this.box(this.bad, cur.filter((c) => { const v = w.get(c.x, c.y, c.z) & ID; return v && v !== B.water && !['plant', 'rug'].includes(defs[v]!.shape); }).slice(0, 120), 0.02);
  }
  dispose() { this.drop(this.now); this.drop(this.later); this.a.dispose(); this.b.dispose(); }
}
/** The dark gloves of the gun games, dyed into a mason's leather gloves. */
function leather(g: THREE.BufferGeometry) { const o = g.clone(), c = o.getAttribute('tone') as THREE.BufferAttribute | undefined; if (c) for (let i = 0; i < c.count; i++) { const l = Math.min(1, (c.getX(i) + c.getY(i) + c.getZ(i)) / 3 * 2.4 + 0.55); if (Math.max(c.getX(i), c.getY(i), c.getZ(i)) < 0.42) c.setXYZ(i, 0.8 * l, 0.58 * l, 0.36 * l); } return o; }
/** The block in the builder's hand, always in front of the walls. */
export class Hold {
  root = new THREE.Group(); private arm = new THREE.Group(); private cur: THREE.Group | null = null; private v = -1; private swing = 0; private bob = 0; private sx = 0; private sy = 0; private rise = 0; private glove: THREE.Mesh | null = null;
  constructor(cam: THREE.Camera, private land: Land, hand: THREE.Mesh | null) { if (hand) { hand.geometry = leather(hand.geometry); this.front(hand); hand.castShadow = false; this.arm.add(hand); hand.scale.multiplyScalar(1.12); hand.position.set(0.0, -0.055, 0.02); hand.rotation.set(0.12, Math.PI + 0.5, 0.12); this.glove = hand; } this.root.add(this.arm); cam.add(this.root); }
  private front(o: THREE.Object3D) { o.frustumCulled = false; o.onBeforeRender = (r) => r.getContext().depthRange(0, 0.04); o.onAfterRender = (r) => r.getContext().depthRange(0, 1); }
  put() { this.swing = 1; }
  draw(dt: number, v: number, speed: number, look: { x: number; y: number }, show: boolean) {
    this.root.visible = show; if (v !== this.v) { this.v = v; this.rise = 1; if (this.cur) { this.cur.removeFromParent(); this.cur.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); } this.cur = null; if (v) { const g = model([{ x: 0, y: 0, z: 0, v }], this.land.mats); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.position.set(-0.5, 0, -0.5); this.front(o); (o as THREE.Mesh).receiveShadow = true; } }); g.scale.setScalar(defs[v & ID]!.shape === 'plant' ? 0.18 : 0.165); g.position.set(0, 0.002, -0.02); g.rotation.set(0.1, 0.55, -0.04); this.arm.add(g); this.cur = g; } }
    const e = (k: number) => 1 - Math.exp(-dt * k); this.swing = Math.max(0, this.swing - dt * 4.6); this.rise *= Math.exp(-dt * 11); this.bob += dt * speed * 1.8; this.sx += (THREE.MathUtils.clamp(look.x * -0.0009, -0.05, 0.05) - this.sx) * e(9); this.sy += (THREE.MathUtils.clamp(look.y * 0.0009, -0.04, 0.04) - this.sy) * e(9); const a = Math.min(1, speed / 5), q = Math.sin(this.swing * Math.PI);
    this.arm.position.set(0.34 + Math.cos(this.bob) * 0.012 * a + this.sx - q * 0.1, -0.33 - Math.abs(Math.sin(this.bob)) * 0.014 * a + this.sy - this.rise * 0.16 + q * 0.07, -0.56 - q * 0.17); this.arm.rotation.set(-q * 0.5, q * 0.25 + this.sx, 0);
  }
  dispose() { this.glove?.geometry.dispose(); this.cur?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}
