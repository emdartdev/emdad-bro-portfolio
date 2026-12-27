import type { Two } from '../guides.ts';
import { clamp, rng } from '../shell/kit.ts';
import { bend, deckAt, DIRT, HALF, makeRoad, roadY, type Course, type Cross, type Road } from './roads.ts';

/* ---------- bikes, riders and what they swing */
export type BikeId = 'shalik' | 'pankhiraj' | 'finge' | 'mohish' | 'shunno' | 'sarge';
/** top: metres a second. grip: how fast it turns. tough: how much a crash hurts it. kick: how hard its rider kicks. */
export type Bike = { id: BikeId; name: Two; line: Two; c: string; top: number; acc: number; grip: number; tough: number; kick: number; stars: number };
export const bikes: readonly Bike[] = [
  { id: 'shalik', name: ['Shalik', 'শালিক'], line: ['Father’s old commuter. Honest and calm.', 'বাবার পুরোনো বাইক। সৎ আর শান্ত।'], c: '#c8372f', top: 40, acc: 9.5, grip: 1, tough: 1, kick: 1, stars: 0 },
  { id: 'finge', name: ['Finge', 'ফিঙে'], line: ['Light and sharp. Turns on a coin.', 'হালকা আর ধারালো। এক পয়সার জায়গায় ঘোরে।'], c: '#e8327e', top: 42, acc: 10.5, grip: 1.26, tough: 0.85, kick: 0.9, stars: 7 },
  { id: 'mohish', name: ['Mohish', 'মহিষ'], line: ['Heavy. One kick clears a lane.', 'ভারী। এক লাথিতে লেন ফাঁকা।'], c: '#5a1f1a', top: 41.5, acc: 8.6, grip: 0.84, tough: 1.5, kick: 1.6, stars: 14 },
  { id: 'pankhiraj', name: ['Pankhiraj', 'পঙ্খিরাজ'], line: ['A moped with a hundred eggs of courage.', 'একশো ডিমের সাহসওয়ালা মোপেড।'], c: '#2f9f8f', top: 37, acc: 11.5, grip: 1.12, tough: 1.8, kick: 1, stars: 20 },
  { id: 'shunno', name: ['Shunno', 'শূন্য'], line: ['The fastest thing between two rivers.', 'দুই নদীর মাঝে সবচেয়ে দ্রুত।'], c: '#23262e', top: 45.5, acc: 11.5, grip: 1.08, tough: 0.8, kick: 1, stars: 27 },
];
const sarge: Bike = { id: 'sarge', name: ['Sarge', 'সার্জ'], line: ['', ''], c: '#ffffff', top: 44, acc: 11, grip: 1, tough: 3, kick: 1.2, stars: 99 };
export const bikeOf = (id: BikeId): Bike => (id === 'sarge' ? sarge : bikes.find((b) => b.id === id)!);
export type WhoId = 'badhon' | 'rocky' | 'shimu' | 'lalu' | 'zero' | 'zoom1' | 'zoom2' | 'zoom3' | 'sergeant';
/** pace: how fast against the others. rage: how much they like to fight. arm: how hard they hit. */
export const riders: Record<WhoId, { name: Two; bike: BikeId; c: string; pace: number; rage: number; arm: number; hp: number }> = {
  badhon: { name: ['Badhon', 'বাঁধন'], bike: 'shalik', c: '#ffffff', pace: 1, rage: 0, arm: 1, hp: 100 }, rocky: { name: ['Rocky', 'রকি'], bike: 'mohish', c: '#ff9a3c', pace: 0.985, rage: 1, arm: 1.25, hp: 92 }, shimu: { name: ['Shimu', 'শিমু'], bike: 'finge', c: '#ff6ab0', pace: 1.02, rage: 0.45, arm: 0.85, hp: 80 }, lalu: { name: ['Lalu', 'লালু'], bike: 'pankhiraj', c: '#ffd45e', pace: 0.96, rage: 0.15, arm: 0.7, hp: 90 }, zero: { name: ['Zero', 'জিরো'], bike: 'shunno', c: '#4fe6ff', pace: 1.05, rage: 0.6, arm: 1.05, hp: 88 },
  zoom1: { name: ['Zoom 1', 'জুম ১'], bike: 'shunno', c: '#ff5a2a', pace: 0.99, rage: 0.8, arm: 0.9, hp: 62 }, zoom2: { name: ['Zoom 2', 'জুম ২'], bike: 'finge', c: '#ff5a2a', pace: 0.97, rage: 0.7, arm: 0.9, hp: 58 }, zoom3: { name: ['Zoom 3', 'জুম ৩'], bike: 'mohish', c: '#ff5a2a', pace: 0.95, rage: 0.9, arm: 1, hp: 70 }, sergeant: { name: ['Sergeant Motaleb', 'সার্জেন্ট মোতালেব'], bike: 'sarge', c: '#5fa8ff', pace: 1.06, rage: 0.5, arm: 0.7, hp: 160 },
};
export type Tool = 'broom' | 'brolly' | 'pan';
export const tools: Record<Tool, { name: Two; hurt: number; uses: number }> = { broom: { name: ['Broom', 'ঝাড়ু'], hurt: 15, uses: 6 }, brolly: { name: ['Umbrella', 'ছাতা'], hurt: 13, uses: 8 }, pan: { name: ['Frying pan', 'কড়াই'], hurt: 22, uses: 4 } };
const TOOLS = Object.keys(tools) as Tool[];

export type Mode = 'race' | 'eggs' | 'duel' | 'escape' | 'trial' | 'train' | 'escort' | 'hunt' | 'free';
/** The small wishes beside the main one. */
export type Wish = 'knock' | 'falls' | 'near' | 'first' | 'time' | 'grab' | 'eggs' | 'air' | 'fix' | 'spare';
export type Rules = Course & { mode: Mode; rivals: readonly WhoId[]; /** Vehicles in a kilometre. */ traffic: number; pace: number; want: number; time?: number; wet?: number; bike?: BikeId; armed?: number; police?: number; wishes: readonly [readonly [Wish, number], readonly [Wish, number]] };
/* ---------- the traffic: half a width, half a length, usual speed */
export const kinds = { truck: [1.2, 3.6, 17], bus: [1.3, 5.4, 21], cng: [0.7, 1.4, 14], van: [0.95, 2.4, 20], sedan: [0.92, 2.2, 23], rickshaw: [0.62, 1.4, 5], nosimon: [0.75, 1.9, 9] } as const;
export type Kind = keyof typeof kinds;
/** The train starts a little ahead, so that the rider catches it, rides beside it and passes it. */
const RAIL0 = 95;
export type Car = { id: number; kind: Kind | 'ambulance'; s: number; d: number; lane: number; v: number; want: number; dir: 1 | -1; tone: number; heard: number; near: number; brake: number };
export type Animal = { c: Cross; d: number; going: boolean; jump: number };
export type Act = { k: 'punch' | 'kick' | 'swing'; side: 1 | -1; t: number; hit: boolean; at: number };
export type State = 'ride' | 'down' | 'run' | 'mount' | 'out';
export type Rider = {
  i: number; who: WhoId; bike: Bike; s: number; d: number; v: number; vd: number; /** Height over the road, and speed up in the world. */ y: number; up: number; lean: number; steer: number; hp: number; max: number; fix: number; st: State; t: number; act: Act | null; rest: number; duck: number; tool: Tool | null; uses: number; wob: number; calm: number; gas: number; brake: number;
  /** Where the bike lies while its rider rolls on. */ bs: number; bd: number; bv: number; dir: number; by: number; byT: number; done: number; knocks: number; falls: number; goal: number; think: number; fight: number; pace: number; air: number; lost: boolean;
};
export type Drive = { gas: number; brake: boolean; steer: number; punch: boolean; kick: boolean; duck: boolean; horn: boolean };
export const idle: Drive = { gas: 0, brake: false, steer: 0, punch: false, kick: false, duck: false, horn: false };
export type Event = { t: 'swing' | 'hit' | 'miss' | 'dodge' | 'grab' | 'drop' | 'fall' | 'knock' | 'up' | 'hole' | 'jump' | 'land' | 'near' | 'horn' | 'scrape' | 'graze' | 'gate' | 'egg' | 'ticket' | 'bust' | 'done' | 'moo' | 'flap' | 'train' | 'bang' | 'help' | 'end'; who: number; n?: number; at?: number; k?: string };
export const BUST = 3.2, GATE = 420, HIT = { punch: 0.13, kick: 0.17, swing: 0.2 } as const, LAST = { punch: 0.42, kick: 0.55, swing: 0.62 } as const;
const G = 9.8 * 1.35, no = (): Drive => ({ ...idle });

/** One ride from start to end. The same steps always give the same ride. */
export class Ride {
  road: Road; all: Rider[] = []; cars: Car[] = []; beasts: Animal[]; events: Event[] = []; time = 0; over = false; won = false; left: number; eggs = 100; nears = 0; grabs = 0; air = 0; gates = 0; grip = 0; ticket = 0; horn = 0; train = -1; care = 100; best = 0; private r: () => number; private n = 0; private next = 0; private back = 0; private last: Drive = no(); private hole = new Set<number>(); private ramped = -1;
  constructor(public ev: Rules, bike: Bike, seed = 1) {
    this.road = makeRoad(ev); this.r = rng(seed * 31 + 5); this.beasts = this.road.cross.map((c) => ({ c, d: c.side * (HALF + 5.5), going: false, jump: 0 })); this.left = ev.time ?? 0; const free = [...ev.rivals], add = (who: WhoId, s: number, d: number) => { const w = riders[who], b = who === 'badhon' ? (ev.bike ? bikeOf(ev.bike) : bike) : bikeOf(w.bike); this.all.push({ i: this.all.length, who, bike: b, s, d, v: 0, vd: 0, y: 0, up: 0, lean: 0, steer: 0, hp: w.hp, max: w.hp, fix: 100, st: 'ride', t: 0, act: null, rest: 0, duck: 0, tool: null, uses: 0, wob: 0, calm: 9, gas: 0, brake: 0, bs: 0, bd: 0, bv: 0, dir: 1, by: -1, byT: 0, done: 0, knocks: 0, falls: 0, goal: d, think: this.r(), fight: 0, pace: w.pace, air: 0, lost: false }); };
    const race = ev.mode === 'race' || ev.mode === 'duel' || ev.mode === 'hunt' || ev.mode === 'free'; add('badhon', ev.mode === 'race' ? 12 : 30, ev.mode === 'race' ? 1.6 : 3); free.forEach((w, i) => add(w, w === 'sergeant' && ev.mode === 'escape' ? 2 : race ? 16 + Math.floor((i + 1) / 2) * 3.4 : 6 - i * 5, [4.2, -0.6, 2.8, -1.8, 1.2, 5, -2.6][i % 7]!)); this.all.slice(1).forEach((q, i) => { if (ev.armed && i < ev.armed && q.who !== 'sergeant') { q.tool = TOOLS[(i + ev.seed) % 3]!; q.uses = 99; } });
    if (ev.mode === 'train') this.train = RAIL0; if (ev.mode === 'escort') this.cars.push({ id: this.n++, kind: 'ambulance', s: 30, d: 1.6, lane: 1.6, v: 0, want: 30, dir: 1, tone: 0, heard: 0, near: 0, brake: 0 }); this.fill(true);
  }
  get me() { return this.all[0]!; }
  get van() { return this.cars.find((c) => c.kind === 'ambulance'); }
  get foe() { return this.all[1]; }
  private say(t: Event['t'], who: number, x: Omit<Event, 't' | 'who'> = {}) { this.events.push({ t, who, ...x }); }
  standing(): Rider[] { return [...this.all].filter((q) => q.who !== 'sergeant').sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : Number(a.st === 'out') - Number(b.st === 'out') || b.s - a.s)); }
  placeOf(q: Rider) { return this.standing().indexOf(q) + 1; }

  /* ---------- the traffic */
  private fill(first = false) {
    const me = this.me, ahead = 620, step = 1000 / Math.max(0.5, this.ev.traffic); if (first) { this.next = 190; this.back = 260; }
    const pick = (dir: 1 | -1): Kind => { const u = this.r(), city = deckAt(this.road, me.s + 400) > 0.5; return city ? (['sedan', 'bus', 'cng', 'van', 'sedan', 'truck', 'cng'] as const)[Math.floor(u * 7)]! : dir > 0 ? (['truck', 'bus', 'cng', 'nosimon', 'rickshaw', 'van', 'truck', 'sedan'] as const)[Math.floor(u * 8)]! : (['truck', 'bus', 'cng', 'van', 'sedan', 'truck', 'nosimon'] as const)[Math.floor(u * 7)]!; };
    const put = (s: number, dir: 1 | -1) => { const kind = pick(dir), slow = kind === 'rickshaw' || kind === 'nosimon' || kind === 'cng', lane = dir * (slow || this.r() < 0.45 ? 4.5 : 1.7), v = kinds[kind][2] * (0.88 + this.r() * 0.24); if (s > this.road.len + 500 || this.cars.some((c) => Math.abs(c.s - s) < 16 && Math.sign(c.lane) === dir)) return; this.cars.push({ id: this.n++, kind, s, d: lane, lane, v, want: v, dir, tone: Math.floor(this.r() * 64), heard: 0, near: 0, brake: 0 }); };
    if (this.ev.traffic <= 0) return; while (this.next < me.s + ahead) { put(this.next, 1); this.next += step * (0.5 + this.r()); } while (this.back < me.s + ahead + (first ? 0 : 60)) { put(this.back, -1); this.back += step * 0.8 * (0.5 + this.r()); }
    // what drives towards us uses up the road twice as fast, so new ones start far away all the time
    this.cars = this.cars.filter((c) => c.kind === 'ambulance' || (c.s > me.s - 70 && c.s < me.s + 760));
  }
  private traffic(dt: number) {
    for (const c of this.cars) {
      let want = c.want, goal = c.lane; const [hw, hl] = c.kind === 'ambulance' ? kinds.van : kinds[c.kind]; if (c.heard > 0) { c.heard -= dt; if (c.dir > 0) goal = 5.5; } if (c.kind === 'ambulance') want = this.time < 1.5 ? 0 : 30;
      for (const o of this.cars) { if (o === c || Math.abs(o.d - c.d) > 2.1) continue; const g = (o.s - c.s) * c.dir; if (g > 0 && g < hl + 24) { if (c.kind === 'ambulance') { if (g < 20 && o.dir > 0) { o.heard = Math.max(o.heard, 0); } want = Math.min(want, o.dir === c.dir ? o.v * clamp((g - hl - 3) / 9, 0, 1.05) : 6); } else want = Math.min(want, o.dir === c.dir ? o.v * clamp((g - hl - 4) / 10, 0, 1) : c.v); } }
      for (const q of this.all) { if (q.st === 'ride' || q.st === 'out') continue; for (const [s, d] of [[q.s, q.d], [q.bs, q.bd]] as const) { const g = (s - c.s) * c.dir; if (g > 0 && g < hl + 34 && Math.abs(d - c.d) < hw + 1.1) want = Math.min(want, Math.max(0, (g - hl - 4) * 1.2)); } }
      for (const a of this.beasts) { const g = (a.c.s - c.s) * c.dir; if (a.going && a.c.kind === 'cow' && g > 0 && g < 26 && Math.abs(a.d - c.d) < 2.6) want = 0; } if (this.ev.mode === 'train' && this.road.rail && this.trainGap() < 160) { const g = (this.road.rail - c.s) * c.dir; if (g > 5 && g < 40) want = Math.min(want, Math.max(0, (g - 8) * 0.8)); }
      const a = want < c.v ? -14 : c.kind === 'ambulance' ? 7 : 2.4; c.brake = want < c.v - 0.6 ? 1 : 0; c.v = a < 0 ? Math.max(want, c.v + a * dt) : Math.min(want, c.v + a * dt); c.s += c.v * c.dir * dt; c.d += clamp(goal - c.d, -1, 1) * Math.min(1, dt * 1.7) * Math.min(1, c.v / 4);
    }
  }
  /** How far the front of the train is from the railway gate. Below 0 it is on the road. */
  trainGap() { return this.road.rail - this.train; }

  /* ---------- hitting and falling */
  private hurt(q: Rider, n: number, by: number, push = 0, shake = 0.3) { q.hp -= n; q.vd += push; q.wob = Math.min(1.2, q.wob + shake); q.calm = 0; if (by >= 0) { q.by = by; q.byT = 3; } if (by === 0 && q.who === 'sergeant') this.grip = Math.max(0, this.grip - 0.5); if (!q.i && this.ev.mode === 'eggs') this.crack(Math.round(shake * 9)); if (q.hp <= 0) this.fall(q, 'hit'); }
  private crack(n: number) { if (n <= 0 || this.eggs <= 0) return; this.eggs = Math.max(0, this.eggs - n); this.say('egg', 0, { n }); }
  fall(q: Rider, k: string) {
    if (q.st !== 'ride' || q.done) return; q.st = 'down'; q.t = 0; q.falls++; q.bs = q.s; q.bd = q.d; q.bv = q.v * 0.62; q.dir = Math.sign(q.vd) || 1; q.act = null; q.duck = 0; q.goal = q.d; const tough = q.bike.tough; q.fix = Math.max(0, q.fix - (k === 'hit' ? 9 : 10 + Math.min(16, q.v * 0.34)) / tough); q.v *= 0.86; q.up = 3.4; q.y = Math.max(q.y, 0.05); if (q.tool && q.uses < 90) { this.say('drop', q.i, { k: q.tool }); q.tool = null; } this.say('fall', q.i, { k }); if (!q.i && this.ev.mode === 'eggs') this.crack(16);
    if (q.byT > 0 && q.by >= 0) { const w = this.all[q.by]!; w.knocks++; this.say('knock', q.i, { at: q.by }); if (!w.i) { w.hp = Math.min(w.max, w.hp + 18); } } q.byT = 0;
  }
  private strike(q: Rider, k: Act['k'], side?: 1 | -1) {
    if (q.act || q.rest > 0 || q.st !== 'ride') return; const o = this.beside(q, k === 'swing' ? 3 : 2.5, side); q.act = { k, side: side ?? (o ? (o.d > q.d ? 1 : -1) : q.i ? 1 : this.last.steer > 0.2 ? -1 : 1), t: 0, hit: false, at: o?.i ?? -1 }; q.rest = LAST[k] + (q.i ? 0.25 : 0.03); q.duck = 0; this.say('swing', q.i, { k });
  }
  /** The nearest other rider at arm's length. */
  beside(q: Rider, reach: number, side?: number): Rider | null { let b: Rider | null = null, best = 9; for (const o of this.all) { if (o === q || o.st !== 'ride' || o.done) continue; const ds = Math.abs(o.s - q.s), dd = o.d - q.d; if (ds > 2.4 || Math.abs(dd) > reach || (side && Math.sign(dd) !== side)) continue; const g = ds * 0.7 + Math.abs(dd); if (g < best) { best = g; b = o; } } return b; }
  private land(q: Rider) {
    const a = q.act!, w = riders[q.who], o = this.beside(q, a.k === 'swing' ? 2.75 : a.k === 'kick' ? 2.25 : 2.05, a.side); a.hit = true; if (!o || Math.abs(o.y - q.y) > 1.1) { this.say('miss', q.i); return; } a.at = o.i;
    if (o.duck > 0.1 && a.k !== 'kick') { this.say('dodge', o.i, { at: q.i }); return; }
    if (a.k === 'punch' && o.tool && !q.tool && (o.act?.k === 'swing' || this.r() < (q.i ? 0 : 0.45))) { q.tool = o.tool; q.uses = q.i ? 99 : tools[o.tool].uses; o.tool = null; if (!q.i) this.grabs++; o.act = null; o.rest = 1.2; this.say('grab', q.i, { at: o.i, k: q.tool }); this.hurt(o, 6 * w.arm, q.i, a.side * 1.5, 0.4); return; }
    const easy = q.i && !o.i ? 0.62 : 1, k = a.k; this.say('hit', o.i, { at: q.i, k: k === 'swing' ? q.tool! : k }); if (k === 'kick') this.hurt(o, 7 * w.arm * easy, q.i, a.side * 6.4 * (q.i ? w.arm : q.bike.kick), 0.6); else if (k === 'punch') this.hurt(o, 11 * w.arm * easy, q.i, a.side * 2, 0.35); else { this.hurt(o, tools[q.tool!].hurt * w.arm * easy, q.i, a.side * 3.4, 0.6); if (--q.uses <= 0) { this.say('drop', q.i, { k: q.tool!, n: 1 }); q.tool = null; } }
  }

  /* ---------- one rider */
  private move(q: Rider, c: Drive, dt: number) {
    const R = this.road; q.t += dt; q.rest = Math.max(0, q.rest - dt); q.byT = Math.max(0, q.byT - dt); q.calm += dt; q.wob = Math.max(0, q.wob - dt * 1.5); q.fight = Math.max(0, q.fight - dt);
    if (q.st === 'down') { q.v = Math.max(0, q.v - (q.y > 0 ? 3 : 17) * dt); q.bv = Math.max(0, q.bv - 13 * dt); q.s += q.v * dt; q.bs += q.bv * dt; const lim = HALF + (deckAt(R, q.s) > 0.3 ? -0.3 : 1.6); q.d = clamp(q.d + q.dir * q.v * 0.05 * dt, -lim, lim); q.bd = clamp(q.bd - q.dir * q.bv * 0.07 * dt, -lim, lim); q.up -= G * dt; q.y = Math.max(0, q.y + q.up * dt); if (q.y <= 0 && q.up < 0) q.up = 0; if (q.t > 1.9 && q.v <= 0.1) { if (q.fix <= 0) { q.st = 'out'; q.t = 0; return; } q.st = 'run'; q.t = 0; } return; }
    if (q.st === 'run') { const ds = q.bs - q.s, dd = q.bd - q.d, g = Math.hypot(ds, dd), v = (q.i ? 7.5 : 7 + (c.gas > 0 ? 2.4 : 0)) * Math.min(1, q.t * 3); q.v = v; if (g < 0.75) { q.st = 'mount'; q.t = 0; q.v = 0; q.s = q.bs; q.d = q.bd; } else { q.s += (ds / g) * v * dt; q.d += (dd / g) * v * dt; q.steer = Math.atan2(dd, ds); } return; }
    if (q.st === 'mount') { if (this.ticket > 0 && !q.i) return; if (q.t > 0.85) { q.st = 'ride'; q.t = 0; q.v = 5; q.y = q.up = q.vd = 0; q.steer = 0; q.hp = Math.max(q.hp, q.max * (q.i ? 0.5 : 0.65)); q.goal = clamp(q.d, -4, 4.5); this.say('up', q.i); } return; } if (q.st === 'out') return;
    const b = q.bike, off = Math.abs(q.d) - HALF, deck = deckAt(R, q.s) > 0.3, wet = this.ev.wet ?? 0, dirt = !deck && off > 0.2, top = b.top * (q.i ? 1 : 1) * (dirt ? 0.7 : 1) * (q.duck > 0 ? 1.025 : 1) * (0.9 + 0.1 * q.fix / 100), k = bend(R, q.s), ground = q.y <= 0.04; q.gas = c.gas; q.brake = c.brake ? 1 : 0;
    if (ground) { if (c.brake) q.v = Math.max(0, q.v - (17 - wet * 4) * dt); else if (c.gas > 0) q.v += (q.v < top ? b.acc * (1 - Math.pow(q.v / top, 2.2)) + 0.25 : -7) * c.gas * dt; else q.v = Math.max(0, q.v - (2.2 + (q.v > top ? 6 : 0)) * dt); if (dirt && q.v > top) q.v -= 9 * dt; }
    const want = c.steer * (5.6 + q.v * 0.085) * b.grip * Math.min(1, q.v / 9) * (1 - wet * 0.14) * (ground ? 1 : 0.25), quick = 7.2 * b.grip * (1 - wet * 0.35) * (ground ? 1 : 0.2) * (1 - Math.min(0.72, q.wob)); q.vd += (want - q.vd) * Math.min(1, quick * dt); q.steer += (c.steer - q.steer) * Math.min(1, dt * 9); const throwOut = ground ? k * q.v * q.v * 0.155 : 0; q.d += (q.vd - throwOut + Math.sin(this.time * 13 + q.i) * q.wob * 1.6) * dt; q.s += (q.v * dt) / Math.max(0.6, 1 - k * q.d); const lean = clamp((k * q.v * q.v) / 11.5 + (want - throwOut * 0.2) * 0.052 + (want - q.vd) * 0.04, -0.92, 0.92) * Math.min(1, q.v / 12); q.lean += (lean + Math.sin(this.time * 17 + q.i * 2) * q.wob * 0.16 - q.lean) * Math.min(1, dt * (ground ? 8 : 2.5));
    // up and down: over a hump the road falls away and the bike flies on
    const slope = (roadY(R, q.s + 1.5) - roadY(R, q.s - 1.5)) / 3, rise = slope * q.v; q.up -= G * dt; q.y += (q.up - rise) * dt; if (q.y > 0) { const was = q.air; q.air += dt; if (!q.i) this.air += dt; if (was < 0.2 && q.air >= 0.2) this.say('jump', q.i); } else { const n = rise - q.up; q.y = 0; q.up = rise; if (q.air >= 0.2) { this.say('land', q.i, { n }); if (!q.i && this.ev.mode === 'eggs') this.crack(Math.round(Math.max(0, n - 2) * 1.6)); if (n > 15) this.hurt(q, 14, -1, 0, 0.8); } q.air = 0; }
    for (let i = 0; i < R.ramps.length; i++) { const m = R.ramps[i]!; if (ground && Math.abs(q.d - m.d) < 1.7 && q.s > m.s - 0.2 && q.s < m.s + Math.max(1, q.v * dt * 1.5) && !(q.i === 0 && this.ramped === i)) { q.up = rise + 3.6 + q.v * 0.075; q.y = 1.25; q.air = 0.1; if (!q.i) this.ramped = i; } }
    // the edge: dirt, then bushes and a ditch, or the rail of a bridge
    const lim = HALF + (deck ? -0.25 : DIRT + 0.3), over = Math.abs(q.d) - lim; if (over > 0 && q.y < 1.4) { const sd = Math.sign(q.d), hard = q.vd * sd; if (deck) { q.d = sd * lim; q.vd = -sd * 1.4; q.v *= 1 - dt * 1.5; q.fix = Math.max(1, q.fix - dt * 5); q.wob = Math.max(q.wob, 0.35); this.say('scrape', q.i); if (hard > 5.2 && q.v > 18) this.fall(q, 'rail'); } else { q.v *= 1 - dt * 3.6; q.wob = Math.max(q.wob, 0.3); q.vd -= sd * 14 * dt; if (over > 1.5) { if (q.v > 13) this.fall(q, 'ditch'); else { q.d = sd * (lim + 1.5); q.vd = -sd * 2; } } } }
    for (let i = 0; i < R.holes.length; i++) { const h = R.holes[i]!; if (h.s < q.s - 3 || h.s > q.s + 3 || q.y > 0.05) continue; const key = q.i * 10000 + i; if (Math.abs(h.s - q.s) < 0.5 + q.v * dt && Math.abs(h.d - q.d) < h.r + 0.12 && !this.hole.has(key)) { this.hole.add(key); if (q.v > 8) { q.v *= 0.94; q.wob = Math.min(1.1, q.wob + 0.5); q.fix = Math.max(1, q.fix - 1.6 / b.tough); this.say('hole', q.i); if (!q.i && this.ev.mode === 'eggs') this.crack(Math.round(2 + q.v * 0.12)); } } }
    if (c.duck && !q.act) q.duck = Math.min(0.5, q.duck + dt * 1.0 + 0.02); else q.duck = Math.max(0, q.duck - dt * 5); if (q.act) { q.act.t += dt; if (!q.act.hit && q.act.t >= HIT[q.act.k]) this.land(q); if (q.act && q.act.t >= LAST[q.act.k]) q.act = null; } else if (c.kick) this.strike(q, 'kick'); else if (c.punch) this.strike(q, q.tool ? 'swing' : 'punch');
    if (q.calm > 3.2) q.hp = Math.min(q.max, q.hp + (q.i ? 2.6 : 6) * dt); if (q.st === 'ride') this.bump(q, dt);
  }
  /** Against cars, animals, the train and each other. */
  private bump(q: Rider, dt: number) {
    for (const c of this.cars) {
      const [hw, hl] = c.kind === 'ambulance' ? kinds.van : kinds[c.kind], ds = c.s - q.s, dd = c.d - q.d, A = hw + 0.34, L = hl + 0.95, gap = Math.abs(dd) - A; if (Math.abs(ds) > L + 1.5) continue; const rel = q.v - c.v * c.dir; if (q.y > (c.kind === 'bus' || c.kind === 'truck' ? 2.9 : 1.6)) continue;
      if (Math.abs(ds) < L && gap < 0) { if (c.kind === 'ambulance' && !q.i) { q.d -= Math.sign(dd) * 2 * dt; if (gap > -0.5) continue; } if (gap > -0.4) { q.d = c.d - Math.sign(dd || 1) * (A + 0.02); q.vd = -Math.sign(dd || 1) * 2.8; q.v *= 0.985; if (c.near !== -1 || !q.i) { if (q.rest < 0.4) { q.fix = Math.max(1, q.fix - 1.8 / q.bike.tough); this.say('graze', q.i); q.rest = 0.75; } } q.wob = Math.max(q.wob, 0.5); } else if (rel > 9 || c.dir < 0) { this.fall(q, 'car'); return; } else { q.v = Math.max(0, Math.min(q.v, c.v * 0.94)); q.s = Math.min(q.s, c.s - L); } }
      else if (!q.i && gap < 0.95 && gap >= 0 && rel > 11 && Math.abs(ds) < 1.2 && c.near !== 1 && q.v > 20) { c.near = 1; this.nears++; q.hp = Math.min(q.max, q.hp + 6); this.say('near', 0, { n: this.nears }); }
    }
    for (const a of this.beasts) { const g = a.c.s - q.s; if (Math.abs(g) > 2.2 || !a.going) continue; const dd = Math.abs(a.d - q.d); if (a.c.kind === 'cow') { if (Math.abs(g) < 1.6 && dd < 1.25 && q.y < 1.4 && q.v > 6) { this.say('moo', q.i); this.fall(q, 'cow'); return; } } else if (dd < 1.6 && a.jump <= 0) { a.jump = 0.9; a.going = true; this.say('flap', q.i, { k: a.c.kind }); if (dd < 0.7) q.wob = Math.max(q.wob, 0.5); } }
    if (this.ev.mode === 'train' && this.trainGap() < 0 && this.trainGap() > -110 && q.s > this.road.rail - 3.4 && q.s < this.road.rail + 2) { q.s = this.road.rail - 3.4; if (q.v > 12) this.fall(q, 'train'); else q.v = 0; }
    for (const o of this.all) { if (o.i <= q.i || o.st !== 'ride' || Math.abs(o.s - q.s) > 1.75 || Math.abs(o.y - q.y) > 0.9) continue; const dd = o.d - q.d, g = 0.86 - Math.abs(dd); if (g > 0) { const e = Math.sign(dd) || 1; o.d += e * g * 0.5; q.d -= e * g * 0.5; const p = (q.vd - o.vd) * 0.5; if (p * e > 0) { o.vd += p * 0.9; q.vd -= p * 0.9; } } }
  }

  /* ---------- how the others ride */
  private brain(q: Rider, dt: number, my = false): Drive {
    const o = no(), me = this.me, E = this.ev, w = riders[q.who]; if (q.st !== 'ride') { o.gas = 1; return o; } q.think -= dt; const police = q.who === 'sergeant', gap = q.s - me.s; let pace = my ? q.bike.top * 0.97 : E.pace * w.pace;
    if (!my) { const band = E.mode === 'race' ? 0.045 : 0.1; pace *= 1 + clamp(-gap / 260, -band * 1.7, band * 2.6); if (E.mode === 'duel' || E.mode === 'escape' || E.mode === 'hunt' || (E.mode === 'escort' && !police)) { const t = E.mode === 'escort' ? (this.van?.s ?? me.s) : me.s, v = E.mode === 'escort' ? (this.van?.v ?? 28) : me.v; const far = q.s - t; pace = far < -60 ? v + 9 : far < -9 ? v + 4 + this.r() * 0.2 : far > 30 ? Math.min(pace, v - 5) : far > 5 ? v - 1.6 : v + 0.7 - far * 0.35; pace = police ? (q.calm < 2.4 ? me.v - 5 : Math.min(pace, q.bike.top - (E.want || 0))) : Math.max(pace, 16); } } if (police && E.mode !== 'escape') { const g = -gap; pace = me.st === 'ride' ? (g > 90 ? me.v + 6 : 30) : clamp(g * 1.2, 0, 34); }
    // look ahead for a free line
    if (q.think <= 0) { q.think = my ? 0.05 : 0.16 + this.r() * 0.12; const L = 30 + q.v * 1.5; let best = -1e9, goal = q.goal; const near = !my && q.fight > 0 ? this.beside(q, 9) : null; for (let i = 0; i < 9; i++) { const d = -5.2 + i * 1.34; let v = -Math.abs(d - q.d) * 0.5 - (d < 0 ? 1.6 + -d * 0.35 : 0) - Math.abs(d - 2.6) * 0.12; for (const c of this.cars) { const g = c.s - q.s, [hw, hl] = c.kind === 'ambulance' ? kinds.van : kinds[c.kind]; if (g < -hl - 2 || g > L) continue; const rel = q.v - c.v * c.dir; if (rel < 1 && g > 0) continue; const room = Math.abs(d - (c.heard > 0 ? 5.5 : c.d)) - hw - 0.75; if (room < 0) v -= 26 * (1.25 - g / L) + (room < -0.6 ? 6 : 0); else if (room < 0.6) v -= 2; const mid = Math.abs(q.d - c.d) - hw; if (g < 14 && mid < 0.3 && Math.sign(d - c.d) !== Math.sign(q.d - c.d)) v -= 9; }
        for (const a of this.beasts) { const g = a.c.s - q.s; if (a.going && a.c.kind === 'cow' && g > -2 && g < 48) { const at = a.d - a.c.side * a.c.v * clamp(g / Math.max(6, q.v), 0, 3); if (Math.abs(d - at) < 2) v -= 18; } } for (const h of this.road.holes) if (h.s > q.s && h.s < q.s + 24 && Math.abs(h.d - d) < 0.8) v -= E.mode === 'eggs' ? 6 : 1.6; if (near && !my) v -= Math.abs(Math.abs(d - near.d) - 1.35) * 1.3; if (v > best) { best = v; goal = d; } } q.goal = goal; if (best < -14) q.brake = 1; else q.brake = 0; if (my) { const c = this.cars.find((x) => x.dir > 0 && x.s > q.s && x.s < q.s + 40 && Math.abs(x.d - q.d) < 2); if (c && !c.heard) o.horn = true; } }
    let goal = q.goal; const T = this.beside(q, 3.4); if (!my && !police && w.rage > 0) { if (E.mode === 'escort') { const v = this.van; if (v && Math.abs(v.s - q.s) < 3.4 && Math.abs(v.d - q.d) < 4) { goal = v.d + (q.d > v.d ? 1 : -1) * 1.6; if (q.rest <= 0 && Math.abs(v.d - q.d) < 2.2) { q.rest = 1.8; q.act = { k: 'kick', side: v.d > q.d ? 1 : -1, t: 0, hit: true, at: -1 }; this.care = Math.max(0, this.care - 2.2); this.say('bang', q.i); } } } if (q.fight <= 0 && Math.abs(gap) < 14 && this.r() < dt * w.rage * 0.7) q.fight = 3 + this.r() * 4 * w.rage; if (E.mode === 'duel' || E.mode === 'hunt') q.fight = Math.max(q.fight, 0.5); if (T && (q.fight > 0 || T.by === q.i) && T.y < 0.5) { if (Math.abs(T.d - q.d) > 1.3 && (T.i === 0 || E.mode === 'race')) goal = T.d + (q.d > T.d ? 1.25 : -1.25); if (q.rest <= 0 && !q.act && this.r() < dt * (1.1 + w.rage * 1.7) * (T.i ? 0.5 : 1)) { if (this.r() < 0.3) o.kick = true; else o.punch = true; } } if (T?.act && T.act.k !== 'kick' && !T.act.hit && T.act.t < 0.1 && this.r() < 0.05 + w.rage * 0.05) o.duck = true; if (q.duck > 0 && q.duck < 0.35) o.duck = true; }
    if (police && E.mode === 'escape') { const o2 = this.beside(q, 5); if (o2?.i === 0) goal = o2.d + (q.d > o2.d ? 1 : -1) * (q.calm < 2.4 ? 3.6 : 1.1); }
    if (my) { const f = this.beside(q, 2.4); if (f && f.who !== 'lalu' && q.rest <= 0) { if ((f.d - q.d) * f.d > 0 && Math.abs(f.d) > 3.4) o.kick = true; else o.punch = true; } if (E.mode === 'duel' || E.mode === 'hunt' || E.mode === 'escort') { let t: Rider | null = null, bg = 60; for (const c of this.all.slice(1)) if (c.st === 'ride' && c.who !== 'sergeant') { const g = Math.abs(c.s - q.s); if (g < bg) { bg = g; t = c; } } if (t) { pace = clamp(t.v + (t.s - q.s) * 0.6, 14, q.bike.top); if (bg < 5 && !this.cars.some((c) => Math.abs(c.s - q.s) < 26)) goal = t.d + (q.d > t.d ? 1.3 : -1.3); } else if (E.mode === 'escort') pace = clamp(30 - (q.s - (this.van?.s ?? q.s) + 13) * 0.4, 12, q.bike.top); } if (E.mode === 'eggs') pace = 27; if (this.van && E.mode === 'escort' && (this.time % 1.6) < 0.05) o.horn = true; }
    const k = bend(this.road, q.s + q.v * 0.3), e = goal - q.d, base = (5.6 + q.v * 0.085) * q.bike.grip; o.steer = clamp((e * 2.1 - q.vd * 0.32 + k * q.v * q.v * 0.155) / base, -1, 1); const hold = my ? 1 : 1 - Math.min(0.2, Math.abs(k) * 12); o.gas = q.v < pace * hold ? 1 : 0; if (q.v > pace * hold + 4 || (q.brake && q.v > 17)) o.brake = true; return o;
  }

  /* ---------- the whole step */
  step(dt: number, drive: Drive | null) {
    this.events = []; if (this.over) { this.coast(dt); return; } const E = this.ev, me = this.me; this.time += dt; this.fill(); this.traffic(dt); this.horn = Math.max(0, this.horn - dt); this.ticket = Math.max(0, this.ticket - dt);
    for (const a of this.beasts) { const g = a.c.s - me.s; if (!a.going && g > 0 && g < 40 + me.v * 2.3 && a.d === a.c.side * (HALF + 5.5)) a.going = true; if (a.jump > 0) { a.jump -= dt; a.d += -a.c.side * 7 * dt * a.jump; } if (a.going) { a.d -= a.c.side * a.c.v * dt; if (-a.d * a.c.side > HALF + 6) a.going = false; } }
    const mine = drive ?? this.brain(me, dt, true); this.last = mine; if (mine.horn && this.horn <= 0 && me.st === 'ride') { this.horn = 0.9; this.say('horn', 0); for (const c of this.cars) { const g = c.s - me.s; if (c.dir > 0 && g > 0 && g < 62 && c.kind !== 'ambulance') c.heard = 2.6 + this.r(); } }
    for (const q of this.all) { if (q.done) { this.move(q, { ...no(), brake: q.v > 9, steer: clamp((4 - q.d) * 0.2, -1, 1) }, dt); continue; } this.move(q, q.i ? this.brain(q, dt) : mine, dt); if (q.s >= this.road.len && q.st === 'ride') { q.done = this.time; this.say('done', q.i); } }
    this.best = Math.max(this.best, me.s); if (E.mode === 'train') this.train += this.railV() * dt; this.rules(dt);
  }
  private coast(dt: number) { const me = this.me; this.time += dt; this.traffic(dt); for (const q of this.all) this.move(q, q.st === 'ride' ? { ...no(), brake: q.v > (q.i ? 16 : 7), gas: q.v < 5 ? 1 : 0, steer: clamp((3.6 - q.d) * 0.25 + (bend(this.road, q.s) * q.v * q.v * 0.155) / 7, -1, 1) } : no(), dt); if (this.ev.mode === 'train') this.train += this.railV() * dt; void me; }
  private railV() { const T = this.ev.time ?? 100; return (this.road.rail - RAIL0) / T; }
  private end(won: boolean) { this.over = true; this.won = won; this.say('end', 0, { n: won ? 1 : 0 }); }
  private rules(dt: number) {
    const E = this.ev, me = this.me, at = me.done > 0; if (me.st === 'out') { this.end(false); return; } const cop = this.all.find((q) => q.who === 'sergeant');
    if (cop && E.mode === 'escape') { const g = Math.hypot(cop.s - me.s, (cop.d - me.d) * 0.8), close = cop.st === 'ride' && g < (me.st === 'ride' ? 2.6 : 9); this.grip = clamp(this.grip + (close ? dt * (me.st === 'ride' ? 0.62 : 1.3) : -dt * 0.4), 0, BUST); if (this.grip >= BUST) { this.say('bust', 0); this.end(false); return; } }
    else if (cop && me.st === 'mount' && this.ticket <= 0 && Math.abs(cop.s - me.s) < 24 && me.t < 0.1) { this.ticket = 2.6; this.say('ticket', 0); }
    if (E.mode === 'trial') { this.left -= dt; const g = Math.floor((me.s - 60) / GATE); if (g > this.gates && me.s < this.road.len - 40) { this.gates = g; this.left += E.want; this.say('gate', 0, { n: g }); } if (this.left <= 0 && !at) { this.left = 0; this.end(false); return; } } else if (E.time && E.mode !== 'train') { this.left = Math.max(0, E.time - this.time); if (this.left <= 0 && !at) { this.end(false); return; } }
    if (E.mode === 'eggs' && this.eggs < E.want) { this.end(false); return; } if (E.mode === 'duel' && me.knocks >= E.want) { this.end(true); return; } if (E.mode === 'hunt' && me.knocks >= E.want) { this.end(true); return; }
    if (E.mode === 'train') { this.left = Math.max(0, this.trainGap() / this.railV() - Math.max(0, this.road.rail - me.s) / Math.max(20, me.v)); if (this.trainGap() <= 0 && me.s < this.road.rail - 3) { this.say('train', 0); this.end(false); return; } if (me.s > this.road.rail + 4) { this.left = this.trainGap() / this.railV(); this.end(true); return; } }
    if (E.mode === 'escort') { const v = this.van!; if (this.care <= 0) { this.end(false); return; } if (v.s >= this.road.len) { this.end(true); return; } if (at && v.s < this.road.len) return; return; }
    if (!at) { if (E.mode === 'race' && this.all.length > 1 && this.all.slice(1).filter((q) => q.who !== 'sergeant').every((q) => q.done) && this.time > this.all[1]!.done + 25) this.end(false); return; } if (E.mode === 'race') this.end(this.placeOf(me) <= E.want); else if (E.mode === 'duel' || E.mode === 'hunt') this.end(false); else this.end(true);
  }
  count(k: Wish): number { const me = this.me; switch (k) { case 'knock': return me.knocks; case 'falls': return me.falls; case 'near': return this.nears; case 'first': return me.done ? this.placeOf(me) : this.placeOf(me); case 'time': return me.done || this.time; case 'grab': return this.grabs; case 'eggs': return this.eggs; case 'air': return this.air; case 'fix': return this.ev.mode === 'escort' ? this.care : me.fix; default: return this.left; } }
  met([k, n]: readonly [Wish, number]): boolean { const v = this.count(k); return k === 'falls' || k === 'first' || k === 'time' ? v <= n : v >= n; }
  bits(): number { return this.won ? 1 + (this.met(this.ev.wishes[0]) ? 2 : 0) + (this.met(this.ev.wishes[1]) ? 4 : 0) : 0; }
}
