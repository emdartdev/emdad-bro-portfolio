import * as THREE from 'three';
import type { Two } from '../guides.ts';
import { clamp, rng } from '../shell/kit.ts';

/** Six roads. Each one is a ring: a radius with waves added to it, so any point of the land knows how far the road is without searching. */
export type TrackId = 'beach' | 'city' | 'hills' | 'delta' | 'harbour' | 'pass';
type Shape = { name: Two; line: Two; r: number; bumps: readonly (readonly [number, number, number])[]; rise: number; wob: number; w: number; seed: number; /** Part of the ring, in turns of the clock, that runs over a bridge. */ bridge?: readonly [number, number] };
export const shapes: Record<TrackId, Shape> = {
  beach: { name: ['Marine Drive', 'মেরিন ড্রাইভ'], line: ['Sea on one side, hotels on the other', 'এক পাশে সাগর, আরেক পাশে হোটেল'], r: 330, bumps: [[2, 70, 0.4], [3, 46, 1.9], [5, 20, 0.7]], rise: 5, wob: 0.3, w: 9.5, seed: 11 },
  city: { name: ['Old Town Rain', 'পুরান শহরের বৃষ্টি'], line: ['Neon, puddles and tight corners', 'নিয়ন, জমা পানি আর চাপা মোড়'], r: 270, bumps: [[2, 52, 2.2], [3, 50, 0.3], [4, 34, 1.4], [6, 11, 2]], rise: 3, wob: 0.35, w: 8.5, seed: 23 },
  hills: { name: ['Tea Hill', 'চা-পাহাড়'], line: ['Green slopes and big jumps', 'সবুজ ঢাল আর লম্বা লাফ'], r: 310, bumps: [[2, 60, 1.1], [3, 40, 2.8], [5, 30, 0.2], [7, 9, 1]], rise: 24, wob: 0.35, w: 9, seed: 37 },
  delta: { name: ['Mangrove Causeway', 'সুন্দরী বাঁধ'], line: ['A thin road through water and roots', 'পানি আর শেকড়ের মাঝে সরু পথ'], r: 320, bumps: [[2, 84, 0.9], [3, 30, 2.2], [4, 22, 0.1], [7, 7, 2]], rise: 2, wob: 0.5, w: 8.5, seed: 53, bridge: [0.56, 0.68] },
  harbour: { name: ['Harbour Ring', 'বন্দর চক্কর'], line: ['Cranes, containers and wide concrete', 'ক্রেন, কনটেইনার আর চওড়া কংক্রিট'], r: 285, bumps: [[2, 40, 0], [4, 46, 0.6], [6, 12, 1.3]], rise: 0.8, wob: 0.3, w: 10.5, seed: 71 },
  pass: { name: ['Cloud Pass', 'মেঘের গিরিপথ'], line: ['Above the clouds, over the long bridge', 'মেঘের ওপরে, লম্বা সেতু পেরিয়ে'], r: 350, bumps: [[2, 64, 2.6], [3, 62, 0.9], [5, 26, 2], [7, 9, 0.3]], rise: 42, wob: 0.1, w: 9, seed: 89, bridge: [0.3, 0.42] },
};
export const trackIds = Object.keys(shapes) as TrackId[];
const DS = 3, TAU = Math.PI * 2;
export const radius = (o: Shape, a: number) => o.bumps.reduce((n, [f, h, p]) => n + Math.sin(a * f + p) * h, o.r);
const slope = (o: Shape, a: number) => o.bumps.reduce((n, [f, h, p]) => n + Math.cos(a * f + p) * h * f, 0);
const height = (o: Shape, a: number) => 2.4 + o.rise * (0.5 + 0.5 * Math.sin(a * 2 + 1)) + o.rise * o.wob * Math.sin(a * 5) + o.rise * o.wob * 0.95;
export type Road = { id: TrackId; n: number; len: number; w: number; x: Float32Array; y: Float32Array; z: Float32Array; yaw: Float32Array; k: Float32Array; ramps: { s: number; d: number }[]; cans: { s: number; d: number; off: number }[] };
export type Place = { x: number; y: number; z: number; yaw: number; pitch: number; k: number };
export function makeRoad(id: TrackId): Road {
  const o = shapes[id], pts: THREE.Vector3[] = [], N = 72; for (let i = 0; i < N; i++) { const a = (i / N) * TAU, r = radius(o, a); pts.push(new THREE.Vector3(Math.sin(a) * r, height(o, a), Math.cos(a) * r)); }
  const c = new THREE.CatmullRomCurve3(pts, true); c.arcLengthDivisions = 2400; const len0 = c.getLength(), n = Math.round(len0 / DS), at = c.getSpacedPoints(n), f = () => new Float32Array(n), t: Road = { id, n, len: n * DS, w: o.w, x: f(), y: f(), z: f(), yaw: f(), k: f(), ramps: [], cans: [] };
  for (let i = 0; i < n; i++) { const p = at[i]!, q = at[(i + 1) % n]!; t.x[i] = p.x; t.y[i] = p.y; t.z[i] = p.z; t.yaw[i] = Math.atan2(q.x - p.x, q.z - p.z); }
  for (let i = 0; i < n; i++) t.k[i] = wrap(t.yaw[(i + 1) % n]! - t.yaw[(i - 1 + n) % n]!) / (2 * DS);
  const R = rng(o.seed); for (let j = 0; j < 4; j++) { let best = 0, low = 9; const from = Math.floor(((j + 0.2) / 4) * n); for (let i = from; i < from + n * 0.16; i++) { let k = 0; for (let m = -4; m < 22; m++) k = Math.max(k, Math.abs(t.k[(i + m + n) % n]!)); if (k < low) { low = k; best = i % n; } } t.ramps.push({ s: best * DS, d: (R() - 0.5) * o.w * 0.9 }); }
  for (let s = 90; s < t.len - 40; s += 75 + R() * 40) t.cans.push({ s, d: (R() - 0.5) * o.w * 1.5, off: 0 }); return t;
}
export const wrap = (a: number) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
/** A point on the road `s` metres on and `d` metres to the right of the middle. Right is always away from the centre of the ring. */
export function place(t: Road, s: number, d = 0): Place { const u = (((s % t.len) + t.len) % t.len) / DS, i = Math.floor(u) % t.n, j = (i + 1) % t.n, f = u - Math.floor(u), yaw = t.yaw[i]! + wrap(t.yaw[j]! - t.yaw[i]!) * f, L = (a: Float32Array) => a[i]! + (a[j]! - a[i]!) * f; return { x: L(t.x) - Math.cos(yaw) * d, y: L(t.y), z: L(t.z) + Math.sin(yaw) * d, yaw, pitch: Math.atan2(t.y[j]! - t.y[i]!, DS), k: L(t.k) }; }

/* ---------- the land around a road */
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wave = (x: number, z: number) => Math.sin(x * 0.013 + 1.3) * Math.cos(z * 0.017 - 0.6) + 0.5 * Math.sin(x * 0.031 + z * 0.027) + 0.28 * Math.sin(x * 0.07 - z * 0.055 + 2);
/** Which part of the ring, 0 to 1. */
export const partOf = (x: number, z: number) => { const a = Math.atan2(x, z) / TAU; return a < 0 ? a + 1 : a; };
/** 1 on a bridge, 0 away from it. */
export const onBridge = (id: TrackId, x: number, z: number) => { const b = shapes[id].bridge; if (!b) return 0; const p = partOf(x, z); return smooth(b[0], b[0] + 0.012, p) * (1 - smooth(b[1] - 0.012, b[1], p)); };
/** How far a point is from the middle of the road (outside of the ring is positive), and how high the road is there. */
export function near(id: TrackId, x: number, z: number): { d: number; y: number } { const o = shapes[id], a = Math.atan2(x, z), r = Math.hypot(x, z), R = radius(o, a); return { d: (r - R) / Math.hypot(1, slope(o, a) / Math.max(80, R)), y: height(o, a) }; }
export const SEA = 0;
/** The height of the land. The road itself always lies a little above it. */
export function landY(id: TrackId, x: number, z: number): number {
  const { d, y } = near(id, x, z), w = shapes[id].w, D = Math.abs(d) - w, n = wave(x, z), out = d > 0, base = y - 0.18;
  if (id === 'beach') return out ? base - (base + 3.6) * smooth(3, 46, D) + n * 0.4 * smooth(2, 14, D) : base + smooth(24, 170, D) * (9 + n * 8) + n * 0.3 * smooth(3, 12, D);
  if (id === 'city') return base - (out ? 0 : smooth(40, 120, D) * 1.5);
  if (id === 'hills') return base + (out ? -smooth(4, 90, D) * 16 + smooth(110, 260, D) * (34 + n * 26) : smooth(3, 95, D) * (17 + n * 10)) + n * 1.4 * smooth(4, 22, D);
  if (id === 'delta') { const b = onBridge(id, x, z), isle = smooth(0.12, 0.7, n) * 3.6 * smooth(10, 34, D); return Math.max(-2.6, (base - (base + 2.6) * smooth(2, 11, D)) * (1 - b) - 2.6 * b + isle * (1 - b)); }
  if (id === 'harbour') return out && D > 46 ? -5 : base;
  const b = onBridge(id, x, z), cut = b * (y + 14); return base - cut + (out ? -smooth(3, 120, D) * (30 + y * 0.6) * (1 - b) : smooth(3, 90, D) * (44 + n * 22) * (1 - b * 0.9)) + n * 3 * smooth(6, 30, D);
}
