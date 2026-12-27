import * as THREE from 'three';
import { clip, pose, poses, REST, run, upper, type Pose } from '../shell/figure.ts';
import { clamp } from '../shell/kit.ts';
import { loadGuns, type Models } from '../shell/machines.ts';
import { freeLook, loadLook, Person, skinOf, type Look } from '../shell/people.ts';
import type { GunId } from '../shell/shooter.ts';

const AT = '/games/emd-theft-auto/people/';
export type Role = 'tara' | 'joy' | 'nanu' | 'bulbul' | 'kaiser' | 'dilruba' | 'sohrab' | 'cop' | 'guard' | 'thug' | 'docker' | 'man' | 'uncle' | 'woman' | 'aunty';
export const moves = {
  ...poses, wheel: pose({ free: 1, y: -0.42, hip: [-8, 0, 0], sp: [6, 0, 0], hd: [0, 0], la: [62, -8, 0, 34], ra: [62, -8, 0, 34], ll: [78, 7, 66], rl: [78, 7, 66] }), ride: pose({ free: 1, y: -0.16, hip: [16, 0, 0], sp: [10, 0, 0], hd: [-18, 0], la: [66, 10, 0, 16], ra: [66, 10, 0, 16], ll: [66, 15, 92], rl: [66, 15, 92] }), pillion: pose({ free: 1, y: -0.12, hip: [4, 0, 0], sp: [4, 0, 0], hd: [0, 8], la: [38, 14, 0, 62], ra: [38, 14, 0, 62], ll: [70, 18, 92], rl: [70, 18, 92] }), helm: pose({ sp: [6, 0, 0], la: [54, 2, 0, 40], ra: [54, 2, 0, 40], ll: [8, 8, 16], rl: [-6, 8, 14] }),
  talk: pose({ sp: [2, 8, 0], hd: [2, -4], la: [5, 8, -10, 20], ra: [20, 9, -22, 88], ll: [2, 5, 4], rl: [-3, 5, 6] }), talk2: pose({ sp: [3, -6, 0], hd: [0, 6], la: [22, 11, -24, 78], ra: [20, 10, -26, 84], ll: [-2, 5, 5], rl: [4, 5, 3] }), folded: pose({ sp: [-3, 4, 0], hd: [4, 6], la: [22, 4, -60, 98], ra: [26, 4, -62, 92], ll: [2, 6, 2], rl: [-4, 6, 6] }), hips: pose({ sp: [-2, -5, 0], hd: [2, 4], la: [-16, 38, -70, 92], ra: [-16, 38, -70, 92], ll: [4, 7, 3], rl: [-4, 7, 7] }), cool: pose({ hip: [0, 0, 3], sp: [-2, 6, -5], hd: [2, -10], la: [2, 7, -8, 16], ra: [-16, 38, -70, 92], ll: [6, 9, 12], rl: [-3, 3, 2] }), kneel: pose({ sp: [22, 4, 0], hd: [10, 0], la: [58, 4, 0, 36], ra: [64, 0, 0, 30], ll: [88, 10, 100], rl: [4, 8, 98, 40] }), hands: pose({ sp: [-4, 0, 0], hd: [-4, 0], la: [120, 34, 0, 76], ra: [120, 34, 0, 76], ll: [2, 6, 4], rl: [-3, 6, 6] }), sitChair: pose({ free: 1, y: -0.42, sp: [2, 0, 0], la: [34, 8, 0, 46], ra: [34, 8, 0, 46], ll: [86, 9, 88], rl: [82, 11, 84] }), cook: pose({ sp: [12, 6, 0], hd: [14, 0], la: [46, 2, 0, 54], ra: [54, 4, 0, 50], ll: [3, 5, 6], rl: [-3, 5, 6] }),
  jab: pose({ sp: [8, 30, 0], hd: [0, -22], ra: [92, -6, 0, 6], la: [56, 6, 0, 108], ll: [22, 6, 18], rl: [-20, 6, 12, 18] }), ready: pose({ sp: [8, -14, 0], hd: [2, 10], ra: [48, 6, 0, 112], la: [66, 2, 0, 88], ll: [16, 7, 18], rl: [-14, 7, 14] }), low: pose({ sp: [16, -20, 0], hd: [-4, 18], ra: [64, 0, 0, 40], la: [66, -20, 0, 48], ll: [88, 8, 108], rl: [12, 8, 96, 32] }), phone: pose({ sp: [2, 4, 0], hd: [6, 8], la: [6, 9, -10, 16], ra: [30, 20, -34, 132], ll: [3, 5, 4], rl: [-3, 5, 6] }),
} satisfies Record<string, Pose>;
export type Move = keyof typeof moves;
/** Loads people when they are first needed, and lends them out. */
export class Cast {
  private looks = new Map<Role, Look>(); private mats = new Map<string, THREE.MeshStandardMaterial>(); private wait = new Map<Role, Promise<Look>>(); private off = new AbortController(); private guns: Models | null = null; all = new Set<Actor>();
  constructor(public scene: THREE.Scene) { void loadGuns(['pistol', 'smg', 'rifle', 'shotgun'], false, 0.9, this.off.signal).then((m) => { if (this.off.signal.aborted) m.dispose(); else this.guns = m; }).catch(() => { /* they fight on without a gun in sight */ }); }
  get(r: Role): Promise<Look> { let p = this.wait.get(r); if (!p) this.wait.set(r, (p = loadLook(AT + r, this.off.signal).then((l) => { if (this.off.signal.aborted) { freeLook(l); throw new Error('closed'); } this.looks.set(r, l); return l; }))); return p; }
  has(r: Role) { return this.looks.has(r); }
  /** Three light shades of the same clothes, so a crowd is not made of twins. */
  private mat(r: Role, tint = 0) { const k = `${r}${tint}`; let m = this.mats.get(k); if (!m) { m = skinOf(this.looks.get(r)!.map); m.color.set(['#ffffff', '#ffe9d6', '#dfe8ff', '#f4ffe6'][tint % 4]!); m.envMapIntensity = 0.55; this.mats.set(k, m); } return m; }
  /** Null while the person is still on the way. */
  make(r: Role, tint = 0, size = 1): Actor | null { const l = this.looks.get(r); if (!l) { void this.get(r).catch(() => {}); return null; } const a = new Actor(this, r, l, this.mat(r, tint), size); this.all.add(a); this.scene.add(a.p.root); return a; }
  /** Null until the guns are here. */
  gun(id: GunId) { return this.guns?.mesh(id, '#3a3d46') ?? null; }
  dispose() { this.off.abort(); for (const a of this.all) a.free(); for (const l of this.looks.values()) freeLook(l); for (const m of this.mats.values()) m.dispose(); this.guns?.dispose(); }
}
export type Doing = { speed?: number; aim?: number | null; pitch?: number; gun?: GunId | null; low?: boolean; air?: boolean; down?: number; hurt?: boolean; punch?: number; pose?: Move | null; ready?: boolean };
export class Actor {
  p: Person; ph = Math.random() * 6; private g: THREE.Mesh | null = null; private gid = ''; private blink = Math.random() * 4; private mouth = 0; private feel: Record<string, number> = { smile: 0, angry: 0, worry: 0 }; mood: 'calm' | 'smile' | 'angry' | 'worry' = 'calm'; /** 0 to 1: how far the mouth is open. */ say = 0; private idle = Math.random() * 9;
  constructor(private c: Cast, public role: Role, look: Look, mat: THREE.Material, size: number) { this.p = new Person(look, mat, size); }
  at(x: number, y: number, z: number, h: number) { this.p.root.position.set(x, y, z); this.p.root.rotation.set(0, h, 0); }
  hold(id: GunId | null) { if ((id ?? '') === this.gid) return; const g = id ? this.c.gun(id) : null; if (id && !g) return; this.gid = id ?? ''; this.g?.removeFromParent(); this.g = g; if (g) this.p.root.add(g); }
  /** One drawn frame. `speed` in metres a second. */
  act(dt: number, d: Doing = {}) {
    const v = d.speed ?? 0; this.ph += dt * (v < 0.2 ? 0 : 3.1 + v * 1.22) * (v < 2.4 ? 1.25 : 1); this.idle += dt; const legs = v > 0.25 ? run(this.ph, clamp((v - 1.6) / 5.5, 0, 1)) : null; let to: Pose = REST, k = 12; this.hold(d.gun ?? null);
    if (d.down !== undefined) { to = d.down < 0.28 ? moves.fly : moves.down; k = d.down < 0.28 ? 14 : 9; } else if (d.pose) { to = moves[d.pose]; if (['talk', 'talk2', 'folded', 'hips', 'phone', 'sitChair', 'cook'].includes(d.pose)) { to = [...to]; const s = Math.sin(this.idle * 1.7), e = this.say * 0.35 + 0.05; to[5]! += s * 0.02; to[6]! += Math.sin(this.idle * 0.8) * 0.04; to[14]! += Math.sin(this.idle * 3.1) * e; to[17]! += Math.sin(this.idle * 4.2 + 1) * e; to[8]! += Math.sin(this.idle * 2.6) * e * 0.35; to[9]! += Math.sin(this.idle * 1.3) * 0.05; } k = 7; }
    else if (d.air) to = moves.jump; else if (d.hurt) { to = legs ? upper(moves.hurt, legs) : moves.hurt; k = 18; } else if (d.punch !== undefined && d.punch > 0) { const t = 1 - d.punch / 0.45; to = clip([[0, moves.ready], [0.34, moves.jab], [0.6, moves.jab], [1, moves.ready]], t); k = 30; }
    else if (d.low) to = moves.low; else { const top = d.aim !== null && d.aim !== undefined ? (d.gun === 'pistol' ? moves.pistol : moves.aim) : d.gun && d.gun !== 'pistol' ? moves.carry : d.ready ? moves.ready : null; to = legs ? (top ? upper(top, legs) : legs) : top ?? this.stand(); if (d.aim != null && d.pitch) { to = [...to]; to[10]! += d.pitch; to[14]! += d.pitch; to[8]! -= d.pitch * 0.5; } if (legs) k = 16; }
    this.p.to(to, 1 - Math.exp(-dt * k)); if (this.g) { const up = d.aim != null, r = this.p.root; r.updateWorldMatrix(true, true); r.worldToLocal(this.p.hand.getWorldPosition(this.g.position)); this.g.position.y += 0.03; this.g.rotation.set(up ? -(d.pitch ?? 0) : d.gun === 'pistol' ? 0.9 : 0.42, up ? 0 : d.gun === 'pistol' ? 0.1 : 0.55, 0, 'YXZ'); this.g.visible = d.down === undefined && !d.pose; } if (this.p.canTalk) this.face(dt);
  }
  private stand(): Pose { const p = [...REST], s = Math.sin(this.idle * 1.5); p[5]! += 0.02 + s * 0.015; p[4]! += Math.sin(this.idle * 0.45) * 0.03; p[9]! += Math.sin(this.idle * 0.6) * 0.22; p[11]! += s * 0.02; p[15]! += s * 0.02; p[18]! += 0.05; p[22]! -= 0.04; return p; }
  private face(dt: number) { this.blink -= dt; if (this.blink < -0.13) this.blink = 1.6 + Math.random() * 3.6; this.p.face('blink', this.blink < 0 ? 1 - Math.abs(this.blink + 0.065) / 0.065 : 0); this.mouth += (this.say - this.mouth) * Math.min(1, dt * 22); this.p.face('open', this.mouth); const k = Math.min(1, dt * 5); for (const m of ['smile', 'angry', 'worry'] as const) { this.feel[m]! += ((this.mood === m ? 0.85 : 0) - this.feel[m]!) * k; this.p.face(m, this.feel[m]!); } }
  free() { this.p.dispose(); this.c.all.delete(this); }
}
