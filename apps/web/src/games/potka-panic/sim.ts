/** The rules of the maze, without drawing. A cell is 1 wide; x grows to the right, y grows downwards on the map. Nobody gets hurt: a bang only lets the spring of a toy go. */
export const W = 15, H = 11, FUSE = 2.3, BURN = 0.42;
export const DX = [0, 1, 0, -1] as const, DY = [-1, 0, 1, 0] as const;
export type Small = 'mouse' | 'frog' | 'rooster' | 'tortoise' | 'goat' | 'robot';
export type Boss = 'cock' | 'tiger' | 'croc' | 'elephant';
export type Kind = Small | Boss;
/** What a crate can hide: one more cracker, a longer bang, faster feet, the football that lets you kick, a mango for courage. */
export type Good = 'more' | 'long' | 'fast' | 'kick' | 'heart';
export type Wish = 'time' | 'hurt' | 'chain' | 'crates' | 'laid';
/** `#` wall, `.` floor, `:` perhaps a crate, `=` surely a crate, `o` a hole (a bang flies over it), `~` a puddle (a cracker does not burn there), `<>^v` a belt, `P` start, `D` the gate, `m f r t g b` toys, `K T C E` big toys. */
export type Rules = { map: readonly string[]; fill?: number; goods: readonly Good[]; wishes: readonly [readonly [Wish, number], readonly [Wish, number]]; /** Endless night: new toys keep coming. */ night?: boolean; /** Friends who play against you. */ rivals?: number };
export const FLOOR = 0, WALL = 1, CRATE = 2, HOLE = 3, WET = 4;
export type Walker = { i: number; x: number; y: number; dir: number; go: boolean; hearts: number; safe: number; max: number; reach: number; feet: number; kick: boolean; out: boolean; tx: number; ty: number; think: number; push: number; steps: number };
export type Toy = { id: number; kind: Kind; x: number; y: number; dir: number; tx: number; ty: number; fx: number; fy: number; k: number; hp: number; max: number; st: 'walk' | 'wait' | 'hop' | 'aim' | 'dash' | 'dizzy' | 'hide' | 'act'; t: number; safe: number; angry: number; turn: number };
export type Cracker = { id: number; x: number; y: number; t: number; by: number; reach: number; vx: number; vy: number; chain: number; egg: boolean };
export type Blast = { x: number; y: number; arms: [number, number, number, number]; t: number; big: number };
export type Warn = { x: number; y: number; t: number; all: number; lit: boolean };
export type Event = { t: 'lay' | 'bang' | 'crate' | 'good' | 'hurt' | 'out' | 'stop' | 'hit' | 'eat' | 'kick' | 'crow' | 'dash' | 'hop' | 'land' | 'stomp' | 'hide' | 'gate' | 'win' | 'lose' | 'come' | 'wall' | 'crush'; x: number; y: number; k?: string; n?: number };
export type Hands = { dx: number; dy: number; lay: boolean };
type Spec = { v: number; hp: number; r: number };
export const specs: Record<Kind, Spec> = { mouse: { v: 1.5, hp: 1, r: 0.55 }, frog: { v: 1.5, hp: 1, r: 0.55 }, rooster: { v: 1.45, hp: 1, r: 0.55 }, tortoise: { v: 1.05, hp: 2, r: 0.6 }, goat: { v: 1.6, hp: 1, r: 0.55 }, robot: { v: 1.75, hp: 1, r: 0.55 }, cock: { v: 1.7, hp: 4, r: 0.95 }, tiger: { v: 1.6, hp: 5, r: 0.95 }, croc: { v: 1.6, hp: 5, r: 1 }, elephant: { v: 1.25, hp: 6, r: 1.1 } };
export const isBoss = (k: Kind): k is Boss => k === 'cock' || k === 'tiger' || k === 'croc' || k === 'elephant';
const LETTER: Record<string, Kind> = { m: 'mouse', f: 'frog', r: 'rooster', t: 'tortoise', g: 'goat', b: 'robot', K: 'cock', T: 'tiger', C: 'croc', E: 'elephant' }, BELT = '^>v<';
export const at = (x: number, y: number) => y * W + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
export function rng(seed: number) { let a = seed | 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Maze {
  cells = new Uint8Array(W * H); belts = new Int8Array(W * H).fill(-1); fire = new Float32Array(W * H); private spark = new Int32Array(W * H); goods = new Map<number, Good>(); private hidden = new Map<number, Good>();
  all: Walker[] = []; toys: Toy[] = []; crackers: Cracker[] = []; blasts: Blast[] = []; warns: Warn[] = []; events: Event[] = [];
  time = 0; over = false; won = false; gate = { x: 7, y: 0, open: false }; stopped = 0; hurts = 0; laid = 0; crates = 0; chain = 0; wave = 0; first = 0; private n = 1; private chains = new Map<number, number>(); private r: () => number; private rest = 0;
  constructor(public ev: Rules, seed = 1) {
    this.r = rng(seed * 7919 + 13); const box: number[] = []; let px = 1, py = 1;
    ev.map.forEach((row, y) => { for (let x = 0; x < W; x++) { const c = row[x] ?? '#', i = at(x, y), b = BELT.indexOf(c); if (c === '#') this.cells[i] = WALL; else if (c === 'o') this.cells[i] = HOLE; else if (c === '~') this.cells[i] = WET; else if (c === '=') box.push(i); else if (c === ':') { if (this.r() < (ev.fill ?? 0.72)) box.push(i); } else if (b >= 0) this.belts[i] = b; else if (c === 'P') { px = x; py = y; } else if (c === 'D') { this.cells[i] = WALL; this.gate = { x, y, open: false }; } else if (LETTER[c]) this.add(LETTER[c]!, x, y); } });
    for (const i of box) { const x = i % W, y = (i / W) | 0; if (Math.abs(x - px) + Math.abs(y - py) > 1) this.cells[i] = CRATE; }
    const list = box.filter((i) => this.cells[i] === CRATE); for (const g of ev.goods) { if (!list.length) break; this.hidden.set(list.splice(Math.floor(this.r() * list.length), 1)[0]!, g); } this.crates = 0;
    const spots = [[px, py], [W - 2, H - 2], [W - 2, 1], [1, H - 2]]; for (let i = 0; i <= (ev.rivals ?? 0); i++) { const [x, y] = spots[i]! as [number, number]; this.all.push({ i, x, y, dir: 2, go: false, hearts: ev.rivals ? 2 : 3, safe: 1, max: 1, reach: ev.rivals ? 2 : 2, feet: 0, kick: false, out: false, tx: x, ty: y, think: 0, push: 0, steps: 0 }); if (ev.rivals) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = at(x + a!, y + b!); if (this.cells[j] === CRATE) this.cells[j] = FLOOR; } }
    this.first = this.boxes; if (ev.night) this.rest = 1.5;
  }
  get me() { return this.all[0]!; }
  get boxes() { let n = 0; for (const c of this.cells) if (c === CRATE) n++; return n; }
  get boss() { return this.toys.find((t) => isBoss(t.kind)); }
  private say(t: Event['t'], x: number, y: number, k?: string, n?: number) { this.events.push({ t, x, y, ...(k !== undefined ? { k } : {}), ...(n !== undefined ? { n } : {}) }); }
  add(kind: Kind, x: number, y: number) { const s = specs[kind]; this.toys.push({ id: this.n++, kind, x, y, dir: Math.floor(this.r() * 4), tx: x, ty: y, fx: x, fy: y, k: 1, hp: s.hp, max: s.hp, st: 'wait', t: 0.6 + this.r() * 0.8, safe: 0, angry: 0, turn: 0 }); }
  bombAt(x: number, y: number) { return this.crackers.find((c) => Math.round(c.x) === x && Math.round(c.y) === y); }
  /** Whether somebody can stand there. */
  free(x: number, y: number, o: { bombs?: boolean; crates?: boolean } = {}) { if (!inside(x, y)) return false; const c = this.cells[at(x, y)]!; if (c === WALL || c === HOLE || (c === CRATE && !o.crates)) return false; return !!o.bombs || !this.bombAt(x, y); }

  /* ---------- walking */
  private speed(q: Walker) { return (3.1 + q.feet * 0.42) * (this.cells[at(Math.round(q.x), Math.round(q.y))] === WET ? 0.66 : 1); }
  private walk(q: Walker, dx: number, dy: number, dt: number) {
    q.go = false; if (!dx && !dy) return; if (dx && dy) { if (Math.abs(dx) >= Math.abs(dy)) dy = 0; else dx = 0; } const sx = Math.sign(dx), sy = Math.sign(dy), step = this.speed(q) * dt; q.dir = sy < 0 ? 0 : sx > 0 ? 1 : sy > 0 ? 2 : 3;
    const cx = Math.round(q.x), cy = Math.round(q.y), can = (x: number, y: number) => (this.gate.open && q.i === 0 && x === this.gate.x && y === this.gate.y) || this.free(x, y);
    const along = sx ? q.x - cx : q.y - cy, off = sx ? q.y - cy : q.x - cx, s = sx || sy, ahead = can(cx + sx, cy + sy);
    // at a corner the feet find the way around it
    if (!ahead && along * s >= -0.001) { const o = Math.sign(off); if (Math.abs(off) > 0.12 && (sx ? can(cx + sx, cy + o) && can(cx, cy + o) : can(cx + o, cy + sy) && can(cx + o, cy))) { const d = Math.min(step, 1 - Math.abs(off)); if (sx) q.y += o * d; else q.x += o * d; q.go = true; } else { const c = this.bombAt(cx + sx, cy + sy); if (c && q.kick && !c.vx && !c.vy && this.free(cx + sx * 2, cy + sy * 2)) { c.vx = sx * 6.5; c.vy = sy * 6.5; this.say('kick', c.x, c.y); } if (sx) q.x = cx; else q.y = cy; } return; }
    q.go = true; q.steps += step; let left = step; if (Math.abs(off) > 0.001) { const d = Math.min(left, Math.abs(off)); if (sx) q.y -= Math.sign(off) * d; else q.x -= Math.sign(off) * d; left -= d * 0.7; } if (left > 0) { if (sx) q.x += s * left; else q.y += s * left; if (!ahead) { if (sx && (q.x - cx) * s > 0) q.x = cx; if (sy && (q.y - cy) * s > 0) q.y = cy; } }
  }
  lay(q: Walker) {
    const x = Math.round(q.x), y = Math.round(q.y); if (q.out || !inside(x, y) || this.cells[at(x, y)] === WET || this.cells[at(x, y)] === WALL || this.bombAt(x, y) || this.crackers.filter((c) => c.by === q.i).length >= q.max) return false;
    this.crackers.push({ id: this.n++, x, y, t: FUSE, by: q.i, reach: q.reach, vx: 0, vy: 0, chain: 0, egg: false }); if (!q.i) this.laid++; this.say('lay', x, y, undefined, q.i); return true;
  }

  /* ---------- bangs */
  private bang(c: Cracker) {
    const x = Math.round(c.x), y = Math.round(c.y), arms: [number, number, number, number] = [0, 0, 0, 0], id = c.chain || c.id; this.crackers = this.crackers.filter((q) => q !== c);
    const hot = (a: number, b: number) => { const i = at(a, b); this.fire[i] = BURN; this.spark[i] = id; }; hot(x, y);
    for (let d = 0; d < 4; d++) for (let k = 1; k <= c.reach; k++) { const a = x + DX[d]! * k, b = y + DY[d]! * k; if (!inside(a, b)) break; const i = at(a, b), w = this.cells[i]!; if (w === WALL) break; arms[d] = k; hot(a, b); if (w === CRATE) { this.break(a, b); break; } const o = this.bombAt(a, b); if (o) { o.t = Math.min(o.t, 0.07); o.chain = id; } }
    this.blasts.push({ x, y, arms, t: BURN, big: c.reach }); this.say('bang', x, y, undefined, c.reach);
  }
  private break(x: number, y: number, crush = false) { const i = at(x, y); this.cells[i] = FLOOR; this.crates++; const g = this.hidden.get(i); if (g) { this.goods.set(i, g); this.hidden.delete(i); } this.say(crush ? 'crush' : 'crate', x, y, g); }
  private zap(t: Toy, id: number) {
    if (t.safe > 0 || t.st === 'hop' || t.st === 'hide') return; t.hp--; if (t.hp > 0) { t.safe = isBoss(t.kind) ? 1.5 : 0.7; this.say('hit', t.x, t.y, t.kind, t.id); if (t.kind === 'tortoise') { t.st = 'hide'; t.t = 2.1; t.angry = 1; this.say('hide', t.x, t.y); } else { t.angry = 1 - t.hp / t.max; if (t.st !== 'dash') { t.st = 'dizzy'; t.t = 0.7; t.x = t.fx = t.tx = Math.round(t.x); t.y = t.fy = t.ty = Math.round(t.y); t.k = 1; } } return; }
    this.toys = this.toys.filter((q) => q !== t); this.stopped++; const n = (this.chains.get(id) ?? 0) + 1; this.chains.set(id, n); this.chain = Math.max(this.chain, n); this.say('stop', t.x, t.y, t.kind, n); if (isBoss(t.kind)) { for (const o of [...this.toys]) { this.say('stop', o.x, o.y, o.kind, 1); this.stopped++; } this.toys = []; this.warns = []; this.crackers = this.crackers.filter((c) => !c.egg); }
  }
  private hurt(q: Walker) { if (q.safe > 0 || q.out || this.over) return; q.hearts--; q.safe = 2.2; if (!q.i) this.hurts++; if (q.hearts <= 0) { q.out = true; this.say('out', q.x, q.y, undefined, q.i); } else this.say('hurt', q.x, q.y, undefined, q.i); }

  /* ---------- the toys */
  private target(t: { x: number; y: number }): Walker { let b = this.me, g = 1e9; for (const q of this.all) if (!q.out) { const d = Math.abs(q.x - t.x) + Math.abs(q.y - t.y); if (d < g) { g = d; b = q; } } return b; }
  /** The first step of the shortest way to a place that `goal` likes, or -1. */
  private path(x: number, y: number, goal: (x: number, y: number) => boolean, ok: (x: number, y: number) => boolean, max = 60): number { const from = new Int8Array(W * H).fill(-1), q = [at(x, y)], seen = new Uint8Array(W * H); seen[q[0]!] = 1; for (let h = 0; h < q.length && h < max; h++) { const i = q[h]!, a = i % W, b = (i / W) | 0; if (h && goal(a, b)) return from[i]!; for (let d = 0; d < 4; d++) { const u = a + DX[d]!, v = b + DY[d]!; if (!inside(u, v)) continue; const j = at(u, v); if (seen[j] || !(ok(u, v) || goal(u, v))) continue; seen[j] = 1; from[j] = h ? from[i]! : d; q.push(j); } } return -1; }
  private head(t: Toy, d: number, n = 1) { t.dir = d; t.fx = Math.round(t.x); t.fy = Math.round(t.y); t.tx = t.fx + DX[d]! * n; t.ty = t.fy + DY[d]! * n; t.k = 0; }
  private wander(t: Toy, crates = false): boolean { const x = Math.round(t.x), y = Math.round(t.y), o = [0, 1, 2, 3].filter((d) => this.free(x + DX[d]!, y + DY[d]!, { crates })); if (!o.length) { t.st = 'wait'; t.t = 0.4; return false; } const back = (t.dir + 2) % 4, on = o.filter((d) => d !== back), d = o.includes(t.dir) && this.r() < 0.68 ? t.dir : on.length ? on[Math.floor(this.r() * on.length)]! : back; this.head(t, d); t.st = 'walk'; return true; }
  /** Direction to the target if it stands in the same row or column with nothing between. */
  private sees(t: Toy, far: number, crates = false): number { const q = this.target(t), x = Math.round(t.x), y = Math.round(t.y), a = Math.round(q.x), b = Math.round(q.y); if (q.out || (x !== a && y !== b) || (x === a && y === b)) return -1; const d = x === a ? (b < y ? 0 : 2) : a > x ? 1 : 3, n = Math.abs(a - x) + Math.abs(b - y); if (n > far) return -1; for (let k = 1; k < n; k++) if (!this.free(x + DX[d]! * k, y + DY[d]! * k, { bombs: true, crates })) return -1; return d; }
  private warn(x: number, y: number, t: number) { if (!inside(x, y) || this.cells[at(x, y)] === WALL) return; if (!this.warns.some((w) => w.x === x && w.y === y && !w.lit)) this.warns.push({ x, y, t, all: t, lit: false }); }
  private choose(t: Toy) {
    const x = Math.round(t.x), y = Math.round(t.y), q = this.target(t), tx = Math.round(q.x), ty = Math.round(q.y); t.x = x; t.y = y;
    switch (t.kind) {
      case 'mouse': this.wander(t); break;
      case 'tortoise': if (t.angry && this.r() < 0.6) { const d = this.path(x, y, (a, b) => a === tx && b === ty, (a, b) => this.free(a, b)); if (d >= 0 && this.free(x + DX[d]!, y + DY[d]!)) { this.head(t, d); t.st = 'walk'; break; } } this.wander(t); break;
      case 'frog': { const o = [0, 1, 2, 3].flatMap((d) => [2, 1].filter((n) => this.free(x + DX[d]! * n, y + DY[d]! * n) && (n === 1 || inside(x + DX[d]!, y + DY[d]!)) && (n === 1 || this.cells[at(x + DX[d]!, y + DY[d]!)] !== WALL)).slice(0, 1).map((n) => [d, n] as const)); if (!o.length) { t.st = 'wait'; t.t = 0.5; break; } const near = (d: number, n: number) => Math.abs(x + DX[d]! * n - tx) + Math.abs(y + DY[d]! * n - ty), pick = this.r() < 0.5 ? o.reduce((a, b) => (near(...b) < near(...a) ? b : a)) : o[Math.floor(this.r() * o.length)]!; this.head(t, pick[0], pick[1]); t.st = 'hop'; this.say('hop', x, y, 'frog'); break; }
      case 'rooster': { const d = this.sees(t, 7); if (d >= 0) { t.dir = d; t.st = 'aim'; t.t = 0.55; this.say('crow', x, y, t.kind); } else this.wander(t); break; }
      case 'goat': { const d = this.path(x, y, (a, b) => !!this.bombAt(a, b), (a, b) => this.free(a, b), 40); if (d >= 0) { this.head(t, d); t.st = 'walk'; } else this.wander(t); break; }
      case 'robot': { const hot = (a: number, b: number) => this.danger(a, b) < 9; const d = hot(x, y) ? this.path(x, y, (a, b) => this.free(a, b) && !hot(a, b), (a, b) => this.free(a, b)) : this.r() < 0.72 ? this.path(x, y, (a, b) => a === tx && b === ty, (a, b) => this.free(a, b) && !hot(a, b)) : -1; if (d >= 0 && this.free(x + DX[d]!, y + DY[d]!)) { this.head(t, d); t.st = 'walk'; } else if (hot(x, y) || !this.wander(t)) { t.st = 'wait'; t.t = 0.3; } break; }
      default: this.big(t as Toy & { kind: Boss }, x, y, tx, ty);
    }
  }
  /** What the big toys do. They walk through crates, and always show what comes next. */
  private big(t: Toy & { kind: Boss }, x: number, y: number, tx: number, ty: number) {
    t.turn++; const chase = () => { const d = this.path(x, y, (a, b) => a === tx && b === ty, (a, b) => this.free(a, b, { crates: true, bombs: true }), 160); if (d >= 0) { this.head(t, d); t.st = 'walk'; } else this.wander(t, true); };
    if (t.kind === 'cock') { const d = this.sees(t, 12, true); if (d >= 0 && t.turn % 2 === 0) { t.dir = d; t.st = 'aim'; t.t = 0.8 - t.angry * 0.25; this.say('crow', x, y, t.kind); } else if (t.turn % 5 === 4 && !this.bombAt(x, y)) { this.crackers.push({ id: this.n++, x, y, t: FUSE + 0.4, by: -1, reach: 2, vx: 0, vy: 0, chain: 0, egg: true }); this.say('lay', x, y, 'egg'); chase(); } else chase(); }
    else if (t.kind === 'tiger') { if (t.turn % (t.angry > 0.5 ? 3 : 4) === 0) { t.st = 'act'; t.t = 0.95 - t.angry * 0.2; t.tx = tx; t.ty = ty; this.warn(tx, ty, t.t + 0.45); for (let d = 0; d < 4; d++) for (let k = 1; k <= 2; k++) { if (this.cells[at(tx + DX[d]!, ty + DY[d]!)] === WALL) break; this.warn(tx + DX[d]! * k, ty + DY[d]! * k, t.t + 0.45); } this.say('crow', x, y, t.kind); } else chase(); }
    else if (t.kind === 'croc') { const g = Math.abs(tx - x) + Math.abs(ty - y); if (g <= 3 && t.turn % 2 === 0) { t.st = 'act'; t.t = 0.85 - t.angry * 0.2; const d = Math.abs(tx - x) > Math.abs(ty - y) ? (tx > x ? 1 : 3) : ty > y ? 2 : 0; t.dir = d; for (let k = 1; k <= 3; k++) for (const s of [-1, 0, 1]) this.warn(x + DX[d]! * k + (DX[d] ? 0 : s), y + DY[d]! * k + (DY[d] ? 0 : s), t.t); this.say('crow', x, y, t.kind); } else chase(); }
    else if (t.turn % 5 === 0) { t.st = 'act'; t.t = 1.15 - t.angry * 0.3; const row = this.r() < 0.5; for (let k = 1; k < (row ? W : H) - 1; k++) { if (row) this.warn(k, ty, t.t); else this.warn(tx, k, t.t); if (t.angry > 0.45) { if (row) this.warn(tx, Math.min(k, H - 2), t.t + 0.25); else this.warn(k, ty, t.t + 0.25); } } this.say('crow', x, y, t.kind); }
    else if (t.turn % 5 === 3) { t.st = 'act'; t.t = 0.8; for (let k = 0; k < 5 + Math.round(t.angry * 4); k++) this.warn(tx + Math.round((this.r() - 0.5) * 6), ty + Math.round((this.r() - 0.5) * 6), 1 + k * 0.12); if (this.toys.length < 3 && this.r() < 0.7) this.come(t.angry > 0.5 ? 'robot' : 'mouse'); this.say('crow', x, y, t.kind); }
    else chase();
  }
  private come(kind: Kind) { for (let k = 0; k < 60; k++) { const x = 1 + Math.floor(this.r() * (W - 2)), y = 1 + Math.floor(this.r() * (H - 2)); if (this.free(x, y) && this.all.every((q) => q.out || Math.abs(q.x - x) + Math.abs(q.y - y) > 4)) { this.add(kind, x, y); this.toys.at(-1)!.t = 1.2; this.say('come', x, y, kind); return; } } }
  private roll(t: Toy, dt: number) {
    const s = specs[t.kind], b = isBoss(t.kind); t.safe = Math.max(0, t.safe - dt); const cx = Math.round(t.x), cy = Math.round(t.y);
    if (t.st === 'walk') { const v = s.v * (1 + t.angry * (t.kind === 'tortoise' ? 0.75 : 0.4)) * (this.cells[at(cx, cy)] === WET ? 0.8 : 1); if (t.k === 0 && !this.free(t.tx, t.ty, { crates: b, bombs: b || t.kind === 'goat' })) { t.st = 'wait'; t.t = 0.15; return; } t.k = Math.min(1, t.k + v * dt); t.x = t.fx + (t.tx - t.fx) * t.k; t.y = t.fy + (t.ty - t.fy) * t.k; if (b) this.trample(t); if (t.kind === 'goat') { const c = this.bombAt(Math.round(t.x), Math.round(t.y)); if (c && Math.hypot(c.x - t.x, c.y - t.y) < 0.55 && c.t > 0.15) { this.crackers = this.crackers.filter((q) => q !== c); t.st = 'wait'; t.t = 0.9; t.x = t.fx = t.tx = Math.round(c.x); t.y = t.fy = t.ty = Math.round(c.y); t.k = 1; this.say('eat', c.x, c.y); return; } } if (t.k >= 1) { const w = this.belts[at(t.tx, t.ty)]!; if (w >= 0 && !b && this.free(t.tx + DX[w]!, t.ty + DY[w]!)) this.head(t, w); else this.choose(t); } }
    else if (t.st === 'hop') { t.k = Math.min(1, t.k + dt / 0.52); t.x = t.fx + (t.tx - t.fx) * t.k; t.y = t.fy + (t.ty - t.fy) * t.k; if (t.k >= 1) { t.st = 'wait'; t.t = b ? 1.25 - t.angry * 0.45 : 0.55 + this.r() * 0.5; this.say('land', t.x, t.y, t.kind); if (b) this.trample(t); } }
    else if (t.st === 'dash') { const v = (b ? 7.2 : 5) * dt; let left = v; while (left > 0) { const nx = Math.round(t.x), ny = Math.round(t.y), d = t.dir, off = (t.x - nx) * DX[d]! + (t.y - ny) * DY[d]!; if (off >= -0.001 && !this.free(nx + DX[d]!, ny + DY[d]!, { crates: b, bombs: b })) { t.x = nx; t.y = ny; t.st = 'dizzy'; t.t = b ? 1.9 : 0.9; t.fx = t.tx = nx; t.fy = t.ty = ny; t.k = 1; this.say('wall', nx + DX[d]! * 0.5, ny + DY[d]! * 0.5, t.kind); return; } const m = Math.min(left, 0.2); t.x += DX[d]! * m; t.y += DY[d]! * m; left -= m; if (b) this.trample(t); } }
    else if ((t.t -= dt) <= 0) { if (t.st === 'aim') { t.st = 'dash'; this.say('dash', t.x, t.y, t.kind); } else if (t.st === 'act' && t.kind === 'tiger') { t.st = 'hop'; t.fx = t.x; t.fy = t.y; t.k = 0; const o = this.free(t.tx, t.ty, { crates: true, bombs: true }); if (!o) { t.tx = t.fx; t.ty = t.fy; } this.say('hop', t.x, t.y, 'tiger'); } else if (t.st === 'act') { t.st = 'dizzy'; t.t = t.kind === 'croc' ? 1.1 : 0.9; this.say('stomp', t.x, t.y, t.kind); } else this.choose(t); }
  }
  private trample(t: Toy) { const x = Math.round(t.x), y = Math.round(t.y); if (inside(x, y) && this.cells[at(x, y)] === CRATE) this.break(x, y, true); }

  /* ---------- a player of the computer: friends in a match, and the tests */
  /** Seconds until something bangs at this place. 99 means never. */
  danger(x: number, y: number, add?: { x: number; y: number; reach: number }): number {
    if (!inside(x, y)) return 99; let t = this.fire[at(x, y)]! > 0 ? 0 : 99; for (const w of this.warns) if (w.x === x && w.y === y) t = Math.min(t, w.lit ? 0 : w.t);
    const look = (c: { x: number; y: number; reach: number }, u: number) => { const a = Math.round(c.x), b = Math.round(c.y); if (a !== x && b !== y) return; const n = Math.abs(a - x) + Math.abs(b - y); if (n > c.reach) return; const sx = Math.sign(x - a), sy = Math.sign(y - b); for (let k = 1; k < n; k++) { const w = this.cells[at(a + sx * k, b + sy * k)]; if (w === WALL || w === CRATE) return; } t = Math.min(t, u); };
    // crackers that reach each other bang together
    const times = this.crackers.map((c) => c.t); for (let k = 0; k < 2; k++) this.crackers.forEach((c, i) => this.crackers.forEach((o, j) => { if (i !== j && (Math.round(c.x) === Math.round(o.x) || Math.round(c.y) === Math.round(o.y)) && Math.abs(c.x - o.x) + Math.abs(c.y - o.y) <= o.reach + 0.2) times[i] = Math.min(times[i]!, times[j]! + 0.08); }));
    this.crackers.forEach((c, i) => look(c, times[i]!)); if (add) look(add, FUSE); return t;
  }
  /** Shortest safe way. Returns the first step and how long the way is, or null. */
  private way(q: Walker, goal: (x: number, y: number, n: number) => boolean, add?: { x: number; y: number; reach: number }, max = 90): { d: number; n: number } | null {
    const x = Math.round(q.x), y = Math.round(q.y), v = this.speed(q) * 0.92, from = new Int8Array(W * H).fill(-1), n = new Int16Array(W * H), seen = new Uint8Array(W * H), l = [at(x, y)]; seen[l[0]!] = 1; const toy = (a: number, b: number) => this.toys.some((t) => Math.hypot(t.x - a, t.y - b) < (isBoss(t.kind) ? 1.7 : 1.05) || (t.k < 1 && Math.hypot(t.tx - a, t.ty - b) < 0.8));
    for (let h = 0; h < l.length && h < max; h++) { const i = l[h]!, a = i % W, b = (i / W) | 0; if (goal(a, b, n[i]!)) return { d: from[i]!, n: n[i]! }; for (let d = 0; d < 4; d++) { const u = a + DX[d]!, w = b + DY[d]!; if (!inside(u, w) || seen[at(u, w)]) continue; const gate = this.gate.open && !q.i && u === this.gate.x && w === this.gate.y; if (!gate && (!this.free(u, w) || (add && u === add.x && w === add.y))) continue; const k = n[i]! + 1, when = k / v, boom = this.danger(u, w, add); if (when > boom - 0.34 && when - 1 / v < boom + BURN + 0.12) continue; if (k < 4 && toy(u, w)) continue; const j = at(u, w); seen[j] = 1; n[j] = k; from[j] = h ? from[i]! : d; l.push(j); } } return null;
  }
  brain(q: Walker, skill = 1): Hands {
    const x = Math.round(q.x), y = Math.round(q.y), stay: Hands = { dx: 0, dy: 0, lay: false }, to = (d: number): Hands => (d < 0 ? stay : { dx: DX[d]!, dy: DY[d]!, lay: false }), near = this.toys.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < (isBoss(t.kind) ? 2.4 : 1.5)); const mid = Math.abs(q.x - x) < 0.14 && Math.abs(q.y - y) < 0.14; if (!mid) { const a = q.x - x, b = q.y - y; if (q.go && Math.hypot(a, b) < 0.5 && q.tx >= 0) return to(q.tx); }
    const safe = (a: number, b: number, add?: { x: number; y: number; reach: number }) => this.danger(a, b, add) > 90; let d = -1;
    if (!safe(x, y) || near) { const w = this.way(q, (a, b, n) => n > 0 && safe(a, b) && this.toys.every((t) => Math.hypot(t.x - a, t.y - b) > (isBoss(t.kind) ? 2.6 : 1.7))) ?? this.way(q, (a, b, n) => n > 0 && safe(a, b)); d = w?.d ?? -1; const me = { x, y, reach: q.reach }; if (near && safe(x, y) && this.crackers.every((c) => c.by !== q.i) && this.cells[at(x, y)] !== WET && this.way(q, (a, b) => safe(a, b, me), me)) { const h = this.way(q, (a, b) => safe(a, b, me), me)!; q.tx = h.d; return { ...to(h.d), lay: true }; } q.tx = d; return to(d); }
    // a bang here would do something, and there is a way out
    if (this.crackers.filter((c) => c.by === q.i).length < Math.min(q.max, 2) && this.cells[at(x, y)] !== WET && !this.bombAt(x, y)) {
      let good = 0; for (let e = 0; e < 4; e++) for (let k = 1; k <= q.reach; k++) { const a = x + DX[e]! * k, b = y + DY[e]! * k; if (!inside(a, b)) break; const c = this.cells[at(a, b)]; if (c === WALL) break; if (c === CRATE) { good += 1; break; } if (this.toys.some((t) => Math.round(t.x) === a && Math.round(t.y) === b)) good += 3; if (this.all.some((o) => o !== q && !o.out && Math.round(o.x) === a && Math.round(o.y) === b)) good += 2; }
      const add = { x, y, reach: q.reach }, need = this.toys.length || this.all.length > 1 ? 1 : 99; if (good >= need && this.r() < skill) { const h = this.way(q, (a, b) => safe(a, b, add), add); if (h && h.n / this.speed(q) < FUSE - 0.7) { q.tx = h.d; return { ...to(h.d), lay: true }; } }
    }
    const busy = this.crackers.some((c) => c.by === q.i); const goods = this.goods.size ? this.way(q, (a, b, n) => n > 0 && this.goods.has(at(a, b))) : null; d = goods && goods.n < 12 ? goods.d : -1;
    if (d < 0 && this.gate.open && !q.i) d = this.way(q, (a, b) => a === this.gate.x && b === this.gate.y)?.d ?? -1;
    if (d < 0 && !busy) { const prey = (a: number, b: number) => { for (let e = 0; e < 4; e++) for (let k = 1; k <= q.reach; k++) { const u = a + DX[e]! * k, w = b + DY[e]! * k; if (!inside(u, w)) break; const c = this.cells[at(u, w)]; if (c === WALL || c === CRATE) break; if (this.toys.some((t) => Math.round(t.x) === u && Math.round(t.y) === w) || this.all.some((o) => o !== q && !o.out && Math.round(o.x) === u && Math.round(o.y) === w)) return true; } return false; }, crate = (a: number, b: number) => this.cells[at(a, b)] !== WET && [0, 1, 2, 3].some((e) => inside(a + DX[e]!, b + DY[e]!) && this.cells[at(a + DX[e]!, b + DY[e]!)] === CRATE); const w = this.way(q, (a, b, n) => n > 0 && prey(a, b), undefined, 150) ?? this.way(q, (a, b, n) => n > 0 && crate(a, b), undefined, 150) ?? (this.r() < 0.2 ? this.way(q, (_a, _b, n) => n > 2 && this.r() < 0.3) : null); d = w?.d ?? -1; }
    q.tx = d; return to(d);
  }

  /* ---------- one step of 1/60 s */
  step(dt: number, hands: Hands | null) {
    this.events = []; this.time += this.over ? 0 : dt; for (let i = 0; i < this.fire.length; i++) if (this.fire[i]! > 0) this.fire[i] = Math.max(0, this.fire[i]! - dt); this.blasts = this.blasts.filter((b) => (b.t -= dt) > 0);
    for (const q of this.all) { q.safe = Math.max(0, q.safe - dt); if (q.out) { q.go = false; continue; } let h: Hands = { dx: 0, dy: 0, lay: false }; if (!this.over) h = q.i === 0 && hands ? hands : this.brain(q, q.i ? 0.55 : 1); if (h.lay) this.lay(q); const cx = Math.round(q.x), cy = Math.round(q.y), w = inside(cx, cy) ? this.belts[at(cx, cy)]! : -1; this.walk(q, h.dx, h.dy, dt); if (w >= 0 && this.free(cx + DX[w]!, cy + DY[w]!)) { q.x += DX[w]! * dt * 1.25; q.y += DY[w]! * dt * 1.25; if (DX[w] && !h.dy) q.y += (cy - q.y) * Math.min(1, dt * 6); if (DY[w] && !h.dx) q.x += (cx - q.x) * Math.min(1, dt * 6); }
      const i = inside(Math.round(q.x), Math.round(q.y)) ? at(Math.round(q.x), Math.round(q.y)) : -1, g = this.goods.get(i); if (g) { this.goods.delete(i); if (g === 'more') q.max = Math.min(6, q.max + 1); else if (g === 'long') q.reach = Math.min(6, q.reach + 1); else if (g === 'fast') q.feet = Math.min(4, q.feet + 1); else if (g === 'kick') q.kick = true; else q.hearts = Math.min(4, q.hearts + 1); this.say('good', q.x, q.y, g, q.i); } }
    for (const c of [...this.crackers]) { const x = Math.round(c.x), y = Math.round(c.y); if (c.vx || c.vy) { const sx = Math.sign(c.vx), sy = Math.sign(c.vy), along = (c.x - x) * sx + (c.y - y) * sy, next = !this.free(x + sx, y + sy) || this.toys.some((t) => Math.round(t.x) === x + sx && Math.round(t.y) === y + sy) || this.all.some((q) => !q.out && Math.round(q.x) === x + sx && Math.round(q.y) === y + sy); if (next && along >= 0) { c.x = x; c.y = y; c.vx = c.vy = 0; } else { c.x += c.vx * dt; c.y += c.vy * dt; } } else { const w = this.belts[at(x, y)]!; if (w >= 0) { const ok = this.free(x + DX[w]!, y + DY[w]!), along = (c.x - x) * DX[w]! + (c.y - y) * DY[w]!; if (ok || along < 0) { c.x += DX[w]! * dt * 1.25; c.y += DY[w]! * dt * 1.25; if (DX[w]) c.y += (y - c.y) * Math.min(1, dt * 6); else c.x += (x - c.x) * Math.min(1, dt * 6); } } } if (this.fire[at(x, y)]! > 0 && c.t > 0.07) { c.t = 0.07; c.chain = this.spark[at(x, y)]!; } }
    for (const c of [...this.crackers]) if ((c.t -= dt) <= 0) this.bang(c);
    for (const t of [...this.toys]) this.roll(t, dt);
    for (const w of this.warns) { w.t -= dt; if (!w.lit && w.t <= 0) { w.lit = true; w.t = 0.22; if (this.cells[at(w.x, w.y)] === CRATE) this.break(w.x, w.y, true); this.say('stomp', w.x, w.y, 'cell'); } } this.warns = this.warns.filter((w) => !(w.lit && w.t <= 0));
    for (const t of [...this.toys]) { const r = isBoss(t.kind) ? 1 : 0.5; let id = 0; for (let y = Math.floor(t.y - r + 0.5); y <= Math.ceil(t.y + r - 0.5); y++) for (let x = Math.floor(t.x - r + 0.5); x <= Math.ceil(t.x + r - 0.5); x++) if (inside(x, y) && this.fire[at(x, y)]! > 0.04 && Math.abs(t.x - x) + Math.abs(t.y - y) < (isBoss(t.kind) ? 1.1 : 0.62)) id = this.spark[at(x, y)]! || -1; if (id) this.zap(t, id); }
    for (const q of this.all) { if (q.out) continue; const x = Math.round(q.x), y = Math.round(q.y); if (inside(x, y) && (this.fire[at(x, y)]! > 0.06 || this.warns.some((w) => w.lit && w.x === x && w.y === y))) this.hurt(q); for (const t of this.toys) if (t.st !== 'hide' && t.safe <= 0 && !(t.st === 'hop' && t.k > 0.15 && t.k < 0.85) && Math.hypot(t.x - q.x, t.y - q.y) < specs[t.kind].r) this.hurt(q); }
    this.rules(dt);
  }
  private rules(dt: number) {
    if (this.over) return; const me = this.me; if (this.ev.rivals) { const left = this.all.filter((q) => !q.out); if (me.out) this.end(false); else if (left.length === 1) this.end(true); return; } if (me.out) { this.end(false); return; }
    if (this.ev.night) { if (!this.toys.length && (this.rest -= dt) <= 0) { this.wave++; this.rest = 2.4; const w = this.wave, bag: Small[] = ['mouse', 'mouse', ...(w > 1 ? (['frog'] as const) : []), ...(w > 2 ? (['rooster', 'tortoise'] as const) : []), ...(w > 4 ? (['goat', 'robot'] as const) : []), ...(w > 7 ? (['robot', 'rooster'] as const) : [])]; for (let k = 0; k < Math.min(9, 2 + Math.floor(w * 0.8)); k++) this.come(bag[Math.floor(this.r() * bag.length)]!); if (w % 5 === 0) this.come((['cock', 'tiger', 'croc'] as const)[(w / 5 - 1) % 3]!); if (w > 1) this.refill(); this.say('gate', 7, 5, 'wave', w); } return; }
    if (!this.toys.length && !this.gate.open) { this.gate.open = true; this.say('gate', this.gate.x, this.gate.y); } if (this.gate.open && Math.abs(me.x - this.gate.x) < 0.5 && me.y < 0.45) this.end(true);
  }
  /** New crates for the next wave, never next to somebody. */
  private refill() { const goods: Good[] = ['more', 'long', 'fast', 'heart', 'long', 'more']; let n = Math.max(0, 34 - this.boxes); for (let k = 0; k < 200 && n > 0; k++) { const x = 1 + Math.floor(this.r() * (W - 2)), y = 1 + Math.floor(this.r() * (H - 2)), i = at(x, y); if (this.cells[i] !== FLOOR || this.goods.has(i) || this.bombAt(x, y) || this.all.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 2.5) || this.toys.some((t) => Math.abs(t.x - x) + Math.abs(t.y - y) < 1.5)) continue; this.cells[i] = CRATE; n--; if (this.r() < 0.16) this.hidden.set(i, goods[Math.floor(this.r() * goods.length)]!); this.say('come', x, y, 'crate'); } }
  private end(won: boolean) { this.over = true; this.won = won; this.say(won ? 'win' : 'lose', this.me.x, this.me.y); }
  count(k: Wish): number { return k === 'time' ? this.time : k === 'hurt' ? this.hurts : k === 'chain' ? this.chain : k === 'laid' ? this.laid : this.first ? Math.round((this.crates / this.first) * 100) : 100; }
  met([k, n]: readonly [Wish, number]): boolean { const v = this.count(k); return k === 'chain' || k === 'crates' ? v >= n : v <= n; }
  /** One bit for each of the three goals. */
  bits(): number { return this.won ? 1 | (this.met(this.ev.wishes[0]) ? 2 : 0) | (this.met(this.ev.wishes[1]) ? 4 : 0) : 0; }
}
