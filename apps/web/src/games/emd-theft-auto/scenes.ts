import * as THREE from 'three';
import { clamp } from '../shell/kit.ts';
import type { Actor, Cast, Move, Role } from './cast.ts';
import type { Mood } from './missions.ts';
import { lines, type Line, type Who } from './story.ts';
import { solids } from './world.ts';

type V3 = readonly [number, number, number];
/** Who stands where: x, height, z, where they look (degrees, 0 is south), how they stand. */
type Stand = readonly [who: Role, x: number, y: number, z: number, h: number, pose?: Move];
type Wide = readonly [from: V3, to: V3, look: V3, look2: V3, fov: number];
export type Scene = { mood?: Mood; cast: readonly Stand[]; /** Pictures for the storyteller and for people who are not here. */ wide: readonly Wide[]; queue?: boolean; /** Everything is measured from the player's car. */ rel?: boolean };
const stall: readonly Stand[] = [['nanu', 126, 0, 214.35, 0, 'cook'], ['tara', 125, 0, 218.5, 172, 'hips'], ['joy', 127.3, 0, 218.6, 190, 'folded']];
const square: Wide = [[112, 5.4, 239], [118, 3.1, 233], [126, 2, 214], [126, 1.6, 215], 42], alley: Wide = [[137, 1.3, 226], [133.5, 1.5, 222.5], [126, 1.7, 216], [126, 1.7, 215.4], 36], roofs: Wide = [[96, 26, 270], [118, 20, 262], [140, 6, 205], [130, 4, 214], 46];
export const scenes: Record<string, Scene> = {
  m1a: { mood: 'rain', cast: [['tara', 25, 0, 589, 4, 'folded'], ['joy', 25.5, 0, 591.4, 184, 'talk2']], wide: [[[-26, 4, 604], [-10, 3, 598], [25, 4, 650], [25, 3, 630], 40], [[33, 1.4, 575], [31, 1.6, 580], [25, 1.4, 590], [25, 1.5, 590], 34], [[25, 6, 570], [25, 3.4, 577], [25, 2, 640], [25, 1.8, 600], 44]] },
  m1c: { cast: stall, wide: [square, alley] },
  m2a: { mood: 'dusk', cast: [['sohrab', 296, 0, 302, 0, 'talk2'], ['tara', 295, 0, 304.6, 160, 'hips'], ['joy', 297.3, 0, 304.8, 206, 'folded']], wide: [[[309, 3, 318], [305, 2.2, 314], [296, 2.2, 300], [296, 1.8, 302], 40]] },
  m2c: { cast: [['sohrab', 296, 0, 302, 0, 'cheer'], ['tara', 295, 0, 304.6, 160, 'folded'], ['joy', 297.3, 0, 304.8, 206, 'talk']], wide: [[[284, 2, 314], [288, 1.7, 310], [296, 1.8, 302], [296, 1.6, 303], 38]] },
  m3a: { mood: 'day', cast: stall, wide: [square, alley] }, m3c: { mood: 'dusk', cast: stall, wide: [alley, square] },
  m4a: { mood: 'night', cast: [['tara', 303.2, 0, 166.6, 84, 'folded'], ['joy', 305, 0, 166.8, 264, 'talk2']], wide: [[[290, 2, 153], [296, 1.8, 156], [304, 6, 176], [304, 3, 172], 48]] },
  m4c: { mood: 'night', cast: [['kaiser', 393, 92.35, 210.2, 6, 'folded'], ['sohrab', 394.9, 92.35, 208.6, 320, 'talk']], wide: [[[404, 99, 226], [401, 96, 221], [386, 92, 200], [392, 93.6, 209], 44], [[370, 108, 246], [378, 102, 236], [393, 92, 205], [393, 93, 209], 42]] },
  m5a: { mood: 'night', cast: [['tara', 167, 0, 415, 80, 'talk'], ['joy', 169, 0, 415.2, 262, 'folded']], wide: [[[150, 2.6, 412.5], [152.5, 1.9, 412.8], [172, 2.6, 417], [170, 1.8, 416], 46]] },
  m5c: { mood: 'night', cast: [['joy', 24, 0, 590, 60, 'talk2'], ['tara', 26, 0, 589.6, 320, 'hips'], ['nanu', 25.6, 0, 591.7, 200, 'folded']], wide: [[[36, 4, 604], [33, 2.6, 599], [25, 1.6, 590], [25, 1.5, 590], 38]] },
  m6a: { mood: 'night', cast: [['nanu', 25, 0, 594, 200, 'folded'], ['tara', 24.2, 0, 592, 20, 'hips'], ['joy', 26, 0, 592, 340, 'folded']], wide: [[[8, 2, 612], [12, 2.2, 607], [25, 2, 593], [25, 1.7, 593], 40]] },
  m6c: { mood: 'night', cast: [['tara', -348.6, 0, 296.4, 200, 'folded'], ['joy', -350.2, 0, 296.8, 160, 'talk2']], wide: [[[-332, 4, 314], [-337, 3, 309], [-350, 1.8, 294], [-349, 1.7, 296], 42]] },
  m7a: { mood: 'dusk', cast: [['bulbul', 104, 0, 27.4, 180, 'cheer'], ['tara', 103, 0, 25, 14, 'hips'], ['joy', 105.2, 0, 25, 340, 'folded']], wide: [[[112.5, 1.1, 34.5], [111, 1.5, 32.5], [103.6, 3.4, 24], [103.8, 1.8, 25], 50]] },
  m7c: { mood: 'night', cast: [['nanu', 126, 0, 214.35, 0, 'cook'], ['dilruba', 125, 0, 218.4, 168, 'folded'], ['tara', 127.4, 0, 219, 214, 'hips']], wide: [alley, square] },
  m8a: { mood: 'dawn', cast: [['joy', -348.6, 0, 297, 200, 'hands'], ['tara', -350.2, 0, 296.4, 90, 'hips'], ['sohrab', 296, 0, 303, 10, 'phone']], wide: [[[-332, 5, 316], [-338, 3, 309], [-350, 1.8, 294], [-349, 1.7, 296], 44]] },
  m8c: { rel: true, mood: 'dawn', cast: [['sohrab', 0, 0, -4.4, 180, 'hands'], ['tara', -0.7, 0, -6.6, 10, 'hips'], ['joy', 0.9, 0, -6.7, 350, 'folded']], wide: [[[4, 2.6, -12], [3, 2, -10], [0, 1.5, -5], [0, 1.4, -5], 40]] },
  m9a: { mood: 'dusk', cast: [['nanu', 126, 0, 214.35, 0, 'cook'], ['tara', 124.6, 0, 218.2, 60, 'phone'], ['joy', 127.6, 0, 218.6, 20, 'hips']], wide: [square] },
  m9b: { mood: 'dusk', cast: [['nanu', 126, 0, 219.4, 0, 'folded'], ['kaiser', 126.2, 0, 224.4, 182, 'talk'], ['tara', 124.3, 0, 218.2, 40, 'hips'], ['joy', 127.9, 0, 218.2, 330, 'folded']], wide: [square, [[136, 1.2, 228], [133, 1.3, 226], [126, 1.6, 221], [126, 1.5, 221], 38]] },
  m9c: { mood: 'storm', cast: [['nanu', 215, 0, -12, 90, 'talk'], ['joy', 216.8, 0, -13, 280, 'folded'], ['dilruba', 217, 0, -10.8, 262, 'talk2'], ['tara', 215.2, 0, -10.2, 120, 'hips']], wide: [[[230, 7, 2], [226, 5, -2], [215, 4, -60], [215, 2, -14], 50]] },
  m10a: { mood: 'storm', cast: [['tara', 214.2, 0, -18, 90, 'talk'], ['joy', 216.2, 0, -18, 270, 'folded']], wide: [[[250, 10, -90], [240, 7, -84], [215, 3, -58], [215, 3, -58], 48]] },
  m10c: { mood: 'storm', cast: [['kaiser', 215, 0, -57, 0, 'kneel'], ['dilruba', 212.8, 0, -54, 160, 'pistol'], ['tara', 215.3, 0, -53, 182, 'hips'], ['joy', 217.2, 0, -53.6, 200, 'folded']], wide: [[[226, 5, -44], [223, 3.4, -47], [215, 1.4, -56], [215, 1.4, -56], 42]] },
  endLaw: { mood: 'dawn', queue: true, cast: [['dilruba', 126, 0, 222.4, 0, 'cook'], ['nanu', 126, 0, 224.6, 180, 'folded'], ['tara', 138, 0, 219.4, 74, 'folded'], ['joy', 139.8, 0, 219.8, 266, 'talk2']], wide: [[[104, 9, 246], [112, 7, 242], [130, 1, 226], [128, 1.4, 224], 44], [[150, 22, 262], [142, 30, 280], [126, 2, 222], [150, 10, 170], 46]] },
  endSea: { mood: 'dawn', cast: [['tara', 24, 0, 627, 40, 'folded'], ['joy', 25.8, 0, 627.4, 310, 'talk2'], ['dilruba', 215, 0, -30, 180, 'hips']], wide: [[[100, 34, 280], [118, 28, 262], [150, 0, 190], [130, 2, 214], 46], [[-40, 3, 640], [-52, 4, 650], [-140, 2, 520], [-150, 2, 500], 40]] },
};
const D = Math.PI / 180, A = new THREE.Vector3(), B = new THREE.Vector3(), dirOf = (h: number): [number, number] => [Math.sin(h), Math.cos(h)];
type Shot = { from: THREE.Vector3; to: THREE.Vector3; look: THREE.Vector3; look2: THREE.Vector3; fov: number };
/** Films a scene by itself: it looks at whoever speaks, changes the size of the picture, and never stands inside a wall. */
export class Director {
  scene: Scene | null = null; id = ''; list: Line[] = []; i = -1; private who = new Map<Role, { a: Actor; x: number; y: number; z: number; h: number; pose: Move }>(); private extra: Actor[] = []; private shot: Shot | null = null; private t = 0; private len = 4; private nth = 0; private wideN = 0; ready = false; private base = { x: 0, z: 0, h: 0 }; private lastSide = 1;
  constructor(private cast: Cast) {}
  get line(): Line | null { return this.list[this.i] ?? null; }
  /** Where the soft film lamp stands: beside the camera, near the face that speaks. */
  key(cam: THREE.Vector3, out: THREE.Vector3): number { const w = (this.line && this.who.get(this.line.who as Role)) ?? [...this.who.values()][0]; if (!w) return 0; const dx = cam.x - w.x, dz = cam.z - w.z, d = Math.hypot(dx, dz) || 1, far = d > 4.5, r = far ? 2.6 : 1.5, a = 0.75; out.set(w.x + ((dx * Math.cos(a) - dz * Math.sin(a)) / d) * r, w.y + (far ? 3 : 2.15), w.z + ((dx * Math.sin(a) + dz * Math.cos(a)) / d) * r); return far ? 9 : 3.6; }
  get focus() { const w = this.line && this.who.get(this.line.who as Role), f = w ?? [...this.who.values()][0]; return f ? { x: f.x, z: f.z } : null; }
  async begin(id: string, at: { x: number; z: number; h: number }) {
    this.end(); this.id = id; const s = (this.scene = scenes[id] ?? { cast: [], wide: [] }); this.list = lines[id] ?? []; this.i = -1; this.nth = 0; this.wideN = 0; this.ready = false; this.base = s.rel ? at : { x: 0, z: 0, h: 0 }; const need = [...new Set([...s.cast.map((c) => c[0]), ...(s.queue ? (['man', 'uncle', 'woman', 'aunty'] as const) : [])])];
    await Promise.all(need.map((r) => this.cast.get(r))); if (this.scene !== s || this.id !== id) return; const [sn, cs] = dirOf(this.base.h);
    for (const [r, x, y, z, h, p] of s.cast) { const a = this.cast.make(r); if (!a) continue; const X = s.rel ? this.base.x + x * cs + z * sn : x, Z = s.rel ? this.base.z - x * sn + z * cs : z; this.who.set(r, { a, x: X, y, z: Z, h: h * D + this.base.h, pose: p ?? 'hips' }); a.at(X, y, Z, h * D + this.base.h); a.act(1, { pose: p ?? 'hips' }); }
    if (s.queue) for (let i = 0; i < 14; i++) { const a = this.cast.make((['man', 'aunty', 'uncle', 'woman'] as const)[i % 4]!, i); if (a) { a.at(126 + Math.sin(i * 0.5) * (i > 4 ? 1.8 : 0.2), 0, 226 + i * 0.95, Math.PI + Math.sin(i) * 0.2); this.extra.push(a); } } this.ready = true;
  }
  /** The next line, or null at the end. */
  next(): Line | null { this.i++; const l = this.line; if (l) { this.cut(l); for (const [r, w] of this.who) w.a.mood = r === l.who ? l.mood : w.a.mood; } return l; }
  private set(f: V3 | THREE.Vector3, t: V3 | THREE.Vector3, a: V3 | THREE.Vector3, b: V3 | THREE.Vector3, fov: number) { const v = (p: V3 | THREE.Vector3) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p)); this.shot = { from: v(f), to: v(t), look: v(a), look2: v(b), fov }; this.t = 0; }
  private rel(p: V3): V3 { if (!this.scene?.rel) return p; const [s, c] = dirOf(this.base.h); return [this.base.x + p[0] * c + p[2] * s, p[1], this.base.z - p[0] * s + p[2] * c]; }
  private cut(l: Line) {
    this.len = 3 + l.text[0].length / 15; const w = this.who.get(l.who as Role), S = this.scene!; if (!w || (this.nth === 0 && S.wide.length && this.i === 0)) { const q = S.wide[this.wideN++ % Math.max(1, S.wide.length)]; if (q) { this.set(this.rel(q[0]), this.rel(q[1]), this.rel(q[2]), this.rel(q[3]), q[4]); this.nth++; return; } if (!w) return; }
    const near = [...this.who.values()].filter((o) => o !== w && Math.hypot(o.x - w!.x, o.z - w!.z) < 9), other = near.sort((a, b) => Math.hypot(a.x - w!.x, a.z - w!.z) - Math.hypot(b.x - w!.x, b.z - w!.z))[0], tall = w!.a.p.look.tall, head = w!.y + tall * 0.925, kind = this.nth++ % 5; this.lastSide *= -1; const s = this.lastSide;
    const see = (h: number, d: number, y: number, fov: number, push: number) => { const [a, b] = dirOf(h); A.set(w!.x + a * d, w!.y + y, w!.z + b * d); this.clear(w!, head, A); B.copy(A); B.x += (w!.x - B.x) * push; B.z += (w!.z - B.z) * push; this.set(A, B, new THREE.Vector3(w!.x, head - 0.06, w!.z), new THREE.Vector3(w!.x, head - 0.03, w!.z), fov); };
    if (other && (kind === 0 || kind === 3)) { const dx = w!.x - other.x, dz = w!.z - other.z, d = Math.hypot(dx, dz) || 1, oh = other.y + other.a.p.look.tall; A.set(other.x - (dx / d) * 0.72 + (dz / d) * 0.42 * s, Math.max(oh * 0.97, head - 0.12), other.z - (dz / d) * 0.72 - (dx / d) * 0.42 * s); if (!this.clear(w!, head, A)) { B.copy(A).lerp(new THREE.Vector3(w!.x, head, w!.z), 0.05); this.set(A, B, new THREE.Vector3(w!.x, head - 0.1, w!.z), new THREE.Vector3(w!.x, head - 0.08, w!.z), 34); return; } }
    if (other && kind === 2) { const mx = (w!.x + other.x) / 2, mz = (w!.z + other.z) / 2, dx = w!.x - other.x, dz = w!.z - other.z, d = Math.hypot(dx, dz) || 1, r = 2 + d * 0.7; A.set(mx + (dz / d) * r * s, w!.y + 1.45, mz - (dx / d) * r * s); if (!this.clear(w!, head, A)) { this.set(A, B.copy(A).lerp(new THREE.Vector3(mx, w!.y + 1.45, mz), 0.1), new THREE.Vector3(mx, w!.y + 1.38, mz), new THREE.Vector3(mx, w!.y + 1.4, mz), 38); return; } }
    see(w!.h + (kind === 1 ? 0.32 : 0.55) * s, kind === 1 ? 1.12 : 1.55, tall * (kind === 1 ? 0.92 : 0.84), kind === 1 ? 30 : 34, 0.1);
  }
  /** Pulls the camera out of a wall. True when it had to. */
  private clear(w: { x: number; z: number }, y: number, c: THREE.Vector3): boolean { const dx = c.x - w.x, dy = c.y - y, dz = c.z - w.z, d = Math.hypot(dx, dy, dz) || 1, f = solids.ray(w.x, y, w.z, dx / d, dy / d, dz / d, d + 0.25); if (f >= d + 0.2) return false; const k = Math.max(0.55, f - 0.25) / d; c.set(w.x + dx * k, y + dy * k, w.z + dz * k); return true; }
  draw(dt: number, cam: THREE.PerspectiveCamera, loud: number, reduced = false) {
    this.t += dt; const l = this.line; for (const [r, w] of this.who) { const me = l?.who === r; w.a.say = me ? loud : 0; if (!me && this.t > 1) w.a.mood = w.a.mood === 'smile' ? 'smile' : 'calm'; const talk: Move = w.pose === 'cook' || w.pose === 'phone' || w.pose === 'kneel' || w.pose === 'pistol' ? w.pose : this.nth % 2 ? 'talk' : 'talk2'; w.a.act(dt, { pose: me ? talk : w.pose, ...(w.pose === 'pistol' ? { gun: 'pistol' as const, aim: 0 } : {}) }); } for (const a of this.extra) a.act(dt, {});
    const s = this.shot; if (!s) return; const k = reduced ? 0 : clamp(this.t / this.len, 0, 1); cam.position.lerpVectors(s.from, s.to, k); if (!reduced) { cam.position.x += Math.sin(this.t * 0.9) * 0.012; cam.position.y += Math.sin(this.t * 1.3) * 0.01; } A.lerpVectors(s.look, s.look2, k); cam.up.set(0, 1, 0); cam.lookAt(A); if (Math.abs(cam.fov - s.fov) > 0.01) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
  }
  end() { for (const w of this.who.values()) w.a.free(); for (const a of this.extra) a.free(); this.who.clear(); this.extra = []; this.scene = null; this.id = ''; this.list = []; this.i = -1; this.shot = null; this.ready = false; }
}
/** Who is needed for the scenes of a mission, so they can be fetched early. */
export const castOf = (ids: readonly string[]): Role[] => [...new Set(ids.flatMap((i) => scenes[i]?.cast.map((c) => c[0]) ?? []))];
export type { Who };
