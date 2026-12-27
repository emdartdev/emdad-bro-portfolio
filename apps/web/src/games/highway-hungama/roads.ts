import { clamp, rng } from '../shell/kit.ts';

/** The highway as numbers: where it goes, how high it is and what lies on it. No drawing here. `d` is metres from the middle, positive to the left, and Bangladesh drives on the left. */
export const lands = ['village', 'mustard', 'haor', 'sal', 'tea', 'town', 'flyover', 'bridge'] as const;
export type Land = (typeof lands)[number];
/** Half the asphalt, and the strip of dirt beside it that a bike can still ride on. */
export const HALF = 6.2, DIRT = 2.6, SEA = -1.75;
const STEP = 2, TAU = Math.PI * 2;
/** wind: how far it turns away from straight. quick: how short the bends are. roll: how high its slopes are. hump: metres between small bridges. deck: it stands in the air. */
type Shape = { wind: number; quick: number; roll: number; wave: number; hump: number; deck: number; up: number };
export const shape: Record<Land, Shape> = {
  village: { wind: 0.34, quick: 1, roll: 0.25, wave: 210, hump: 520, deck: 0, up: 0 }, mustard: { wind: 0.4, quick: 0.8, roll: 0.35, wave: 260, hump: 390, deck: 0, up: 0 }, haor: { wind: 0.55, quick: 0.75, roll: 0.15, wave: 300, hump: 430, deck: 0, up: 0 }, sal: { wind: 0.72, quick: 1.25, roll: 1.5, wave: 170, hump: 0, deck: 0, up: 1.2 },
  tea: { wind: 0.86, quick: 1.35, roll: 5.4, wave: 150, hump: 0, deck: 0, up: 5 }, town: { wind: 0.26, quick: 1, roll: 0.12, wave: 260, hump: 0, deck: 0, up: 0 }, flyover: { wind: 0.5, quick: 0.95, roll: 0.9, wave: 190, hump: 0, deck: 1, up: 9.5 }, bridge: { wind: 0.2, quick: 0.55, roll: 0.7, wave: 420, hump: 0, deck: 1, up: 13 },
};
export type Hole = { s: number; d: number; r: number };
export type Ramp = { s: number; d: number };
/** Somebody who wants to cross: a cow, a goat, a dog or a hen with her chicks. `side` is where it comes from. */
export type Cross = { s: number; side: 1 | -1; kind: 'cow' | 'goat' | 'dog' | 'hen'; v: number };
export type Course = { seed: number; lands: readonly (readonly [Land, number])[]; holes?: number; ramps?: number; cross?: number; /** Metres from the start to the railway gate. */ rail?: number };
export type Road = { len: number; n: number; x: Float32Array; z: Float32Array; y: Float32Array; h: Float32Array; k: Float32Array; parts: { land: Land; s0: number; s1: number }[]; holes: Hole[]; ramps: Ramp[]; cross: Cross[]; humps: number[]; rail: number; seed: number; /** What the drawing calls the middle of the world. It moves along on a long road. */ ox: number; oz: number };
export type Point = { x: number; y: number; z: number; yaw: number; pitch: number; k: number };
const soft = (v: number) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
const BLEND = 110;

/** The two lands at a place, and how far we are from the first to the second. */
export function landAt(r: Pick<Road, 'parts'>, s: number): readonly [Land, Land, number] {
  const p = r.parts; let i = 0; while (i < p.length - 1 && s >= p[i]!.s1) i++; const a = p[i]!; if (i < p.length - 1 && s > a.s1 - BLEND / 2) return [a.land, p[i + 1]!.land, soft((s - a.s1 + BLEND / 2) / BLEND)]; if (i > 0 && s < a.s0 + BLEND / 2) return [p[i - 1]!.land, a.land, soft((s - a.s0 + BLEND / 2) / BLEND)]; return [a.land, a.land, 0];
}
const both = (r: Pick<Road, 'parts'>, s: number, f: (l: Land) => number) => { const [a, b, k] = landAt(r, s); return a === b || k <= 0 ? f(a) : k >= 1 ? f(b) : f(a) * (1 - k) + f(b) * k; };
/** 0 on the ground, 1 on a bridge or a flyover. */
export const deckAt = (r: Pick<Road, 'parts'>, s: number) => both(r, s, (l) => shape[l].deck);

export function makeRoad(c: Course): Road {
  const parts: Road['parts'] = []; let at = 0; for (const [land, l] of c.lands) { parts.push({ land, s0: at, s1: at + l }); at += l; } const len = at, n = Math.ceil((len + 900) / STEP) + 1, A = () => new Float32Array(n), x = A(), y = A(), z = A(), h = A(), k = A(), q = rng(c.seed * 7919 + 13), p = [q() * TAU, q() * TAU, q() * TAU, q() * TAU, q() * TAU], R = { parts }, humps: number[] = [];
  for (const w of parts) { const g = shape[w.land].hump; if (g) for (let s = w.s0 + g * (0.5 + q() * 0.3); s < w.s1 - 90; s += g * (0.75 + q() * 0.5)) if (s > 220 && !(c.rail && Math.abs(s - c.rail) < 90)) humps.push(s); }
  let far = 0, wv = p[3]!; for (let i = 0; i < n; i++) {
    const s = i * STEP, w = both(R, s, (l) => shape[l].wind), quick = both(R, s, (l) => shape[l].quick), start = soft((s - 40) / 260), calm = c.rail ? 1 - 0.85 * Math.exp(-Math.pow((s - c.rail) / 130, 2)) : 1; far += (STEP * quick) / 1; h[i] = w * start * calm * (0.58 * Math.sin(far / 118 + p[0]!) + 0.34 * Math.sin(far / 61 + p[1]!) + 0.08 * Math.sin(far / 33 + p[2]!));
    const roll = both(R, s, (l) => shape[l].roll), wave = both(R, s, (l) => shape[l].wave), up = both(R, s, (l) => shape[l].up); wv += (STEP / wave) * TAU; let v = up + roll * start * (0.7 * Math.sin(wv) + 0.3 * Math.sin(wv * 2.3 + p[4]!)); for (const u of humps) { const g = (s - u) / 12; if (Math.abs(g) < 4) v += 1.55 * Math.exp(-g * g); } y[i] = v;
    if (i) { const m = (h[i]! + h[i - 1]!) / 2; x[i] = x[i - 1]! + Math.sin(m) * STEP; z[i] = z[i - 1]! + Math.cos(m) * STEP; k[i] = (h[i]! - h[i - 1]!) / STEP; }
  }
  const road: Road = { len, n, x, y, z, h, k, parts, holes: [], ramps: [], cross: [], humps, rail: c.rail ?? 0, seed: c.seed, ox: 0, oz: 0 }, free = (s: number, g: number) => humps.every((u) => Math.abs(u - s) > g) && !(c.rail && Math.abs(c.rail - s) < g + 20);
  if (c.holes) for (let s = 260; s < len - 120; s += c.holes * (0.6 + q() * 0.8)) if (deckAt(road, s) < 0.05 && free(s, 24)) { const m = 1 + Math.floor(q() * 3), d = (q() - 0.5) * 9; for (let i = 0; i < m; i++) road.holes.push({ s: s + i * (3 + q() * 4), d: clamp(d + (q() - 0.5) * 3.4, -5, 5), r: 0.45 + q() * 0.4 }); }
  if (c.ramps) for (let s = 420; s < len - 260; s += c.ramps * (0.7 + q() * 0.6)) if (free(s, 60)) road.ramps.push({ s, d: q() < 0.6 ? 4 : -4 });
  if (c.cross) for (let s = 340; s < len - 200; s += c.cross * (0.6 + q() * 0.8)) if (deckAt(road, s) < 0.05 && free(s, 40)) { const u = q(), kind = u < 0.4 ? 'cow' : u < 0.62 ? 'goat' : u < 0.8 ? 'dog' : 'hen'; road.cross.push({ s, side: q() < 0.5 ? 1 : -1, kind, v: kind === 'cow' ? 1.5 : kind === 'goat' ? 2.2 : kind === 'dog' ? 3.4 : 1.9 }); }
  return road;
}
const lerp = (a: Float32Array, i: number, f: number) => a[i]! + (a[i + 1]! - a[i]!) * f;
/** A place on the road: `s` metres from the start, `d` metres to the left of the middle. */
export function place(r: Road, s: number, d = 0): Point {
  const u = clamp(s / STEP, 0, r.n - 2.001), i = Math.floor(u), f = u - i, yaw = lerp(r.h, i, f), over = s < 0 ? s : 0, c = Math.cos(yaw), sn = Math.sin(yaw); return { x: lerp(r.x, i, f) + c * d + sn * over - r.ox, y: lerp(r.y, i, f), z: lerp(r.z, i, f) - sn * d + c * over - r.oz, yaw, pitch: Math.atan2(r.y[i + 1]! - r.y[i]!, STEP), k: lerp(r.k, i, f) };
}
export const roadY = (r: Road, s: number) => { const u = clamp(s / STEP, 0, r.n - 2.001), i = Math.floor(u); return lerp(r.y, i, u - i); };
export const bend = (r: Road, s: number) => r.k[clamp(Math.round(s / STEP), 0, r.n - 1)]!;

/* ---------- the land beside it */
const wob = (x: number, z: number) => Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.037) * 0.55 + Math.sin(x * 0.011 - z * 0.017) * 0.45;
/** How high the open land is, `D` metres beside the dirt. `y` is the road there. */
function open(l: Land, s: number, d: number, D: number, y: number): number {
  const n = wob(s, d); switch (l) {
    case 'village': return -0.85 + n * 0.12; case 'mustard': return -1.2 + n * 0.12; case 'haor': return -2.9 + clamp(n * 3 - 0.9, 0, 1.6);
    case 'sal': return y - 0.2 + n * 0.9 + Math.min(4.5, D * 0.035) * Math.sin(s * 0.012 + (d > 0 ? 0 : 2));
    case 'tea': { const e = d > 0 ? Math.sin(s * 0.0083) : -Math.sin(s * 0.0083 + 0.9), far = Math.min(1, D / 46); return Math.max(y * 0.4 - 3 - D * 0.02, y - 0.35 + far * (e * 11 + 5) + n * 2.4 * far + Math.max(0, D - 90) * 0.16 * (0.75 + 0.5 * Math.sin(s * 0.006 + d * 0.004))); }
    case 'town': return y - 0.12; case 'flyover': return -0.2; default: return -9 + (D > 300 ? 9.5 : 0);
  }
}
/** The ground at a place beside the road. The first metres are the neat edge of the road, then the land takes over. */
export function groundY(r: Road, s: number, d: number, y = roadY(r, s)): number { const D = Math.max(0, Math.abs(d) - HALF - DIRT), [a, b, k] = landAt(r, s), one = open(a, s, d, D, y), land = a === b ? one : one * (1 - k) + open(b, s, d, D, y) * k, deck = a === b ? shape[a].deck : shape[a].deck * (1 - k) + shape[b].deck * k, near = y - 0.06, slope = near + (land - near) * soft(D / 7.5); return slope + (land - slope) * soft(deck * 3); }
/** The same place in the world. Far from the road the strips run along x, so they can never cross each other, whatever the bends do. */
export function land(r: Road, s: number, d: number): { x: number; y: number; z: number; yaw: number } { const p = place(r, s, 0), b = soft((Math.abs(d) - 14) / 46), a = p.yaw * (1 - b); return { x: p.x + Math.cos(a) * d, y: groundY(r, s, d, p.y), z: p.z - Math.sin(a) * d, yaw: p.yaw }; }
