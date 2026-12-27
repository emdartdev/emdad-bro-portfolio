import * as THREE from 'three';
import { Beast, loadAnimals, type Animal } from '../shell/beasts.ts';
import { clip, mix, pose, poses, run, type Pose } from '../shell/figure.ts';
import { rng, turn } from '../shell/kit.ts';
import type { Folk, Troupe } from '../shell/people.ts';
import { solid } from './blocks.ts';
import { looks } from './story.ts';
import { SEA, walk, type Body, type World } from './world.ts';

const idle = pose({ la: [2, 9, 0, 16], ra: [4, 9, 0, 18], ll: [2, 4, 4], rl: [-2, 4, 4] }), hips = pose({ sp: [-3, 6, 0], hd: [0, -6], la: [-14, 42, 0, 92], ra: [4, 9, 0, 18], ll: [4, 6, 6], rl: [-4, 6, 4] }), wave = (t: number) => pose({ sp: [-4, 0, 3], hd: [-6, 0], ra: [150, 34 + Math.sin(t * 9) * 16, 0, 34], la: [4, 9, 0, 16] }), bend = pose({ sp: [34, 0, 0], hip: [12, 0, 0], hd: [10, 0], la: [54, 4, 0, 24], ra: [54, 4, 0, 24], ll: [22, 5, 34], rl: [6, 5, 26] }), holdUp = pose({ sp: [-4, 0, 0], hd: [-14, 0], la: [120, 6, 0, 46], ra: [120, 6, 0, 46] });
export type Job = 'home' | 'crew' | 'cheer';
/** Somebody who lives on the island: walks about near home, looks at the player, or carries blocks for the building. */
export class Soul {
  body: Body; yaw = 0; private ph = Math.random() * 6; private to: [number, number] | null = null; private wait = 1 + Math.random() * 3; private stuck = 0; private act: 'idle' | 'hips' | 'wave' = 'idle'; toss = 0; job: Job = 'home'; pace: number; private t = Math.random() * 9; face: [number, number] | null = null; talked = 0;
  constructor(readonly who: string, readonly f: Folk, public home: [number, number], private w: World, private r: () => number) { this.body = { x: home[0], y: 0, z: home[1], vx: 0, vy: 0, vz: 0, ground: false, fly: false }; this.pace = who === 'bacchu' ? 2.6 : who === 'ostad' ? 0.9 : 1.35; this.place(home[0], home[1]); }
  /** The floor below the open sky or a roof, seen from the ground up. */
  static floor(w: World, x: number, z: number) { const X = Math.floor(x), Z = Math.floor(z); let y = Math.max(w.land(X, Z), SEA - 1) + 1; while (y < 40 && (solid(w.get(X, y, Z)) || solid(w.get(X, y + 1, Z)))) y++; return y; }
  place(x: number, z: number) { this.body.x = x; this.body.z = z; this.body.y = Soul.floor(this.w, x, z) + 0.01; this.body.vx = this.body.vz = this.body.vy = 0; this.to = null; }
  world(w: World) { this.w = w; }
  step(dt: number, px: number, pz: number) {
    const b = this.body; this.t += dt; this.toss = Math.max(0, this.toss - dt); this.talked = Math.max(0, this.talked - dt); let wx = 0, wz = 0; const near = Math.hypot(px - b.x, pz - b.z);
    if (this.to && !this.toss) { const dx = this.to[0] - b.x, dz = this.to[1] - b.z, d = Math.hypot(dx, dz); if (d < 0.35 || this.stuck > 0.7 || (near < 2.4 && this.job === 'home')) { this.to = null; this.stuck = 0; this.wait = 1.5 + this.r() * 5; this.act = this.r() < 0.4 ? 'hips' : 'idle'; } else { wx = dx / d; wz = dz / d; } } else if ((this.wait -= dt) <= 0 && this.job !== 'cheer') { const a = this.r() * 6.28, d = 1 + this.r() * (this.job === 'crew' ? 2 : this.who === 'bacchu' ? 7 : 4), x = this.home[0] + Math.cos(a) * d, z = this.home[1] + Math.sin(a) * d; this.wait = 1; if (Math.abs(Soul.floor(this.w, x, z) - b.y) < 1.2 && this.w.land(Math.floor(x), Math.floor(z)) >= SEA) this.to = [x, z]; }
    const ox = b.x, oz = b.z; walk(this.w, b, { x: wx, z: wz, up: 0, jump: this.stuck > 0.25 && !!this.to }, dt, this.pace); const v = Math.hypot(b.x - ox, b.z - oz) / dt; if (this.to && v < this.pace * 0.25) this.stuck += dt; else this.stuck = Math.max(0, this.stuck - dt); if (b.y < 2) this.place(this.home[0], this.home[1]);
    const look = this.face ?? (near < 6 && !this.to ? [px, pz] : null), aim = this.to ? Math.atan2(wx, wz) : look ? Math.atan2(look[0]! - b.x, look[1]! - b.z) : this.yaw; this.yaw += turn(this.yaw, aim) * Math.min(1, dt * 6); this.ph += v * dt * (this.who === 'bacchu' ? 5.4 : 4); this.v = v;
  }
  private v = 0;
  draw(dt: number, say: number) {
    const f = this.f, b = this.body; f.root.position.set(b.x, b.y, b.z); f.root.rotation.y = this.yaw; let p: Pose; const br = Math.sin(this.t * 1.7) * 0.5 + 0.5; if (this.job === 'cheer') p = mix(poses.cheer, holdUp, 0.5 + 0.5 * Math.sin(this.t * 7 + b.x)); else if (this.toss > 0) { const k = 1 - this.toss / 0.95; p = clip([[0, idle], [0.32, bend], [0.6, poses.throwBack], [0.78, poses.throwGo], [1, idle]], k); } else if (this.v > 0.25) p = run(this.ph, this.who === 'bacchu' ? 0.35 : 0); else p = this.talked > 0 ? wave(this.t) : mix(this.act === 'hips' ? hips : idle, idle, br * 0.12);
    f.to(p, 1 - Math.exp(-dt * 12)); if (this.job === 'cheer') f.root.position.y += Math.max(0, Math.sin(this.t * 8 + b.z)) * 0.14; f.face('smile', this.job === 'cheer' || this.talked > 0 ? 0.8 : 0.15); f.live(dt, say);
  }
}
const kinds = [['hen', 0, 1], ['hen', 0, 1], ['rooster', 0, 1], ['duck', 2, 1], ['duck', 2, 1], ['duck', 2, 1], ['dog', 1, 1], ['goat', 3, 1], ['cow', 7, 1]] as const, homes: Record<string, readonly [number, number, number]> = { hen: [70, 84, 5], rooster: [71, 85, 5], duck: [57, 106, 3], dog: [66, 95, 7], goat: [52, 80, 5], cow: [36, 90, 5] };
/** Animals that come once the island is a place to live. */
export class Herd {
  root = new THREE.Group(); private all: { b: Beast; kind: string; from: number; body: Body; yaw: number; to: [number, number] | null; wait: number; v: number }[] = []; private r = rng(3); private stop = new AbortController(); private look: Map<string, Animal> | null = null; ready: Promise<void>;
  constructor(private w: World) { this.ready = loadAnimals(['cow', 'goat', 'dog', 'hen', 'rooster', 'duck'], this.stop.signal, '/games/farm.dat').then((l) => { this.look = l; if (this.stop.signal.aborted) { for (const a of l.values()) a.geo.dispose(); return; } for (const [k, from] of kinds) { const b = new Beast(k, l.get(k)!, 1), [x, z, d] = homes[k]!, a = this.r() * 6.28; b.root.visible = false; this.root.add(b.root); this.all.push({ b, kind: k, from, body: { x: x + Math.cos(a) * d * 0.6, y: 0, z: z + Math.sin(a) * d * 0.4, vx: 0, vy: 0, vz: 0, ground: false, fly: false }, yaw: a, to: null, wait: this.r() * 4, v: 0 }); } this.place(); }).catch(() => {}); }
  private place() { for (const a of this.all) a.body.y = a.kind === 'duck' ? SEA - 0.2 : Soul.floor(this.w, a.body.x, a.body.z); }
  world(w: World) { this.w = w; this.place(); }
  draw(dt: number, t: number, won: number, sea: number) {
    for (const a of this.all) {
      a.b.root.visible = won > a.from; if (!a.b.root.visible) continue; const b = a.body, duck = a.kind === 'duck', [hx, hz, d] = homes[a.kind]!, pace = duck ? 0.6 : a.kind === 'dog' ? 2 : a.kind === 'cow' ? 0.8 : 1; let wx = 0, wz = 0;
      if (a.to) { const dx = a.to[0] - b.x, dz = a.to[1] - b.z, l = Math.hypot(dx, dz); if (l < 0.3 || (a.wait += dt) > 6) { a.to = null; a.wait = -1 - this.r() * 6; } else { wx = dx / l; wz = dz / l; } } else if ((a.wait += dt) > 0) { const q = this.r() * 6.28, x = hx + Math.cos(q) * d * this.r(), z = hz + Math.sin(q) * d * this.r(), g = this.w.land(Math.floor(x), Math.floor(z)); if (duck ? g < SEA - 1 : g >= SEA && Math.abs(Soul.floor(this.w, x, z) - b.y) < 1.6) a.to = [x, z]; a.wait = 0; }
      const ox = b.x, oz = b.z; if (duck) { b.x += wx * pace * dt; b.z += wz * pace * dt; b.y = sea - 0.16 + Math.sin(t * 1.4 + hx + b.x) * 0.03; } else walk(this.w, b, { x: wx, z: wz, up: 0, jump: false }, Math.min(dt, 0.033), pace); const v = Math.hypot(b.x - ox, b.z - oz) / Math.max(dt, 1e-3); a.v += (v - a.v) * Math.min(1, dt * 6); if (a.to && !duck && v < 0.1 && a.wait > 0.8) { a.to = null; a.wait = -0.5; }
      if (a.to) a.yaw += turn(a.yaw, Math.atan2(wx, wz)) * Math.min(1, dt * 4); a.b.eat += ((!a.to && !duck && a.wait < -1.2 ? 1 : 0) - a.b.eat) * Math.min(1, dt * 2); a.b.root.position.set(b.x, b.y, b.z); a.b.root.rotation.y = a.yaw; a.b.draw(t + hx, dt, duck ? a.v * 0.5 : a.v, 0);
    }
  }
  dispose() { this.stop.abort(); for (const a of this.all) a.b.dispose(); for (const a of this.look?.values() ?? []) a.geo.dispose(); }
}
/** Brings the people of the island in one after another, so the start stays quick. */
export class Village {
  root = new THREE.Group(); souls = new Map<string, Soul>(); private r = rng(8); private dead = false;
  constructor(private cast: Troupe, private w: World, private max: number) {}
  /** Who should be here now, and where. The rest go home. */
  set(list: readonly (readonly [string, number, number])[], w: World) { this.w = w; const want = list.slice(0, this.max); for (const [k, s] of this.souls) { s.world(w); if (!want.some(([q]) => q === k)) { s.f.root.visible = false; s.job = 'home'; s.face = null; } } for (const [who, x, z] of want) { const s = this.souls.get(who); if (s) { s.f.root.visible = true; s.job = 'home'; s.face = null; if (Math.hypot(s.home[0] - x, s.home[1] - z) > 0.5 || Math.hypot(s.body.x - x, s.body.z - z) > 12) { s.home = [x, z]; s.place(x, z); } } else void this.come(who, x, z); } }
  private async come(who: string, x: number, z: number) { const n = looks[who]!; try { await this.cast.need([n]); } catch { return; } if (this.dead || this.souls.has(who) || !this.cast.has(n)) return; const f = this.cast.make(n, 1, 0.35), s = new Soul(who, f, [x, z], this.w, this.r); this.root.add(f.root); this.souls.set(who, s); }
  get here() { return [...this.souls.values()].filter((s) => s.f.root.visible); }
  dispose() { this.dead = true; for (const s of this.souls.values()) s.f.dispose(); }
}
