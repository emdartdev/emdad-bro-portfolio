import * as THREE from 'three';
import type { Stage } from './kit.ts';

type Spot = { x: number; z: number };
/** A camera that looks down on a board: drag to move, wheel or pinch to zoom, click to choose. */
export class Table {
  at = new THREE.Vector3(); dist: number; yaw = Math.PI / 4; pitch = 0.82; active = true; private want: number; private off = new AbortController(); private p = new Map<number, { x: number; y: number }>(); private far = 0; private pinch = 0; private ray = new THREE.Raycaster(); private flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); private mode: 'pan' | 'use' = 'pan'; hover: Spot | null = null;
  /** Return true from `grab` to use the drag for something else than moving the view. */
  grab: (s: Spot) => boolean = () => false; drag: (s: Spot) => void = () => {}; drop: (s: Spot | null) => void = () => {}; tap: (s: Spot) => void = () => {};
  constructor(private root: HTMLElement, private st: Stage, private o: { size: number; min: number; max: number; dist: number }) {
    this.dist = this.want = o.dist; const s = { signal: this.off.signal };
    root.addEventListener('pointerdown', (e) => { if (!this.active || (e.target as HTMLElement).closest('button,.g-panel,.g-dock')) return; this.p.set(e.pointerId, { x: e.clientX, y: e.clientY }); root.setPointerCapture(e.pointerId); if (this.p.size === 1) { this.far = 0; const g = this.spot(e); this.mode = g && !e.button && this.grab(g) ? 'use' : 'pan'; } else { if (this.mode === 'use') this.drop(null); this.mode = 'pan'; this.far = 99; this.pinch = this.gap(); } }, s);
    root.addEventListener('pointermove', (e) => {
      const q = this.p.get(e.pointerId); if (!q) { this.hover = this.active && e.pointerType === 'mouse' ? this.spot(e) : null; return; } const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; this.far += Math.hypot(dx, dy); if (this.mode === 'use') { const g = this.spot(e); if (g) this.drag(g); return; }
      if (this.p.size > 1) { const g = this.gap(); if (this.pinch) this.zoom(this.pinch / g); this.pinch = g; } if (this.far < 7) return; const k = (this.dist * 1.15) / root.clientHeight / this.p.size, sx = Math.sin(this.yaw), cx = Math.cos(this.yaw), v = dy / Math.sin(this.pitch); this.move(-(dx * cx + v * sx) * k, (dx * sx - v * cx) * k);
    }, s);
    const up = (e: PointerEvent) => { if (!this.p.delete(e.pointerId)) return; const g = this.spot(e); if (this.mode === 'use') this.drop(g); else if (this.far < 7 && g && e.type === 'pointerup') this.tap(g); this.mode = 'pan'; this.pinch = 0; }; root.addEventListener('pointerup', up, s); root.addEventListener('pointercancel', up, s);
    root.addEventListener('wheel', (e) => { if (this.active && !(e.target as HTMLElement).closest('.g-panel,.g-dock')) this.zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { ...s, passive: true });
  }
  private gap() { const [a, b] = [...this.p.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; }
  zoom(k: number) { this.want = Math.min(this.o.max, Math.max(this.o.min, this.want * k)); }
  move(x: number, z: number) { const s = this.o.size; this.at.x = Math.min(s, Math.max(-s, this.at.x + x)); this.at.z = Math.min(s, Math.max(-s, this.at.z + z)); }
  spot(e: { clientX: number; clientY: number }): Spot | null { const r = this.root.getBoundingClientRect(), v = new THREE.Vector3(); this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.x) / r.width) * 2 - 1, 1 - ((e.clientY - r.y) / r.height) * 2), this.st.camera); return this.ray.ray.intersectPlane(this.flat, v) ? { x: v.x, z: v.z } : null; }
  /** Keys move the view too. */
  draw(dt: number, x = 0, y = 0) { const k = this.dist * dt * 0.9, s = Math.sin(this.yaw), c = Math.cos(this.yaw); if (x || y) this.move((x * c - y * s) * k, (-x * s - y * c) * k); this.dist += (this.want - this.dist) * Math.min(1, dt * 10); const cam = this.st.camera, d = this.dist * (cam.aspect < 1 ? 1.5 : 1); cam.position.set(this.at.x + s * Math.cos(this.pitch) * d, Math.sin(this.pitch) * d, this.at.z + c * Math.cos(this.pitch) * d); cam.lookAt(this.at); cam.updateMatrixWorld(); }
  dispose() { this.off.abort(); }
}
