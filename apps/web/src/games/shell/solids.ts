/** Boxes that stop walkers and bullets. No drawing, so tests can use it. */
export type Solid = { x: number; z: number; hx: number; hz: number; y0: number; y1: number; tag?: string; id?: number };
export type Mover = { x: number; y: number; z: number; vx: number; vy: number; vz: number; on: boolean };
const CELL = 8, key = (i: number, j: number) => (i + 512) * 1024 + j + 512;
export class Solids {
  all = new Set<Solid>(); private cells = new Map<number, Solid[]>(); private seen = new Map<Solid, number>(); private stamp = 0;
  private each(s: Solid, f: (k: number) => void) { for (let i = Math.floor((s.x - s.hx) / CELL); i <= Math.floor((s.x + s.hx) / CELL); i++) for (let j = Math.floor((s.z - s.hz) / CELL); j <= Math.floor((s.z + s.hz) / CELL); j++) f(key(i, j)); }
  add(s: Solid): Solid { this.all.add(s); this.each(s, (k) => { const c = this.cells.get(k); if (c) c.push(s); else this.cells.set(k, [s]); }); return s; }
  remove(s: Solid) { if (!this.all.delete(s)) return; this.seen.delete(s); this.each(s, (k) => { const c = this.cells.get(k)!; c.splice(c.indexOf(s), 1); }); }
  near(x: number, z: number, r: number, f: (s: Solid) => void) { const n = ++this.stamp; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const s of this.cells.get(key(i, j)) ?? []) if (this.seen.get(s) !== n) { this.seen.set(s, n); f(s); } }
  /** Height of the highest box top under a circle that a walker at `y` could stand on. */
  top(x: number, z: number, r: number, y: number, step = 0.45): number { let t = -Infinity; this.near(x, z, r, (s) => { if (s.y1 <= y + step && s.y1 > t && Math.abs(x - s.x) < s.hx + r * 0.7 && Math.abs(z - s.z) < s.hz + r * 0.7) t = s.y1; }); return t; }
  /** Pushes a standing circle out of every box it overlaps. */
  push(p: { x: number; y: number; z: number }, r: number, h: number, step = 0.45): boolean {
    let hit = false; for (let n = 0; n < 2; n++) this.near(p.x, p.z, r, (s) => {
      if (s.y1 <= p.y + step || s.y0 >= p.y + h) return; const dx = p.x - s.x, dz = p.z - s.z, cx = Math.max(-s.hx, Math.min(s.hx, dx)), cz = Math.max(-s.hz, Math.min(s.hz, dz)), ex = dx - cx, ez = dz - cz, d = Math.hypot(ex, ez); if (d >= r) return; hit = true;
      if (d > 1e-5) { p.x += (ex / d) * (r - d); p.z += (ez / d) * (r - d); } else { const px = s.hx - Math.abs(dx) + r, pz = s.hz - Math.abs(dz) + r; if (px < pz) p.x += dx < 0 ? -px : px; else p.z += dz < 0 ? -pz : pz; }
    }); return hit;
  }
  /** Gravity, floors, steps and walls for one walker. */
  move(b: Mover, dt: number, r: number, h: number, ground: (x: number, z: number) => number, g = 20) {
    const n = Math.ceil((Math.hypot(b.vx, b.vz) * dt) / (r * 0.6)) || 1; for (let i = 0; i < n; i++) { b.x += (b.vx * dt) / n; b.z += (b.vz * dt) / n; this.push(b, r, h); }
    b.vy -= g * dt; const was = b.y; b.y += b.vy * dt; const f = Math.max(ground(b.x, b.z), this.top(b.x, b.z, r, Math.max(was, b.y)));
    if (b.y <= f || (b.on && b.vy <= 0 && b.y - f < 0.4)) { b.y = f; if (b.vy < 0) b.vy = 0; b.on = true; } else b.on = false;
    if (b.vy > 0) this.near(b.x, b.z, r, (s) => { if (b.vy > 0 && s.y0 > was + 1 && b.y + h > s.y0 && was + h <= s.y0 + 0.2 && Math.abs(b.x - s.x) < s.hx + r * 0.5 && Math.abs(b.z - s.z) < s.hz + r * 0.5) { b.y = s.y0 - h; b.vy = 0; } });
  }
  hit: Solid | null = null;
  /** Distance along a unit ray to the first box, at most `max`. `hit` keeps the box. */
  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    this.hit = null; let best = max; const n = ++this.stamp; let i = Math.floor(ox / CELL), j = Math.floor(oz / CELL); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ti = dx ? CELL / Math.abs(dx) : Infinity, tj = dz ? CELL / Math.abs(dz) : Infinity; let ni = dx ? ((dx > 0 ? (i + 1) * CELL - ox : ox - i * CELL) / Math.abs(dx)) : Infinity, nj = dz ? ((dz > 0 ? (j + 1) * CELL - oz : oz - j * CELL) / Math.abs(dz)) : Infinity, t = 0;
    while (t <= best) {
      for (const s of this.cells.get(key(i, j)) ?? []) { if (this.seen.get(s) === n) continue; this.seen.set(s, n); const d = slab(s, ox, oy, oz, dx, dy, dz); if (d >= 0 && d < best) { best = d; this.hit = s; } }
      if (ni < nj) { t = ni; ni += ti; i += si; } else { t = nj; nj += tj; j += sj; } if (t === Infinity) break;
    } return best;
  }
  clear(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): boolean { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1; return this.ray(a.x, a.y, a.z, x / d, y / d, z / d, d) >= d; }
}
function slab(s: Solid, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number {
  let a = 0, b = Infinity; for (const [o, d, lo, hi] of [[ox, dx, s.x - s.hx, s.x + s.hx], [oy, dy, s.y0, s.y1], [oz, dz, s.z - s.hz, s.z + s.hz]] as const) { if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) [p, q] = [q, p]; if (p > a) a = p; if (q < b) b = q; if (a > b) return -1; } return a;
}
/** Distance along a unit ray to an upright pill (a person), or -1. */
export function pill(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, x: number, y: number, z: number, r: number, h: number): number {
  const ex = ox - x, ez = oz - z, a = dx * dx + dz * dz, b = ex * dx + ez * dz, c = ex * ex + ez * ez - r * r; let t: number; if (a < 1e-9) { if (c > 0) return -1; t = 0; } else { const q = b * b - a * c; if (q < 0) return -1; t = (-b - Math.sqrt(q)) / a; if (t < 0) { if (c > 0) return -1; t = 0; } } const hy = oy + dy * t; return hy >= y && hy <= y + h ? t : -1;
}
