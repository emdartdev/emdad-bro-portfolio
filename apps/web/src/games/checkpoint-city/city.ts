import { rng } from '../shell/kit.ts';
/** 6 x 6 blocks. Roads run along x = 0, 64 ... 384 and z = 0, 64 ... 384. Traffic keeps left. */
export const P = 64, N = 6, ROAD = 7, WALK = 4, SIZE = P * N, LANE = 3.3, SEA_W = -40, QUAY = SIZE + 26;
export type Rect = { x0: number; z0: number; x1: number; z1: number; h: number; style: 'hotel' | 'town' | 'shed' | 'box' | 'wall' | 'mark'; tint: number; /** Buildings with their own shape. */ name?: 'tea' | 'post' | 'sagor' | 'stall' | 'wheel' | 'light' | 'nine' | 'tree' };
export type Prop = { x: number; z: number; kind: 'lamp' | 'palm' | 'light' | 'tree' | 'bench' | 'box' | 'umbrella'; r: number };
export type District = 'beach' | 'old' | 'docks';
export const district = (x: number): District => (x < P * 2 ? 'beach' : x < P * 4 ? 'old' : 'docks');
export const districts: Record<District, readonly [string, string]> = { beach: ['Beach Road', 'সৈকত রোড'], old: ['Old Town', 'পুরান শহর'], docks: ['The Docks', 'ডকইয়ার্ড'] };
export const clampNode = (v: number) => Math.min(N, Math.max(0, Math.round(v / P)));

function build() {
  const r = rng(1997), rects: Rect[] = [], props: Prop[] = [], add = (x0: number, z0: number, x1: number, z1: number, h: number, style: Rect['style'], name?: Rect['name'], tint = Math.floor(r() * 8)) => rects.push({ x0, z0, x1, z1, h, style, tint, ...(name ? { name } : {}) }), floors = (n: number) => 3.5 + n * 3.2, high = (n: number) => 3.6 + n * 3.3;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = i * P + ROAD + WALK, b = j * P + ROAD + WALK, L = P - 2 * (ROAD + WALK);
    if (i === 3 && j === 3) { add(a + 16, b + 16, a + 26, b + 26, 4, 'mark', 'tea', 1); continue; } // the park keeps one small tea house: the office of Mukta Express
    if (i === 2 && j === 2) { add(a + 2, b + 2, a + 30, b + 17, 11, 'mark', 'post', 0); add(a + 30, b + 26, a + 34, b + 30, 3, 'mark', 'tree', 0); add(a, b + 29, a + 13, b + L, floors(2), 'town'); add(a + 14.4, b + 30, a + 25, b + L, floors(1), 'town'); continue; }
    if (i === 0 && j === 2) { add(a, b, a + 14, b + L, high(5), 'mark', 'sagor', 0); add(a + 14, b, a + L, b + 13, high(3), 'mark', 'sagor', 1); add(a + 14, b + L - 13, a + L, b + L, high(3), 'mark', 'sagor', 2); continue; }
    if (i === 4 && j === 3) { for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) add(a + 3 + q * 13.5, b + 3 + k * 10, a + 11 + q * 13.5, b + 6 + k * 10, 1.2, 'mark', 'stall', q * 4 + k); continue; }
    if (i < 2) { const w = 15 + r() * 5; add(a, b, a + w, b + 17 + r() * 3, high(4 + Math.floor(r() * 6)), 'hotel'); add(a + L - 17, b + 1, a + L, b + 18, high(2 + Math.floor(r() * 4)), 'hotel'); add(a, b + L - 16, a + 18, b + L, high(2 + Math.floor(r() * 4)), 'hotel'); add(a + L - 18, b + L - 18, a + L, b + L, high(4 + Math.floor(r() * 6)), 'hotel'); }
    else if (i < 4) { for (let q = 0; q < 3; q++) for (let k = 0; k < 3; k++) { if (q === 1 && k === 1) continue; const s = L / 3, m = 0.4 + r() * 1.2; add(a + q * s + (q ? m : 0), b + k * s + (k ? m : 0), a + (q + 1) * s - (q < 2 ? m : 0), b + (k + 1) * s - (k < 2 ? m : 0), floors(1 + Math.floor(r() * 3.4)), 'town'); } }
    else if ((i + j) % 2) { const nine = i === 5 && j === 2; add(a, b, a + L, b + 17, 8 + r() * 4, 'shed', nine ? 'nine' : undefined); add(a, b + L - 16, a + 26, b + L, 7 + r() * 3, 'shed'); add(a + L - 12, b + L - 16, a + L, b + L, 5, 'shed'); }
    else for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) if (r() > 0.18) add(a + 1 + q * 14, b + 2 + k * 10.5, a + 13 + q * 14, b + 4.6 + k * 10.5, 2.6 * (1 + Math.floor(r() * 3)), 'box');
  }
  add(SEA_W - 20, -30, SIZE + 40, -ROAD - 5, 3, 'wall', undefined, 0); add(SEA_W - 20, SIZE + ROAD + 5, SIZE + 40, SIZE + 30, 3, 'wall', undefined, 0); for (const z of [40, 170, 300]) add(SIZE + 12, z, SIZE + 22, z + 34, 5.2, 'box');
  add(-31, 119, -17, 137, 4, 'mark', 'wheel', 0); add(-37, 368, -29, 376, 24, 'mark', 'light', 0);
  for (let i = 0; i <= N; i++) for (let k = 0; k < N * 2; k++) { const t = k * 32 + 16; props.push({ x: i * P + (k % 2 ? 1 : -1) * (ROAD + 0.8), z: t, kind: 'lamp', r: 0.25 }); if (k % 2) props.push({ x: t, z: i * P + (i % 2 ? 1 : -1) * (ROAD + 0.8), kind: 'lamp', r: 0.25 }); }
  for (let z = 6; z < SIZE; z += 13) { const near = Math.abs(z - 128) < 13; props.push({ x: -ROAD - 5.4 - r() * 1.4, z, kind: 'palm', r: 0.4 }); if (r() > 0.4 && !near && z < 350) props.push({ x: -17 - r() * 10, z: z + 5, kind: 'palm', r: 0.4 }); } for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; props.push({ x: 3.5 * P + Math.cos(a) * 18, z: 3.5 * P + Math.sin(a) * 18, kind: k % 2 ? 'palm' : 'tree', r: 0.4 }); }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) props.push({ x: i * P - ROAD - 0.9, z: j * P - ROAD - 0.9, kind: 'light', r: 0.25 });
  for (let j = 0; j < N; j++) for (const i of [2, 3, 4]) for (const f of [22, 42]) { const k = (i + j) % 2 ? 1 : -1; props.push({ x: i * P + k * (ROAD + 2.4), z: j * P + f, kind: 'tree', r: 0.35 }); if (f < 30 && i < 4) props.push({ x: i * P + ROAD + WALK + f, z: j * P - k * (ROAD + 2.4), kind: 'tree', r: 0.35 }); }
  for (let z = 26; z < SIZE; z += 38) props.push({ x: -ROAD - 1.8, z, kind: 'bench', r: 0.5 });
  for (let z = 14; z < 350; z += 12) if (Math.abs(z - 128) > 22 && r() > 0.25) props.push({ x: -25 - r() * 8, z: z + r() * 4, kind: 'umbrella', r: 0.25 });
  for (const [x, z] of boxAt) props.push({ x, z, kind: 'box', r: 0.45 }); return { rects, props };
}
/** The six red postboxes, on the pavement next to the stops of their job. */
export const boxAt: readonly (readonly [number, number])[] = [[P + 8.6, 2.5 * P], [0.5 * P, 8.6], [3.5 * P, P + 8.6], [5 * P + 8.6, 1.5 * P], [4.5 * P, 4 * P + 8.6], [1.5 * P, 5 * P + 8.6]];
export const { rects, props } = build();
/** Dark corners where the police do not look. */
export const covers: readonly (readonly [number, number, string, string])[] = [[3 * P + 20, 3 * P + 20, 'the park trees', 'পার্কের গাছতলা'], [-20, 5.15 * P, 'the beach palms', 'সৈকতের তালগাছ'], [4 * P + 32, 3 * P + 50.4, 'the fish market', 'মাছ বাজার'], [2 * P + 48, 2 * P + 33, 'the post office square', 'ডাকঘরের চত্বর'], [5 * P + 32, 5 * P + 18.6, 'the container yard', 'কনটেইনার ইয়ার্ড']];
/** Where the wind dropped the lost letters. */
export const letterAt: readonly (readonly [number, number])[] = [[-24, 30], [-33, 110], [-24, 140], [-20, 236], [-32, 300], [-34, 361], [34, 32], [40, 160], [103, 98], [98, 296], [160, 32], [176, 182], [160, 352], [224, 96], [204, 236], [299, 299], [286, 225], [358, 48], [402, 120], [402, 352]];
const CELL = 16, grid = new Map<number, Rect[]>(), key = (a: number, b: number) => (a + 50) * 1000 + b + 50;
for (const q of rects) for (let a = Math.floor(q.x0 / CELL); a <= Math.floor(q.x1 / CELL); a++) for (let b = Math.floor(q.z0 / CELL); b <= Math.floor(q.z1 / CELL); b++) { const k = key(a, b); if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push(q); }
/** Buildings near a point. */
export function near(x: number, z: number, r = 3): Rect[] { const o: Rect[] = []; for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) for (const q of grid.get(key(a, b)) ?? []) if (!o.includes(q)) o.push(q); return o; }
export const blocked = (x: number, z: number, r: number) => near(x, z, r).some((q) => x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r);
/** Is a straight line free of buildings? */
export function clear(x0: number, z0: number, x1: number, z1: number, r = 1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3); for (let i = 0; i <= n; i++) if (blocked(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, r)) return false; return true; }
/** Lights: which way may go at a crossing. 0 = along z, 1 = along x, -1 = all wait. */
export function green(i: number, j: number, t: number): number { const p = (t + ((i + j) % 2) * 9) % 18; return p < 7 ? 0 : p < 9 ? -1 : p < 16 ? 1 : -1; }
/** Shortest way between crossings. */
export function route(i0: number, j0: number, i1: number, j1: number): [number, number][] { const o: [number, number][] = [[i0, j0]]; let i = i0, j = j0; while (i !== i1 || j !== j1) { if (Math.abs(i1 - i) >= Math.abs(j1 - j)) i += Math.sign(i1 - i); else j += Math.sign(j1 - j); o.push([i, j]); } return o; }
/** Nearest point on a road, in the correct lane. */
export function onRoad(x: number, z: number): { x: number; z: number; h: number } { const i = clampNode(x), j = clampNode(z), dx = Math.abs(x - i * P), dz = Math.abs(z - j * P); if (dx < dz) { const k = Math.min(SIZE - 14, Math.max(14, z)); return { x: i * P + LANE, z: k, h: 0 }; } const k = Math.min(SIZE - 14, Math.max(14, x)); return { x: k, z: j * P - LANE, h: Math.PI / 2 }; }
