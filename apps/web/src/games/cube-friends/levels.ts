export type V3 = [number, number, number];
/** A box with its centre and size. `move` slides it back and forth; `pad` throws characters upward; `tile` falls after a step, and with `back` it returns. `hide` boxes are drawn as something else. */
export type Piece = { p: V3; s: V3; c: number; move?: { d: V3; t: number; o: number }; pad?: number; check?: boolean; tile?: number; back?: boolean; hide?: boolean };
/** A turning arm. `up` makes it faster every second; `from` is when it starts. */
export type Bar = { p: V3; len: number; w: number; o: number; up?: number; from?: number };
export type Hammer = { p: V3; len: number; swing: number; t: number; o: number };
/** Wind along x inside a box: `v` metres a second while it blows, `on` seconds of every `t`. */
export type Fan = { p: V3; s: V3; v: number; t: number; on: number; o: number };
/** Jackfruits that roll down a stair, from z0 (top) to z1, one every `t` seconds in every lane. */
export type Chute = { x: readonly number[]; z0: number; z1: number; y0: number; y1: number; r: number; v: number; t: number };
export type Level = { pieces: Piece[]; bars: Bar[]; hammers: Hammer[]; fans: Fan[]; chutes: Chute[]; ribbons: V3[]; path: number[]; starts: V3[]; floor: number; finish?: number; /** A grey tide that follows from behind. */ tide?: { v: number; wait: number } };
const blank = (floor: number): Level => ({ pieces: [], bars: [], hammers: [], fans: [], chutes: [], ribbons: [], path: [], starts: [], floor });

type Bit = Omit<Piece, 'p' | 's'> & { x?: number; dy?: number; w: number; d: number; gap?: number; h?: number };
/** Lays a course piece by piece, away from the start. */
export class Track {
  l = blank(-9); z = 5; y = 0;
  constructor() { this.add({ w: 12, d: 10, c: 0, check: true }); for (let i = 0; i < 6; i++) this.l.starts.push([-4 + i * 1.6, 0.8, 2]); }
  add(o: Bit): Piece { this.y += o.dy ?? 0; this.z -= (o.gap ?? 0) + o.d / 2; const h = o.h ?? 1, q: Piece = { p: [o.x ?? 0, this.y - h / 2, this.z], s: [o.w, h, o.d], c: o.c }; if (o.move) q.move = o.move; if (o.pad) q.pad = o.pad; if (o.check) q.check = true; if (o.tile !== undefined) q.tile = o.tile; if (o.back) q.back = true; this.l.path.push(this.l.pieces.push(q) - 1); this.z -= o.d / 2; return q; }
  rest(gap = 1.6, dy = 0) { this.add({ w: 7, d: 5, c: 0, gap, dy, check: true }); return this; }
  /** Puts one of the ribbon's pieces above the last box, a little to the side. */
  bow(x = 0, h = 1.1, z = 0) { const q = this.l.pieces.at(-1)!; this.l.ribbons.push([q.p[0] + x, this.y + h, q.p[2] + z]); return this; }
  hops(xs: readonly number[], w = 2.6, gap = 1.7, dy = 0.25) { xs.forEach((x, i) => this.add({ x, w, d: w, c: 1 + (i % 3), gap, dy })); return this; }
  spin(n = 2) { for (let i = 0; i < n; i++) { const q = this.add({ w: 9, d: 11, c: 2, gap: 1.4 }); this.l.bars.push({ p: [q.p[0], this.y + 0.45, q.p[2]], len: 4.3, w: i % 2 ? -1.25 : 1.1, o: i * 2.4 }); } return this; }
  slide(n = 4) { for (let i = 0; i < n; i++) this.add({ w: 3.4, d: 3.2, c: 3, gap: 1.5, move: { d: [3.2, 0, 0], t: 5.4 + i * 0.5, o: i * 1.7 } }); return this; }
  swing(n = 3) { for (let i = 0; i < n; i++) { const q = this.add({ x: i % 2 ? -1.4 : 1.4, w: 2.2, d: 8.5, c: 1, gap: i ? 1.2 : 1.4 }); this.l.hammers.push({ p: [q.p[0], this.y + 6, q.p[2]], len: 5.2, swing: 0.95, t: 3.3 + i * 0.3, o: i * 1.1 }); } return this; }
  stairs(n = 9) { for (let i = 0; i < n; i++) this.add({ x: i % 2 ? 1.1 : -1.1, w: 3.2, d: 2.2, c: 1 + (i % 3), gap: 0.7, dy: 0.95 }); return this; }
  lifts(n = 3) { for (let i = 0; i < n; i++) this.add({ w: 3.4, d: 3.4, c: 3, gap: 1.5, dy: i ? 0.9 : 0.5, move: { d: [0, 1.1, 0], t: 5 + i, o: i * 2.1 } }); return this; }
  pads(n = 2) { for (let i = 0; i < n; i++) { this.add({ w: 4, d: 3, c: 4, gap: 1, pad: 14 }); if (i < n - 1) this.add({ w: 6, d: 5, c: 2, gap: 2.6, dy: 3 }); } return this; }
  small(xs = [0, 2.2, 0.4, -2, -0.3, 1.5]) { xs.forEach((x, i) => this.add({ x, w: 2, d: 2, c: 1 + (i % 3), gap: 1.9 })); return this; }
  bridge() { const q = this.add({ w: 5, d: 30, c: 2, gap: 1.4 }); for (let i = 0; i < 3; i++) this.l.bars.push({ p: [q.p[0], this.y + 0.45, q.p[2] + 9 - i * 9], len: 2.7, w: i % 2 ? -1.6 : 1.6, o: i }); return this; }
  zigzag(n = 4) { for (let i = 0; i < n; i++) this.add({ w: 3, d: 3, c: 3, gap: 1.6, dy: 0.5, move: { d: [i % 2 ? -3 : 3, 0, 0], t: 4.8, o: i * 1.2 } }); return this; }
  plank() { const q = this.add({ w: 4, d: 14, c: 1, gap: 1.4 }); for (const i of [0, 1]) this.l.hammers.push({ p: [q.p[0], this.y + 6, q.p[2] + 3.5 - i * 7], len: 5.2, swing: 1, t: 3, o: i * 1.6 }); return this; }
  /** Biscuit tiles that break after a step and come back. */
  crumbs(n = 7) { for (let i = 0; i < n; i++) this.add({ x: Math.sin(i * 1.1) * 1.2, w: 3, d: 3, h: 0.5, c: 1 + (i % 3), gap: i ? 0.35 : 1.3, tile: 0, back: true }); return this; }
  /** A narrow walk past wind machines. */
  gale(n = 3) { const q = this.add({ w: 4.4, d: 5 * n + 1, c: 2, gap: 1.4 }); for (let i = 0; i < n; i++) this.l.fans.push({ p: [q.p[0], this.y + 1.4, q.p[2] + ((n - 1) / 2 - i) * 5], s: [9, 3.6, 3.4], v: i % 2 ? -3.7 : 3.7, t: 3, on: 1.7, o: i * 1.1 }); return this; }
  /** A long stair with jackfruits coming down. */
  hill(n = 18, every = 2.3) { const y0 = this.y; this.z -= 1.2; const z1 = this.z; for (let i = 0; i < n; i++) this.add({ w: 9, d: 1.5, c: 1 + (Math.floor(i / 2) % 2), dy: i ? 0.26 : 0 }); this.l.chutes.push({ x: [-2.7, 0, 2.7], z0: this.z, z1, y0: this.y, y1: y0, r: 0.72, v: 5.4, t: every }); return this; }
  end(): Level { this.add({ w: 12, d: 10, c: 0, gap: 1.4, check: true }); this.l.finish = this.z + 5; return this.l; }
}
/** Every course by name. `sky` is the long one from the cup. */
export const courses = {
  sky: () => new Track().hops([-1.6, 1.4, -1.2, 2, 0]).rest().spin().rest().slide().rest().swing().rest().stairs().rest(1.4, 0.6).lifts().rest(1.5, 0.6).pads().rest(2.6, 3).small().rest().bridge().rest().zigzag().plank().end(),
  kite: () => new Track().hops([-1.4, 1.2, -0.8, 1.4]).bow(0, 1.2).rest().slide(2).rest().stairs(5).rest(1.4, 0.6).spin(1).rest().hops([1.2, -1, 0.6]).end(),
  mela: () => new Track().hops([1.2, -1.2, 0.8]).rest().swing(3).bow(0, 1.1, -3).rest().slide(3).rest().pads(1).rest(2.6, 3).spin(2).rest().plank().end(),
  fruit: () => new Track().hops([-1, 1]).rest().hill(18, 2.5).rest(1.2, 0.3).lifts(3).rest(1.5, 0.6).hill(24, 2.1).bow(0, 1.1).rest(1.2, 0.3).small([0, 1.8, -0.4]).end(),
  wind: () => new Track().slide(2).rest().gale(3).rest().small([0, 1.8, 0.2, -1.8]).bow(0, 1.1).rest().crumbs(7).rest(1.4).gale(4).rest().lifts(3).rest(1.5, 0.6).zigzag(3).end(),
  tide: () => { const l = new Track().hops([-1.4, 1.2, -1]).bow().rest().crumbs(6).bow(0, 1).rest(1.4).swing(2).bow(0, 1.1, -3).rest().stairs(6).rest(1.4, 0.6).slide(3).bow().rest().gale(3).bow(0, 1.1, -5).rest().hops([1.2, -1.2, 1, 0]).end(); l.tide = { v: 1.95, wait: 5 }; return l; },
  duel: () => new Track().small([0, 1.8, -0.2, -1.8]).rest().crumbs(6).rest(1.4).pads(1).rest(2.6, 3).plank().rest().gale(3).rest().zigzag(4).rest(1.6, 0.5).bridge().end(),
  last: () => new Track().hops([-1.4, 1.4, -1, 1]).bow().rest().crumbs(7).bow(0, 1).rest(1.4).spin(2).bow(0, 1.1, -3).rest().hill(18, 2.4).bow(-1.35).rest(1.2, 0.3).swing(3).bow(0, 1.1, -3).rest().pads(1).rest(2.6, 3).gale(3).bow(0, 1.1, -5).rest().zigzag(3).bow().rest(1.6, 0.5).stairs(5).end(),
} satisfies Record<string, () => Level>;
export type CourseId = keyof typeof courses;
export const skySteps = (): Level => courses.sky();

export const ARENA = 13;
const ring = (n: number, r: number, turn: number): V3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn; return [Math.cos(a) * r, 0.8, Math.sin(a) * r]; });
export function coinRush(): Level {
  const l = blank(-8); l.pieces.push({ p: [0, -0.5, 0], s: [ARENA * 2, 1, ARENA * 2], c: 0 }); l.bars.push({ p: [6.5, 0.45, -6.5], len: 3.4, w: 1.4, o: 0 }, { p: [-6.5, 0.45, 6.5], len: 3.4, w: -1.4, o: 1 });
  const b = (x: number, z: number, w: number, d: number, h: number, c: number, pad?: number) => l.pieces.push({ p: [x, h / 2, z], s: [w, h, d], c, ...(pad ? { pad } : {}) }); b(0, 0, 6, 6, 1, 2); b(0, 0, 3, 3, 2, 1); b(-7, -7, 5, 5, 1, 3); b(7, 7, 5, 5, 1, 3); b(-10.5, 1, 2, 2, 0.2, 4, 12); b(10.5, -1, 2, 2, 0.2, 4, 12); b(0, -10, 6, 1.4, 1, 1); b(0, 10, 6, 1.4, 1, 1);
  l.starts = ring(6, 9.5, 0.5); return l;
}
export const GRID = 10, TILE = 2, DROP = 5, FLOORS = 4;
export function tileDrop(): Level {
  const l = blank(-DROP * (FLOORS - 1) - 5); for (let k = 0; k < FLOORS; k++) for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) l.pieces.push({ p: [(i - (GRID - 1) / 2) * TILE, -k * DROP - 0.25, (j - (GRID - 1) / 2) * TILE], s: [TILE - 0.08, 0.5, TILE - 0.08], c: 1 + ((i + j + k) % 3), tile: 0 });
  l.starts = ring(6, 6.4, 0.3); return l;
}
/** The yard where one ribbon is stolen again and again. */
export function yard(): Level {
  const l = blank(-8); l.pieces.push({ p: [0, -0.5, 0], s: [ARENA * 2, 1, ARENA * 2], c: 0 }); const b = (x: number, z: number, w: number, d: number, h: number, c: number, pad?: number) => l.pieces.push({ p: [x, h / 2, z], s: [w, h, d], c, ...(pad ? { pad } : {}) });
  b(0, 0, 4.4, 4.4, 1, 2); b(-6, 5, 7, 1.6, 1, 1); b(6, -5, 7, 1.6, 1, 1); b(5.5, 6, 1.6, 6, 1, 3); b(-5.5, -6, 1.6, 6, 1, 3); b(-10, -1, 2, 2, 0.2, 4, 12); b(10, 1, 2, 2, 0.2, 4, 12); l.starts = ring(6, 9, 0.9); return l;
}
/** How wide the drum is, and the strips that stand in for its round skin. */
export const DRUM = 7;
export function drum(): Level {
  const l = blank(-7), n = 14, d = (DRUM * 2) / n; for (let i = 0; i < n; i++) { const z = -DRUM + (i + 0.5) * d, w = Math.sqrt(DRUM * DRUM - z * z) * 2; l.pieces.push({ p: [0, -0.5, z], s: [w, 1, d + 0.02], c: 0, hide: true }); }
  l.bars.push({ p: [0, 0.45, 0], len: 7.3, w: 1.05, o: 0.4, up: 0.034 }, { p: [0, 0.45, 0], len: 4.6, w: -0.75, o: 2.2, up: 0.03, from: 16 }); l.starts = ring(6, 4.6, 0.2); return l;
}
/** A yard of 12 x 12 white tiles that take the colour of whoever steps on them. */
export const YARD = 12;
export function paintYard(): Level { const l = blank(-7), h = (YARD * TILE) / 2; l.pieces.push({ p: [0, -0.5, 0], s: [h * 2, 1, h * 2], c: 0 }); for (const [x, z] of [[-6, -6], [6, 6], [6, -6], [-6, 6]] as const) l.pieces.push({ p: [x, 0.1, z], s: [2, 0.2, 2], c: 4, pad: 11 }); l.starts = ring(6, 9, 0.5); return l; }

export const who = ['mango', 'biscuit', 'pixel', 'jilapi', 'rocket', 'pepper', 'button', 'cloudy', 'tiger', 'lychee', 'turbo', 'noodle', 'grey', 'patch'] as const;
export type Who = (typeof who)[number];
/** Their own colours, and the paints a visitor may choose instead. */
export const own: Record<Who, string> = { mango: '#ffb52e', biscuit: '#e8b878', pixel: '#34b8c8', jilapi: '#ff9430', rocket: '#ea4a3c', pepper: '#4aa83e', button: '#f584b4', cloudy: '#bcdcff', tiger: '#ff9a2c', lychee: '#e23a56', turbo: '#ffd028', noodle: '#f6dfb4', grey: '#9a9db0', patch: '#ffffff' };
export const paints = ['', '#ef6f5e', '#f3b13c', '#7cc46a', '#38b2a3', '#4c8fe0', '#8b72d9', '#e978ad', '#f2e6cf'] as const;
export const hats = ['', 'h_cap', 'h_mathal', 'h_crown', 'h_party', 'h_prop', 'h_gamcha', 'shades'] as const;
/** Stars needed for a hat. The first six were always free. */
export const hatStars = [0, 0, 0, 0, 0, 0, 6, 14] as const;
