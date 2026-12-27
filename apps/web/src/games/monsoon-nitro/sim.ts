import { clamp, rng } from '../shell/kit.ts';
import { makeRoad, place, type Road, type TrackId } from './roads.ts';
import type { Two } from '../guides.ts';

/* ---------- cars */
export type Spec = { id: string; name: Two; line: Two; top: number; go: number; turn: number; tank: number; stars: number; c: string };
export const cars: readonly Spec[] = [
  { id: 'doel', name: ['Doel', 'দোয়েল'], line: ['Light, brave, forgives mistakes', 'হালকা, সাহসী, ভুল মাফ করে'], top: 68, go: 19, turn: 1.14, tank: 1, stars: 0, c: '#e8483f' },
  { id: 'machranga', name: ['Machranga', 'মাছরাঙা'], line: ['Tiny, turns on a coin', 'ছোট্ট, এক পয়সায় ঘোরে'], top: 69.5, go: 21, turn: 1.32, tank: 0.95, stars: 5, c: '#f4c21e' },
  { id: 'ilish', name: ['Ilish', 'ইলিশ'], line: ['Slides like a river fish', 'নদীর মাছের মতো পিছলায়'], top: 72, go: 19, turn: 1.26, tank: 1.08, stars: 10, c: '#2f9fd8' },
  { id: 'bagh', name: ['Bagh', 'বাঘ'], line: ['Heavy, pushes others away', 'ভারী, অন্যদের ঠেলে সরায়'], top: 75, go: 22, turn: 1.02, tank: 1.15, stars: 15, c: '#f08a24' },
  { id: 'jhor', name: ['Jhor', 'ঝড়'], line: ['A long tank for a long straight', 'লম্বা রাস্তার জন্য লম্বা ট্যাংক'], top: 77, go: 22, turn: 1.12, tank: 1.45, stars: 21, c: '#1f9a6a' },
  { id: 'shaheen', name: ['Shaheen', 'শাহিন'], line: ['The fastest thing on the coast', 'উপকূলের সবচেয়ে দ্রুত গাড়ি'], top: 80, go: 24, turn: 1.18, tank: 1.3, stars: 28, c: '#6a48e8' },
];
export const paints = ['', '#e8483f', '#f4c21e', '#1f9a6a', '#2f9fd8', '#6a48e8', '#ee5f9a', '#f2efe6', '#20242e'] as const;
/** Who drives against you. */
export const drivers: Record<string, { name: Two; car: string; c: string; nerve: number }> = {
  neel: { name: ['Neel', 'নীল'], car: 'shaheen', c: '#4a3ad0', nerve: 1 }, bijli: { name: ['Bijli', 'বিজলি'], car: 'machranga', c: '#f4c21e', nerve: 0.99 }, kacchi: { name: ['Kacchi', 'কাচ্চি'], car: 'bagh', c: '#f08a24', nerve: 0.976 }, jhumur: { name: ['Jhumur', 'ঝুমুর'], car: 'ilish', c: '#23b089', nerve: 0.962 }, polash: { name: ['Polash', 'পলাশ'], car: 'jhor', c: '#d63f6c', nerve: 0.95 },
  crab1: { name: ['A Crab', 'কাঁকড়া'], car: 'jhor', c: '#1c1a22', nerve: 1 }, crab2: { name: ['A Crab', 'কাঁকড়া'], car: 'machranga', c: '#241a1e', nerve: 0.98 }, crab3: { name: ['A Crab', 'কাঁকড়া'], car: 'jhor', c: '#1c1a22', nerve: 0.96 }, crab4: { name: ['A Crab', 'কাঁকড়া'], car: 'bagh', c: '#1d1c24', nerve: 0.94 },
};
export const field = ['neel', 'bijli', 'kacchi', 'jhumur', 'polash'] as const;

/* ---------- kinds of races */
/** `race`: laps against all. `duel`: against one, the first over the line wins. `rush`: the last one drops out again and again. `clock`: alone against time, gates give more. `drift`: points for sliding. `hunt`: take others out. */
export type Mode = 'race' | 'duel' | 'rush' | 'clock' | 'drift' | 'hunt';
export type Extra = readonly ['near' | 'knock' | 'clean' | 'air' | 'drift' | 'cans' | 'lead' | 'draft', number];
/** `pace` is how fast the others drive on a straight (m/s). `limit` is time: to start with (`clock`) or in all (`hunt`). `want` is what the first goal asks for: a place, points or knocked-out cars; `more` is the same for the second goal, for `clock` the seconds left. */
export type Rules = { track: TrackId; mode: Mode; laps: number; pace: number; rivals: readonly string[]; want: number; more: number; extra: Extra; limit?: number; gate?: number; traffic?: number; waves?: number; wet?: number };
export const RUSH = 22, GATES = 6;
export type Car = { who: number; id: string; spec: Spec; s: number; d: number; v: number; a: number; lap: number; gas: number; hot: number; full: boolean; slide: number; y: number; vy: number; roll: number; rollTo: number; wreck: number; safe: number; done: number; out: boolean; side: number; line: number; pace: number; mind: number; push: number; draft: number };
export type Traffic = { s: number; d: number; v: number; kind: number; hit: number; near: boolean };
export type Drive = { gas: number; steer: number; slide: boolean; nitro: boolean };
export type Ev = { t: 'hit' | 'wall' | 'wreck' | 'knock' | 'near' | 'can' | 'jump' | 'land' | 'nitro' | 'lap' | 'out' | 'finish' | 'drift' | 'gate' | 'wave' | 'draft' | 'launch' | 'late' | 'bank'; who: number; n?: number };
const HALF = 1.05, LONG = 2.3, ALONE: readonly Mode[] = ['clock', 'drift'];

export class Race {
  road: Road; cars: Car[] = []; traffic: Traffic[] = []; events: Ev[] = []; time = 0; over = false; lost = false; knocks = 0; nears = 0; air = 0; slid = 0; canned = 0; drafts = 0; wrecks = 0; next = RUSH; /** Seconds left in `clock` and `hunt`. */ left: number; gates = 0; score = 0; /** Points of the slide that is going on, and how much each metre counts. */ slidNow = 0; chain = 1; private calm = 0; private lead = 0; private R: () => number; private order = 0; waves: { s: number; t: number; in: number }[] = [];
  constructor(public ev: Rules, me: Spec, seed: number, road?: Road) {
    this.R = rng(seed); this.road = road ?? makeRoad(ev.track); for (const c of this.road.cans) c.off = 0; this.left = ev.limit ?? 0; const ids = ['you', ...ev.rivals], n = ids.length;
    ids.forEach((id, i) => { const slot = i ? n - 1 - i : n - 1, dr = drivers[id], sp = i ? cars.find((c) => c.id === dr!.car)! : me, pace = i ? ev.pace * dr!.nerve * (1 - (i - 1) * 0.004) : sp.top; this.cars.push({ who: i, id, spec: i ? { ...sp, top: Math.max(sp.top, pace + 5) } : me, s: n > 1 ? 34 - slot * 6.4 : 22, d: n > 1 ? (slot % 2 ? 3 : -3) : 0, v: 0, a: 0, lap: 0, gas: i ? 0.4 : 0.5, hot: 0, full: false, slide: 0, y: 0, vy: 0, roll: 0, rollTo: 0, wreck: 0, safe: 0, done: 0, out: false, side: 0, line: 0, pace, mind: 0, push: 0, draft: 0 }); });
    if (ev.mode === 'hunt') this.cars.forEach((c, i) => { if (i) { c.s = 110 + i * 46; c.d = i % 2 ? 4 : -4; } }); for (let i = 0; i < (ev.traffic ?? 13); i++) this.traffic.push(this.car(150 + i * 62)); for (let i = 0; i < (ev.waves ?? 0); i++) this.waves.push({ s: ((i + 0.62) / (ev.waves ?? 1)) * this.road.len, t: this.R() * 4, in: 0 });
  }
  private car(s: number): Traffic { const back = this.R() < 0.45, w = this.road.w; return { s, d: back ? w * 0.5 + (this.R() - 0.5) * 2 : -w * 0.5 + (this.R() - 0.5) * 2, v: back ? -(11 + this.R() * 5) : 13 + this.R() * 7, kind: Math.floor(this.R() * 4), hit: 0, near: false }; }
  get me() { return this.cars[0]!; }
  far(c: Car) { return c.lap * this.road.len + c.s; }
  standing(): Car[] { return [...this.cars].sort((a, b) => (a.done || Infinity) - (b.done || Infinity) || Number(a.out) - Number(b.out) || (a.out && b.out ? b.side - a.side : this.far(b) - this.far(a))); }
  placeOf(c: Car) { return this.standing().indexOf(c) + 1; }
  gap(a: number, b: number) { const L = this.road.len; let g = (a - b) % L; if (g > L / 2) g -= L; if (g < -L / 2) g += L; return g; }
  /** Where the next gate stands, counted from the start. */
  gateAt(i: number) { return ((i + 1) * this.road.len * this.ev.laps) / (GATES + 1); }
  /** Pressing the gas at the right moment of the countdown throws the car forward. `q` is 0 to 1. */
  launch(q: number) { if (this.time > 0.2 || q <= 0) return; const c = this.me; c.v = 9 + q * 13; c.gas = Math.min(1, c.gas + 0.15 + q * 0.2); this.events.push({ t: 'launch', who: 0, n: q }); }

  /** The computer's hands on the wheel. */
  mind(c: Car, dt: number): Drive {
    const t = this.road, w = t.w, me = this.me, mode = this.ev.mode; c.mind -= dt; if (c.mind <= 0) { c.mind = 1 + this.R() * 2; c.line = (this.R() - 0.5) * w * 1.1; if (mode === 'hunt' && c.who && Math.abs(this.gap(me.s, c.s)) < 16) c.line = me.d; }
    let want = c.line, prey = 999; const k = place(t, c.s + 12 + c.v * 0.5).k; want += clamp(-k * 260, -4, 4); if (!c.who && mode === 'hunt') for (const o of this.cars) { const g = this.gap(o.s, c.s); if (o.who && o.wreck <= 0 && !o.safe && g > 0 && g < prey) { prey = g; if (g < 60) want = o.d; } }
    for (const o of this.traffic) { const g = this.gap(o.s, c.s), close = c.v - o.v; if (g > -4 && g < 14 + close * 1.4 && Math.abs(o.d - want) < 3.4) want = o.d + (o.d > 0 ? -4.4 : 4.4); } for (const o of this.waves) { const g = this.gap(o.s, c.s); if (o.in > 0.05 && g > 0 && g < 90) want = Math.min(want, -w * 0.5); }
    want = clamp(want, -w + 2, w - 2); let lim = c.pace; const lead = this.far(c) - this.far(me), g = this.gap(c.s, me.s); if (c.who) lim *= mode === 'hunt' ? (g > 90 ? 0.74 : g > 40 ? 0.88 : g < -30 ? 1.28 : 0.99) : clamp(1 - lead / 2600, 0.88, 1.09);
    let hard = 0; for (let u = 10; u < 90; u += 16) hard = Math.max(hard, Math.abs(place(t, c.s + u).k)); lim = Math.min(lim, Math.sqrt(66 / (hard + 0.0008))); const steer = clamp((want - c.d) * 0.16 - c.a * 2.2, -1, 1), show = !c.who && mode === 'drift', wag = clamp((clamp(want + Math.sin(this.time * 2.7) * 3.4, -w + 2.4, w - 2.4) - c.d) * 0.3 - c.a * 2.4, -1, 1);
    return { gas: c.v < lim ? 1 : c.v > lim + 6 ? -0.6 : 0, steer: show ? wag : steer, slide: show && Math.abs(c.d) < w - 2, nitro: !c.who && mode === 'hunt' ? prey < 45 && c.gas > (c.hot > 0 ? 0.02 : 0.25) : c.gas > (c.hot > 0 ? 0.02 : 0.6) && hard < 0.009 && c.v < lim * 1.15 && !show && mode !== 'hunt' };
  }

  step(dt: number, me: Drive | null) {
    if (this.time > 0) this.events = []; this.time += dt; const t = this.road, L = t.len, wet = this.ev.wet ?? 0;
    for (const o of this.waves) { o.t += dt; const q = (o.t % 5.2) / 5.2; o.in = q < 0.42 ? Math.sin((q / 0.42) * Math.PI) : 0; }
    for (const c of this.cars) {
      if (c.out) { c.v *= 1 - dt; c.s += c.v * dt; continue; } if (c.wreck > 0) { c.wreck -= dt; c.v *= Math.exp(-dt * 2.2); c.s += c.v * dt; c.roll += dt * 9 * Math.min(1, c.wreck); if (c.wreck <= 0) { c.d = clamp(c.d, -3, 3); c.a = 0; c.v = 26; c.roll = 0; c.y = 0; c.safe = 1.6; } this.turn(c, L); continue; }
      const u = c.who || !me || c.done ? this.mind(c, dt) : me, sp = c.spec, p = place(t, c.s); c.safe = Math.max(0, c.safe - dt);
      // the calm air behind another car
      let calm = false; if (c.v > 32 && c.y <= 0) for (const o of this.cars) { if (o === c || o.out || o.wreck > 0) continue; const g = this.gap(o.s, c.s); if (g > LONG * 1.6 && g < 24 && Math.abs(o.d - c.d) < 1.8) calm = true; } const had = c.draft; c.draft = clamp(c.draft + (calm ? dt * 1.4 : -dt * 1.1), 0, 1); if (had < 0.95 && c.draft >= 0.95) { if (!c.who) this.drafts++; this.events.push({ t: 'draft', who: c.who }); }
      // nitro
      const lit = u.nitro && c.gas > 0 && c.v > 8; if (lit && !c.hot) { c.full = c.gas >= 0.99; this.events.push({ t: 'nitro', who: c.who, n: c.full ? 1 : 0 }); } c.hot = lit ? Math.min(1, c.hot + dt * 4) : 0; if (lit) c.gas = Math.max(0, c.gas - (dt * 0.27) / sp.tank); else c.full = false; if (!lit && c.gas < 1) c.gas = Math.min(1, c.gas + dt * (0.022 + c.draft * 0.03 + (this.ev.mode === 'hunt' && !c.who ? 0.06 : 0)));
      // speed
      const top = sp.top * (lit ? (c.full ? 1.4 : 1.27) : 1) * (1 + c.draft * 0.07), push = u.gas > 0 ? sp.go * (lit ? 2 : 1) * (1 - c.v / top) * 1.5 : 0; c.v += (push - (u.gas < 0 ? 34 : 0) - (u.gas === 0 ? 5 : 0)) * dt; if (c.v > top) c.v += (top - c.v) * dt * 1.1; c.v = Math.max(c.y > 0 ? 10 : 0, c.v);
      // steering: the road turns under the car, the car turns with the wheel
      const slide = u.slide && c.v > 22 && c.y <= 0 && Math.abs(u.steer) > 0.2; c.slide += ((slide ? Math.sign(u.steer) * 0.62 : 0) - c.slide) * Math.min(1, dt * (slide ? 4 : 6)); if (slide) { c.gas = Math.min(1, c.gas + dt * (0.2 + wet * 0.05)); c.v -= dt * 3.4; if (this.time % 0.5 < dt) this.events.push({ t: 'drift', who: c.who }); }
      if (!c.who) this.style(c, slide, dt);
      if (c.y <= 0) { const hold = c.who || !me ? 0.95 : slide ? 0.72 : 0.6; c.a += (u.steer * (slide ? 2.7 : 1.8) * sp.turn * Math.min(1, c.v / 16) + p.k * c.v * (1 - hold)) * dt; c.a -= c.a * dt * (Math.abs(u.steer) > 0.1 ? 1.7 : 4.2 - wet * 0.9); } c.a = clamp(c.a, -0.62, 0.62);
      c.push *= Math.exp(-dt * 4); c.d += (Math.sin(c.a) * c.v * 0.86 + c.push) * dt; c.s += Math.cos(c.a) * c.v * dt;
      // walls
      const edge = t.w - HALF; if (Math.abs(c.d) > edge) { const side = Math.sign(c.d), into = (Math.sin(c.a) * c.v + c.push) * side; c.d = side * edge; if (c.y < 1.4) { if (into > 9 && Math.abs(c.push) > 6 && !c.safe) this.crash(c); else if (into > 3) { c.v *= 1 - Math.min(0.3, into * 0.011); if (!c.who) this.bank(false); this.events.push({ t: 'wall', who: c.who, n: into }); } } c.a = -side * Math.min(0.12, Math.abs(c.a) * 0.4); c.push = 0; }
      // ramps and air
      if (c.y <= 0) for (const r of t.ramps) { const g = this.gap(r.s, c.s); if (g < 0 && g > -c.v * dt * 1.5 - 0.5 && Math.abs(r.d - c.d) < 2.7 && c.v > 20) { c.vy = 4 + c.v * 0.085; c.y = 0.05; c.rollTo = c.hot || Math.abs(u.steer) > 0.5 ? Math.PI * 2 * (u.steer < 0 ? -1 : 1) : 0; c.roll = 0; this.events.push({ t: 'jump', who: c.who }); } }
      if (c.y > 0) { c.vy -= 17 * dt; c.y += c.vy * dt; if (c.who === 0) this.air += dt; c.gas = Math.min(1, c.gas + dt * 0.1); c.roll += (c.rollTo - c.roll) * Math.min(1, dt * 4); if (c.y <= 0) { c.y = 0; c.roll = 0; this.events.push({ t: 'land', who: c.who, n: -c.vy }); c.vy = 0; } }
      for (const k of t.cans) if (this.time > k.off && c.y < 1.5 && Math.abs(this.gap(k.s, c.s)) < 2.4 && Math.abs(k.d - c.d) < 2.2) { k.off = this.time + 12; c.gas = Math.min(1, c.gas + 0.24); if (!c.who) this.canned++; this.events.push({ t: 'can', who: c.who }); }
      // the sea comes over the road
      for (const o of this.waves) if (o.in > 0.25 && c.y < 0.6 && !c.safe && Math.abs(this.gap(o.s, c.s)) < 7 && c.d > t.w - o.in * t.w * 1.5) { c.v *= 0.72; c.push -= 9; c.safe = 0.9; if (!c.who) this.bank(false); this.events.push({ t: 'wave', who: c.who }); }
      this.turn(c, L);
    }
    this.touch(); this.roadCars(dt); if (!this.over) this.referee(dt);
  }
  /** Sliding gives points. The longer the slides follow each other, the more each metre counts; a wall takes the open ones away. */
  private style(c: Car, on: boolean, dt: number) { if (on) { const m = c.v * dt; this.slid += m; this.chain = Math.min(5, this.chain + dt * 0.55); this.slidNow += m * this.chain; this.calm = 0; } else if (this.slidNow > 0 && (this.calm += dt) > 1.1) this.bank(true); }
  private bank(good: boolean) { if (good && this.slidNow > 40) { const n = Math.round(this.slidNow); this.score += n; this.events.push({ t: 'bank', who: 0, n }); } this.slidNow = 0; this.chain = 1; this.calm = 0; }
  private turn(c: Car, L: number) { if (c.s >= L) { c.s -= L; c.lap++; if (!c.done) this.events.push({ t: 'lap', who: c.who, n: c.lap }); } }
  crash(c: Car, by = -1) { if (c.wreck > 0 || c.safe > 0 || c.done) return; c.wreck = 1.7; c.hot = 0; c.slide = 0; if (!c.who) { this.wrecks++; this.bank(false); } this.events.push({ t: 'wreck', who: c.who }); if (by === 0) { this.knocks++; this.me.gas = Math.min(1, this.me.gas + 0.35); this.events.push({ t: 'knock', who: c.who }); } }
  /** Cars against cars: a nitro hit from behind or into the wall takes a rival out. */
  private touch() {
    const n = this.cars.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = this.cars[i]!, b = this.cars[j]!; if (a.out || b.out || a.wreck > 0 || b.wreck > 0 || a.safe || b.safe || Math.abs(a.y - b.y) > 1.3) continue; const g = this.gap(b.s, a.s), x = b.d - a.d; if (Math.abs(g) > LONG * 2 || Math.abs(x) > HALF * 2) continue;
      const back = g > 0 ? a : b, front = g > 0 ? b : a, dv = back.v - front.v; if (Math.abs(g) > LONG && back.hot > 0 && dv > 7) { this.crash(front, back.who); back.v *= 0.95; continue; }
      const s = x < 0 ? -1 : 1, hit = Math.abs(Math.sin(a.a) * a.v - Math.sin(b.a) * b.v), o = (HALF * 2 - Math.abs(x)) / 2, hold = (c: Car) => (c.hot > 0 ? 0.4 : c.spec.id === 'bagh' ? 0.55 : 0.8); a.d -= s * o; b.d += s * o; const f = 5 + hit * 0.75; a.push -= s * f * hold(a); b.push += s * f * hold(b); if (Math.abs(g) > LONG * 1.4 && dv > 0) { back.v -= dv * 0.5; front.v += dv * 0.4; } if (hit > 2 || dv > 4) this.events.push({ t: 'hit', who: i, n: j });
    }
  }
  private roadCars(dt: number) {
    const me = this.me; for (const o of this.traffic) {
      if (o.hit > 0) { o.hit += dt; o.s += o.v * dt; o.v *= 1 - dt; } else o.s += o.v * dt; o.s = ((o.s % this.road.len) + this.road.len) % this.road.len; const g = this.gap(o.s, me.s); if (g < -45 || g > 520 || o.hit > 3) { Object.assign(o, this.car(me.s + 300 + this.R() * 200)); continue; } if (o.hit) continue;
      for (const c of this.cars) {
        if (c.out || c.wreck > 0 || c.safe > 0 || c.y > 1.8) continue; const q = this.gap(o.s, c.s), x = Math.abs(o.d - c.d), long = o.kind === 1 ? 5.4 : 4.2;
        if (Math.abs(q) < long && x < HALF + (o.kind === 0 ? 0.8 : 1.25)) { const dv = c.v - o.v; if (c.hot > 0 && o.kind === 0) { o.hit = 0.01; o.v = c.v * 1.1; c.v *= 0.93; this.events.push({ t: 'hit', who: c.who }); } else if (dv > 26 && x < HALF + 0.7) { o.hit = 0.01; o.v += dv * 0.4; this.crash(c); } else { c.push += Math.sign(c.d - o.d || 1) * 7; c.v *= 0.9; o.near = true; this.events.push({ t: 'hit', who: c.who }); } }
        else if (c.who === 0 && !o.near && Math.abs(q) < 3 && x < 3.4 && c.v - o.v > 24) { o.near = true; this.nears++; c.gas = Math.min(1, c.gas + 0.1); this.events.push({ t: 'near', who: 0 }); }
      }
    }
  }
  private end(won: boolean) { this.over = true; this.lost = !won; if (won && !this.me.done) { this.me.done = this.time; this.events.push({ t: 'finish', who: 0, n: 1 }); } if (!won) this.events.push({ t: 'late', who: 0 }); }
  private referee(dt: number) {
    const live = this.cars.filter((c) => !c.out), me = this.me, e = this.ev;
    if (e.mode === 'rush') { if (this.time >= this.next) { this.next += RUSH; const l = this.standing().filter((c) => !c.out).at(-1)!; l.out = true; l.side = this.time; this.events.push({ t: 'out', who: l.who }); if (l.who === 0) { this.over = true; this.lost = this.placeOf(me) > e.want; } else if (live.length === 2) this.end(true); } return; }
    if (e.mode === 'hunt') { this.left -= dt; if (this.knocks >= e.want) this.end(true); else if (this.left <= 0) this.end(false); return; }
    if (e.mode === 'clock') { this.left -= dt; if (this.gates < GATES && this.far(me) >= this.gateAt(this.gates)) { this.gates++; this.left += e.gate ?? 0; this.events.push({ t: 'gate', who: 0, n: this.gates }); } if (me.lap >= e.laps) this.end(true); else if (this.left <= 0) this.end(false); return; }
    if (e.mode === 'drift') { if (me.lap >= e.laps) { this.bank(true); this.end(this.score >= e.want); } return; }
    for (const c of live) if (!c.done && c.lap >= e.laps) { c.done = this.time; this.events.push({ t: 'finish', who: c.who, n: ++this.order }); } if (e.mode === 'duel' && this.order > 0) { this.lead = this.far(me) - this.far(this.cars[1]!); this.over = true; this.lost = !me.done; } else if (me.done) { this.over = true; this.lost = this.placeOf(me) > e.want; }
  }
  /** What the third goal counts, so far. */
  count(): number { const k = this.ev.extra[0]; return k === 'near' ? this.nears : k === 'knock' ? this.knocks : k === 'clean' ? this.wrecks : k === 'air' ? this.air : k === 'drift' ? this.slid : k === 'cans' ? this.canned : k === 'draft' ? this.drafts : this.over ? this.lead : this.far(this.me) - this.far(this.cars[1] ?? this.me); }
  /** The goals that were reached, one bit each. */
  bits(): number {
    if (!this.over) return 0; const e = this.ev, me = this.me, first = e.mode === 'race' || e.mode === 'rush' ? this.placeOf(me) <= e.want : !this.lost; if (!first) return 0;
    const second = e.mode === 'race' ? (e.want > 1 ? this.placeOf(me) <= e.more : me.done <= e.more) : e.mode === 'rush' ? this.placeOf(me) <= e.more : e.mode === 'duel' || e.mode === 'hunt' ? this.time <= e.more : e.mode === 'clock' ? this.left >= e.more : this.score >= e.more, k = e.extra[0], n = this.count(); return 1 | (second ? 2 : 0) | ((k === 'clean' ? n === 0 : n >= e.extra[1]) ? 4 : 0);
  }
}
export const alone = (m: Mode) => ALONE.includes(m);
