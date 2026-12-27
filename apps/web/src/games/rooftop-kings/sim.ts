import type { Two } from '../guides.ts';
import { clamp, rng } from '../shell/kit.ts';
import { basics, type Basic, type FighterSpec, type Move } from './roster.ts';

/** What one player asks for in one step. p, k, s, x and dash are presses, the rest is held. */
export type Pad = { x: number; up: boolean; down: boolean; p: boolean; k: boolean; s: boolean; x2: boolean; roll: boolean; guard: boolean };
export const still: Pad = { x: 0, up: false, down: false, p: false, k: false, s: false, x2: false, roll: false, guard: false };
export type State = 'stand' | 'walk' | 'crouch' | 'jump' | 'move' | 'hit' | 'block' | 'air' | 'down' | 'rise' | 'held' | 'roll' | 'win' | 'ko' | 'land';
export type Ball = { x: number; y: number; v: number; owner: 0 | 1; size: number; c: string; m: Move; life: number };
export type Ev = { t: 'hit' | 'block' | 'whiff' | 'special' | 'super' | 'ball' | 'pop' | 'jump' | 'land' | 'fall' | 'throw' | 'ko' | 'round' | 'clash' | 'gust' | 'mark' | 'bolt'; who: 0 | 1; x: number; y: number; n?: number; s?: Two; c?: string };
/** What makes a roof special: gusts that push, lightning that strikes, a bar that fills faster, or no light. */
export type Rule = { wind?: boolean; bolts?: boolean; charge?: number; dark?: boolean };
/** What the left side did, for the goals of a night. */
export type Tally = { throws: number; specials: number; supers: number; combo: number; airs: number; blocks: number; shocks: number; lost: number; clean: number; left: number; time: number; finish: string; by: string[] };
export const tally = (): Tally => ({ throws: 0, specials: 0, supers: 0, combo: 0, airs: 0, blocks: 0, shocks: 0, lost: 0, clean: 0, left: 0, time: 0, finish: '', by: [] });
export const EDGE = 6.2, HP = 100, ROUND = 60;
const G = 27;

export class Fighter {
  x = 0; y = 0; vx = 0; vy = 0; f: 1 | -1 = 1; hp = HP; red = HP; meter = 0; state: State = 'stand'; t = 0; move: Move | null = null; name: Basic | 's' | 'f' | 'd' | 'x' | '' = ''; hits = 0; done = false; stun = 0; combo = 0; comboDmg = 0; juggle = 0; safe = 0; chain = 0; buf: Partial<Record<'p' | 'k' | 's' | 'x' | 'roll', number>> = {}; crouching = false; guardUp = false; /** The Guard key stops high and low. Holding back must match the blow. */ guardAll = false; airMove = false; grabbed = 0;
  constructor(public spec: FighterSpec, public side: 0 | 1) { this.x = side ? 1.7 : -1.7; this.f = side ? -1 : 1; }
  get free() { return this.state === 'stand' || this.state === 'walk' || this.state === 'crouch'; }
  get tall() { return this.crouching || this.state === 'crouch' ? 1.2 : 1.8; }
  set(s: State) { this.state = s; this.t = 0; if (s !== 'move') { this.move = null; this.name = ''; } }
}
/** One fight between two people. Runs in whole frames, 60 a second. */
export class Bout {
  a: [Fighter, Fighter]; balls: Ball[] = []; events: Ev[] = []; time = ROUND; freeze = 0; flash = 0; flashBy: 0 | 1 = 0; over = 0; winner: 0 | 1 | -1 = -1; intro = 70; private R: () => number; minds: [Mind, Mind]; done = tally(); private touched = false; /** The wind now, from -1 to 1. */ gust = 0; private windT = 0; private windTo = 1; /** Where lightning will strike, and in how many frames. */ bolt: { x: number; t: number } | null = null; private boltT = 200;
  constructor(l: FighterSpec, r: FighterSpec, seed: number, hp: [number, number] = [HP, HP], meter: [number, number] = [0, 0], public rule: Rule = {}) { this.R = rng(seed); this.a = [new Fighter(l, 0), new Fighter(r, 1)]; this.a.forEach((q, i) => { q.hp = q.red = hp[i]!; q.meter = meter[i]!; }); this.minds = [new Mind(this.R), new Mind(this.R)]; }
  other(i: 0 | 1) { return this.a[i ? 0 : 1]; }
  private say(t: Ev['t'], who: 0 | 1, x: number, y: number, o: Partial<Ev> = {}) { this.events.push({ t, who, x, y, ...o }); }
  step(pads: readonly [Pad, Pad]) {
    this.events = []; for (const i of [0, 1] as const) { const b = this.a[i].buf, p = pads[i]; for (const k of ['p', 'k', 's', 'roll'] as const) if (p[k]) b[k] = 8; else if (b[k]) b[k]!--; if (p.x2) b.x = 8; else if (b.x) b.x--; }
    if (this.flash > 0) { this.flash--; return; } if (this.freeze > 0) { this.freeze--; return; } if (this.intro > 0) { this.intro--; if (!this.intro) this.say('round', 0, 0, 0); return; }
    if (!this.over) { this.time = Math.max(0, this.time - 1 / 60); if (this.time <= 0) { const [a, b] = this.a; this.end(a.hp / a.spec.tough === b.hp / b.spec.tough ? 0 : a.hp > b.hp ? 0 : 1); } } else this.over++;
    for (const i of [0, 1] as const) this.act(i, this.over ? still : pads[i]); this.weather(); this.body(); for (const i of [0, 1] as const) this.strike(i); this.fly(); for (const q of this.a) if (q.state !== 'hit' && q.state !== 'air' && q.state !== 'held') { q.red += (q.hp - q.red) * 0.06; }
  }
  private weather() {
    if (this.rule.wind) { const t = ++this.windT % 460; if (t === 250) { this.windTo = this.R() < 0.5 ? -1 : 1; this.say('gust', 0, 0, 1, { n: this.windTo }); } this.gust += ((t > 270 && t < 420 ? this.windTo : 0) - this.gust) * 0.06; if (Math.abs(this.gust) < 0.01) this.gust = 0; if (this.gust) { for (const q of this.a) if (q.state !== 'down' && q.state !== 'held' && !q.crouching && q.state !== 'crouch') q.x += (this.gust * (q.y > 0 ? 2.6 : q.guardUp ? 0.5 : 1.3)) / 60; for (const b of this.balls) b.x += (this.gust * 1.6) / 60; } }
    if (!this.rule.bolts || this.over) return; if (this.bolt) { if (--this.bolt.t > 0) return; const { x } = this.bolt; this.bolt = null; this.boltT = 210 + Math.round(this.R() * 150); this.say('bolt', 0, x, 0); for (const q of this.a) if (Math.abs(q.x - x) < 0.8 && q.y < 2.4 && q.safe <= 0 && q.state !== 'down' && q.state !== 'rise' && q.state !== 'held') { q.hp = Math.max(1, q.hp - 9 / q.spec.tough); q.set('air'); q.y = Math.max(0.01, q.y); q.vy = 6; q.vx = Math.sign(q.x - x || 1) * 2.5; if (!q.side) { this.done.shocks++; this.touched = true; } } } else if (--this.boltT <= 0) { this.bolt = { x: clamp(this.a[this.R() < 0.6 ? 0 : 1].x + (this.R() - 0.5) * 1.2, -EDGE, EDGE), t: 78 }; this.say('mark', 0, this.bolt.x, 0); }
  }
  private begin(i: 0 | 1, m: Move, name: Fighter['name']) { const q = this.a[i]; q.set('move'); q.move = m; q.name = name; q.hits = 0; q.done = false; if (m.cost) { q.meter = Math.max(0, q.meter - m.cost); this.flash = 38; this.flashBy = i; if (!i) this.done.supers++; this.say('super', i, q.x, 1.2, { s: m.name, c: q.spec.c }); } else if (name === 's' || name === 'f' || name === 'd') this.say('special', i, q.x, 1.2, { s: m.name, c: q.spec.c }); q.safe = m.safe ?? 0; if (q.y <= 0) q.vx = 0; }
  private want(i: 0 | 1, p: Pad, cancel = false): boolean {
    const q = this.a[i], o = this.other(i), b = q.buf, fwd = p.x * q.f > 0.3; if (b.x && q.meter >= 100) { b.x = 0; this.begin(i, q.spec.x, 'x'); return true; } if (b.s) { b.s = 0; const n = p.down ? 'd' : fwd ? 'f' : 's', m = q.spec[n]; if (m.ball && this.balls.some((x) => x.owner === i)) return false; this.begin(i, m, n); return true; } if (cancel) return false;
    if (b.roll) { b.roll = 0; q.set('roll'); q.safe = 20; q.vx = (p.x * q.f < -0.3 ? -1 : 1) * q.f * 7.6; return true; }
    if (b.k) { b.k = 0; const near = Math.abs(o.x - q.x) < 1 && o.y <= 0.1 && (o.free || o.state === 'block'); if (fwd && near) this.begin(i, basics.throw, 'throw'); else this.begin(i, p.down ? basics.ck : basics.k, p.down ? 'ck' : 'k'); q.crouching = p.down; return true; }
    if (b.p) { b.p = 0; this.begin(i, p.down ? basics.cp : basics.p1, p.down ? 'cp' : 'p1'); q.crouching = p.down; return true; } return false;
  }
  private act(i: 0 | 1, p: Pad) {
    const q = this.a[i], o = this.other(i); q.t++; if (q.safe > 0) q.safe--; q.guardAll = p.guard; q.guardUp = (p.guard || p.x * q.f < -0.3) && !this.over; if (q.free && Math.abs(o.x - q.x) > 0.05) q.f = o.x > q.x ? 1 : -1;
    if (q.free) {
      q.crouching = false; if (this.over) { if (q.state !== 'stand') q.set('stand'); q.vx = 0; if (this.over > 40 && this.winner === i) q.set('win'); return; } if (this.want(i, p)) return;
      if (p.up) { q.set('jump'); q.vy = q.spec.jump; q.vx = p.x * 4.1; q.airMove = false; this.say('jump', i, q.x, 0); return; } const s: State = p.down ? 'crouch' : Math.abs(p.x) > 0.3 && !p.guard ? 'walk' : 'stand'; if (s !== q.state) q.set(s); q.crouching = s === 'crouch'; q.vx = s === 'walk' ? p.x * q.spec.walk * (p.x * q.f > 0 ? 1 : 0.8) : 0; return;
    }
    const m = q.move;
    if (q.state === 'jump') { if (!q.airMove && (q.buf.p || q.buf.k)) { const n = q.buf.k ? 'jk' : 'jp'; q.buf.p = q.buf.k = 0; q.move = basics[n]; q.name = n; q.airMove = true; q.t = 0; q.hits = 0; } }
    else if (q.state === 'move' && m) {
      const act = q.t > m.start && q.t <= m.start + m.live, end = m.start + m.live + m.rec; if (m.dash && q.t > m.start * 0.6 && q.t <= m.start + m.live && !(q.hits && m.anim === 'rush')) q.vx = q.f * m.dash; else if (q.y <= 0) q.vx *= 0.8; if (m.jump && q.t === m.start) { q.vy = m.jump; q.vx = q.f * 1.6; q.y = 0.01; }
      if (m.ball && act && !q.done) { q.done = true; this.balls.push({ x: q.x + q.f * 0.75, y: m.ball.y, v: m.ball.v * q.f, owner: i, size: m.ball.size, c: q.spec.c, m, life: 150 }); this.say('ball', i, q.x + q.f * 0.8, m.ball.y, { c: q.spec.c }); }
      if (q.t === m.start && !m.ball) this.say('whiff', i, q.x, 1.2);
      // a landed blow opens the next one: jab, cross, rising fist, or any special
      if (q.hits && q.t > m.start && !m.cost) { if ((q.name === 'p1' || q.name === 'p2') && q.buf.p) { q.buf.p = 0; const n = q.name === 'p1' ? 'p2' : 'p3'; this.begin(i, basics[n], n); return; } if (['p1', 'p2', 'cp', 'k', 'ck'].includes(q.name) && this.want(i, p, true)) return; }
      if (q.t >= end && q.y <= 0) { q.set('stand'); q.crouching = false; }
    } else if (q.state === 'hit' || q.state === 'block') { q.vx *= 0.86; if (--q.stun <= 0) { q.set('stand'); this.other(i).combo = 0; this.other(i).comboDmg = 0; } }
    else if (q.state === 'roll') { if (q.t > 20) q.vx *= 0.7; if (q.t > 26) q.set('stand'); }
    else if (q.state === 'held') { if (--q.grabbed <= 0) { q.set('air'); q.vy = 7; q.vx = -q.f * 4; } }
    else if (q.state === 'down') { q.vx *= 0.85; if (q.hp > 0 && q.t > 26) { q.set('rise'); q.safe = 34; o.combo = 0; o.comboDmg = 0; } } else if (q.state === 'rise') { q.vx = 0; if (q.t > 20) q.set('stand'); } else if (q.state === 'land') { q.vx = 0; if (q.t > 3) q.set('stand'); } else if (q.state === 'win') q.vx = 0;
  }
  private body() {
    for (const i of [0, 1] as const) { const q = this.a[i]; q.x += q.vx / 60; if (q.y > 0 || q.vy > 0) { q.vy -= G / 60; q.y += q.vy / 60; if (q.y <= 0) { q.y = 0; q.vy = 0; if (q.state === 'jump') { q.set('land'); q.airMove = false; this.say('land', i, q.x, 0); } else if (q.state === 'air') { q.set('down'); q.juggle = 0; q.vx *= 0.4; this.say('fall', i, q.x, 0); } } } }
    const [a, b] = this.a; if (Math.abs(a.y - b.y) < 1.2 && a.state !== 'down' && b.state !== 'down' && a.state !== 'roll' && b.state !== 'roll' && a.state !== 'held' && b.state !== 'held') { const d = b.x - a.x, gap = 0.62; if (Math.abs(d) < gap) { const s = d === 0 ? (a.f > 0 ? 1 : -1) : Math.sign(d), k = (gap - Math.abs(d)) / 2; a.x -= s * k; b.x += s * k; } }
    for (const q of this.a) q.x = clamp(q.x, -EDGE, EDGE); const far = Math.abs(a.x - b.x) - 7.4; if (far > 0) { const s = Math.sign(b.x - a.x); a.x += (s * far) / 2; b.x -= (s * far) / 2; }
  }
  private strike(i: 0 | 1) {
    const q = this.a[i], o = this.other(i), m = q.move; if (!m || m.ball || q.t <= m.start || q.t > m.start + m.live) return; const total = m.hits ?? 1; if (q.hits >= total || (q.hits && (q.t - m.start) % Math.max(2, Math.floor(m.live / total)) !== 0)) return;
    const reach = m.box[0] * (m.hits && m.cost ? 1 : q.spec.reach), d = (o.x - q.x) * q.f; if (d < -0.35 || d > reach + 0.26 || o.y > q.y + m.box[2] || o.y + o.tall < q.y + m.box[1]) return;
    if (m.grab) { if (!o.free && o.state !== 'block' && !(m.cost && o.state === 'move')) return; if (o.safe || o.y > 0.1) return; q.hits = 1; if (!i) this.done.throws++; o.set('held'); o.grabbed = 16; o.f = -q.f as 1 | -1; o.x = q.x + q.f * 0.7; this.hurt(i, m, 1, true); this.say('throw', i, o.x, 1.3, { c: q.spec.c }); return; }
    if (o.safe > 0 || o.state === 'down' || o.state === 'rise' || o.state === 'held') return; this.land(i, m, total);
  }
  private land(i: 0 | 1, m: Move, total: number, from = this.a[i].x) {
    const q = this.a[i], o = this.other(i), last = q.hits + 1 >= total; q.hits++; const x = o.x - Math.sign(o.x - from || q.f) * 0.25, y = clamp(o.y + (m.box[1] + m.box[2]) / 2, 0.5, 1.7);
    const can = o.guardUp && o.y <= 0 && (o.free || o.state === 'block') && !(m.guard === 'low' && !o.crouching && !o.guardAll) && !(m.guard === 'high' && o.crouching && !o.guardAll);
    if (can) { const c = o.crouching; o.set('block'); o.crouching = c; o.stun = Math.round(m.stun * 0.72); o.vx = Math.sign(o.x - from || q.f) * m.push * 0.9; this.freeze = 4; o.hp = Math.max(1, o.hp - (m.cost ? 1 : m.dmg > 10 ? 0.8 : 0)); this.fill(q, 3); this.fill(o, 3); this.say('block', i, x, y); if (i) this.done.blocks++; return; }
    if (!i) { if (m.ball || (q.hits === 1 && (q.name === 's' || q.name === 'f' || q.name === 'd'))) this.done.specials++; if (q.name === 'jk') this.done.airs++; }
    this.hurt(i, m, total); const away = Math.sign(o.x - from || q.f), airborne = o.y > 0 || o.state === 'air'; o.move = null;
    if (o.hp <= 0) { o.set('air'); o.y = Math.max(0.01, o.y); o.vy = 7; o.vx = away * 4.5; } else if ((m.drop && last) || airborne) { const keep = o.juggle; o.set('air'); o.juggle = keep + 1; if (o.juggle > 6) o.safe = 40; o.y = Math.max(0.01, o.y); o.vy = last ? (m.lift ?? 5) * Math.max(0.55, 1 - keep * 0.13) : 2.6; o.vx = away * (last ? m.push * 0.75 : 1); } else { o.set('hit'); o.stun = m.stun; o.vx = away * m.push * (total > 1 && !last ? 0.35 : 1); }
    this.freeze = m.cost ? 3 : m.dmg > 9 ? 9 : 6; this.say('hit', i, x, y, { n: m.dmg, c: q.spec.c });
  }
  private fill(q: Fighter, n: number) { q.meter = Math.min(100, q.meter + n * (this.rule.charge ?? 1)); }
  private hurt(i: 0 | 1, m: Move, total: number, whole = false) { const q = this.a[i], o = this.other(i); q.combo++; const scale = Math.max(0.4, 1 - (q.combo - 1) * 0.09), n = ((m.dmg / (whole ? 1 : total)) * (m.cost && !whole ? 1 : scale) * q.spec.power) / o.spec.tough; o.hp = Math.max(0, o.hp - n); q.comboDmg += n; if (!m.cost) this.fill(q, n * 1.5); this.fill(o, n * 1.1); if (i) this.touched = true; else this.done.combo = Math.max(this.done.combo, q.combo); if (o.hp <= 0 && !this.over) { if (!i) this.done.finish = m.cost ? 'x' : q.name; this.end(i); this.freeze = 22; this.say('ko', i, o.x, 1.2); } }
  private end(w: 0 | 1) { this.winner = w; this.over = 1; const d = this.done; d.time = ROUND - this.time; d.left = this.a[0].hp; if (w) d.lost = 1; else { d.clean = this.touched ? 0 : 1; d.by = [this.a[0].spec.id]; } }
  private fly() {
    for (const b of this.balls) { b.x += b.v / 60; b.life--; const o = this.a[b.owner ? 0 : 1]; if (Math.abs(b.x) > EDGE + 2) b.life = 0; if (b.life <= 0) continue; for (const c of this.balls) if (c.owner !== b.owner && c.life > 0 && Math.abs(c.x - b.x) < 0.5 && Math.abs(c.y - b.y) < 0.7) { b.life = c.life = 0; this.say('clash', 0, b.x, b.y); } if (b.life > 0 && !o.safe && o.state !== 'down' && o.state !== 'rise' && o.state !== 'held' && Math.abs(o.x - b.x) < 0.3 + b.size && b.y + b.size > o.y && b.y - b.size < o.y + o.tall) { b.life = 0; const q = this.a[b.owner], h = q.hits; q.hits = 0; this.land(b.owner, { ...b.m, box: [0, b.y - 0.2, b.y + 0.2], ...(b.m.ball!.low ? { guard: 'low' as const } : {}) }, 1, b.x - b.v * 0.1); q.hits = h; this.say('pop', b.owner, b.x, b.y, { c: b.c }); } }
    this.balls = this.balls.filter((b) => b.life > 0);
  }
}
/** The computer as a player. `skill` from 0 to 1 sets how fast and how often it answers. */
export class Mind {
  private wait = 0; private plan: Pad = { ...still }; private combo = 0;
  constructor(private R: () => number) {}
  think(b: Bout, i: 0 | 1, skill: number): Pad {
    const q = b.a[i], o = b.other(i), d = Math.abs(o.x - q.x), f = q.f, R = this.R, out: Pad = { ...this.plan, p: false, k: false, s: false, x2: false, roll: false };
    if (b.bolt && b.bolt.t < 30 + skill * 40 && Math.abs(b.bolt.x - q.x) < 1.15 && q.free) { const x = Math.sign(q.x - b.bolt.x || 1) * (Math.abs(q.x) > EDGE - 0.9 ? -Math.sign(q.x) * Math.sign(q.x - b.bolt.x || 1) : 1); return { ...still, x, roll: skill > 0.45 && b.bolt.t < 24 }; }
    if (q.hits && q.state === 'move' && R() < 0.05 + skill * 0.3) { if (q.name === 'p1' || q.name === 'p2') { if (this.combo++ < 2 || R() < 0.4) out.p = true; else { out.s = true; out.x = R() < 0.5 ? f : 0; } } else if (q.meter >= 100 && R() < 0.4 * skill) out.x2 = true; else if (R() < skill * 0.5) { out.s = true; out.down = R() < 0.5; } return out; }
    const danger = (o.state === 'move' && o.move && !o.move.ball && o.t <= o.move.start + o.move.live && d < o.move.box[0] * o.spec.reach + 1) || (o.state === 'jump' && d < 2) || b.balls.some((x) => x.owner !== i && Math.abs(x.x - q.x) < 2.2); if (--this.wait > 0) return out; this.wait = Math.round(4 + (1 - skill) * 16 + R() * 10); const P: Pad = { ...still }; this.plan = P; this.combo = 0;
    if (danger && R() < 0.25 + skill * 0.6) { if (o.move?.guard === 'low') P.down = true; if (o.move?.grab) { P.up = true; return P; } if (R() < 0.12 * skill && d < 1.4 && !b.balls.length) { P.down = true; const r = { ...P, s: true }; return r; } if (b.balls.some((x) => x.owner !== i) && R() < 0.35) { P.up = true; P.x = f; return P; } P.guard = true; P.x = -f; this.wait = 10; return P; }
    if (o.state === 'down' || o.state === 'rise') { P.x = d > 1.6 ? f : d < 1 ? -f : 0; return P; }
    if (d > 3) { const r = R(); if (r < 0.34 && q.spec.s.ball) return { ...P, s: true }; if (r < 0.46) { P.up = true; P.x = f; return P; } if (r < 0.52 && skill > 0.4) return { ...P, roll: true, x: f }; P.x = f; return P; }
    if (d > 1.35) { const r = R(); if (r < 0.12) return { ...P, s: true, x: f }; if (r < 0.2) return { ...P, s: true }; if (r < 0.34) { P.up = true; P.x = f; this.wait = 16; return P; } if (q.meter >= 100 && r < 0.4 + skill * 0.1 && d < 2.4) return { ...P, x2: true }; if (r < 0.42) { P.x = -f; return P; } P.x = f; this.wait = 6; return P; }
    if (q.state === 'jump') return { ...P, k: true }; const r = R(); if (r < 0.4) return { ...P, p: true }; if (r < 0.54) return { ...P, k: true }; if (r < 0.66) return { ...P, k: true, down: true }; if (r < 0.74) return { ...P, k: true, x: f }; if (r < 0.82) return { ...P, s: true, down: R() < 0.4, x: R() < 0.5 ? f : 0 }; if (r < 0.9 && q.meter >= 100) return { ...P, x2: true }; P.x = -f; P.guard = R() < 0.5; return P;
  }
}
/** Three against three: the winner stays on and gets some health back. */
export class Match {
  at: [number, number] = [0, 0]; bout: Bout; done = false; winner: 0 | 1 = 0; rounds = 0; sum = tally();
  constructor(public teams: [readonly FighterSpec[], readonly FighterSpec[]], private seed: number, public rule: Rule = {}) { this.bout = this.make([HP, HP], [0, 0]); }
  private make(hp: [number, number], m: [number, number]) { this.rounds++; return new Bout(this.teams[0][this.at[0]]!, this.teams[1][this.at[1]]!, this.seed + this.rounds * 7, hp, m, this.rule); }
  /** Call when a bout has ended and its last pose was shown. */
  next(): boolean { const b = this.bout, w = b.winner === 1 ? 1 : 0, l = w ? 0 : 1, s = this.sum, d = b.done; for (const k of ['throws', 'specials', 'supers', 'airs', 'blocks', 'shocks', 'lost', 'clean', 'time'] as const) s[k] += d[k]; s.combo = Math.max(s.combo, d.combo); s.left = d.left; s.finish = d.finish; s.by = [...s.by, ...d.by]; this.at[l]++; if (this.at[l] >= this.teams[l].length) { this.done = true; this.winner = w; return false; } const hp: [number, number] = [HP, HP], m: [number, number] = [b.a[0].meter, b.a[1].meter]; hp[w] = Math.min(HP, b.a[w].hp + 22); m[l] = Math.max(40, m[l]); this.bout = this.make(hp, m); return true; }
}
