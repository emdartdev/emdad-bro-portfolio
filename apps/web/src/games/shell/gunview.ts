import * as THREE from 'three';
import type { Models } from './machines.ts';
import type { Body, GunId, Hands } from './shooter.ts';
export const muzzle: Record<GunId, number> = { pistol: 0.17, smg: 0.365, rifle: 0.66, shotgun: 0.665, sniper: 0.925, lmg: 0.695 };
const hipAt = new THREE.Vector3(0.155, -0.175, -0.34), sight: Record<GunId, [number, number]> = { pistol: [-0.0645, -0.4], smg: [-0.112, -0.27], rifle: [-0.114, -0.27], shotgun: [-0.08, -0.33], sniper: [-0.118, -0.22], lmg: [-0.14, -0.3] };
/** Where the left hand holds each gun: height and place along it. */
const support: Record<GunId, [number, number]> = { pistol: [-0.062, 0.022], smg: [0.004, 0.185], rifle: [0.008, 0.29], shotgun: [-0.002, 0.392], sniper: [-0.004, 0.25], lmg: [-0.004, 0.32] };
/** The arms and gun in front of the camera. */
export class View {
  root = new THREE.Group(); private hold = new THREE.Group(); private guns = new Map<GunId, THREE.Mesh>(); private left = new THREE.Group(); private kick = 0; private bob = 0; private swayX = 0; private swayY = 0; private id: GunId | '' = ''; private dip = 0; tip = new THREE.Vector3();
  /** `sleeve` is the colour of the clothes. */
  constructor(cam: THREE.Camera, private arms: Models, private sleeve: string) {
    const r = arms.mesh('handr', sleeve), l = arms.mesh('handl', sleeve); for (const o of [r, l]) { o.castShadow = false; this.front(o); } this.hold.add(r); this.left.add(l); this.hold.add(this.left); this.hold.rotation.y = Math.PI; this.root.add(this.hold); cam.add(this.root);
  }
  /** Drawn in the nearest slice of depth, so walls never cut it. */
  private front(o: THREE.Mesh) { o.frustumCulled = false; o.receiveShadow = true; o.onBeforeRender = (r) => r.getContext().depthRange(0, 0.05); o.onAfterRender = (r) => r.getContext().depthRange(0, 1); }
  shoot(k: number) { this.kick = Math.min(1.6, this.kick + k); }
  land(k = 1) { this.dip = k; }
  draw(dt: number, b: Body, h: Hands, look: { x: number; y: number }, show = true) {
    const w = h.now; this.root.visible = show && !!w; if (!w) return; if (this.id !== w.id) { const old = this.id && this.guns.get(this.id); if (old) old.visible = false; let m = this.guns.get(w.id); if (!m) { m = this.arms.mesh(w.id, this.sleeve); m.castShadow = false; this.front(m); this.hold.add(m); this.guns.set(w.id, m); } m.visible = true; this.id = w.id; const [sy, sz] = support[w.id]; this.left.position.set(0, sy, sz); }
    const v = Math.hypot(b.vx, b.vz), a = b.ads, e = (k: number) => 1 - Math.exp(-dt * k); this.kick *= Math.exp(-dt * 13); this.dip *= Math.exp(-dt * 7); this.bob += dt * (b.on ? v * 1.75 : 0); this.swayX += (THREE.MathUtils.clamp(look.x * -0.0011, -0.05, 0.05) - this.swayX) * e(9); this.swayY += (THREE.MathUtils.clamp(look.y * 0.0011, -0.04, 0.04) - this.swayY) * e(9);
    const s = h.spec, r = h.load ? Math.sin(Math.min(1, (1 - h.load / s.load) * 1.02) * Math.PI) : 0, d = h.draw / 0.42, run = b.sprint ? 1 : 0, S = this.root.userData as { run?: number }; S.run = (S.run ?? 0) + (run - (S.run ?? 0)) * e(10); const amp = Math.min(1, v / 6) * (1 - a * 0.85), [sy, sz] = sight[w.id], p = this.root.position; p.set(hipAt.x * (1 - a), hipAt.y + (sy - hipAt.y) * a, hipAt.z + (sz - hipAt.z) * a); p.x += Math.cos(this.bob) * 0.014 * amp + this.swayX * (1 - a * 0.6); p.y += Math.abs(Math.sin(this.bob)) * -0.014 * amp + this.swayY * (1 - a * 0.6) - r * 0.1 - d * 0.28 - this.dip * 0.05 - S.run * 0.03; p.z += this.kick * (0.045 - a * 0.015);
    this.root.rotation.set(this.kick * 0.07 * (1 - a * 0.7) - r * 0.5 - d * 0.7 - S.run * 0.3, S.run * 0.55 + r * 0.25 + this.swayX, r * -0.55 + S.run * 0.18 + Math.cos(this.bob) * 0.012 * amp); this.left.position.y += (support[w.id][0] - r * 0.24 - this.left.position.y) * e(14); this.left.position.z += (support[w.id][1] - r * support[w.id][1] * 0.6 - this.left.position.z) * e(14); this.root.updateWorldMatrix(true, false); this.tip.set(0, 0.04, -muzzle[w.id]).applyMatrix4(this.root.matrixWorld);
  }
}
