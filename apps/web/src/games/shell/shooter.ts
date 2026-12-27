import type { Two } from '../guides.ts';
import { clamp } from './kit.ts';
import type { Mover, Solids } from './solids.ts';
/** Guns and walking shared by the two shooting games. No drawing. */
export type GunId = 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper' | 'lmg';
export type GunSpec = { id: GunId; name: Two; dmg: number; gap: number; mag: number; load: number; hip: number; aim: number; kick: number; far: number; pellets: number; auto: boolean; zoom: number; pace: number; spare: number; sound: 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'sniper' };
const g = (id: GunId, name: Two, dmg: number, gap: number, mag: number, load: number, hip: number, aim: number, kick: number, far: number, o: Partial<GunSpec> = {}): GunSpec => ({ id, name, dmg, gap, mag, load, hip, aim, kick, far, pellets: 1, auto: true, zoom: 0.72, pace: 1, spare: mag * 4, sound: 'rifle', ...o });
export const guns: Record<GunId, GunSpec> = {
  pistol: g('pistol', ['Doel pistol', 'দোয়েল পিস্তল'], 26, 0.15, 14, 1.2, 0.028, 0.006, 0.016, 22, { auto: false, zoom: 0.8, pace: 1.06, sound: 'pistol' }), smg: g('smg', ['Tuntuni SMG', 'টুনটুনি এসএমজি'], 17, 0.068, 34, 1.6, 0.042, 0.016, 0.009, 18, { pace: 1.04, zoom: 0.78, sound: 'smg' }), rifle: g('rifle', ['Machranga rifle', 'মাছরাঙা রাইফেল'], 27, 0.1, 30, 1.9, 0.036, 0.006, 0.013, 45), shotgun: g('shotgun', ['Shalik shotgun', 'শালিক শটগান'], 13, 0.72, 7, 2.2, 0.075, 0.055, 0.05, 11, { pellets: 9, auto: false, zoom: 0.85, sound: 'shotgun', spare: 35 }),
  sniper: g('sniper', ['Chil long rifle', 'চিল দূরপাল্লা রাইফেল'], 110, 1.15, 5, 2.5, 0.09, 0.0006, 0.06, 200, { auto: false, zoom: 0.24, pace: 0.94, sound: 'sniper', spare: 25 }), lmg: g('lmg', ['Dhanesh LMG', 'ধনেশ এলএমজি'], 24, 0.085, 80, 3.4, 0.055, 0.014, 0.012, 50, { pace: 0.88, spare: 160 }),
};
/** Less damage far away, never under 45%. */
export const falloff = (s: GunSpec, d: number) => clamp(1 - (d - s.far) / (s.far * 2.2), 0.45, 1);
export type Grip = { id: GunId; mag: number; spare: number };
export const grip = (id: GunId): Grip => ({ id, mag: guns[id].mag, spare: guns[id].spare });
/** What a pair of hands does with up to a few guns. */
export class Hands {
  cur = 0; cool = 0; load = 0; draw = 0.4; bloom = 0; constructor(public slots: (Grip | null)[]) {}
  get now(): Grip | null { return this.slots[this.cur] ?? null; } get spec(): GunSpec { return guns[this.now?.id ?? 'pistol']; }
  swap(to = -1): boolean { const n = this.slots.length; if (to < 0) { to = this.cur; do to = (to + 1) % n; while (!this.slots[to] && to !== this.cur); } if (to === this.cur || !this.slots[to]) return false; this.cur = to; this.load = 0; this.draw = 0.42; this.cool = 0; return true; }
  reload(): boolean { const w = this.now; if (!w || this.load || w.spare <= 0 || w.mag >= this.spec.mag) return false; this.load = this.spec.load; return true; }
  /** One step of time. True when a shot leaves the barrel. */
  step(dt: number, fire: boolean, press: boolean, busy = false): boolean {
    const w = this.now; this.cool -= dt; this.draw = Math.max(0, this.draw - dt); this.bloom = Math.max(0, this.bloom - dt * 3.2); if (!w) return false; const s = this.spec;
    if (this.load > 0 && (this.load -= dt) <= 0) { this.load = 0; const n = Math.min(s.mag - w.mag, w.spare); w.mag += n; w.spare -= n; }
    if (busy || this.load || this.draw || this.cool > 0 || !(s.auto ? fire : press)) return false; if (!w.mag) { this.reload(); return false; } w.mag--; this.cool = s.gap; this.bloom = Math.min(1, this.bloom + (s.auto ? 0.16 : 0.5)); if (!w.mag) this.cool = Math.max(this.cool, 0.25); return true;
  }
  /** How far a shot may stray, in radians. */
  spread(ads: number, speed: number, low: boolean, air: boolean) { const s = this.spec, hip = s.hip * (1 + speed * 0.13 + this.bloom * 0.9) * (low ? 0.75 : 1); return (hip + (s.aim * (1 + this.bloom * 1.6 + speed * 0.4) - hip) * ads) * (air ? 2.4 : 1); }
}
export type Body = Mover & { yaw: number; pitch: number; ads: number; low: number; sprint: boolean; paces: number; slide: number };
export const body = (x: number, y: number, z: number, yaw = 0): Body => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: true, yaw, pitch: 0, ads: 0, low: 0, sprint: false, paces: 0, slide: 0 });
export type Want = { x: number; y: number; jump: boolean; low: boolean; sprint: boolean; aim: boolean };
export const EYE = 1.62, LOW = 1.02;
export const eye = (b: Body) => b.y + EYE + (LOW - EYE) * b.low;
/** Looking straight ahead is -z at yaw 0, as cameras do. */
export const ahead = (yaw: number, pitch: number, out = { x: 0, y: 0, z: 0 }) => { const c = Math.cos(pitch); out.x = -Math.sin(yaw) * c; out.y = Math.sin(pitch); out.z = -Math.cos(yaw) * c; return out; };
/** Moves a person. Returns 'jump', 'land', 'step' or nothing. */
export function walk(b: Body, s: Solids, ground: (x: number, z: number) => number, dt: number, w: Want, pace = 1, quick = 5): '' | 'jump' | 'land' | 'step' {
  let ev: '' | 'jump' | 'land' | 'step' = ''; b.sprint = w.sprint && w.y > 0.5 && !w.aim && b.on && !(w.low && !b.slide); if (b.sprint && w.low && !b.slide && Math.hypot(b.vx, b.vz) > quick * 1.2) b.slide = 0.75; b.slide = Math.max(0, b.slide - dt); const low = w.low || b.slide > 0; b.low += ((low ? 1 : 0) - b.low) * Math.min(1, dt * 11); b.ads += ((w.aim ? 1 : 0) - b.ads) * Math.min(1, dt * 13);
  const sp = quick * pace * (b.slide ? 1.75 : b.sprint ? 1.5 : low ? 0.52 : 1) * (1 - 0.42 * b.ads), sin = Math.sin(b.yaw), cos = Math.cos(b.yaw), k = Math.min(1, dt * (b.on ? (b.slide ? 2 : 12) : 2.2)), tx = (cos * w.x - sin * w.y) * sp, tz = (-sin * w.x - cos * w.y) * sp; b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k;
  if (w.jump && b.on) { b.vy = 7.2; b.on = false; b.slide = 0; ev = 'jump'; } const was = b.on, fall = b.vy; s.move(b, dt, 0.36, 1.3 + 0.45 * (1 - b.low), ground); if (!was && b.on && fall < -3) ev = 'land'; if (b.on) { const v = Math.hypot(b.vx, b.vz); b.paces += v * dt; if (!b.slide && Math.floor(b.paces / 2.2) !== Math.floor((b.paces - v * dt) / 2.2)) ev ||= 'step'; } return ev;
}
/** Helps a finger to aim: turns gently towards a target close to the middle. */
export function assist(b: Body, at: { x: number; y: number; z: number } | null, dt: number, k = 1) { if (!at) return; const dx = at.x - b.x, dy = at.y - eye(b), dz = at.z - b.z, yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)); let d = (yaw - b.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; if (Math.hypot(d, pitch - b.pitch) > 0.16) return; b.yaw += d * Math.min(1, dt * 5 * k); b.pitch += (pitch - b.pitch) * Math.min(1, dt * 5 * k); }
