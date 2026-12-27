import * as THREE from 'three';
import { clip, mix, pose, poses, run, type Pose } from '../shell/figure.ts';
import { clamp, turn } from '../shell/kit.ts';
import { Models, Robot } from '../shell/machines.ts';
import { hats, who } from './levels.ts';
import { paintOf, type Friend, type Look } from './sim.ts';

const mouths = ['m_smile', 'm_laugh', 'm_wow', 'm_grit', 'm_smirk', 'm_sad'] as const;
export type Mood = 'calm' | 'happy' | 'laugh' | 'wow' | 'grit' | 'sly' | 'sad';
/** How a mood looks: mouth, how open the eyes are, how the brows sit (height, tilt). */
const moods: Record<Mood, readonly [(typeof mouths)[number], number, number, number]> = { calm: ['m_smile', 1, 0, 0], happy: ['m_laugh', 0.96, 0.012, -0.08], laugh: ['m_laugh', 0.14, 0.02, -0.12], wow: ['m_wow', 1.12, 0.045, -0.06], grit: ['m_grit', 0.82, -0.022, 0.34], sly: ['m_smirk', 0.72, -0.008, 0.18], sad: ['m_sad', 0.86, 0.012, -0.36] };
const STILL = pose({ la: [4, 9, 0, 14], ra: [4, 9, 0, 14] }), HOP = pose({ sp: [2, 0, 0], la: [30, 74, 0, 22], ra: [30, 74, 0, 22], ll: [34, 8, 46], rl: [-6, 8, 30, 20], free: 1 }), DROP = pose({ la: [24, 112, 0, 20], ra: [24, 112, 0, 20], ll: [18, 12, 24], rl: [-10, 12, 24, 20], free: 1 }), DIVE = pose({ free: 1, hip: [76, 0, 0], la: [160, 20, 0, 6], ra: [160, 20, 0, 6], ll: [-14, 10, 16, 30], rl: [-14, 10, 16, 30] }), OUCH = pose({ hip: [-18, 14, 10], la: [60, 70, 0, 30], ra: [70, 60, 0, 40], ll: [40, 14, 20], rl: [10, 14, 40], free: 1 }), HANDS = pose({ la: [150, 30, 0, 18], ra: [150, 30, 0, 18] }), WAVE = pose({ la: [6, 12, 0, 16], ra: [140, 34, 0, 30], hip: [0, 0, 3] }), WAVE2 = pose({ la: [6, 12, 0, 16], ra: [152, 8, 0, 46], hip: [0, 0, -3] }), HIPS = pose({ la: [-14, 40, -70, 84], ra: [-14, 40, -70, 84], sp: [-3, 0, 0] });
/** All models of the friends, loaded once for a game. */
export class Cast {
  private constructor(readonly m: Models) {}
  static async load(signal?: AbortSignal): Promise<Cast> { return new Cast(await Models.load([...who.flatMap((w) => [w, `${w}_t`]), 'eye', 'brow', ...mouths, ...hats.filter((h) => h), 'prop'], '/games/cubes.dat', 0.9, signal)); }
  make(l: Look): Cube { return new Cube(this.m, l); }
  dispose() { this.m.dispose(); }
}
/** One cube friend: a soft body with bones, a hat, and a face that shows how the round is going. */
export class Cube {
  bot: Robot; root = new THREE.Group(); blob: THREE.Mesh; prev = new THREE.Vector3(); mood: Mood = 'calm'; private top: THREE.Group; private eyes: THREE.Mesh[]; private brows: THREE.Mesh[]; private mouth: THREE.Mesh; private spin: THREE.Object3D | null = null; private trim: THREE.MeshStandardMaterial; private iris: THREE.MeshStandardMaterial; private hatMat: THREE.MeshStandardMaterial; private ph = 0; private blink = 1 + Math.random() * 3; private squash = 0; private wide = 1; private lift = 0; private tilt = 0; private t = Math.random() * 9; private look = 0; private lastGround = true;
  constructor(private m: Models, public who: Look) {
    const c = paintOf(who), own = (paint: string) => { const q = m.mat(paint).clone(); q.onBeforeCompile = m.mat(paint).onBeforeCompile; q.customProgramCacheKey = m.mat(paint).customProgramCacheKey; q.userData = m.mat(paint).userData; return q; }; this.bot = new Robot(m.get(who.who), c, 1, 0.9); this.trim = own('#ffffff'); this.iris = own(`#${new THREE.Color(c).multiplyScalar(0.62).getHexString()}`); this.hatMat = own(c); (m.mat('#ffffff').userData['lamps'] as THREE.Vector4).set(0.75, 1, 0, 0);
    const chest = this.bot.bones[1]!, at = (x: number, y: number, z: number, n: string, mat: THREE.Material, on: THREE.Object3D = chest) => { const o = new THREE.Mesh(m.geo(n), mat); o.position.set(x, y - 0.4, z); on.add(o); return o; };
    this.eyes = [-1, 1].map((s) => at(s * 0.165, 0.835, 0.352, 'eye', this.iris)); this.brows = [-1, 1].map((s) => at(s * 0.165, 0.985, 0.358, 'brow', this.trim)); this.mouth = at(0, 0.66, who.who === 'tiger' ? 0.366 : 0.356, 'm_smile', this.trim); this.top = new THREE.Group(); chest.add(this.top); this.wear(who.hat); this.root.add(this.bot.root);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#16122c', transparent: true, opacity: 0.34, depthWrite: false })); this.blob.renderOrder = 2;
  }
  /** Puts a hat on, or lets the hair out again. */
  wear(h: number) {
    this.who = { ...this.who, hat: h }; this.top.clear(); this.spin = null; const n = hats[h] ?? '', put = (g: string, mat: THREE.Material, y = -0.4, z = 0) => { const o = new THREE.Mesh(this.m.geo(g), mat); o.position.set(0, y, z); o.castShadow = true; this.top.add(o); return o; };
    if (!n || n === 'shades') put(`${this.who.who}_t`, this.hatMat); if (n) put(n, this.hatMat, n === 'shades' ? 0.435 : -0.4, n === 'shades' ? 0.36 : 0); if (n === 'h_prop') this.spin = put('prop', this.trim, 0.96); for (const e of this.eyes ?? []) e.visible = n !== 'shades';
  }
  /** Shows a friend of a round. `floor` is the ground below, for the soft shadow. */
  live(f: Friend, dt: number, floor: number, o: { mood?: Mood; cheer?: boolean; calm?: boolean } = {}) {
    const sp = Math.hypot(f.v[0], f.v[2]), on = f.ground >= 0, b = this.bot; this.ph += dt * sp * 3.1; this.bot.root.rotation.y += turn(this.bot.root.rotation.y, f.yaw) * Math.min(1, dt * 16); let p: Pose, k = dt * 14;
    if (f.stun > 0.05 && !on) { p = OUCH; this.mood = 'wow'; } else if (f.dive > 0.1) { p = DIVE; k = dt * 26; this.mood = 'grit'; } else if (!on && f.v[1] > 0.5) { p = HOP; k = dt * 20; } else if (!on) { p = DROP; k = dt * 9; this.mood = f.v[1] < -11 ? 'wow' : this.mood; } else if (o.cheer) { p = mix(poses.cheer, HANDS, 0.5 + 0.5 * Math.sin(this.t * 9)); this.mood = 'laugh'; } else if (sp > 0.6) { p = run(this.ph, clamp(sp / 6, 0.2, 1)); k = dt * 22; } else p = this.idle();
    if (o.mood && on && !o.cheer && f.stun <= 0) this.mood = o.mood; if (on && !this.lastGround && !o.calm) this.squash = Math.min(0.26, 0.1 + Math.abs(f.land) * 0.8); this.lastGround = on; this.squash = Math.max(0, this.squash - dt * 1.3); const q = this.squash, up = on ? 0 : clamp(f.v[1] * 0.012, -0.05, 0.09); b.root.scale.set(1 + q * 0.7 - up * 0.6, 1 - q + up, 1 + q * 0.7 - up * 0.6); if (o.cheer && on) b.root.position.y += Math.abs(Math.sin(this.t * 7)) * 0.22; b.to(p, Math.min(1, k)); this.face(dt, sp);
    const h = b.root.position.y - floor; this.blob.visible = h > -0.2 && h < 14; this.blob.position.set(b.root.position.x, floor + 0.025, b.root.position.z); this.blob.scale.setScalar(clamp(1 - h * 0.05, 0.45, 1)); (this.blob.material as THREE.MeshBasicMaterial).opacity = clamp(0.36 - h * 0.012, 0.2, 0.36);
  }
  private idle(): Pose { const s = Math.sin(this.t * 1.9); return mix(STILL, pose({ y: 0, sp: [1.5, s * 3, 0], la: [6, 12, 0, 20], ra: [6, 12, 0, 20] }), 0.5 + s * 0.5); }
  /** Someone who only stands there: watching, waving or cheering. */
  stand(dt: number, act: 'still' | 'wave' | 'cheer' | 'hips' = 'still', mood: Mood = 'calm') { this.mood = mood; const w = (Math.sin(this.t * 8) + 1) / 2, y = act === 'cheer' ? Math.abs(Math.sin(this.t * 6)) : 0; this.bot.to(act === 'wave' ? clip([[0, WAVE], [1, WAVE2]], w) : act === 'cheer' ? mix(poses.cheer, HANDS, w) : act === 'hips' ? HIPS : this.idle(), Math.min(1, dt * 10)); this.bot.root.position.y = y * 0.2; this.face(dt, 0); }
  private face(dt: number, sp: number) {
    this.t += dt; this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.4; const [g, open, lift, tilt] = moods[this.mood], shut = this.blink < 0.13 ? 0.08 : open, e = Math.min(1, dt * 16); this.wide += (shut - this.wide) * Math.min(1, dt * 34); this.lift += (lift - this.lift) * e; this.tilt += (tilt - this.tilt) * e; this.look += ((sp > 1 ? 0 : Math.sin(this.t * 0.7) * Math.sin(this.t * 0.31)) * 0.22 - this.look) * Math.min(1, dt * 4); const geo = this.m.geo(g); if (this.mouth.geometry !== geo) this.mouth.geometry = geo;
    this.eyes.forEach((o) => { o.scale.y = this.wide; o.rotation.y = this.look; }); this.brows.forEach((o, i) => { o.position.y = 0.585 + this.lift; o.rotation.z = (i ? 1 : -1) * this.tilt; }); if (this.spin) this.spin.rotation.y += dt * (3 + sp * 4);
  }
  /** Those who only watch need no shadow: the soft spot below them is enough. */
  shade(on: boolean) { this.root.traverse((o) => { o.castShadow = on; }); }
  put(scene: THREE.Object3D) { scene.add(this.root, this.blob); return this; }
  /** Shared shapes stay; only what is this cube's own is freed. */
  dispose() { this.root.removeFromParent(); this.blob.removeFromParent(); this.blob.geometry.dispose(); (this.blob.material as THREE.Material).dispose(); this.trim.dispose(); this.iris.dispose(); this.hatMat.dispose(); this.bot.dispose(); }
}
