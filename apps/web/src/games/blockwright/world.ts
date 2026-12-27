import { rng } from '../shell/kit.ts';
import { B, defs, facing, ID, older, opaque, OPEN, shine, solid, walls } from './blocks.ts';

export const SX = 128, SY = 48, SZ = 128, CH = 16, NX = 8, NY = 3, NZ = 8, SEA = 9, /** Where people walk: the first free cell above the grass. */ FLOOR = 12, MID = 64;
export const chunkId = (cx: number, cy: number, cz: number) => cx + cz * NX + cy * NX * NZ;
const at = (x: number, y: number, z: number) => (x & 15) + (z & 15) * 16 + (y & 15) * 256;
export type Hit = { x: number; y: number; z: number; nx: number; ny: number; nz: number; ghost: boolean; dist: number };
export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];
const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, shape = (v: number) => defs[v & ID]!.shape;
/** Things that keep the rain off whatever is below. */
const covers = (v: number) => opaque(v) || ['leaves', 'slope', 'stairs', 'slab'].includes(shape(v));

export class World {
  chunks = Array.from({ length: NX * NY * NZ }, () => new Uint16Array(CH ** 3)); dirty = new Set<number>(); lamps = new Set<number>();
  constructor(public seed = 1) {}
  inside(x: number, y: number, z: number) { return x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ; }
  get(x: number, y: number, z: number): number { if (!this.inside(x, y, z)) return y < 0 ? B.stone : 0; return this.chunks[chunkId(x >> 4, y >> 4, z >> 4)]![at(x, y, z)]!; }
  set(x: number, y: number, z: number, v: number): boolean {
    if (!this.inside(x, y, z)) return false; const c = this.chunks[chunkId(x >> 4, y >> 4, z >> 4)]!, i = at(x, y, z), old = c[i]!; if (old === v) return false; c[i] = v;
    const lamp = shine(old) || shine(v), k = x + z * SX + y * SX * SZ; if (shine(v)) this.lamps.add(k); else this.lamps.delete(k);
    const r = lamp ? 10 : 1; for (let cx = Math.max(0, (x - r) >> 4); cx <= Math.min(NX - 1, (x + r) >> 4); cx++) for (let cz = Math.max(0, (z - r) >> 4); cz <= Math.min(NZ - 1, (z + r) >> 4); cz++) for (let cy = 0; cy < NY; cy++) this.dirty.add(chunkId(cx, cy, cz)); return true;
  }
  allDirty() { this.lamps.clear(); this.chunks.forEach((c, n) => { for (let i = 0; i < c.length; i++) if (c[i] && shine(c[i]!)) { const x = (n % NX) * 16 + (i & 15), z = (Math.floor(n / NX) % NZ) * 16 + ((i >> 4) & 15), y = Math.floor(n / (NX * NZ)) * 16 + (i >> 8); this.lamps.add(x + z * SX + y * SX * SZ); } this.dirty.add(n); }); }
  top(x: number, z: number) { for (let y = SY - 1; y >= 0; y--) if (solid(this.get(x, y, z))) return y; return -1; }
  /** The top of the ground: trees and roofs do not count. */
  land(x: number, z: number) { for (let y = 26; y >= 0; y--) { const i = this.get(x, y, z) & ID; if (i === B.grass || i === B.sand || i === B.dirt || i === B.stone) return y; } return 0; }
  /** Where the small canal runs, from the north shore to the south shore. */
  creek(z: number) { return 43 + Math.sin(z * 0.055 + (this.seed % 5) * 0.9) * 4.5; }
  /** The island. `keep` are yards where no tree may stand; `paths` are walked lines between them. */
  generate(keep: readonly Rect[] = [], paths: readonly (readonly [number, number])[][] = []) {
    const r = rng(this.seed), g = Array.from({ length: 17 * 17 }, () => r()), set = (x: number, y: number, z: number, v: number) => { this.chunks[chunkId(x >> 4, y >> 4, z >> 4)]![at(x, y, z)] = v; };
    const noise = (x: number, z: number, s: number) => { const X = (x / s) % 16, Z = (z / s) % 16, i = Math.floor(X), j = Math.floor(Z), u = smooth(X - i), v = smooth(Z - j), q = (a: number, b: number) => g[a + b * 17]!; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
    for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) {
      const dx = x - MID, dz = z - MID, d = Math.hypot(dx, dz * 1.04), a = Math.atan2(dz, dx), edge = 51 + Math.sin(a * 3 + this.seed) * 2.6 + Math.sin(a * 5 + 1.3) * 1.7 + (noise(x, z, 9) - 0.5) * 5, isle = smooth((edge - d) / 11);
      const hill = smooth(1 - Math.hypot(x - 90, z - 38) / 20), wet = smooth(1.75 - Math.hypot(x - 29, z - 80) / 15), c = Math.abs(x - this.creek(z)), cut = smooth((c - 2.6) / 3.6);
      let h = 11.55 + (noise(x, z, 13) - 0.35) * 1.5 + hill * 9.5 + hill * (noise(x, z, 6) - 0.3) * 4 - wet * 2.5; h = 6 + (h - 6) * cut; h = 3.4 + (h - 3.4) * isle; const y1 = Math.max(1, Math.min(SY - 8, Math.floor(h)));
      for (let y = 0; y <= Math.max(y1, SEA - 1); y++) set(x, y, z, y > y1 ? B.water : y === y1 ? (y1 <= SEA ? B.sand : y1 > 18 && noise(x, z, 4) > 0.42 ? B.stone : B.grass) : y > y1 - 3 ? (y1 <= SEA ? B.sand : B.dirt) : B.stone);
    }
    const yard = (x: number, z: number, m = 0) => keep.some(([a, b, c, e]) => x >= a - m && x <= c + m && z >= b - m && z <= e + m), lane = new Set<number>();
    for (const p of paths) for (let i = 0; i + 1 < p.length; i++) { const [x0, z0] = p[i]!, [x1, z1] = p[i + 1]!, n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2); for (let k = 0; k <= n; k++) { const t = k / n, X = x0 + (x1 - x0) * t + Math.sin(t * 7 + x0) * 0.9, Z = z0 + (z1 - z0) * t + Math.cos(t * 6 + z0) * 0.9; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const x = Math.floor(X + u - 0.5), z = Math.floor(Z + v - 0.5), y = this.top(x, z); if (!this.inside(x, y, z)) continue; lane.add(x + z * SX); if ((this.get(x, y, z) & ID) === B.grass) set(x, y, z, B.dirt); } } }
    const put = (x: number, y: number, z: number, v: number) => { if (this.inside(x, y, z) && !(this.get(x, y, z) & ID)) set(x, y, z, v); }, spot = (m: number): [number, number, number] | null => { const x = 6 + Math.floor(r() * (SX - 12)), z = 6 + Math.floor(r() * (SZ - 12)), y = this.top(x, z); return y < SEA || yard(x, z, m) || lane.has(x + z * SX) || lane.has(x + 1 + z * SX) || lane.has(x - 1 + z * SX) || !this.inside(x, y + 12, z) || (this.get(x, y, z) & ID) > B.sand ? null : [x, y, z]; }, busy = new Set<number>(), near = (x: number, z: number, m: number) => { for (const k of busy) if (Math.hypot((k % SX) - x, Math.floor(k / SX) - z) < m) return true; return false; };
    for (let i = 0; i < 420; i++) { // trees
      const p = spot(4); if (!p) continue; const [x, y, z] = p, shore = y <= SEA + 1, k = r(), hill = y > 14; if (near(x, z, shore ? 5 : 4.4)) continue; const wild = Math.hypot(x - 72, z - 72) > 34 || x < 40; if (!wild && r() > 0.42) continue; busy.add(x + z * SX);
      if (shore || k < 0.24) { // a palm that leans a little
        const h = 6 + Math.floor(r() * 4), a = r() * 6.28, lx = Math.round(Math.cos(a)), lz = Math.round(Math.sin(a)); let X = x, Z = z; for (let j = 1; j <= h; j++) { if (j === Math.ceil(h * 0.45) || (h > 8 && j === h - 2)) { X += lx; Z += lz; put(X, y + j - 1, Z, B.palm); } put(X, y + j, Z, B.palm); } const t = y + h + 1; put(X, t, Z, B.frond); for (let q = 0; q < 8; q++) { const u = Math.round(Math.cos(q * 0.785)), v = Math.round(Math.sin(q * 0.785)), long = q % 2 ? 2 : 3; for (let s = 1; s <= long; s++) put(X + u * s, t - (s > 1 ? s - 1 : 0), Z + v * s, B.frond); }
      } else if (k < 0.42 && !hill) { for (let q = 0; q < 8; q++) { const X = x + Math.round((r() - 0.5) * 3), Z = z + Math.round((r() - 0.5) * 3), Y = this.top(X, Z), h = 5 + Math.floor(r() * 4); if (Y > y + 1 || Y < y - 1) continue; for (let j = 1; j <= h; j++) put(X, Y + j, Z, B.pole); for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (r() < 0.75) put(X + u, Y + h + (u || v ? 0 : 1), Z + v, B.leaves); } // bamboo
      } else { const h = 3 + Math.floor(r() * 3), R = 2.3 + r() * 1.1; for (let j = 1; j <= h; j++) put(x, y + j, z, B.log); for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) for (let w = -2; w <= 3; w++) if (Math.hypot(u, v, w * 1.35) < R + (r() - 0.5) * 0.9) put(x + u, y + h + w, z + v, B.leaves); }
    }
    for (let i = 0; i < 1900; i++) { const p = spot(0); if (!p) continue; const [x, y, z] = p, on = this.get(x, y, z) & ID, k = r(), n = noise(x + 40, z + 9, 8); if (y <= SEA + 1) { if (k < 0.5) put(x, y + 1, z, B.kash); continue; } if (on !== B.grass) continue; put(x, y + 1, z, k < 0.6 ? B.tuft : k < 0.66 ? B.bush : n > 0.55 ? B.marigold : n < 0.35 ? B.hibiscus : B.tuft); }
    for (let z = 58; z < 98; z++) for (let x = 10; x < 41; x++) { const y = this.top(x, z); if (y < SEA - 1 || y > SEA || Math.hypot(x - 29, z - 80) > 17) continue; if (x % 9 && z % 7) { set(x, SEA - 2, z, B.dirt); set(x, SEA - 1, z, B.water); if (y === SEA) set(x, SEA, z, 0); put(x, SEA, z, B.rice); } else if (y === SEA) set(x, SEA, z, B.grass); } // rice that stands in water, with banks of grass between the fields
    for (let i = 0; i < 260; i++) { const x = Math.floor(r() * SX), z = Math.floor(r() * SZ), d = Math.abs(x - this.creek(z)); if ((this.get(x, SEA - 1, z) & ID) === B.water && !this.get(x, SEA, z) && !yard(x, z, 2) && (d < 4 || r() < 0.12)) set(x, SEA, z, B.lily); }
    this.allDirty(); return this;
  }
  /** A wide green field with nothing on it. */
  flat() { for (let z = 0; z < SZ; z++) for (let x = 0; x < SX; x++) for (let y = 0; y < FLOOR; y++) this.chunks[chunkId(x >> 4, y >> 4, z >> 4)]![at(x, y, z)] = Math.min(x, z, SX - 1 - x, SZ - 1 - z) < 4 ? (y < SEA - 2 ? B.sand : y < SEA ? B.water : 0) : y === FLOOR - 1 ? B.grass : y > FLOOR - 4 ? B.dirt : B.stone; this.allDirty(); return this; }
  /** Walks cell by cell along a ray. `ghost` marks outline cells that can also be hit. */
  ray(o: [number, number, number], d: [number, number, number], far: number, ghost?: (x: number, y: number, z: number) => boolean): Hit | null {
    let [x, y, z] = o.map(Math.floor) as [number, number, number]; const st = d.map((v) => Math.sign(v)), inv = d.map((v) => (v ? Math.abs(1 / v) : Infinity)), t = o.map((v, i) => (d[i]! > 0 ? (Math.floor(v) + 1 - v) * inv[i]! : d[i]! < 0 ? (v - Math.floor(v)) * inv[i]! : Infinity)); let n: [number, number, number] = [0, 0, 0], dist = 0;
    for (let i = 0; i < 200 && dist <= far; i++) {
      const gh = i > 0 && !!ghost?.(x, y, z), v = this.get(x, y, z) & ID; if (gh || (i > 0 && this.inside(x, y, z) && v && v !== B.water)) return { x, y, z, nx: n[0], ny: n[1], nz: n[2], ghost: gh, dist };
      const a = t[0]! < t[1]! ? (t[0]! < t[2]! ? 0 : 2) : t[1]! < t[2]! ? 1 : 2; dist = t[a]!; t[a]! += inv[a]!; n = [0, 0, 0]; n[a] = -st[a]!; if (a === 0) x += st[0]!; else if (a === 1) y += st[1]!; else z += st[2]!;
    }
    return null;
  }
  /** Nothing in this chunk, so nothing to draw. */
  empty(id: number) { return this.chunks[id]!.every((v) => !v); }
  /** 18 x 18 x 18 cells: the chunk and one cell around it, plus the height of each column. */
  padded(id: number) {
    const cx = (id % NX) * CH, cz = (Math.floor(id / NX) % NZ) * CH, cy = Math.floor(id / (NX * NZ)) * CH, cells = new Uint16Array(18 ** 3), tops = new Uint8Array(18 * 18);
    for (let y = 0; y < 18; y++) for (let z = 0; z < 18; z++) for (let x = 0; x < 18; x++) cells[x + z * 18 + y * 324] = this.get(cx + x - 1, cy + y - 1, cz + z - 1);
    for (let z = 0; z < 18; z++) for (let x = 0; x < 18; x++) { let y = SY - 1; while (y > 0 && !covers(this.get(cx + x - 1, y, cz + z - 1))) y--; tops[x + z * 18] = y; }
    const lamps: number[] = []; for (const k of this.lamps) { const X = k % SX, Z = Math.floor(k / SX) % SZ, Y = Math.floor(k / (SX * SZ)), x = X - cx, z = Z - cz, y = Y - cy; if (x > -12 && z > -12 && y > -12 && x < 28 && z < 28 && y < 28) lamps.push(x, y, z, shine(this.get(X, Y, Z))); } return { cells, tops, lamps, x: cx, y: cy, z: cz };
  }
  /** Run lengths: count, low byte, high byte. Compressed again before saving. */
  pack(): Uint8Array<ArrayBuffer> { const o: number[] = []; for (const c of this.chunks) for (let i = 0; i < c.length; ) { let n = 1; while (n < 255 && c[i + n] === c[i] && i + n < c.length) n++; o.push(n, c[i]! & 255, c[i]! >> 8); i += n; } return new Uint8Array(o); }
  unpack(p: Uint8Array) { let ci = 0, i = 0; for (let k = 0; k + 2 < p.length; k += 3) { if (ci >= this.chunks.length) throw new Error('bad save'); this.chunks[ci]!.fill(p[k + 1]! | (p[k + 2]! << 8), i, i + p[k]!); i += p[k]!; if (i >= CH ** 3) { i = 0; ci++; } } if (ci !== this.chunks.length) throw new Error('bad save'); this.allDirty(); return this; }
  /** A world from the first version, 96 x 32 x 96, put in the middle of this one. */
  unpackOld(p: Uint8Array) {
    const all = new Uint8Array(72 * 4096); let n = 0; for (let k = 0; k + 1 < p.length; k += 2) { all.fill(p[k + 1]!, n, n + p[k]!); n += p[k]!; } if (n !== all.length) throw new Error('bad save'); this.generate();
    for (let y = 0; y < SY; y++) for (let z = 0; z < 96; z++) for (let x = 0; x < 96; x++) { const v = y < 32 ? all[(x >> 4) * 4096 + (z >> 4) * 6 * 4096 + (y >> 4) * 36 * 4096 + (x & 15) + (z & 15) * 16 + (y & 15) * 256]! : 0; this.chunks[chunkId((x + 16) >> 4, y >> 4, (z + 16) >> 4)]![at(x + 16, y, z + 16)] = older(v); } this.allDirty(); return this;
  }
}

export type Body = { x: number; y: number; z: number; vx: number; vy: number; vz: number; ground: boolean; fly: boolean };
const W = 0.3, H = 1.7;
/** Simple box collision, one axis at a time, with a half-block step up. `pace` is how fast this body walks. */
export function walk(w: World, b: Body, wish: { x: number; z: number; up: number; jump: boolean }, dt: number, pace = 4.6) {
  const hitAt = (x: number, y: number, z: number): number | null => { let top: number | null = null; for (let X = Math.floor(x - W); X <= Math.floor(x + W); X++) for (let Z = Math.floor(z - W); Z <= Math.floor(z + W); Z++) for (let Y = Math.floor(y); Y <= Math.floor(y + H); Y++) { const v = w.get(X, Y, Z); if (v) for (const q of walls(v)) if (x + W > X + q[0] && x - W < X + q[3] && y + H > Y + q[1] && y < Y + q[4] && z + W > Z + q[2] && z - W < Z + q[5]) top = Math.max(top ?? -99, Y + q[4]); } return top; };
  const wet = (w.get(Math.floor(b.x), Math.floor(b.y + 0.5), Math.floor(b.z)) & ID) === B.water, sp = b.fly ? pace * 2 : wet ? pace * 0.6 : pace, k = Math.min(1, dt * (b.fly ? 9 : b.ground ? 14 : 5)); b.vx += (wish.x * sp - b.vx) * k; b.vz += (wish.z * sp - b.vz) * k;
  if (b.fly) b.vy += (wish.up * 7 - b.vy) * Math.min(1, dt * 10); else if (wet) b.vy += ((wish.jump ? 3.6 : -1.6) - b.vy) * Math.min(1, dt * 5); else { b.vy = Math.max(-28, b.vy - 24 * dt); if (wish.jump && b.ground) { b.vy = 8.1; b.ground = false; } }
  for (const ax of ['x', 'z'] as const) { const v = ax === 'x' ? b.vx : b.vz, n = Math.min(SX - 0.31, Math.max(0.31, b[ax] + v * dt)), p = { x: b.x, y: b.y, z: b.z, [ax]: n } as { x: number; y: number; z: number }, h = hitAt(p.x, b.y, p.z); if (h === null) b[ax] = n; else if (b.ground && !b.fly && h - b.y <= 0.55 && hitAt(p.x, h + 0.001, p.z) === null) { b.y = h + 0.001; b[ax] = n; } else if (ax === 'x') b.vx = 0; else b.vz = 0; }
  const ny = Math.min(SY + 14, b.y + b.vy * dt), h = hitAt(b.x, ny, b.z); b.ground = false; if (h === null) b.y = ny; else { if (b.vy <= 0) { b.ground = true; if (h <= b.y + 0.01) b.y = h + 0.0005; } b.vy = 0; }
}
export const touches = (b: Body, x: number, y: number, z: number) => b.x + W > x && b.x - W < x + 1 && b.y + H > y && b.y < y + 1 && b.z + W > z && b.z - W < z + 1;
export { facing, OPEN };
