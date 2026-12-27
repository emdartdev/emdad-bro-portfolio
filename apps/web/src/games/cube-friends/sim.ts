import { clamp, rng, turn } from '../shell/kit.ts';
import { ARENA, coinRush, courses, DROP, DRUM, drum, FLOORS, GRID, own, paintYard, TILE, tileDrop, YARD, yard, type CourseId, type Level, type V3, type Who } from './levels.ts';

export type RoundId = 'steps' | 'coins' | 'tiles' | 'tail' | 'spin' | 'paint';
/** The first three make the cup. */
export const rounds: readonly { id: RoundId; limit: number }[] = [{ id: 'steps', limit: 170 }, { id: 'coins', limit: 60 }, { id: 'tiles', limit: 120 }, { id: 'tail', limit: 60 }, { id: 'spin', limit: 75 }, { id: 'paint', limit: 60 }];
export const POINTS = [10, 7, 5, 3, 2, 1];
export type Look = { who: Who; paint: string; hat: number };
export const paintOf = (l: Look) => l.paint || own[l.who];
export type Wish = { x: number; z: number; jump: boolean; dive: boolean };
/** What a round may be told: its course, how good the others are (0 is normal), and who plays together. */
export type Opts = { limit?: number; course?: CourseId; hard?: number; teams?: readonly number[] };
/** What else a level asks for. `no` counts falls and knocks. */
export type Extra = readonly ['first' | 'top' | 'finish' | 'coins' | 'time' | 'no' | 'falls' | 'ribbons' | 'score' | 'alive' | 'steals' | 'lead', number];
type Mind = { skill: number; k: number; side: number; think: number; aim: V3 | null; coin: number; tile: number; best: number; bestAt: number; falls: number; air: V3 | null; clumsy: boolean; hold: number };
export type Friend = { look: Look; p: V3; v: V3; yaw: number; ground: number; coyote: number; stun: number; dive: number; land: number; check: number; piece: number; done: number; out: boolean; coins: number; /** Seconds with the ribbon, or tiles painted. */ score: number; steals: number; falls: number; knocks: number; speed: number; mind: Mind };
export type Coin = { p: V3; big: boolean; on: boolean; back: number };
export type Event = { t: 'jump' | 'land' | 'coin' | 'knock' | 'fall' | 'pad' | 'finish' | 'tile' | 'out' | 'steal' | 'bow' | 'splash' | 'bar'; who: number; p: V3 };
export const FUSE = 0.95;
const R = 0.34, HALF = 0.24, FOOT = R + HALF, HIP = 0.27, SPEED = 5.6, JUMP = 8.4, G = 23;

/** One round. No drawing here, so tests can play it at any speed. */
export class Round {
  level: Level; friends: Friend[] = []; coins: Coin[] = []; at: V3[]; gone: Uint8Array; heat: Float32Array; time = 0; over = false; events: Event[] = []; order: number[] = []; rescues = 0; limit: number;
  /** Who has the ribbon (-1: nobody), where it lies then, and how long it cannot be taken. */
  tail = -1; tailAt: V3 = [0, 1.9, 0]; grace = 0; /** The team of every tile, -1 for white. */ ink = new Int8Array(YARD * YARD).fill(-1); bows: boolean[]; team: readonly number[]; private delta: V3[]; private r: () => number;
  constructor(public id: RoundId, looks: Look[], seed: number, o: number | Opts = {}) {
    const q = typeof o === 'number' ? { limit: o } : o, hard = q.hard ?? 0; this.limit = q.limit ?? rounds.find((x) => x.id === id)!.limit; this.r = rng(seed); this.level = id === 'steps' ? courses[q.course ?? 'sky']() : { coins: coinRush, tiles: tileDrop, tail: yard, spin: drum, paint: paintYard }[id](); this.team = q.teams ?? looks.map((_, i) => i);
    this.at = this.level.pieces.map((x) => [...x.p]); this.delta = this.at.map(() => [0, 0, 0]); this.gone = new Uint8Array(this.at.length); this.heat = new Float32Array(this.at.length); this.bows = this.level.ribbons.map(() => true);
    looks.forEach((look, i) => { const p = [...this.level.starts[i]!] as V3; const skill = i ? clamp(0.5 + (i - 1) * 0.085 + this.r() * 0.06 + (q.teams && q.teams[i] === q.teams[0] ? 0.16 : hard), 0.2, 1) : 1; this.friends.push({ look, p, v: [0, 0, 0], yaw: Math.PI, ground: -1, coyote: 0, stun: 0, dive: 0, land: 0, check: 0, piece: 0, done: 0, out: false, coins: 0, score: 0, steals: 0, falls: 0, knocks: 0, speed: i ? 0.81 + skill * 0.13 : 1, mind: { skill, k: 0, side: (i - 2.5) * 0.26, think: 0, aim: null, coin: -1, tile: -1, best: 0, bestAt: 0, falls: 0, air: null, clumsy: false, hold: 0 } }); });
    if (id === 'coins') for (let i = 0; i < 15; i++) this.coins.push(this.newCoin(i % 6 === 0)); if (id === 'paint') for (let i = 0; i < 3; i++) this.coins.push(this.newCoin(true));
  }
  private newCoin(big: boolean): Coin { for (;;) { const w = this.id === 'paint' ? YARD - 2 : ARENA - 1, x = (this.r() * 2 - 1) * w, z = (this.r() * 2 - 1) * w; let y = 0; for (const q of this.level.pieces) if (Math.abs(x - q.p[0]) < q.s[0] / 2 && Math.abs(z - q.p[2]) < q.s[2] / 2) y = Math.max(y, q.p[1] + q.s[1] / 2); if (y < 2.1) return { p: [x, y + 0.6, z], big, on: true, back: 0 }; } }
  private place(m: { d: V3; t: number; o: number }, p: V3, t: number): V3 { const s = Math.sin((t * Math.PI * 2) / m.t + m.o); return [p[0] + m.d[0] * s, p[1] + m.d[1] * s, p[2] + m.d[2] * s]; }
  /** Where a piece will be a little later. */
  where(i: number, dt = 0): V3 { const q = this.level.pieces[i]!; return q.move ? this.place(q.move, q.p, this.time + dt) : q.p; }
  hammerAt(i: number, dt = 0): V3 { const h = this.level.hammers[i]!, a = Math.sin(((this.time + dt) * Math.PI * 2) / h.t + h.o) * h.swing; return [h.p[0] + Math.sin(a) * h.len, h.p[1] - Math.cos(a) * h.len, h.p[2]]; }
  barAngle(i: number, dt = 0) { const b = this.level.bars[i]!, t = Math.max(0, this.time + dt - (b.from ?? 0)); return b.o + b.w * (t + (b.up ?? 0) * t * t * 0.5); }
  barOn(i: number) { return this.time >= (this.level.bars[i]!.from ?? 0); }
  /** How hard a wind machine blows now, 0 to 1. */
  fanOn(i: number, dt = 0) { const f = this.level.fans[i]!, t = (this.time + dt + f.o) % f.t; return clamp(Math.min(t, f.on - t) * 5, 0, 1); }
  /** All jackfruits of a stair, now or a little later. */
  fruits(i: number, dt = 0): V3[] { const c = this.level.chutes[i]!, L = c.z1 - c.z0, o: V3[] = []; c.x.forEach((x, k) => { const T = this.time + dt + 40 + k * 0.77, m = Math.floor(T / c.t); for (let n = 0; n * c.t * c.v < L + 4; n++) { const s = (T % c.t) * c.v + n * c.t * c.v; if (s > L + 1.2) break; o.push([x + Math.sin((m - n) * 2.4 + k * 1.7) * 0.95, c.y0 + (c.y1 - c.y0) * clamp(s / L, 0, 1) + c.r + Math.abs(Math.sin(s * 1.05)) * 0.35 - (s > L ? (s - L) ** 2 * 3 : 0), c.z0 + s]); } }); return o; }
  /** Where the grey tide stands. Everything with a larger z is behind it. */
  tide(dt = 0) { const t = this.level.tide; return t ? 9 - Math.max(0, this.time + dt - t.wait) * t.v : Infinity; }

  /** `wishes[i]` steers character i; anyone without one thinks for themselves. */
  step(dt: number, wishes: (Wish | null)[]) {
    this.events.length = 0; if (!this.over) this.time += dt;
    if (!this.over) this.level.bars.forEach((b) => { if (b.from && this.time >= b.from && this.time - dt < b.from) this.events.push({ t: 'bar', who: -1, p: b.p }); }); this.level.pieces.forEach((q, i) => { if (!q.move) return; const n = this.place(q.move, q.p, this.time), o = this.at[i]!; this.delta[i] = [n[0] - o[0], n[1] - o[1], n[2] - o[2]]; this.at[i] = n; });
    this.friends.forEach((f, i) => { if (!f.out) this.moveOne(f, i, wishes[i] ?? this.think(f, i, dt), dt); });
    for (let a = 0; a < this.friends.length; a++) for (let b = a + 1; b < this.friends.length; b++) { const f = this.friends[a]!, g = this.friends[b]!; if (f.out || g.out) continue; const x = g.p[0] - f.p[0], z = g.p[2] - f.p[2], d = Math.hypot(x, z); if (d < 0.72 && d > 0.01 && Math.abs(f.p[1] - g.p[1]) < 0.9) { const k = ((0.72 - d) / d) * 7; f.v[0] -= x * k * dt * 8; f.v[2] -= z * k * dt * 8; g.v[0] += x * k * dt * 8; g.v[2] += z * k * dt * 8; } }
    for (let i = 0; i < this.gone.length; i++) { const back = this.level.pieces[i]!.back; if (this.gone[i] && back && (this.heat[i]! += dt) > FUSE + 2.4) { this.gone[i] = 0; this.heat[i] = 0; } if (this.gone[i] || !this.heat[i]) continue; this.heat[i]! += dt; if (this.heat[i]! > FUSE) { this.gone[i] = 1; this.events.push({ t: 'tile', who: -1, p: this.at[i]! }); } }
    if (this.id === 'tiles' && this.time > 55 && this.r() < dt * (this.time - 50) * 0.4) { const i = Math.floor(this.r() * this.heat.length); this.heat[i] ||= 0.01; }
    for (const c of this.coins) if (!c.on && (c.back -= dt) <= 0) Object.assign(c, this.newCoin(c.big)); if (this.id === 'tail') this.ribbon(dt); if (!this.over) this.judge();
  }
  /** The one ribbon: whoever touches its holder takes it. */
  private ribbon(dt: number) {
    if (this.over) return; this.grace = Math.max(0, this.grace - dt); const h = this.friends[this.tail]; const take = (i: number) => { this.tail = i; this.grace = 1.1; this.friends[i]!.steals++; this.events.push({ t: 'steal', who: i, p: this.friends[i]!.p }); };
    if (!h) { let b = -1, s = 1.1; this.friends.forEach((f, i) => { const d = Math.hypot(f.p[0] - this.tailAt[0], (f.p[1] - this.tailAt[1]) * 0.7, f.p[2] - this.tailAt[2]); if (d < s && !f.stun) { s = d; b = i; } }); if (b >= 0) take(b); return; }
    h.score += dt; if (this.grace) return; for (let i = 0; i < this.friends.length; i++) { const f = this.friends[i]!; if (f === h || f.stun) continue; if (Math.hypot(f.p[0] - h.p[0], f.p[2] - h.p[2]) < (f.dive ? 1.15 : 0.86) && Math.abs(f.p[1] - h.p[1]) < 0.9) { h.stun = 0.4; take(i); return; } }
  }
  private splash(x: number, z: number, i: number, r: number) { const h = YARD / 2, T = this.team[i]!; for (let b = 0; b < YARD; b++) for (let a = 0; a < YARD; a++) if (Math.hypot((a - h + 0.5) * TILE - x, (b - h + 0.5) * TILE - z) < r) this.ink[b * YARD + a] = T; }
  private count() { const n = new Map<number, number>(); for (const v of this.ink) n.set(v, (n.get(v) ?? 0) + 1); this.friends.forEach((f, i) => { f.score = n.get(this.team[i]!) ?? 0; }); }
  private rank(f: Friend, i: number): number { switch (this.id) { case 'steps': return f.done ? 1e6 - f.done : f.out ? -1e6 + f.score : -f.p[2]; case 'coins': return f.coins + (i ? 0 : 0.5); case 'tail': case 'paint': return f.score + (this.team[i] === this.team[0] ? 0.4 : 0) + (i ? 0 : 0.2); default: return f.out ? f.done : 1e6 + (this.id === 'tiles' ? f.p[1] : 0) + (i ? 0 : 0.5); } }
  private judge() {
    const n = this.friends.length, me = this.friends[0]!; let end = this.time >= this.limit; if (this.id === 'paint') this.count();
    if (this.id === 'steps') { this.friends.forEach((f, i) => { if (!f.done && !f.out && f.p[2] < this.level.finish! && f.ground >= 0) { f.done = this.time; this.order.push(i); this.events.push({ t: 'finish', who: i, p: f.p }); } else if (!f.done && !f.out && f.p[2] > this.tide() + 0.4) { f.out = true; f.score = this.time; this.events.push({ t: 'out', who: i, p: [...f.p] }); } }); end ||= !!me.done || me.out || this.order.length === n; }
    else if (this.id === 'tiles' || this.id === 'spin') end ||= this.friends.filter((f) => !f.out).length <= 1 || me.out;
    if (end) { this.order = this.live(); this.over = true; }
  }
  private live() { return this.friends.map((f, i) => ({ i, s: this.rank(f, i) })).sort((a, b) => b.s - a.s).map((x) => x.i); }
  /** Live positions, first to last. */
  standing(): number[] { return this.over ? this.order : this.live(); }
  /** 1 for the first. In teams, everyone on the better team is first. */
  get spot() { const o = this.standing(); if (this.id === 'paint' && new Set(this.team).size < this.friends.length) return this.team[o[0]!] === this.team[0] ? 1 : 2; return o.indexOf(0) + 1; }
  met([k, n]: Extra): boolean {
    const me = this.friends[0]!, alone = this.id === 'steps' && !me.done; switch (k) {
      case 'first': return !alone && !me.out && this.spot === 1; case 'top': return !alone && (this.id === 'steps' ? !me.out : true) && this.spot <= n; case 'finish': return !!me.done; case 'coins': return me.coins >= n; case 'time': return !!me.done && me.done <= n; case 'no': return !alone && me.falls + me.knocks <= n; case 'falls': return !alone && me.falls <= n;
      case 'ribbons': return this.bows.filter((x) => !x).length >= n; case 'score': return me.score >= n; case 'alive': return me.out ? me.done >= n : this.time >= n || this.spot === 1; case 'steals': return me.steals >= n; case 'lead': return this.spot === 1 && me.score - Math.max(...this.friends.filter((_, i) => this.team[i] !== this.team[0]).map((f) => f.score)) >= n;
    }
  }
  private home(f: Friend) { const i = this.friends.indexOf(f); if (this.tail === i && this.id === 'tail') { this.tail = -1; this.tailAt = [0, 1.9, 0]; } const q = this.level.pieces[f.check]!; f.p = this.id === 'steps' ? [clamp(f.mind.side, -q.s[0] / 2 + 1, q.s[0] / 2 - 1), q.p[1] + q.s[1] / 2 + 1.4, q.p[2]] : [...this.level.starts[Math.floor(this.r() * 6)]!]; f.v = [0, 0, 0]; f.stun = 0.35; f.ground = -1; f.dive = 0; f.mind.k = Math.max(0, this.level.path.indexOf(f.check)); f.mind.air = null; f.mind.tile = -1; f.mind.hold = 0; }
  private moveOne(f: Friend, i: number, w: Wish, dt: number) {
    f.stun = Math.max(0, f.stun - dt); f.dive = Math.max(0, f.dive - dt); f.land = Math.max(0, f.land - dt); const n = Math.hypot(w.x, w.z), ok = !f.stun && !f.done, k = Math.min(1, dt * (f.stun ? 2 : f.ground >= 0 ? 13 : 5)), sp = SPEED * f.speed * (this.tail === i && this.id === 'tail' ? 0.95 : 1); if (n > 1) { w.x /= n; w.z /= n; }
    if (!f.dive) { f.v[0] += ((ok ? w.x * sp : 0) - f.v[0]) * k; f.v[2] += ((ok ? w.z * sp : 0) - f.v[2]) * k; } if (ok && n > 0.1) f.yaw += turn(f.yaw, Math.atan2(w.x, w.z)) * Math.min(1, dt * 13);
    f.v[1] = Math.max(-22, f.v[1] - G * dt); f.coyote = f.ground >= 0 ? 0.1 : f.coyote - dt; if (ok && w.jump && f.coyote > 0 && !f.dive) { f.v[1] = JUMP; f.coyote = 0; f.ground = -1; this.events.push({ t: 'jump', who: i, p: f.p }); }
    if (ok && w.dive && !f.dive) { f.dive = 0.55; f.v[0] = Math.sin(f.yaw) * 9.5; f.v[2] = Math.cos(f.yaw) * 9.5; f.v[1] = Math.max(f.v[1], 3); this.events.push({ t: 'jump', who: i, p: f.p }); }
    const was = f.ground, c = was >= 0 ? this.delta[was]! : [0, 0, 0]; f.p[1] += c[1]!; this.slide(f, 0, (f.v[0] + this.wind(f)) * dt + c[0]!, was >= 0); this.slide(f, 2, f.v[2] * dt + c[2]!, was >= 0);
    const ny = f.p[1] + f.v[1] * dt, hit1 = this.overlap(f.p[0], ny, f.p[2]); if (!hit1.length) f.p[1] = ny; else if (f.v[1] > 0) f.v[1] = 0; else f.p[1] = Math.max(...hit1.map((j) => this.at[j]![1] + this.level.pieces[j]!.s[1] / 2)) + FOOT + 0.001; f.ground = -1;
    if (f.v[1] <= 0.01) { // the piece underfoot, found directly because every piece is an upright box
      const feet = f.p[1] - FOOT; let best = HIP; for (let j = 0; j < this.at.length; j++) { const q = this.at[j]!; if (this.gone[j]) continue; const S = this.level.pieces[j]!.s, up = Math.abs(q[1] + S[1] / 2 - feet); if (up > 0.17) continue; const o = Math.max(Math.abs(f.p[0] - q[0]) - S[0] / 2, Math.abs(f.p[2] - q[2]) - S[2] / 2); if (o < best) { best = o; f.ground = j; if (o < 0) break; } }
      if (f.ground >= 0) { const q = this.level.pieces[f.ground]!; f.p[1] = this.at[f.ground]![1] + q.s[1] / 2 + FOOT + 0.02; if (was < 0 && f.v[1] < -4) { f.land = 0.18; this.events.push({ t: 'land', who: i, p: f.p }); } f.v[1] = -0.5; f.piece = f.ground; if (q.check && this.level.path.indexOf(f.ground) > this.level.path.indexOf(f.check)) { f.check = f.ground; f.mind.falls = 0; } if (q.tile !== undefined) this.heat[f.ground] ||= 0.01; if (q.pad) { f.mind.k = Math.max(0, this.level.path.indexOf(f.ground)); f.mind.air = null; f.v[1] = q.pad; f.ground = -1; f.coyote = 0; this.events.push({ t: 'pad', who: i, p: f.p }); } }
    }
    const hit = (x: number, z: number, y: number) => { f.v = [x, y, z]; f.stun = 0.45; f.ground = -1; f.dive = 0; f.mind.air = null; f.knocks++; this.events.push({ t: 'knock', who: i, p: f.p }); };
    if (!f.stun) { this.level.bars.forEach((b, j) => { if (!this.barOn(j)) return; const x = f.p[0] - b.p[0], z = f.p[2] - b.p[2], a = this.barAngle(j), c2 = Math.cos(a), s = Math.sin(a), u = x * c2 + z * s, v = -x * s + z * c2; if (Math.abs(u) < b.len && Math.abs(v) < 0.44 && f.p[1] - FOOT < b.p[1] + 0.16 && f.p[1] + FOOT > b.p[1] - 0.16) { const d = Math.sign(b.w) * Math.sign(u); const o = this.id === 'spin' ? (4.4 + Math.abs(b.w) * (1 + (b.up ?? 0) * this.time) * 1.5) / (Math.hypot(x, z) || 1) : 0; hit(-s * d * 6.5 + x * o, c2 * d * 6.5 + z * o, 4.5); } }); this.level.hammers.forEach((_, j) => { const h = this.hammerAt(j), h0 = this.hammerAt(j, -0.02); if (Math.hypot(f.p[0] - h[0], f.p[1] - h[1], f.p[2] - h[2]) < 1.2) hit(Math.sign(h[0] - h0[0] || 1) * 8, f.v[2] * 0.3, 4); }); this.level.chutes.forEach((c, j) => { if (f.p[2] < c.z0 - 2 || f.p[2] > c.z1 + 3 || f.stun) return; for (const q of this.fruits(j)) if (Math.hypot(f.p[0] - q[0], f.p[1] - q[1], f.p[2] - q[2]) < c.r + 0.44) { hit(Math.sign(f.p[0] - q[0] || 1) * 3.4, c.v + 0.6, 4.2); break; } }); }
    for (const q of this.coins) if (q.on && Math.hypot(f.p[0] - q.p[0], (f.p[1] - q.p[1]) * 0.8, f.p[2] - q.p[2]) < (q.big ? 0.95 : 0.8) && !this.over) { q.on = false; q.back = 1.6 + this.r() * 2.4; if (this.id === 'paint') { this.splash(f.p[0], f.p[2], i, 4.4); this.events.push({ t: 'splash', who: i, p: [...q.p] }); } else { f.coins += q.big ? 3 : 1; this.events.push({ t: 'coin', who: i, p: [...q.p] }); } }
    if (this.id === 'paint' && !this.over && (f.ground >= 0 || f.dive)) this.splash(f.p[0], f.p[2], i, f.dive ? 2.1 : 1.05); if (!i) this.level.ribbons.forEach((q, j) => { if (this.bows[j] && Math.hypot(f.p[0] - q[0], (f.p[1] - q[1]) * 0.7, f.p[2] - q[2]) < 1) { this.bows[j] = false; this.events.push({ t: 'bow', who: i, p: [...q] }); } });
    if (f.p[1] < this.fallLine(f)) { f.falls++; if (this.id === 'tiles' || this.id === 'spin') { f.out = true; f.done = this.time; this.events.push({ t: 'out', who: i, p: f.p }); } else { this.events.push({ t: 'fall', who: i, p: [...f.p] }); f.mind.falls++; this.home(f); } }
  }
  /** The wind that pushes someone now, in metres a second. */
  wind(f: Friend, dt = 0) { let v = 0; this.level.fans.forEach((w, i) => { if (Math.abs(f.p[0] - w.p[0]) < w.s[0] / 2 && Math.abs(f.p[1] - w.p[1]) < w.s[1] / 2 && Math.abs(f.p[2] - w.p[2]) < w.s[2] / 2) v += w.v * this.fanOn(i, dt); }); return v; }
  private fallLine(f: Friend) { return this.id === 'steps' ? this.level.pieces[f.check]!.p[1] - 8 : this.level.floor; }

  /* ---------- computer friends */
  think(f: Friend, i: number, dt: number): Wish { const w: Wish = { x: 0, z: 0, jump: false, dive: false }; if (f.done || f.stun || this.over) return w; f.mind.think -= dt; if (this.id === 'steps') this.climb(f, w); else if (this.id === 'coins') this.gather(f, w); else if (this.id === 'tail') this.chase(f, i, w); else if (this.id === 'spin') this.dance(f, i, w); else if (this.id === 'paint') this.brush(f, i, w); else this.hop(f, i, w); return w; }
  private go(f: Friend, w: Wish, x: number, z: number, k = 1) { const dx = x - f.p[0], dz = z - f.p[2], d = Math.hypot(dx, dz); if (d < 0.05) return; const s = Math.min(1, d * 3) * k; w.x = (dx / d) * s; w.z = (dz / d) * s; }
  private near(i: number, x: number, z: number, edge: number, dt = 0): [number, number] { const q = this.level.pieces[i]!, p = this.where(i, dt), a = Math.max(0.1, q.s[0] / 2 - edge), b = Math.max(0.1, q.s[2] / 2 - edge); return [clamp(x, p[0] - a, p[0] + a), clamp(z, p[2] - b, p[2] + b)]; }
  private dodge(f: Friend, w: Wish) { const m = f.mind; this.level.bars.forEach((b, j) => { if (!this.barOn(j)) return; const x = f.p[0] - b.p[0], z = f.p[2] - b.p[2], r = Math.hypot(x, z); if (r > b.len + 0.4 || Math.abs(f.p[1] - b.p[1]) > 1.6) return; for (const t of [0.16, 0.24]) { const a = this.barAngle(j, t), X = x + f.v[0] * t, Z = z + f.v[2] * t, u = X * Math.cos(a) + Z * Math.sin(a), v = -X * Math.sin(a) + Z * Math.cos(a); if (Math.abs(u) < b.len + 0.3 && Math.abs(v) < 0.55 && f.ground >= 0) { if (m.think <= 0) { m.clumsy = this.r() > m.skill + 0.08; m.think = 0.5; } if (!m.clumsy) w.jump = true; } } }); }
  private climb(f: Friend, w: Wish) {
    const m = f.mind, path = this.level.path; if (f.ground >= 0) { const at = path.indexOf(f.ground); if (at >= 0) { if (at !== m.k) m.hold = 0; m.k = at; m.air = null; } if (m.k > m.best) { m.best = m.k; m.bestAt = this.time; } }
    if (this.time - m.bestAt > 25) { m.bestAt = this.time; m.falls = 9; this.rescues++; this.home(f); return; } const next = path[m.k + 1]; if (next === undefined) { this.go(f, w, f.p[0], this.level.finish! - 3); return; }
    const cur = path[m.k]!, Q = this.level.pieces[cur]!, T = this.level.pieces[next]!, sp = SPEED * f.speed; if (f.ground < 0) { const [x, z] = this.near(next, m.air?.[0] ?? f.p[0], f.p[2], Math.min(1, T.s[2] * 0.35), 0.15); this.go(f, w, x, z, m.clumsy && m.air ? 0.45 : 1); return; }
    const side = clamp(m.side, -T.s[0] / 2 + 0.7, T.s[0] / 2 - 0.7), t = 0.5, tp = this.where(next, t), cp = this.where(cur, 0), [ox, oz] = this.near(cur, tp[0] + side, tp[2], 0.32), topT = this.where(next, 0.45)[1] + T.s[1] / 2, topC = cp[1] + Q.s[1] / 2, [lx, lz] = this.near(next, ox, oz, 0.45, t), gap = Math.hypot(lx - f.p[0], lz - f.p[2]), rise = topT - topC;
    if (Q.pad) { this.go(f, w, cp[0], cp[2]); return; }
    const hill = this.level.chutes.findIndex((c) => f.p[2] < c.z1 + 1.2 && f.p[2] > c.z0 + 1.5); if (hill >= 0) { this.uphill(f, w, hill); return; }
    if (T.back && (this.gone[next] || this.heat[next]! > 0.35 + (1 - m.skill) * 0.4) && !(Q.back && this.heat[cur]! > 0.55)) { this.go(f, w, cp[0], cp[2] - Math.min(1, Q.s[2] / 2 - 0.6)); return; }
    // Hammers: wait until the way is clear.
    for (let j = 0; j < this.level.hammers.length; j++) { const h = this.level.hammers[j]!, dz = f.p[2] - h.p[2]; if (dz > 0.9 && dz < 2.6 && Math.abs(f.p[0] - h.p[0]) < 3 && Math.abs(f.p[1] - (h.p[1] - 5.2)) < 2.5) { const t1 = Math.max(0, (dz - 1.3) / sp), t2 = (dz + 1.3) / sp; let bad = false; for (let q = t1; q <= t2; q += 0.06) if (Math.abs(this.hammerAt(j, q)[0] - f.p[0]) < 1.45) bad = true; if (bad && this.r() < 0.6 + m.skill * 0.4) { this.go(f, w, f.p[0], h.p[2] + 2.3); return; } } }
    if (this.level.hammers.some((h) => Math.abs(f.p[2] - h.p[2]) < 3.4 && Math.abs(h.p[0] - Q.p[0]) < 0.1 && Q.s[2] > 6)) { this.go(f, w, clamp(ox, Q.p[0] - 0.5, Q.p[0] + 0.5), oz); } else this.go(f, w, ox, oz);
    const blow = this.wind(f, 0.1); if (blow || this.level.fans.some((q) => Math.abs(f.p[2] - q.p[2]) < 3)) { w.x = clamp(-blow / sp + clamp((Q.p[0] - f.p[0]) * 0.9, -0.8, 0.8), -1, 1); }
    this.dodge(f, w); if (w.jump) { m.air = null; return; } const edge = Math.hypot(ox - f.p[0], oz - f.p[2]), reach = sp * (rise > 0.9 ? 0.52 : 0.62) + 0.1; if (edge < 0.38 + clamp((this.time - m.bestAt - 3) * 0.2, 0, 0.8)) { if (gap < 0.75 && rise < 0.28) { this.go(f, w, lx, lz); return; } m.hold += 1 / 60; if (gap <= reach && rise < (T.move?.d[1] ? 0.7 : 1.42) && rise > -2.2 && m.hold > 0.05 + (1 - m.skill) * 0.35) { m.clumsy = m.falls < 2 && this.r() > 0.93 + m.skill * 0.07; m.air = [lx, topT, lz]; this.go(f, w, lx, lz, 1); w.jump = true; m.hold = 0; } }
  }
  /** Up a stair with jackfruits: take the nearest way that stays free. */
  private uphill(f: Friend, w: Wish, j: number) {
    const m = f.mind, sp = SPEED * f.speed; if (m.think <= 0 || !m.aim) { m.think = 0.12 + (1 - m.skill) * 0.3; const soon = [0.12, 0.3, 0.48, 0.66, 0.84].map((t) => this.fruits(j, t)); let best = Infinity, x = f.p[0]; for (let c = -3.9; c <= 3.91; c += 0.65) { let bad = Math.abs(c - f.p[0]) * 0.3 + Math.abs(c) * 0.03; soon.forEach((l, k) => { const t = 0.12 + k * 0.18, X = f.p[0] + clamp(c - f.p[0], -sp * t, sp * t), Z = f.p[2] - sp * 0.75 * t; for (const q of l) { const d = Math.hypot(q[0] - X, q[2] - Z); if (d < 1.45) bad += (1.6 - d) * (3 - k * 0.3); } }); if (bad < best) { best = bad; x = c; } } m.aim = [x, 0, 0]; }
    w.x = clamp((m.aim[0] - f.p[0]) * 2.4, -1, 1); w.z = -Math.sqrt(Math.max(0.12, 1 - w.x * w.x)); const near = this.fruits(j, 0.2).some((q) => Math.hypot(q[0] - f.p[0], q[2] - f.p[2] + sp * 0.2) < 1.35); if (near && Math.abs(m.aim[0] - f.p[0]) > 0.35) w.z = 0.25;
  }
  /** One ribbon: hold it and run, or run after it. */
  private chase(f: Friend, i: number, w: Wish) {
    const m = f.mind, h = this.friends[this.tail], feet = f.p[1] - FOOT; if (m.think <= 0 || !m.aim) {
      m.think = this.tail === i ? 0.16 : 0.1 + (1 - m.skill) * 0.55; if (!h) m.aim = [this.tailAt[0], 0, this.tailAt[2]]; else if (h !== f) { const t = 0.2 + m.skill * 0.25, off = (1 - m.skill) * 2.4; m.aim = [h.p[0] + h.v[0] * t + (this.r() - 0.5) * off, 0, h.p[2] + h.v[2] * t + (this.r() - 0.5) * off]; }
      else { let best = -Infinity; for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283 + this.r() * 0.3, x = f.p[0] + Math.sin(a) * 3.4, z = f.p[2] + Math.cos(a) * 3.4, e = Math.max(Math.abs(x), Math.abs(z)); let s = -Math.max(0, e - 9.5) * 2.4 - (this.floorAt(x, z) - feet > 0.4 ? 0.5 : 0) + this.r() * (1 - m.skill) * 3; for (const q of this.friends) if (q !== f) { const d = Math.hypot(q.p[0] - x, q.p[2] - z); s -= 14 / (d * d + 0.6); } if (s > best) { best = s; m.aim = [x, 0, z]; } } }
    }
    this.go(f, w, m.aim![0], m.aim![2], this.tail === i ? 1 : 0.86 + m.skill * 0.14); this.climbOver(f, w); if (h && h !== f && f.ground >= 0 && !f.dive && this.r() < 0.02 * m.skill && Math.hypot(h.p[0] - f.p[0], h.p[2] - f.p[2]) < 2.2) w.dive = true;
  }
  /** Jumps onto what is in the way, and stays off the edge. */
  private climbOver(f: Friend, w: Wish) { const l = Math.hypot(w.x, w.z) || 1, X = f.p[0] + (w.x / l) * 0.75, Z = f.p[2] + (w.z / l) * 0.75; if (f.ground >= 0 && this.floorAt(X, Z) - (f.p[1] - FOOT) > 0.32) w.jump = true; const e = this.level.pieces[0]!.s[0] / 2 - 0.4; if (Math.abs(X) > e) w.x = -Math.sign(X) * 0.3; if (Math.abs(Z) > e) w.z = -Math.sign(Z) * 0.3; }
  /** On the drum: stay on the skin and jump over the arms. */
  private dance(f: Friend, i: number, w: Wish) {
    const m = f.mind; if (m.think <= 0 || !m.aim) { const a = Math.atan2(f.p[2], f.p[0]) + (this.r() - 0.5) * 0.9, r = 2.4 + this.r() * 2.2; m.aim = [Math.cos(a) * r, 0, Math.sin(a) * r]; m.think = 0.8 + this.r(); } for (const q of this.friends) if (q !== f && !q.out && Math.hypot(q.p[0] - f.p[0], q.p[2] - f.p[2]) < 1.1) { w.x += (f.p[0] - q.p[0]) * 0.5; w.z += (f.p[2] - q.p[2]) * 0.5; } void i;
    const d = Math.hypot(f.p[0], f.p[2]); this.go(f, w, m.aim[0], m.aim[2], d > DRUM - 1.4 ? 1 : 0.5); if (f.ground < 0) return; this.level.bars.forEach((b, j) => { if (!this.barOn(j) || d > b.len + 0.3) return; for (const t of [0.12, 0.18, 0.24]) { const a = this.barAngle(j, t), u = f.p[0] * Math.cos(a) + f.p[2] * Math.sin(a), v = -f.p[0] * Math.sin(a) + f.p[2] * Math.cos(a), sp = Math.abs(this.barAngle(j, 0.5) - this.barAngle(j)) * 2 * d; if (Math.abs(u) < b.len + 0.3 && Math.abs(v) < 0.5 + sp * 0.03) { const key = Math.floor(this.barAngle(j, 0.3) / Math.PI) + j * 1000; if (m.tile !== key) { m.tile = key; m.clumsy = this.r() > 0.83 + m.skill * (i ? 0.13 : 0.17) - Math.max(0, this.time - 14) * (i ? 0.0075 : 0.002); } if (!m.clumsy) w.jump = true; } } });
  }
  /** In the yard: walk where the colour is not ours yet; a bucket is worth a detour. */
  private brush(f: Friend, i: number, w: Wish) {
    const m = f.mind, h = YARD / 2, T = this.team[i]!, mine = (t: number) => this.ink[t] === T; if (m.think <= 0 || m.tile < 0 || mine(m.tile)) {
      m.think = 0.7 + this.r() * 0.7; let b = -1, s = Infinity; for (let t = 0; t < YARD * YARD; t++) { if (mine(t)) continue; const x = ((t % YARD) - h + 0.5) * TILE, z = (Math.floor(t / YARD) - h + 0.5) * TILE, d = Math.hypot(x - f.p[0], z - f.p[2]) + (this.ink[t]! < 0 ? 0.6 : 0) + this.r() * (1.4 + (1 - m.skill) * 9) + (this.friends.some((q, k) => k !== i && this.team[k] === T && Math.hypot(q.p[0] - x, q.p[2] - z) < 3) ? 4 : 0); if (d < s) { s = d; b = t; } }
      m.tile = b; m.aim = b < 0 ? null : [((b % YARD) - h + 0.5) * TILE, 0, (Math.floor(b / YARD) - h + 0.5) * TILE]; for (const c of this.coins) if (c.on && Math.hypot(c.p[0] - f.p[0], c.p[2] - f.p[2]) < 3 + m.skill * 5) m.aim = [c.p[0], 0, c.p[2]];
    }
    if (m.aim) this.go(f, w, m.aim[0], m.aim[2], 0.78 + m.skill * 0.22); this.climbOver(f, w);
  }
  private floorAt(x: number, z: number) { let y = -9; for (const q of this.level.pieces) if (Math.abs(x - q.p[0]) < q.s[0] / 2 && Math.abs(z - q.p[2]) < q.s[2] / 2) y = Math.max(y, q.p[1] + q.s[1] / 2); return y; }
  private gather(f: Friend, w: Wish) {
    const m = f.mind, feet = f.p[1] - FOOT; if (m.coin < 0 || !this.coins[m.coin]!.on || m.think <= 0) { if (m.coin >= 0 && !this.coins[m.coin]!.on) m.hold = (1 - m.skill) * 1.1; m.think = 1.1 + (1 - m.skill) * 2 + this.r() * 0.6; let b = -1, s = Infinity; this.coins.forEach((c, i) => { if (!c.on || c.p[1] - 0.6 - feet > 1.3) return; const d = Math.hypot(c.p[0] - f.p[0], c.p[2] - f.p[2]) / (c.big ? 1.7 : 1) + (m.skill === 1 && this.friends.some((q) => q !== f && Math.hypot(c.p[0] - q.p[0], c.p[2] - q.p[2]) < 2.5) ? 4 : 0) + this.r() * (1 - m.skill) * 14; if (d < s) { s = d; b = i; } }); m.coin = b; }
    m.hold = Math.max(0, m.hold - 1 / 60); const c = this.coins[m.coin]; if (!c) return; this.go(f, w, c.p[0], c.p[2], m.hold > 0 ? 0.3 : 0.72 + m.skill * 0.28); const l = Math.hypot(w.x, w.z) || 1, X = f.p[0] + (w.x / l) * 0.75, Z = f.p[2] + (w.z / l) * 0.75; if (f.ground >= 0 && this.floorAt(X, Z) - feet > 0.32) w.jump = true; if (Math.abs(X) > ARENA - 0.3) w.x = 0; if (Math.abs(Z) > ARENA - 0.3) w.z = 0; this.dodge(f, w);
  }
  private hop(f: Friend, i: number, w: Wish) {
    const m = f.mind, k = clamp(Math.round((0.6 - (f.p[1] - FOOT)) / DROP - 0.1), 0, FLOORS - 1), id = (x: number, z: number) => (x < 0 || z < 0 || x >= GRID || z >= GRID ? -1 : k * GRID * GRID + z * GRID + x), ok = (t: number) => t >= 0 && !this.gone[t] && this.heat[t]! < 0.2, x = clamp(Math.round(f.p[0] / TILE + (GRID - 1) / 2), 0, GRID - 1), z = clamp(Math.round(f.p[2] / TILE + (GRID - 1) / 2), 0, GRID - 1);
    const old = m.tile, arrived = old >= 0 && Math.hypot(this.at[old]![0] - f.p[0], this.at[old]![2] - f.p[2]) < 0.55; if (old < 0 || arrived || this.gone[old] || (Math.floor(old / (GRID * GRID)) !== k && f.ground >= 0)) { if (arrived && m.think > 0 && this.heat[old]! < 0.3 + m.skill * 0.18) { this.go(f, w, this.at[old]![0], this.at[old]![2]); return; }
      let b = -1, s = -Infinity; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const t = id(x + dx, z + dz), far = Math.max(Math.abs(dx), Math.abs(dz)); if (!far || !ok(t) || (far === 2 && dx % 2 && dz % 2)) continue; let n = 0; for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) if (ok(id(x + dx + e, z + dz + g))) n++; const crowd = this.friends.some((q, j) => j !== i && !q.out && Math.hypot(q.p[0] - this.at[t]![0], q.p[2] - this.at[t]![2]) < 1.4) ? 3 : 0, q = n * (0.4 + m.skill) - far * 2.6 - (dx && dz ? 0.7 : 0) - crowd + this.r() * (1 - m.skill) * 16; if (q > s) { s = q; b = t; } }
      m.tile = b; m.think = 0.1 + this.r() * 0.2; }
    if (m.tile < 0) return; const t = this.at[m.tile]!; this.go(f, w, t[0], t[2]); const l = Math.hypot(w.x, w.z) || 1, hx = Math.round((f.p[0] + (w.x / l) * 0.62) / TILE + (GRID - 1) / 2), hz = Math.round((f.p[2] + (w.z / l) * 0.62) / TILE + (GRID - 1) / 2), ahead = id(hx, hz); if (f.ground >= 0 && Math.hypot(t[0] - f.p[0], t[2] - f.p[2]) > 0.8 && (ahead < 0 || this.gone[ahead] || this.heat[ahead]! > 0.75)) w.jump = true;
  }
  private overlap(x: number, y: number, z: number): number[] { const o: number[] = []; for (let j = 0; j < this.at.length; j++) { if (this.gone[j]) continue; const q = this.at[j]!, S = this.level.pieces[j]!.s; if (Math.abs(x - q[0]) < S[0] / 2 + HIP && Math.abs(z - q[2]) < S[2] / 2 + HIP && Math.abs(y - q[1]) < S[1] / 2 + FOOT) o.push(j); } return o; }
  /** Moves along one axis: steps onto low edges, stops at walls, and is pushed out of anything that moved into it. */
  private slide(f: Friend, ax: 0 | 2, d: number, grounded: boolean) {
    f.p[ax] += d; for (const j of this.overlap(...f.p)) { const q = this.at[j]!, S = this.level.pieces[j]!.s, top = q[1] + S[1] / 2 + FOOT + 0.001; if (top - f.p[1] < (grounded ? 0.32 : 0.12) && !this.overlap(f.p[0], top, f.p[2]).length) { f.p[1] = top; continue; } const half = S[ax] / 2 + HIP + 0.001, dir = Math.sign(f.p[ax] - q[ax]) || 1, out = q[ax] + dir * half; if (Math.abs(out - f.p[ax]) < 0.6) { f.p[ax] = out; if (f.v[ax] * dir < 0) f.v[ax] = 0; } }
  }
}
