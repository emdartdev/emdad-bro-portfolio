import { B, boxes, defs, ID, opaque, rotOf, type Def } from './blocks.ts';
export type MeshIn = { cells: Uint16Array; tops: Uint8Array; lamps: number[]; x: number; y: number; z: number };
/** pos: x y z. dat: u v layer face. lit: open light, lamp light. Faces 0 to 5 are the sides of a cube, 6 is a plant, 7 to 10 are slopes. */
export type Part = { pos: Float32Array<ArrayBuffer>; dat: Float32Array<ArrayBuffer>; lit: Float32Array<ArrayBuffer>; idx: Uint32Array<ArrayBuffer> };
export const parts = ['solid', 'clear', 'leaf', 'plant'] as const; export type PartName = typeof parts[number]; export type MeshOut = Record<PartName, Part>;
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const, AXES = [[2, 1, 0], [2, 1, 0], [0, 2, 1], [0, 2, 1], [0, 1, 2], [0, 1, 2]] as const;
const small = new Set(['door', 'stairs', 'slab', 'post', 'rail', 'pane', 'rug', 'lantern', 'jar', 'slope', 'plant']);

/** `sea` is the height of the big water plane: water at that height is drawn by the plane, not here. */
export function buildMesh({ cells, tops, lamps, x: cx, y: cy, z: cz }: MeshIn, sea = -1): MeshOut {
  const cell = (x: number, y: number, z: number) => cells[x + 1 + (z + 1) * 18 + (y + 1) * 324]!, top = (x: number, z: number) => tops[x + 1 + (z + 1) * 18]!, mk = () => ({ pos: [] as number[], dat: [] as number[], lit: [] as number[], idx: [] as number[] }), out = { solid: mk(), clear: mk(), leaf: mk(), plant: mk() };
  const lampAt = (p: number[]) => { let l = 0; for (let i = 0; i < lamps.length; i += 4) { const d = Math.hypot(lamps[i]! + 0.5 - p[0]!, lamps[i + 1]! + 0.5 - p[1]!, lamps[i + 2]! + 0.5 - p[2]!); l = Math.max(l, 1 - d / lamps[i + 3]!); } return Math.round(l * 15) / 15; };
  const quad = (o: ReturnType<typeof mk>, f: number, p: number[][], uv: number[][], layer: number, light: number[], lamp: number[]) => { const n = o.pos.length / 3; p.forEach((q, i) => { o.pos.push(...q); o.dat.push(...uv[i]!, layer, f); o.lit.push(light[i]!, lamp[i]!); }); if (p.length === 3) { o.idx.push(n, n + 1, n + 2); return; } const flip = light[0]! + light[2]! < light[1]! + light[3]!; o.idx.push(...(flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]).map((i) => i + n)); };
  const layerOf = (d: Def, f: number) => d.tex[f === 2 ? 0 : f === 3 ? 2 : 1];
  /** Corners in an order that faces outward. */
  const corners = (f: number, a: number[], b: number[]) => { const [U, V, N] = AXES[f]!, plus = FACES[f]![N]! > 0, n = plus ? b[N]! : a[N]!, c = (u: number, v: number) => { const q = [0, 0, 0]; q[U] = u; q[V] = v; q[N] = n; return q; }, l = [c(a[U]!, a[V]!), c(b[U]!, a[V]!), c(b[U]!, b[V]!), c(a[U]!, b[V]!)]; const flip = (f === 0 || f === 2 || f === 5); return flip ? [l[0]!, l[3]!, l[2]!, l[1]!] : l; };
  const shows = (v: number, n: number) => { if (opaque(n)) return false; const a = v & ID, b = n & ID, s = defs[a]!.shape; return !(a === b && (s === 'water' || s === 'glass' || s === 'leaves')); };
  for (let f = 0; f < 6; f++) {
    const [U, V, N] = AXES[f]!, F = FACES[f]!, mask = new Array<{ k: string; v: number; ao: number[]; lp: number[]; flat: boolean } | null>(256);
    for (let n = 0; n < 16; n++) {
      let any = false;
      for (let v = 0; v < 16; v++) for (let u = 0; u < 16; u++) {
        const p = [0, 0, 0]; p[U] = u; p[V] = v; p[N] = n; const c = cell(p[0]!, p[1]!, p[2]!), i = c & ID; mask[u + v * 16] = null; if (!i) continue; const s = defs[i]!.shape; if (small.has(s) || (s === 'water' && cy + p[1]! < sea)) continue; const q = [p[0]! + F[0], p[1]! + F[1], p[2]! + F[2]], nb = cell(q[0]!, q[1]!, q[2]!); if (!shows(c, nb)) continue; any = true;
        // Corner darkness from the three neighbours, and how much open sky the four columns see.
        const ao = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([du, dv]) => { const e = (a: number, b: number) => { const r = [...q]; r[U]! += a; r[V]! += b; return r as [number, number, number]; }, A = opaque(cell(...e(du!, 0))) ? 1 : 0, C = opaque(cell(...e(0, dv!))) ? 1 : 0, D = opaque(cell(...e(du!, dv!))) ? 1 : 0; let sky = 0; for (const [a, b] of [[0, 0], [du!, 0], [0, dv!], [du!, dv!]]) { const r = e(a!, b!), t = top(Math.min(16, Math.max(-1, r[0])), Math.min(16, Math.max(-1, r[2]))); sky += cy + r[1] >= t ? 1 : 0; } return Math.round((1 - (A && C ? 3 : A + C + D) * 0.17) * (0.5 + sky * 0.125) * 100) / 100; });
        const lp = lamps.length ? [[0, 0], [1, 0], [1, 1], [0, 1]].map(([du, dv]) => { const r = [...p]; r[U]! += du!; r[V]! += dv!; r[N]! += F[N]! > 0 ? 1 : 0; return lampAt(r); }) : [0, 0, 0, 0], flat = ao.every((a) => a === ao[0]) && lp.every((a) => a === lp[0]); mask[u + v * 16] = { k: `${i}|${ao}|${lp}`, v: c, ao, lp, flat };
      }
      if (!any) continue;
      for (let v = 0; v < 16; v++) for (let u = 0; u < 16; ) {
        const m = mask[u + v * 16]; if (!m) { u++; continue; } let w = 1, h = 1;
        if (m.flat) { while (u + w < 16 && mask[u + w + v * 16]?.k === m.k) w++; grow: while (v + h < 16) { for (let i = 0; i < w; i++) if (mask[u + i + (v + h) * 16]?.k !== m.k) break grow; h++; } }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mask[u + i + (v + j) * 16] = null;
        const i = m.v & ID, d = defs[i]!, a = [0, 0, 0], b = [0, 0, 0]; a[U] = u; a[V] = v; a[N] = n; b[U] = u + w; b[V] = v + h; b[N] = n + 1; if (d.shape === 'water' && f === 2) b[1]! -= 0.14;
        const cs = corners(f, a, b), order = cs.map((q) => (q[U] === u ? 0 : 1) + (q[V] === v ? 0 : 2)), pick = (l: number[]) => order.map((o) => l[[0, 1, 3, 2][o]!]!), uv = cs.map((q) => [q[U]! - u, q[V]! - v]);
        quad(d.shape === 'water' || d.shape === 'glass' ? out.clear : d.shape === 'leaves' ? out.leaf : out.solid, f, cs, uv, layerOf(d, f), pick(m.ao), pick(m.lp)); u += w;
      }
    }
  }
  const turn = (x: number, z: number, r: number): [number, number] => (r === 0 ? [x, z] : r === 1 ? [1 - z, x] : r === 2 ? [1 - x, 1 - z] : [z, 1 - x]);
  for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const v = cell(x, y, z), i = v & ID; if (!i) continue; const d = defs[i]!, s = d.shape; if (!small.has(s)) continue; const lp = lampAt([x + 0.5, y + 0.5, z + 0.5]), L = [lp, lp, lp, lp], sky = cy + y >= top(x, z) ? 0.97 : 0.56, near = (u: number, w: number) => (opaque(cell(x + u, y, z + w)) ? 0.06 : 0), S = [sky, sky, sky, sky];
    if (s === 'plant') { // two crossed pictures, a little out of line so a field does not look printed
      const by = (cell(x, y - 1, z) & ID) === B.water ? y - 0.24 : y, h = Math.sin((x + cx) * 12.9 + (z + cz) * 78.2) * 43758.5, q = h - Math.floor(h), ox = (q - 0.5) * 0.3, oz = ((q * 7) % 1 - 0.5) * 0.3, tall = (i === B.kash ? 1.5 : i === B.rice ? 1.05 : 0.8) * (0.82 + ((q * 13) % 1) * 0.36), G = [sky * 0.55, sky * 0.55, sky, sky];
      for (const [a, b, c, e] of [[0.1, 0.1, 0.9, 0.9], [0.1, 0.9, 0.9, 0.1]] as const) { const P = [[x + a + ox, by, z + b + oz], [x + c + ox, by, z + e + oz], [x + c + ox, by + tall, z + e + oz], [x + a + ox, by + tall, z + b + oz]], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; quad(out.plant, 6, P, uv, d.tex[0], G, L); quad(out.plant, 6, [P[1]!, P[0]!, P[3]!, P[2]!], [uv[1]!, uv[0]!, uv[3]!, uv[2]!], d.tex[0], G, L); } continue;
    }
    if (s === 'slope') { // rises towards the back of the block
      const r = rotOf(v), P = (a: number, b: number, c: number) => { const [X, Z] = turn(a, c, r); return [x + X, y + b, z + Z]; }, t = d.tex[0], lo = sky - near(0, 0);
      quad(out.solid, 7 + r, [P(0, 0, 0), P(0, 1, 1), P(1, 1, 1), P(1, 0, 0)], [[0, 0], [0, 1], [1, 1], [1, 0]], t, [lo, lo, lo, lo], L); const side = (f: number) => [4, 1, 5, 0].indexOf(f), rot = (f: number) => [4, 1, 5, 0][(side(f) + r) % 4]!; // the same face after a turn
      quad(out.solid, rot(4), [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], t, S, L); quad(out.solid, rot(0), [P(1, 0, 0), P(1, 1, 1), P(1, 0, 1)], [[0, 0], [1, 1], [1, 0]], t, S, L); quad(out.solid, rot(1), [P(0, 0, 0), P(0, 0, 1), P(0, 1, 1)], [[0, 0], [1, 0], [1, 1]], t, S, L); quad(out.solid, 3, [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], t, S.map((q) => q * 0.8), L); continue;
    }
    for (const q of boxes(v)) for (let f = 0; f < 6; f++) { const [U, V] = AXES[f]!, cs = corners(f, [x + q[0], y + q[1], z + q[2]], [x + q[3], y + q[4], z + q[5]]), o = [x, y, z]; quad(s === 'rug' && i === B.lily ? out.plant : out.solid, f, cs, cs.map((c) => [c[U]! - o[U]!, c[V]! - o[V]!]), layerOf(d, f), S, L); }
  }
  const fin = (o: ReturnType<typeof mk>): Part => ({ pos: new Float32Array(o.pos), dat: new Float32Array(o.dat), lit: new Float32Array(o.lit), idx: new Uint32Array(o.idx) }); return { solid: fin(out.solid), clear: fin(out.clear), leaf: fin(out.leaf), plant: fin(out.plant) };
}
/** One small thing on its own, such as the block in the hand or a boat far away: its cells must fit in 16 x 16 x 16. */
export function meshOf(list: readonly { x: number; y: number; z: number; v: number }[]): MeshOut { const cells = new Uint16Array(18 ** 3), tops = new Uint8Array(324), lamps: number[] = []; for (const c of list) { cells[c.x + 1 + (c.z + 1) * 18 + (c.y + 1) * 324] = c.v; } return buildMesh({ cells, tops, lamps, x: 0, y: 0, z: 0 }); }
