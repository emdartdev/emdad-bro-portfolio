/** Open and closed squares, and the way through them. */
export class Grid {
  shut: Uint8Array; private queue: Int32Array; constructor(public w: number, public h: number, public size = 1, public x0 = 0, public z0 = 0) { this.shut = new Uint8Array(w * h); this.queue = new Int32Array(w * h); }
  i(x: number, z: number) { const a = Math.floor((x - this.x0) / this.size), b = Math.floor((z - this.z0) / this.size); return a < 0 || b < 0 || a >= this.w || b >= this.h ? -1 : b * this.w + a; }
  x(i: number) { return this.x0 + ((i % this.w) + 0.5) * this.size; } z(i: number) { return this.z0 + (Math.floor(i / this.w) + 0.5) * this.size; }
  open(x: number, z: number) { const i = this.i(x, z); return i >= 0 && !this.shut[i]; }
  block(x: number, z: number, hx: number, hz: number, v = 1) { const s = this.size, a = Math.max(0, Math.floor((x - hx - this.x0) / s + 0.01)), b = Math.min(this.w - 1, Math.ceil((x + hx - this.x0) / s - 0.01) - 1), c = Math.max(0, Math.floor((z - hz - this.z0) / s + 0.01)), d = Math.min(this.h - 1, Math.ceil((z + hz - this.z0) / s - 0.01) - 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) this.shut[j * this.w + i] = v; }
  /** Steps from every square to a goal. 65535 means no way. */
  field(x: number, z: number, out: Uint16Array = new Uint16Array(this.w * this.h)): Uint16Array {
    out.fill(65535); const q = this.queue, s = this.i(x, z); if (s < 0) return out; let a = 0, b = 0; q[b++] = s; out[s] = 0; const w = this.w; while (a < b) { const c = q[a++]!, d = out[c]! + 1, x0 = c % w; const go = (n: number) => { if (out[n] === 65535 && !this.shut[n]) { out[n] = d; q[b++] = n; } }; if (x0 > 0) go(c - 1); if (x0 < w - 1) go(c + 1); if (c >= w) go(c - w); if (c < this.w * this.h - w) go(c + w); } return out;
  }
  /** Direction to walk next, down the numbers of a field. */
  way(f: Uint16Array, x: number, z: number): { x: number; z: number } | null {
    const c = this.i(x, z); if (c < 0) return null; let best = f[c]!, to = -1; const w = this.w, x0 = c % w, z0 = Math.floor(c / w); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = x0 + i, b = z0 + j; if (a < 0 || b < 0 || a >= w || b >= this.h || (!i && !j)) continue; const n = b * w + a; if (this.shut[n] || (i && j && (this.shut[z0 * w + a] || this.shut[b * w + x0]))) continue; if (f[n]! < best) { best = f[n]!; to = n; } } if (to < 0) return null; const dx = this.x(to) - x, dz = this.z(to) - z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d };
  }
  /** Can someone walk straight from one place to the other? */
  line(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.size * 0.45)) || 1; for (let i = 0; i <= n; i++) if (!this.open(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
}
