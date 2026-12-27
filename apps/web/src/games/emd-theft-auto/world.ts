import { rng } from '../shell/kit.ts';
import { Solids } from '../shell/solids.ts';

/** Nonapur, without drawing. x grows to the east, z to the south. Traffic keeps left. Sea in the west and south, the reservoir behind the embankment in the north. */
export const XS = [0, 84, 168, 262, 346, 440], ZS = [0, 80, 160, 250, 330, 420, 510], ROAD = 7, WALK = 4, LANE = 3.4;
export const LAND = { x0: -58, x1: 468, z0: -46, z1: 586 };
/** Other dry places: the bridge and Mirza Point, the ferry pier, the lighthouse rock, Char Nona, the top of the sluice gate. */
export const DRY = [{ x0: 460, x1: 562, z0: 243, z1: 257 }, { x0: 556, x1: 676, z0: 196, z1: 304 }, { x0: 16, x1: 34, z0: 580, z1: 632 }, { x0: -78, x1: -50, z0: 26, z1: 54 }, { x0: -392, x1: -318, z0: 262, z1: 338 }, { x0: 196, x1: 234, z0: -74, z1: -40 }] as const;
export const dry = (x: number, z: number, r = 0) => (x > LAND.x0 + r && x < LAND.x1 - r && z > LAND.z0 + r && z < LAND.z1 - r) || DRY.some((d) => x > d.x0 + r && x < d.x1 - r && z > d.z0 + r && z < d.z1 - r);
export type Node = readonly [number, number];
export const NI = XS.length, NJ = ZS.length;
/** The park has no road through it, and the last row of the port is one long quay. */
const cut = new Set(['2,3,3,3']);
export const joined = (a: Node, b: Node) => { const [p, q] = a[0] < b[0] || a[1] < b[1] ? [a, b] : [b, a]; return b[0] >= 0 && b[1] >= 0 && b[0] < NI && b[1] < NJ && a[0] >= 0 && a[1] >= 0 && a[0] < NI && a[1] < NJ && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1 && !cut.has(`${p[0]},${p[1]},${q[0]},${q[1]}`); };
export const nexts = (a: Node): Node[] => ([[a[0] + 1, a[1]], [a[0] - 1, a[1]], [a[0], a[1] + 1], [a[0], a[1] - 1]] as Node[]).filter((b) => joined(a, b));
const close = (l: readonly number[], v: number) => { let b = 0; for (let i = 1; i < l.length; i++) if (Math.abs(l[i]! - v) < Math.abs(l[b]! - v)) b = i; return b; };
export const nearNode = (x: number, z: number): Node => [close(XS, x), close(ZS, z)];
/** Shortest way between crossings. */
export function route(a: Node, b: Node): Node[] {
  const id = (n: Node) => n[0] * 10 + n[1], cost = new Map([[id(a), 0]]), from = new Map<number, Node>(), open: Node[] = [a];
  while (open.length) { open.sort((p, q) => cost.get(id(p))! - cost.get(id(q))!); const n = open.shift()!; if (n[0] === b[0] && n[1] === b[1]) break; for (const m of nexts(n)) { const c = cost.get(id(n))! + Math.abs(XS[m[0]]! - XS[n[0]]!) + Math.abs(ZS[m[1]]! - ZS[n[1]]!); if (c < (cost.get(id(m)) ?? 1e9)) { cost.set(id(m), c); from.set(id(m), n); open.push(m); } } }
  const o: Node[] = [b]; while (o[0] !== a && !(o[0]![0] === a[0] && o[0]![1] === a[1])) { const p = from.get(id(o[0]!)); if (!p) break; o.unshift(p); } return o;
}
/** Which way may go at a crossing. 0 along z, 1 along x, -1 everybody waits. */
export const green = (i: number, j: number, t: number) => { const p = (t + ((i + j) % 2) * 9) % 18; return p < 7 ? 0 : p < 9 ? -1 : p < 16 ? 1 : -1; };
export const isRoad = (x: number, z: number, m = 0) => { const i = close(XS, x), j = close(ZS, z); if (x < -ROAD - m || x > XS.at(-1)! + ROAD + m) return z > 243 && z < 257 && x > 440 && x < 562; if (z < -ROAD - m || z > ZS.at(-1)! + ROAD + m) return false; if (Math.abs(x - XS[i]!) < ROAD + m) return true; return Math.abs(z - ZS[j]!) < ROAD + m && !(j === 3 && x > XS[2]! + ROAD && x < XS[3]! - ROAD); };
/** Nearest place on a road, in the correct lane. */
export function onRoad(x: number, z: number): { x: number; z: number; h: number } {
  const i = close(XS, x), dx = Math.abs(x - XS[i]!); let j = close(ZS, z); if (j === 3 && x > XS[2]! + ROAD && x < XS[3]! - ROAD) j = z < ZS[3]! ? 2 : 4; const dz = Math.abs(z - ZS[j]!);
  if (dx <= dz) return { x: XS[i]! + LANE, z: Math.min(ZS.at(-1)! - 14, Math.max(14, z)), h: 0 }; return { x: Math.min(XS.at(-1)! - 14, Math.max(14, x)), z: ZS[j]! - LANE, h: Math.PI / 2 };
}

export type Style = 'hotel' | 'old' | 'glass' | 'shed' | 'tin' | 'bank' | 'plain';
export type House = { x: number; z: number; w: number; d: number; h: number; style: Style; tint: number; name?: string };
export type Box = { x: number; z: number; w: number; d: number; h: number; y: number; c: string; kind: 'container' | 'crate' | 'wall' | 'stall' | 'sand' | 'tank' };
export type Prop = { x: number; z: number; kind: 'lamp' | 'palm' | 'tree' | 'signal' | 'bin' | 'cone' | 'bench' | 'umbrella'; r: number; s: number };
/** Wedges to jump from. `h` is the direction of travel. */
export type Ramp = { x: number; z: number; w: number; l: number; top: number; h: number };
export type District = 'beach' | 'old' | 'glass' | 'port' | 'tin' | 'point' | 'sea' | 'char' | 'north';
export const districts: Record<District, readonly [string, string]> = { beach: ['Neon Beach', 'নিয়ন সৈকত'], old: ['Old Town', 'পুরান শহর'], glass: ['Glass Quarter', 'কাচপাড়া'], port: ['Nona Port', 'নোনা বন্দর'], tin: ['Embankment Side', 'বাঁধের পাড়'], point: ['Mirza Point', 'মির্জা পয়েন্ট'], sea: ['The Bay', 'উপসাগর'], char: ['Char Nona', 'চর নোনা'], north: ['The Embankment', 'বাঁধ'] };
export function district(x: number, z: number): District { if (x < -300) return 'char'; if (!dry(x, z)) return 'sea'; if (x > 470) return 'point'; if (z < -7) return 'north'; if (z > ZS[5]! - 8) return 'port'; if (x < XS[1]!) return 'beach'; if (z < ZS[1]!) return 'tin'; return x < XS[3]! ? 'old' : 'glass'; }

/** Places the story needs. */
export const spots = {
  ghat: { x: 25, z: 574, h: 0 }, ferry: { x: 25, z: 640, h: Math.PI }, stall: { x: 126, z: 222, h: 0 }, stallRoad: { x: 126, z: 250, h: Math.PI / 2 }, garage: { x: 214, z: 322.5, h: 0 }, garageRoad: { x: 214, z: 330, h: Math.PI / 2 }, hashi: { x: 296, z: 309, h: 0 }, hashiRoad: { x: 303, z: 330, h: Math.PI / 2 }, hotel: { x: 13, z: 205, h: 0 }, bank: { x: 304, z: 176, h: Math.PI }, vault: { x: 296.4, z: 189, h: -Math.PI / 2 }, bankBack: { x: 304, z: 240, h: 0 }, bazaar: { x: 200, z: 104, h: 0 },
  portGate: { x: 168, z: 424, h: 0 }, c604: { x: 290, z: 470, h: 0 }, boat: { x: 9, z: 604, h: -Math.PI / 2 }, char: { x: -340, z: 300, h: 0 }, charDock: { x: -312, z: 300, h: 0 }, studio: { x: 104, z: 24, h: 0 }, mastBeach: { x: 9.5, z: 112, h: 0 }, mastClock: { x: 230, z: 214, h: 0 }, mastHill: { x: 396, z: 34, h: 0 }, tower: { x: 393, z: 205, h: 0 }, mansion: { x: 616, z: 262, h: Math.PI }, gate: { x: 215, z: -30, h: Math.PI }, dam1: { x: 204, z: -58, h: Math.PI }, dam2: { x: 215, z: -62, h: Math.PI }, dam3: { x: 226, z: -58, h: Math.PI }, damRoad: { x: 215, z: -3, h: 0 },
} as const;

function build() {
  const r = rng(604), houses: House[] = [], boxes: Box[] = [], props: Prop[] = [], pick = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)]!;
  const house = (x0: number, z0: number, x1: number, z1: number, h: number, style: Style, name?: string) => { houses.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h, style, tint: Math.floor(r() * 8), ...(name ? { name } : {}) }); }, box = (x: number, z: number, w: number, d: number, h: number, c: string, kind: Box['kind'], y = 0) => boxes.push({ x, z, w, d, h, y, c, kind });
  const cols = ['#c4412f', '#2f74a8', '#d98a2b', '#3f8f63', '#8a8f98', '#7d4a86', '#c9b48a'];
  for (let i = 0; i < NI - 1; i++) for (let j = 0; j < NJ - 1; j++) {
    const a = XS[i]! + ROAD + WALK, b = ZS[j]! + ROAD + WALK, c = XS[i + 1]! - ROAD - WALK, d = ZS[j + 1]! - ROAD - WALK, W = c - a, D = d - b, at = `${i},${j}`;
    if (at === '1,2') { // Nanu's square: houses on two sides, open to the south and east
      house(a, b, a + 15, b + 30, 11, 'old'); house(a + 16, b, a + 34, b + 14, 9, 'old'); house(a + 35, b, c, b + 15, 12, 'old'); props.push({ x: 146, z: 210, kind: 'tree', r: 0.9, s: 1.9 }); for (const [x, z] of [[118, 214], [122, 211], [131, 213]] as const) props.push({ x, z, kind: 'bench', r: 0.5, s: 1 }); continue;
    }
    if (at === '2,2' || at === '2,3') { if (at === '2,2') { house(a + 32, b + 22, a + 46, b + 36, 30, 'old', 'clock'); for (let k = 0; k < 9; k++) props.push({ x: a + 6 + (k % 3) * 30, z: b + 6 + Math.floor(k / 3) * 26, kind: 'tree', r: 0.6, s: 1.1 + r() * 0.5 }); } else { house(a + 14, b + 14, c - 18, d, 7, 'shed', 'garage'); props.push({ x: a + 5, z: d - 8, kind: 'tree', r: 0.6, s: 1.2 }); } continue; } // park with the clock tower, and the paint garage
    if (at === '3,1') { house(a + 6, b + 4, c - 6, d - 22, 26, 'glass'); continue; }
    if (at === '3,2') { // the Salt Bank: a hall one can walk into
      const t = 1, x0 = 284, x1 = 324, z0 = 178, z1 = 214, wall = (x: number, z: number, w: number, q: number) => box(x, z, w, q, 7, '#d9cfb8', 'wall'); wall((x0 + 299) / 2, z0, 299 - x0, t); wall((309 + x1) / 2, z0, x1 - 309, t); wall(x0, 196, t, 36); wall(x1, 196, t, 36); wall((x0 + 301) / 2, z1, 301 - x0, t); wall((307 + x1) / 2, z1, x1 - 307, t); wall(293, 189, 1, 10); wall(315, 189, 1, 10); for (const x of [290, 318]) for (const z of [200, 208]) box(x, z, 5, 1.6, 1.1, '#7a4a2c', 'crate'); house(a, b, 278, d, 20, 'glass'); house(329, b, c, d, 23, 'glass'); continue;
    }
    if (at === '3,3') { house(a + 6, b + 10, c - 24, d - 20, 7, 'shed', 'hashi'); house(c - 20, b, c, d, 14, 'old'); continue; }
    if (at === '4,2') { house(a + 14, b + 16, c - 14, d - 16, 92, 'glass', 'tower'); for (const x of [a + 4, c - 4]) for (let k = 0; k < 4; k++) props.push({ x, z: b + 6 + k * 18, kind: 'palm', r: 0.4, s: 1 }); continue; }
    if (at === '4,0') { box(396, 46, 20, 16, 1.2, '#7c8a5a', 'wall'); house(a, b, a + 22, d, 8, 'tin'); for (let k = 0; k < 6; k++) props.push({ x: 420 + r() * 6, z: b + 4 + k * 9, kind: 'tree', r: 0.5, s: 1 + r() * 0.5 }); continue; }
    if (at === '1,0') { house(a, b, a + 10, b + 9, 6, 'tin'); house(a + 34, b, c, d, 7, 'tin'); house(a, b + 28, a + 26, d, 7, 'tin'); box(104, 34, 8, 8, 9, '#4e6f86', 'tank'); continue; }
    if (j === 5) { // the port
      if (i === 0) { house(a, b, a + 26, b + 22, 8, 'shed', 'ghat'); house(a + 32, b + 6, c, d, 9, 'shed'); continue; }
      if (i === 4) { house(a, b, c, b + 26, 13, 'shed'); house(a, d - 24, a + 40, d, 11, 'shed'); continue; }
      for (let q = 0; q * 15 + 13 < W; q++) for (let k = 0; k * 11 + 3 < D; k++) { const x = a + 6.5 + q * 15, z = b + 2 + k * 11; if (Math.abs(x - 290) < 9 && Math.abs(z - 470) < 9) continue; if (r() < 0.16) { if (r() < 0.6) box(x - 2 + r() * 4, z, 1.6, 1.6, 1.5, '#9a6b3c', 'crate'); continue; } const n = 1 + Math.floor(r() * 2.7); for (let y = 0; y < n; y++) box(x, z, 12, 2.5, 2.6, pick(cols), 'container', y * 2.6); }
      if (i === 3) box(290, 474, 12, 2.5, 2.6, '#26736d', 'container'); continue;
    }
    if (i === 0) { // neon beach
      const s = j === 2 ? 3 : 2; for (let k = 0; k < s; k++) { const z0 = b + (D / s) * k, z1 = b + (D / s) * (k + 1) - 5; house(a + (j === 2 && k === 1 ? 9 : 0), z0, a + 24, z1, 16 + r() * 30, 'hotel', j === 2 && k === 1 ? 'sagarika' : undefined); house(a + 32, z0, c, z1, 9 + r() * 14, 'hotel'); } continue;
    }
    if (j === 0) { for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) if (r() > 0.14) { const w = W / 4, e = D / 3; house(a + q * w + 1, b + k * e + 1 + r(), a + (q + 1) * w - 1 - r() * 2, b + (k + 1) * e - 1.4, 3.6 + r() * 2.6, 'tin'); } continue; }
    if (i < 3) { const n = Math.round(W / 17), m = Math.round(D / 17), bz = at === '2,1' || at === '2,0'; for (let q = 0; q < n; q++) for (let k = 0; k < m; k++) { if (q > 0 && q < n - 1 && k > 0 && k < m - 1) continue; const w = W / n, e = D / m, g = 0.3 + r() * 0.9; if (bz && q === 1) continue; house(a + q * w + g, b + k * e + g, a + (q + 1) * w - g, b + (k + 1) * e - g, 7 + r() * 12, 'old'); } if (at === '2,1') for (let k = 0; k < 7; k++) { box(a + 24, b + 6 + k * 8, 3, 2.4, 2.4, pick(['#d8493a', '#f2b632', '#2f9a86', '#3a6fb0']), 'stall'); } continue; }
    { const n = W > 80 ? 3 : 2; for (let q = 0; q < n; q++) for (let k = 0; k < 2; k++) { const w = W / n, e = D / 2, tall = i === 4 ? 1.15 : 1; house(a + q * w + (q ? 3 : 0), b + k * e + (k ? 3 : 0), a + (q + 1) * w - (q < n - 1 ? 3 : 0), b + (k + 1) * e - (k ? 0 : 3), (18 + r() * 40) * tall, 'glass'); } }
  }
  // Mirza Point, the ferry pier, the lighthouse, Char Nona, the sluice gate
  house(596, 226, 640, 250, 11, 'bank', 'mansion'); for (const z of [200, 300]) box(616, z, 116, 1, 2.4, '#e8e0cf', 'wall'); box(672, 250, 1, 100, 2.4, '#e8e0cf', 'wall'); box(560, 219, 1, 40, 2.4, '#e8e0cf', 'wall'); box(560, 281, 1, 40, 2.4, '#e8e0cf', 'wall'); for (const [x, z] of [[576, 240], [576, 262], [588, 214], [588, 288], [650, 214], [650, 288]] as const) props.push({ x, z, kind: 'palm', r: 0.4, s: 1.2 });
  house(-68, 36, -60, 44, 24, 'plain', 'light'); house(-356, 286, -346, 294, 4, 'tin', 'hut'); for (let k = 0; k < 12; k++) props.push({ x: -386 + r() * 60, z: 268 + r() * 64, kind: 'palm', r: 0.4, s: 0.9 + r() * 0.5 }); house(212, -73, 218, -67, 7, 'shed', 'sluice');
  for (const [x, z, w, d] of [[199, -42, 4, 1.4], [230, -42, 4, 1.4], [207, -48, 1.6, 1.6], [222, -50, 1.6, 1.6], [215, -44, 5, 1.2], [201, -52, 1.6, 1.6], [229, -54, 1.6, 1.6]] as const) box(x, z, w, d, 1.2, '#b9a26f', 'sand');
  // cover around Nanu's stall and in the port
  box(126, 216, 3.2, 1.5, 2.2, '#c2342f', 'stall'); box(114, 224, 2.4, 1.2, 1.2, '#9a6b3c', 'crate'); box(138, 225, 2.4, 1.2, 1.2, '#9a6b3c', 'crate'); box(126, 230, 3, 1, 1.1, '#9a6b3c', 'crate'); for (const [x, z] of [[176, 428], [250, 505], [262, 520], [300, 520], [330, 520]] as const) box(x, z, 2, 2, 1.6, '#9a6b3c', 'crate');
  // the edge of the port and the embankment wall
  for (let x = 70; x < 460; x += 26) if (Math.abs(x - 215) > 30) props.push({ x, z: 578, kind: 'cone', r: 0.3, s: 1 });
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ - 1; j++) { const n = Math.floor((ZS[j + 1]! - ZS[j]!) / 26); for (let k = 0; k < n; k++) props.push({ x: XS[i]! + (k % 2 ? 1 : -1) * (ROAD + 0.9), z: ZS[j]! + 16 + k * 26, kind: 'lamp', r: 0.22, s: 1 }); }
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI - 1; i++) { if (j === 3 && i === 2) continue; const n = Math.floor((XS[i + 1]! - XS[i]!) / 30); for (let k = 0; k < n; k++) props.push({ x: XS[i]! + 18 + k * 30, z: ZS[j]! + (k % 2 ? 1 : -1) * (ROAD + 0.9), kind: 'lamp', r: 0.22, s: 1 }); }
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) props.push({ x: XS[i]! - ROAD - 1, z: ZS[j]! - ROAD - 1, kind: 'signal', r: 0.22, s: 1 });
  for (let z = -30; z < 500; z += 14) { props.push({ x: -ROAD - 4 - r() * 2, z, kind: 'palm', r: 0.4, s: 0.9 + r() * 0.4 }); if (r() > 0.35) props.push({ x: -26 - r() * 10, z: z + 6, kind: r() > 0.5 ? 'umbrella' : 'palm', r: 0.4, s: 1 }); }
  for (let k = 0; k < 90; k++) { const x = XS[Math.floor(r() * NI)]! + (r() > 0.5 ? 1 : -1) * (ROAD + 2.6), z = 14 + r() * 480; if (ZS.some((q) => Math.abs(q - z) < 13) || x < 0 || x > 445) continue; props.push({ x, z, kind: k % 3 ? 'bin' : 'bench', r: 0.4, s: 1 }); }
  for (let x = 30; x < 440; x += 22) if (Math.abs(x - 215) > 26) props.push({ x, z: -16 - r() * 4, kind: 'tree', r: 0.6, s: 0.8 + r() * 0.6 });
  const ramps: Ramp[] = [{ x: -30, z: 330, w: 6, l: 9, top: 2.2, h: 0 }, { x: 100, z: 566, w: 6, l: 10, top: 2.6, h: Math.PI / 2 }, { x: 330, z: 560, w: 6, l: 10, top: 3, h: -Math.PI / 2 }, { x: 60, z: -28, w: 6, l: 9, top: 2.4, h: Math.PI / 2 }, { x: 520, z: 250, w: 6, l: 9, top: 2.4, h: Math.PI / 2 }, { x: 452, z: 180, w: 5, l: 9, top: 2.4, h: 0 }];
  return { houses, boxes, props, ramps };
}
export const { houses, boxes, props, ramps } = build();
export const solids = new Solids();
for (const h of houses) solids.add({ x: h.x, z: h.z, hx: h.w / 2, hz: h.d / 2, y0: 0, y1: h.h, tag: 'house' });
for (const b of boxes) solids.add({ x: b.x, z: b.z, hx: b.w / 2, hz: b.d / 2, y0: b.y, y1: b.y + b.h, tag: b.kind });
/** Height of the ground: flat, except on ramps. */
export function ground(x: number, z: number): number { for (const r of ramps) { const dx = x - r.x, dz = z - r.z, s = Math.sin(r.h), c = Math.cos(r.h), f = dx * s + dz * c, w = dx * c - dz * s; if (Math.abs(w) < r.w / 2 && f > -r.l / 2 && f < r.l / 2) return ((f + r.l / 2) / r.l) * r.top; } return 0; }
/** Is a circle inside a wall? Things one can drive over do not count. */
export function blocked(x: number, z: number, r: number): boolean { let b = false; solids.near(x, z, r, (s) => { if (s.y0 < 1.4 && Math.abs(x - s.x) < s.hx + r && Math.abs(z - s.z) < s.hz + r) b = true; }); return b; }
export function clear(x0: number, z0: number, x1: number, z1: number, r = 1): boolean { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2.5); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; if (blocked(x, z, r) || !dry(x, z)) return false; } return true; }
/** Shops of the free roam. */
export const shops = [{ id: 'food', x: spots.stall.x, z: spots.stall.z, r: 5, cost: 20 }, { id: 'paint', x: spots.garage.x, z: 323, r: 6, cost: 100 }, { id: 'ammo', x: 200, z: 88, r: 5, cost: 60 }] as const;
/** Small sacks of salt hidden around the city. */
export const sacks: readonly (readonly [number, number])[] = [[-64, 50], [-48, 200], [-50, 470], [20, 628], [124, 72], [52, 117.5], [180, 215], [252, 300], [246, 172], [100, 300], [308, 314], [420, 170], [384, 62], [452, 330], [570, 206], [668, 296], [456, 560], [84, 540], [232, -44], [-384, 330]];
