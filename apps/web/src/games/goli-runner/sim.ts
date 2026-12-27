import { clamp, rng } from '../shell/kit.ts';

/* The rules of Goli Runner. Nothing here draws, so tests can run whole lanes.
   Three lanes: 0 on the left, 1 in the middle, 2 on the right. `s` is metres along the lane, x is metres to the left of its middle. */
export const LANE = 2, lx = (l: number) => (1 - l) * LANE, DECK = 1, RAMP = 2.4, BOARD = 3, FLY = 4.4, FLYS = 6.5, RISE = 0.7, SLIDE = 0.68;
const G = 24, JUMP = 8.6, HIGH = 11.4, SWAP = LANE / 0.17, WIDE = 1.12, FOOT = 0.32;
/** low: jump over it. high: slide under it. full: go around it. gap: across the whole lane, jump. deck: planks up to a bench to run on. */
export type Form = 'low' | 'high' | 'full' | 'gap' | 'deck';
export const things = {
  kolshi: ['low', 0.7, 0.62], bench: ['low', 0.6, 0.55], coop: ['low', 0.8, 0.6], crate: ['low', 1.1, 0.75], drum: ['low', 0.8, 0.78], goat: ['low', 1.1, 0.85],
  cloth: ['high', 0.5, 2.2], bamboo: ['high', 1, 2.4], net: ['high', 0.5, 2.3],
  rick: ['full', 2.6, 1.95], pots: ['full', 3.6, 1.95], tong: ['full', 1.5, 2.2], sacks: ['full', 1.3, 1.5], tank: ['full', 1.4, 1.5], cow: ['full', 2.1, 1.6], ring: ['full', 2.6, 1.95],
  gap: ['gap', 2.4, 0], deck: ['deck', 6, DECK],
} as const satisfies Record<string, readonly [Form, number, number]>;
export type Kind = keyof typeof things;
export const goods = ['magnet', 'patang', 'chappal', 'chhata', 'jar'] as const;
export type Good = (typeof goods)[number]; const LAST: Record<Good, number> = { magnet: 9, patang: FLYS, chappal: 9, chhata: 24, jar: 10 };
export type Wish = 'got' | 'hits' | 'time' | 'finds' | 'decks' | 'slid' | 'jumps' | 'bumps' | 'place';
export type Mode = 'run' | 'race' | 'hunt' | 'clock' | 'free';
export type Place = 'lane' | 'bazar' | 'roofs' | 'ghat';
export type Rules = { mode: Mode; /** Metres to the end, 0 for never. */ far: number; /** Speed at the start and at the end. */ pace: readonly [number, number]; /** How crowded, 0 to 1, at the start and at the end. */ hard: readonly [number, number]; tools: readonly Kind[]; goods?: readonly Good[]; wishes: readonly (readonly [Wish, number])[]; route: readonly (readonly [Place, number])[]; hearts?: number; /** Seconds, for `clock`. */ limit?: number; rivals?: readonly string[]; finds?: number };

/** `meet` things move so that they are at `s` exactly when the runner gets there: `way` metres for each metre still to go, along the lane or across it. */
export type Thing = { id: number; k: Kind; lane: number; s: number; len: number; way?: number; cross?: number; off?: boolean; c: number };
export type Marble = { s: number; x: number; y: number; k: 0 | 1 | 2; got?: boolean; g?: Good; c: number };
export type Row = { s: number; end: number; lane: number; act: 'run' | 'jump' | 'slide'; at: number };
export type Hands = { left: boolean; right: boolean; up: boolean; down: boolean };
export type Ev = { t: 'jump' | 'land' | 'slide' | 'swap' | 'bump' | 'hit' | 'fall' | 'marble' | 'moon' | 'find' | 'good' | 'end' | 'save' | 'deck' | 'pass' | 'near' | 'win' | 'lose' | 'overtake' | 'trip' | 'mile'; s: number; x: number; y: number; k?: string; n?: number };

/** The lane itself: made piece by piece in front of the runner, from one seed. Every row leaves a way through. */
export class Course {
  things: Thing[] = []; marbles: Marble[] = []; rows: Row[] = []; made = 0; private r: () => number; private lane = 1; private id = 0; private toGood: number; private goodNo = 0; private finds = 0; private last: string[] = [];
  constructor(public ev: Rules, seed: number, private from = 26) { this.r = rng(seed * 7919 + 13); this.made = from; this.toGood = 130 + this.r() * 40; }
  private pick<T>(l: readonly T[]): T { return l[Math.floor(this.r() * l.length)]!; }
  progress(s: number) { return this.ev.far ? clamp(s / this.ev.far, 0, 1) : 1 - Math.exp(-s / 1400); }
  pace(s: number) { const [a, b] = this.ev.pace; return a + (b - a) * this.progress(s); }
  place(s: number): Place { let at = 0; const l = this.ev.route, all = l.reduce((a, q) => a + q[1], 0); let u = this.ev.far ? s : ((s % all) + all) % all; for (const [p, m] of l) { at += m; if (u < at) return p; } u = 0; return l[l.length - 1]![0]; }
  private add(k: Kind, lane: number, s: number, o: Partial<Thing> = {}) { const q: Thing = { id: this.id++, k, lane, s, len: things[k][1], c: Math.floor(this.r() * 7), ...o }; this.things.push(q); return q; }
  private line(lane: number, a: number, b: number, y = 0.55, k: 0 | 1 = 0) { for (let s = a; s <= b; s += 1.7) this.marbles.push({ s, x: lx(lane), y, k, c: Math.floor(this.r() * 6) }); }
  /** Marbles in the shape of a jump. */
  private arc(lane: number, s: number, v: number) { for (let i = -2; i <= 2; i++) { const t = i * 0.155; this.marbles.push({ s: s + t * v, x: lx(lane), y: 0.62 + JUMP * JUMP / (2 * G) - 0.5 * G * t * t, k: 0, c: Math.floor(this.r() * 6) }); } }
  make(to: number) {
    const E = this.ev, end = E.far ? E.far - 24 : Infinity, has = (f: Form) => E.tools.filter((k) => things[k][0] === f && k !== 'cow' && k !== 'goat' && k !== 'ring' && k !== 'drum');
    while (this.made < to && this.made < end) {
      const s0 = this.made, v = this.pace(s0), hard = E.hard[0] + (E.hard[1] - E.hard[0]) * this.progress(s0), room = v * (1.95 - hard * 0.95), s = s0 + room, was = this.lane, low = has('low'), high = has('high'), full = has('full'), r = this.r;
      const here = this.place(s), fits = (k: Kind) => (here === 'roofs' ? !['rick', 'pots', 'ring', 'cow', 'tong'].includes(k) : here === 'ghat' ? !['rick', 'pots', 'ring', 'cow', 'tank'].includes(k) : k !== 'tank' && k !== 'net'), L = low.filter(fits), H = high.filter(fits), F = full.filter(fits), any = [...L, ...H, ...F]; if (!F.length) F.push(here === 'roofs' ? 'tank' : 'sacks');
      const forms: [string, number][] = [['one', 1.3 - hard], ['two', any.length ? 1 : 0], ['wall', L.length || H.length ? 0.25 + hard * 0.9 : 0], ['gap', E.tools.includes('gap') ? (here === 'roofs' || here === 'ghat' ? 1.3 : 0.35) : 0], ['deck', E.tools.includes('deck') && s + 26 < end && here !== 'roofs' ? 0.75 : 0], ['ring', E.tools.includes('ring') && fits('ring') ? 0.9 : 0], ['cow', E.tools.includes('cow') && fits('cow') ? 0.6 : 0], ['goat', E.tools.includes('goat') ? 0.5 : 0], ['drum', E.tools.includes('drum') && here === 'ghat' ? 1 : 0]];
      for (const f of forms) if (this.last.includes(f[0])) f[1] *= f[0] === this.last[0] ? 0.25 : 0.6; let u = r() * forms.reduce((a, f) => a + f[1], 0), form = 'one'; for (const [k, w] of forms) { u -= w; if (u <= 0) { form = k; break; } } this.last = [form, ...this.last].slice(0, 2);
      const lanes = [0, 1, 2], next = r() < 0.35 ? was : clamp(was + (r() < 0.5 ? -1 : 1), 0, 2), rest = lanes.filter((l) => l !== next); let act: Row['act'] = 'run', len = 0, at = s, y = 0.55, from = s0 + (this.rows.length ? 2 : -8);
      if (form === 'one') { const k = this.pick(any.length ? any : F), l = r() < 0.6 ? was : this.pick(lanes); this.add(k, l, s); len = things[k][1]; this.lane = l === next ? (l === 1 ? this.pick([0, 2]) : 1) : next; if (things[k][0] !== 'full' && r() < 0.6) { this.lane = l; act = things[k][0] === 'low' ? 'jump' : 'slide'; } }
      else if (form === 'two') { for (const l of rest) { const k = this.pick(any); this.add(k, l, s); len = Math.max(len, things[k][1]); } this.lane = next; }
      else if (form === 'wall') { const soft = r() < 0.5 && H.length ? this.pick(H) : L.length ? this.pick(L) : this.pick(H); this.add(soft, next, s); len = things[soft][1]; for (const l of rest) { const k = this.pick(r() < 0.7 ? F : any); this.add(k, l, s); len = Math.max(len, things[k][1]); } this.lane = next; act = things[soft][0] === 'low' ? 'jump' : 'slide'; }
      else if (form === 'gap') { len = 2 + r() * (0.7 + v * 0.07); this.add('gap', 1, s, { len }); this.lane = next; act = 'jump'; }
      else if (form === 'deck') { const n = 2 + Math.floor(r() * 3); len = RAMP + n * BOARD; at = s + len / 2; this.add('deck', next, at, { len }); for (const l of rest) for (let q = s + 2.2 + r() * 2; q < s + len - 1; q += 5.5 + r() * 3) this.add(this.pick(F), l, q); this.lane = next; for (let q = s + RAMP + 0.6; q < s + len - 0.4; q += 1.6) this.marbles.push({ s: q, x: lx(next), y: DECK + 0.55, k: 0, c: 1 }); y = 0.55; }
      else if (form === 'ring') { const l = r() < 0.7 ? was : this.pick(lanes); this.add('ring', l, s, { way: 0.42 + r() * 0.2 }); len = 2.6; if (hard > 0.35) { const o = this.pick(lanes.filter((q) => q !== l)); this.add(this.pick(any.length ? any : F), o, s + 0.4); this.lane = lanes.find((q) => q !== l && q !== o)!; } else this.lane = l === 1 ? this.pick([0, 2]) : 1; }
      else if (form === 'cow') { const l = r() < 0.55 ? was : this.pick(lanes); this.add('cow', l, s, { cross: (r() < 0.5 ? -1 : 1) * (0.07 + r() * 0.05) }); len = 2.1; this.lane = l === 1 ? this.pick([0, 2]) : 1; }
      else if (form === 'goat') { const d = r() < 0.5 ? -1 : 1; for (let i = 0; i < 2 + (hard > 0.5 ? 1 : 0); i++) this.add('goat', i, s + (i % 2) * 0.5, { cross: d * 0.05 }); len = 1.6; this.lane = next; act = next < 2 || hard > 0.5 ? 'jump' : 'run'; }
      else { this.lane = next; for (const l of lanes) if (l !== next || hard > 0.5) this.add('drum', l, s + (l % 2) * 0.3, { way: 0.5 + r() * 0.2 }); len = 0.9; act = hard > 0.5 ? 'jump' : 'run'; }
      if (form !== 'deck') at = s; const e = form === 'deck' ? s + len : s + len / 2; this.rows.push({ s: form === 'deck' ? s : s - len / 2, end: e, lane: this.lane, act, at });
      // the marbles show the way
      const strict = this.rows.length < 4 || r() < 0.72; if (act === 'jump') { if (strict) { this.line(this.lane, Math.max(from, s - v * 0.95), s - v * 0.42); this.arc(this.lane, s, v); } } else if (strict) this.line(this.lane, Math.max(from, s - v * 0.75), form === 'deck' ? s - 0.5 : e + 1, act === 'slide' ? 0.38 : y); if (hard > 0.3 && r() < 0.09) this.marbles.push({ s: s0 + room * 0.35, x: lx(this.pick(lanes)), y: 1.9, k: 1, c: 0 });
      // something to help, and the things that were lost
      if (s0 > this.toGood && E.goods?.length) { const g = E.goods[this.goodNo++ % E.goods.length]!; this.marbles.push({ s: s0 + room * 0.4, x: lx(clamp(this.lane + (r() < 0.4 ? this.pick([-1, 1]) : 0), 0, 2)), y: 0.95, k: 0, g, c: 0 }); this.toGood = s0 + 175 + r() * 70; }
      if (E.finds && E.far && this.finds < E.finds + 1 && s0 > ((this.finds + 0.7) / (E.finds + 1.6)) * E.far) { this.finds++; const l = clamp(this.lane + this.pick([-1, 1]), 0, 2); this.marbles.push({ s: s0 + room * 0.45, x: lx(l), y: r() < 0.4 ? 1.75 : 0.9, k: 2, c: this.finds }); }
      this.made = e + (act === 'jump' ? v * 0.22 : 0);
    }
    this.marbles.sort((a, b) => a.s - b.s);
  }
  /** Marbles in the air, for a flight that starts at `s`. */
  sky(s: number, v: number, l = 1) { const end = s + v * (FLYS - 1), top = this.marbles; for (let q = s + v * 0.95; q < end; ) { const n = 5 + Math.floor(this.r() * 4); for (let i = 0; i < n && q < end; i++, q += 1.6) top.push({ s: q, x: lx(l), y: FLY + 0.3, k: 0, c: Math.floor(this.r() * 6) }); l = l === 1 ? this.pick([0, 2]) : 1; q += v * 0.3; } top.sort((a, b) => a.s - b.s); }
  /** Forgets what is far behind. */
  drop(s: number) { this.things = this.things.filter((o) => o.s + o.len > s); this.marbles = this.marbles.filter((o) => o.s > s); this.rows = this.rows.filter((o) => o.end > s); }
}

/** A friend in a race. It knows the way, but trips now and then. */
export type Pal = { who: string; s: number; x: number; lane: number; y: number; vy: number; slide: number; v: number; trip: number; skill: number; done: number; seen: number };
/** One run through the lanes. */
export class Run {
  course: Course; time = 0; s = 0; was = 0; v = 0; lane = 1; from = 1; x = 0; y = 0; vy = 0; slide = 0; safe = 0; hearts: number; stun = 0; pit: Thing | null = null; fly = 0; air = false; on: Thing | null = null; near = 1; over = false; won = false; endT = 0; tired = 0;
  power: Partial<Record<Good, number>> = {}; got = 0; hits = 0; bumps = 0; slid = 0; jumps = 0; decks = 0; finds = 0; best = 0; events: Ev[] = []; pals: Pal[]; target = 0; private r: () => number; private queue: 'up' | 'down' | '' = ''; private queueT = 0; private mile = 1; private passed = new Set<number>(); private lead = 0;
  constructor(public ev: Rules, public seed: number) {
    this.course = new Course(ev, seed); this.hearts = ev.hearts ?? 3; this.r = rng(seed * 31 + 5); this.course.make(140); this.v = ev.pace[0] * 0.55; this.target = ev.mode === 'hunt' ? 46 : 0;
    this.pals = (ev.rivals ?? []).map((who, i) => ({ who, s: 1.2 - i * 1.4, x: lx(i ? 2 : 0), lane: i ? 2 : 0, y: 0, vy: 0, slide: 0, v: 6, trip: 0, skill: 0.82 + 0.08 * i, done: 0, seen: -1 }));
  }
  private say(t: Ev['t'], o: Partial<Ev> = {}) { this.events.push({ t, s: this.s, x: this.x, y: this.y, ...o }); }
  has(g: Good) { return (this.power[g] ?? 0) > 0; }
  /** Where a thing is now: along the lane and across it. */
  at(o: Thing): readonly [s: number, x: number] { const to = o.s - this.s; return [o.way && to > 0 ? o.s + to * o.way : o.s, lx(o.lane) + (o.cross ? o.cross * to : 0)]; }
  /** How high the ground is here: the bench and its planks, or nothing above a gap. */
  floor(s: number, x: number): number {
    for (const o of this.course.things) { const f = things[o.k][0]; if (f === 'deck') { const a = o.s - o.len / 2; if (s > a && s < a + o.len && Math.abs(x - lx(o.lane)) < 0.95) return Math.min(1, (s - a) / RAMP) * DECK; } else if (f === 'gap' && !o.off && s > o.s - o.len / 2 + 0.12 && s < o.s + o.len / 2 - 0.12) return -9; }
    return 0;
  }
  private hurt(k: string): boolean {
    if (this.safe > 0 || this.over) return false; if (this.has('chhata')) { this.power.chhata = 0; this.safe = 1.5; this.say('save', { k }); return false; }
    this.hearts--; this.hits++; this.near = 1; this.safe = 1.9; this.v = Math.min(this.v, 4.5); this.stun = 0.55; this.slide = 0; this.say('hit', { k, n: this.hearts }); if (this.hearts <= 0) this.finish(false); return true;
  }
  private finish(won: boolean) { if (this.over) return; this.over = true; this.won = won; this.endT = this.time; this.say(won ? 'win' : 'lose'); }
  step(dt: number, h: Hands | null) {
    this.events.length = 0; const c = this.course; if (this.over) { this.v = Math.max(0, this.v - dt * (this.won ? 7 : 12)); this.s += this.v * dt; this.y = Math.max(this.pit ? -4 : 0, this.y - dt * 4); this.palsStep(dt); return; }
    this.time += dt; this.was = this.s; c.make(this.s + 150); if (this.s > 40) c.drop(this.s - 26); if (!h) h = this.brain();
    for (const g of goods) if (this.power[g]) { this.power[g] = Math.max(0, this.power[g]! - dt); if (!this.power[g] && g !== 'patang') this.say('end', { k: g }); }
    this.safe = Math.max(0, this.safe - dt); this.stun = Math.max(0, this.stun - dt); this.near = Math.max(0, this.near - dt * (this.time < 5 ? 0.24 : 0.19)); this.tired = Math.max(0, this.tired - dt);
    // in a gap: down, then up again on the other side
    if (this.pit) { this.vy -= G * dt; this.y += this.vy * dt; this.s = Math.min(this.pit.s + this.pit.len / 2 - 0.45, this.s + this.v * dt * 0.5); if (this.y < -2.6) { this.s = this.pit.s + this.pit.len / 2 + 0.9; this.pit = null; this.y = 1.2; this.vy = 2; this.air = true; this.v = 5; this.safe = 1.9; } return; }
    const top = c.pace(this.s); this.v += clamp(top - this.v, -dt * 6, dt * 7.5); this.s += this.v * dt;
    // side steps
    const turn = (h.right ? 1 : 0) - (h.left ? 1 : 0); if (turn) { const to = clamp(this.lane + turn, 0, 2); if (to !== this.lane) { this.from = this.lane; this.lane = to; this.say('swap', { n: turn }); } }
    const want = lx(this.lane); this.x += clamp(want - this.x, -SWAP * dt, SWAP * dt); if (Math.abs(want - this.x) < 0.02) this.from = this.lane;
    // up and down
    if (h.up) { this.queue = 'up'; this.queueT = 0.16; } if (h.down) { this.queue = 'down'; this.queueT = 0.2; } this.queueT -= dt; if (this.queueT <= 0) this.queue = '';
    if (this.fly > 0) {
      this.fly = Math.max(0, this.fly - dt); this.queue = ''; this.y += (FLY - this.y) * Math.min(1, dt * 4.5); this.vy = 0; this.air = true; this.on = null; if (!this.fly) { this.power.patang = 0; this.safe = Math.max(this.safe, 1.6); this.say('end', { k: 'patang' }); for (const o of c.things) if (o.s > this.s - 4 && o.s < this.s + this.v * 1.5) o.off = true; }
    } else {
      const f = this.floor(this.s, this.x); if (this.queue === 'up' && !this.air) { this.vy = this.has('chappal') ? HIGH : JUMP; this.air = true; this.slide = 0; this.queue = ''; this.jumps++; this.say('jump'); } if (this.queue === 'down') { if (this.air) this.vy = Math.min(this.vy, -13); this.queue = ''; this.slide = SLIDE; this.say('slide'); }
      if (this.air) { this.vy -= G * (this.has('chhata') && this.vy < 0 ? 0.45 : 1) * dt; this.y += this.vy * dt; if (this.vy <= 0 && this.y <= f) { this.y = f; this.vy = 0; this.air = false; this.say('land'); } }
      if (!this.air) { if (f <= -9) { if (this.safe > 0 && this.v < 6) { this.y = 0; } else if (this.has('chhata')) { this.power.chhata = 0; this.vy = JUMP; this.air = true; this.safe = 1.2; this.say('save', { k: 'gap' }); } else { this.pit = c.things.find((o) => o.k === 'gap' && Math.abs(o.s - this.s) < o.len) ?? null; this.vy = 0; this.safe = 0; this.say('fall'); this.hearts--; this.hits++; this.near = 1; if (this.hearts <= 0) this.finish(false); return; } } else if (f < this.y - 0.3) { this.air = true; this.vy = 0; } else if (f > this.y + 0.42) this.bump(); else this.y = f; }
      this.slide = Math.max(0, this.slide - dt);
    }
    const deck = this.y > 0.5 && !this.air ? c.things.find((o) => o.k === 'deck' && Math.abs(o.s - this.s) < o.len / 2 && o.lane === this.lane) ?? null : null; if (deck && deck !== this.on) { this.decks++; this.say('deck'); } if (!this.air || deck) this.on = deck;
    this.touch(); this.take(dt); this.modes(dt);
  }
  private bump() { this.bumps++; const back = this.from; this.from = this.lane; this.lane = back; this.say('bump'); if (this.near > 0.4 && this.tired > 0) this.hurt('bump'); this.near = Math.max(this.near, 0.95); this.tired = 4; this.v = Math.max(5, this.v * 0.8); }
  private touch() {
    if (this.fly > 0) return; for (const o of this.course.things) {
      if (o.off) continue; const [form, , H] = things[o.k]; if (form === 'gap' || form === 'deck') continue; const [s, x] = this.at(o), half = o.len / 2 + FOOT; if (s - half > this.s + 3) continue;
      if (this.s > s + half) { if (this.s < s + half + 3 && !this.passed.has(o.id)) { this.passed.add(o.id); if (form === 'high' && Math.abs(this.x - x) < 1) { this.slid++; } if (o.way && form === 'full' && Math.abs(this.x - x) < LANE + 0.4) this.say('near', { k: o.k }); this.say('pass', { k: o.k, n: Math.abs(this.x - x) < 1 ? 1 : 0 }); } continue; }
      if (this.s < s - half || Math.abs(this.x - x) > WIDE) continue; const free = form === 'low' ? this.y > H - 0.16 : form === 'high' ? this.slide > 0 && this.y < 0.6 : this.y > H - 0.2; if (free) continue; if (this.safe > 0) { continue; }
      // from the front, or into its side
      if (this.was <= s - half + 0.12 + (o.way ? this.v * 0.02 * (1 + o.way) : 0)) { o.off = o.k !== 'cow' && o.k !== 'goat'; if (this.hurt(o.k)) return; } else if (this.lane !== this.from) { this.bump(); return; }
    }
    if (this.passed.size > 60) this.passed = new Set([...this.passed].slice(-30));
  }
  private take(dt: number) {
    const mag = this.has('magnet'); for (const m of this.course.marbles) {
      if (m.s > this.s + 9) break; if (m.got || m.s < this.s - 3) continue; const ds = m.s - this.s, dx = m.x - this.x, dy = m.y - (this.y + (this.slide > 0 ? 0.4 : 0.8)); if (mag && !m.g && m.k < 2 && ds < 7.5 && ds > -2 && this.fly <= 0 ? true : mag && !m.g && m.k < 2 && ds < 7.5) { const k = Math.min(1, dt * 9); m.x -= dx * k; m.s -= ds * k * 0.7; m.y -= dy * k; }
      if (Math.abs(ds) < 0.75 && Math.abs(dx) < 0.85 && Math.abs(dy) < 1.05) {
        m.got = true; const at = { s: m.s, x: m.x, y: m.y }; if (m.g) { this.power[m.g] = LAST[m.g]; if (m.g === 'patang') { this.fly = FLYS; this.slide = 0; this.course.sky(this.s, this.course.pace(this.s), this.lane); } this.say('good', { ...at, k: m.g }); } else if (m.k === 2) { this.finds++; this.say('find', { ...at, n: this.finds }); } else { const n = (m.k ? 10 : 1) * (this.has('jar') ? 2 : 1); this.got += n; this.say(m.k ? 'moon' : 'marble', { ...at, n, k: String(m.c) }); }
      }
    }
  }
  private palsStep(dt: number) {
    const far = this.ev.far || 1e9; for (const p of this.pals) {
      p.trip = Math.max(0, p.trip - dt); const row = this.course.rows.find((q) => q.end > p.s), lead = p.s - this.s, top = this.course.pace(Math.min(p.s, far)) * (0.93 + p.skill * 0.07) * (lead > 9 ? 0.93 : lead < -12 ? 1.07 : 1); p.v += clamp((p.trip > 0 ? 3.5 : p.done ? 0 : top) - p.v, -dt * 14, dt * 7); p.s += p.v * dt; if (!p.done && p.s >= far) p.done = this.time;
      if (row) { const to = row.s - p.s; if (to < p.v * 0.85) p.lane = row.lane; if (row.act !== 'run' && row.at !== p.seen && row.at - p.s < p.v * (row.act === 'jump' ? 0.34 : 0.3)) { p.seen = row.at; if (this.r() > p.skill) { p.trip = 1.1; this.say('trip', { k: p.who, s: p.s, x: p.x }); } else if (row.act === 'jump') p.vy = JUMP; else p.slide = SLIDE; } }
      p.x += clamp(lx(p.lane) - p.x, -SWAP * 0.7 * dt, SWAP * 0.7 * dt); const f = Math.max(0, this.floor(p.s, p.x)); if (p.vy || p.y > f + 0.02) { p.vy -= G * dt; p.y += p.vy * dt; if (p.y <= f && p.vy <= 0) { p.y = f; p.vy = 0; } } else p.y = f; p.slide = Math.max(0, p.slide - dt);
    }
  }
  private modes(dt: number) {
    const E = this.ev; this.palsStep(dt); this.best = this.s; if (Math.floor(this.s / 250) >= this.mile) { this.mile = Math.floor(this.s / 250) + 1; this.say('mile', { n: (this.mile - 1) * 250 }); }
    if (E.mode === 'race') { const ahead = this.pals.filter((p) => p.s > this.s).length; if (ahead !== this.lead) { if (this.time > 3) this.say('overtake', { n: ahead + 1, k: ahead < this.lead ? 'up' : 'down' }); this.lead = ahead; } }
    if (E.mode === 'hunt') { this.target += this.course.pace(this.s) * (this.target - this.s > 60 ? 0.82 : 0.905) * dt; if (this.s >= this.target - 1.2) { this.finish(true); return; } if (this.target >= E.far) { this.finish(false); return; } } if (E.mode === 'clock' && this.time >= (E.limit ?? 60) && this.s < E.far) { this.finish(false); return; }
    if (E.far && this.s >= E.far && E.mode !== 'hunt') this.finish(E.mode !== 'race' || this.place() <= 1);
  }
  place() { return 1 + this.pals.filter((p) => (p.done && p.done <= (this.over ? this.endT : this.time) && this.s < this.ev.far ? true : p.s > this.s)).length; }
  count(w: Wish): number { return w === 'got' ? this.got : w === 'hits' ? this.hits : w === 'time' ? (this.over ? this.endT : this.time) : w === 'place' ? this.place() : this[w]; }
  met([w, n]: readonly [Wish, number]): boolean { const c = this.count(w); return w === 'hits' || w === 'time' || w === 'place' || w === 'bumps' ? c <= n : c >= n; }
  /** Stars as bits: 1 for the end, 2 and 4 for the two wishes. */
  bits(): number { return this.won ? 1 | (this.met(this.ev.wishes[0] ?? ['got', 0]) ? 2 : 0) | (this.met(this.ev.wishes[1] ?? ['got', 0]) ? 4 : 0) : 0; }
  /** Plays by itself, for tests and pictures. */
  brain(): Hands {
    const h = { left: false, right: false, up: false, down: false }, v = this.v, row = this.course.rows.find((q) => q.end + FOOT > this.s); if (!row || this.fly > 0) return h; const to = row.s - FOOT - this.s;
    // a lost bell is worth a step aside, when there is time to come back
    const bell = this.course.marbles.find((m) => m.k === 2 && !m.got && m.s > this.s + 0.3 && m.s < this.s + v * 0.8); if (bell && row.s - bell.s > v * 0.36 && this.near < 0.9) { const l = Math.round(1 - bell.x / LANE); if (l !== this.lane && Math.abs(this.x - lx(this.lane)) < 0.05) { if (l > this.lane) h.right = true; else h.left = true; } if (bell.y > 1.4 && !this.air && bell.s - this.s < v * 0.3) h.up = true; return h; }
    if (to < v * 0.95 && row.lane !== this.lane && Math.abs(this.x - lx(this.lane)) < 0.05 && (to > -0.3 || row.act === 'run')) { if (row.lane > this.lane) h.right = true; else h.left = true; }
    if (row.act === 'jump' && !this.air && to < v * (row.end - row.s > 1.7 ? 0.1 : 0.2) + 0.1 && to > -0.4) h.up = true; if (row.act === 'slide' && this.slide <= 0.1 && !this.air && to < v * 0.2 + 0.1 && this.s < row.end) h.down = true; return h;
  }
}
