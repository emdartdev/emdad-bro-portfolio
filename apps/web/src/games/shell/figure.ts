import * as THREE from 'three';
import { ink, Mold, toon } from './mold.ts';

/* ---------- poses: plain numbers, so blending two poses is blending two lists */
export type Pose = number[];
type Limb = readonly [number, number?, number?, number?];
/**
 * Degrees, and positive is always the natural direction: arms and legs forward, elbows and knees bent.
 * hip/sp: forward, turn, side. hd: nod, turn. arms: forward, out, twist, elbow. legs: forward, out, knee, toe. y, z: metres. free: 1 when the feet do not hold the body up.
 */
export type Bend = { y?: number; z?: number; hip?: Limb; sp?: Limb; hd?: Limb; la?: Limb; ra?: Limb; ll?: Limb; rl?: Limb; free?: number };
const D = Math.PI / 180, N = 27, AT = { hip: 2, sp: 5, hd: 8, la: 10, ra: 14, ll: 18, rl: 22 } as const;
export const REST: Pose = Array.from({ length: N }, () => 0); REST[11] = REST[15] = 8 * D; REST[13] = REST[17] = 12 * D; REST[19] = REST[23] = 3 * D;
export function pose(o: Bend, base: Pose = REST): Pose {
  const p = [...base]; if (o.y !== undefined) p[0] = o.y; if (o.z !== undefined) p[1] = o.z; if (o.free !== undefined) p[26] = o.free;
  for (const k of Object.keys(AT) as (keyof typeof AT)[]) o[k]?.forEach((v, i) => { if (v !== undefined) p[AT[k] + i] = v * D; }); return p;
}
export const mix = (a: Pose, b: Pose, k: number): Pose => a.map((v, i) => v + (b[i]! - v) * k);
/** Upper body from one pose, legs and hips from another. */
export const upper = (top: Pose, legs: Pose): Pose => legs.map((v, i) => (i >= 5 && i < 18 ? top[i]! : v));
/** Key poses with times from 0 to 1. */
export function clip(keys: readonly (readonly [number, Pose])[], t: number): Pose { let i = 0; while (i < keys.length - 2 && t > keys[i + 1]![0]) i++; const [a, p] = keys[i]!, [b, q] = keys[Math.min(i + 1, keys.length - 1)]!, k = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1; return mix(p, q, k * k * (3 - 2 * k)); }
/** `ph` goes round once per two steps; `k` is 0 for a walk and 1 for a sprint. */
export function run(ph: number, k: number): Pose {
  const s = Math.sin(ph), c = Math.cos(ph), leg = 24 + 26 * k, arm = 20 + 34 * k, bend = 22 + 66 * k;
  return pose({ y: Math.abs(c) * 0.03 * (0.4 + k), hip: [3 + 9 * k, s * 7, 0], sp: [2 + 7 * k, -s * 13, 0], hd: [-6 * k, s * 5], la: [-s * arm, 7 + 5 * k, 0, 18 + 68 * k], ra: [s * arm, 7 + 5 * k, 0, 18 + 68 * k], ll: [s * leg + 5 * k, 2, 8 + Math.max(0, -c) * bend, Math.max(0, -s) * 28], rl: [-s * leg + 5 * k, 2, 8 + Math.max(0, c) * bend, Math.max(0, s) * 28] });
}
export const poses = {
  aim: pose({ sp: [6, -26, 0], hd: [4, 24], ra: [70, 4, 0, 62], la: [84, -26, 0, 26], ll: [14, 6, 14], rl: [-12, 6, 10] }),
  pistol: pose({ sp: [4, -8, 0], hd: [2, 8], ra: [88, -8, 0, 6], la: [82, -20, 0, 26], ll: [12, 6, 12], rl: [-10, 6, 8] }),
  carry: pose({ sp: [3, -10, 0], hd: [0, 8], ra: [30, 12, 0, 76], la: [48, -18, 0, 62] }),
  crouch: pose({ sp: [18, 0, 0], ll: [86, 10, 104], rl: [16, 8, 96, 30] }),
  jump: pose({ sp: [4, 0, 0], la: [40, 50, 0, 40], ra: [40, 50, 0, 40], ll: [50, 6, 70], rl: [-8, 6, 40, 30], free: 1 }),
  fall: pose({ la: [30, 80, 0, 30], ra: [30, 80, 0, 30], ll: [22, 12, 30], rl: [-6, 10, 30, 20], free: 1 }),
  dive: pose({ free: 1, hip: [84, 0, 0], sp: [-12, 0, 0], hd: [-28, 0], la: [30, 78, 0, 30], ra: [30, 78, 0, 30], ll: [-8, 16, 30], rl: [-8, 16, 30] }),
  hang: pose({ free: 1, la: [168, 14, 0, 20], ra: [168, 14, 0, 20], ll: [16, 6, 24], rl: [4, 6, 18] }),
  hurt: pose({ hip: [-6, 0, 0], sp: [-20, 16, 0], hd: [-22, 0], la: [18, 34, 0, 50], ra: [30, 30, 0, 60], ll: [18, 8, 16], rl: [-20, 8, 16] }),
  fly: pose({ free: 1, y: -0.35, hip: [-70, 0, 0], sp: [-14, 0, 0], hd: [-20, 0], la: [60, 60, 0, 20], ra: [70, 60, 0, 20], ll: [30, 10, 30], rl: [50, 10, 40] }),
  down: pose({ free: 1, y: -0.8, hip: [-88, 0, 0], sp: [-2, 0, 0], hd: [6, 14], la: [6, 62, 0, 16], ra: [10, 50, 0, 24], ll: [4, 12, 8], rl: [16, 10, 30] }),
  up: pose({ hip: [30, 0, 0], sp: [26, 0, 0], la: [40, 12, 0, 10], ra: [20, 20, 0, 40], ll: [96, 8, 110], rl: [30, 8, 110, 30] }),
  cheer: pose({ sp: [-8, 0, 0], hd: [-12, 0], la: [158, 24, 0, 24], ra: [172, 14, 0, 12], ll: [4, 8, 4], rl: [-4, 8, 4] }),
  sit: pose({ free: 1, y: -0.32, sp: [4, 0, 0], la: [58, 4, 0, 24], ra: [58, 4, 0, 24], ll: [82, 9, 84], rl: [82, 9, 84] }),
  throwBack: pose({ sp: [-10, -36, 0], hd: [0, 30], ra: [150, 20, 0, 80], la: [70, 10, 0, 20], ll: [20, 6, 14], rl: [-18, 6, 14] }),
  throwGo: pose({ sp: [22, 26, 0], hd: [0, -20], ra: [60, 0, 0, 10], la: [-10, 30, 0, 40], ll: [26, 6, 24], rl: [-22, 6, 10, 20] }),
};

/* ---------- clothes */
export type Hair = 'short' | 'spike' | 'long' | 'tail' | 'bun' | 'bald' | 'curly' | 'mohawk';
export type Hat = 'none' | 'cap' | 'helmet' | 'band' | 'turban' | 'straw' | 'visor' | 'bucket';
export type Outfit = {
  skin: string; hair: string; style?: Hair; hat?: Hat; hatC?: string; top: string; sleeve?: 'long' | 'short' | 'none'; legs: string; shorts?: boolean; lungi?: boolean; shoe?: string; glove?: string; belt?: string;
  vest?: string; scarf?: string; pack?: string; beard?: string; glasses?: string; stripe?: string; bulk?: number; tall?: number; woman?: boolean; robot?: string;
};
export const skins = ['#8a5a3c', '#a06a48', '#b98058', '#c99670', '#75492f'];
const bonesAt = [[0, 0.95, 0], [0, 1.06, 0], [0, 1.5, 0], [0.205, 1.42, 0], [0.235, 1.13, 0], [-0.205, 1.42, 0], [-0.235, 1.13, 0], [0.1, 0.92, 0], [0.1, 0.5, 0], [-0.1, 0.92, 0], [-0.1, 0.5, 0], [0.1, 0.09, 0], [-0.1, 0.09, 0]] as const, parent = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 8, 10] as const;

function body(o: Outfit, seg: number): THREE.BufferGeometry {
  const m = new Mold(true), { skin, top, legs } = o, w = o.bulk ?? 1, bot = o.robot, sl = o.sleeve ?? 'short', shoe = o.shoe ?? '#2b2733', glove = o.glove ?? skin, hipW = o.woman ? 1.06 : 1;
  m.bone = 0; m.ball(0.152, legs, 0, 0.955, 0, { s: [hipW * w, 0.82, 0.8] }, seg); m.cyl(0.143 * w, 0.148 * w, 0.055, o.belt ?? '#3a2a22', 0, 1.035, 0, { s: [1, 1, 0.76] }, seg); m.box(0.05, 0.045, 0.02, '#d8b45a', 0, 1.035, 0.112 * w);
  if (o.lungi) m.spin([[0.19, 0.46], [0.205, 0.46], [0.19, 0.7], [0.17, 0.9], [0.13, 1]], legs, 0, 0, 0, { s: [1, 1, 0.82] }, seg);
  m.bone = 1;
  const wa = o.woman ? 0.118 : 0.138; m.spin([[wa, 1.02], [wa * 1.02, 1.1], [0.168, 1.24], [0.19, 1.36], [0.178, 1.43], [0.12, 1.475], [0.06, 1.49], [0, 1.49]], top, 0, 0, 0, { s: [w, 1, 0.7] }, seg + 2);
  if (o.woman) for (const x of [-0.068, 0.068]) m.ball(0.066, top, x, 1.315, 0.085, { s: [1, 0.92, 0.8] }, seg);
  else m.soft(0.27 * w, 0.13, 0.1, top, 0, 1.35, 0.075, {}, 0.45);
  if (o.stripe) m.soft(0.06, 0.38, 0.02, o.stripe, 0, 1.25, 0.132, { r: [-6, 0, 0] }, 0.3);
  if (o.vest) { m.spin([[wa * 1.1, 1.08], [0.186, 1.24], [0.207, 1.38], [0.15, 1.455]], o.vest, 0, 0, 0, { s: [w, 1, 0.76] }, seg); for (const x of [-0.09, 0, 0.09]) m.soft(0.075, 0.1, 0.045, o.vest, x, 1.17, 0.145, { to: '#0f1218' }, 0.25); }
  if (o.scarf) { m.ring(0.098, 0.036, o.scarf, 0, 1.485, 0, { r: [82, 0, 0], s: [1.1, 1, 1] }); m.soft(0.09, 0.28, 0.025, o.scarf, 0.075, 1.34, 0.135, { r: [-10, 0, 6] }, 0.3); }
  if (o.pack) { m.soft(0.3, 0.36, 0.17, o.pack, 0, 1.28, -0.2, {}, 0.3); m.soft(0.22, 0.14, 0.08, o.pack, 0, 1.2, -0.3, {}, 0.3); }
  m.cyl(0.056, 0.064, 0.1, skin, 0, 1.51, 0, {}, seg);
  m.bone = 2; const hy = 1.66;
  if (bot) { m.soft(0.24, 0.25, 0.25, top, 0, hy, 0, {}, 0.3); m.soft(0.2, 0.07, 0.05, bot, 0, hy + 0.02, 0.115, {}, 0.3); m.cyl(0.012, 0.012, 0.14, '#333', 0.09, hy + 0.18, -0.04); m.ball(0.022, bot, 0.09, hy + 0.25, -0.04); m.soft(0.06, 0.12, 0.12, '#30343f', 0.135, hy, 0); m.soft(0.06, 0.12, 0.12, '#30343f', -0.135, hy, 0); }
  else {
    m.ball(0.132, skin, 0, hy, 0, { s: [0.94, 1.12, 1] }, seg + 4); m.ball(0.088, skin, 0, hy - 0.075, 0.032, { s: [0.95, 0.8, 0.95] }, seg);
    for (const x of [-1, 1]) { m.ball(0.026, '#fff', x * 0.046, hy + 0.012, 0.113, { s: [1, 0.85, 0.5] }, 10); m.ball(0.015, '#20151a', x * 0.045, hy + 0.012, 0.126, { s: [1, 1.1, 0.5] }, 8); m.soft(0.052, 0.013, 0.016, o.hair, x * 0.047, hy + 0.05, 0.118, { r: [0, x * 12, x * -7] }); m.ball(0.026, skin, x * 0.126, hy - 0.004, -0.004, { s: [0.5, 1, 0.8] }, 8); }
    m.ball(0.02, skin, 0, hy - 0.022, 0.134, { s: [0.9, 1.1, 1] }, 8); m.soft(0.052, 0.011, 0.014, o.woman ? '#a8434a' : '#6d3a30', 0, hy - 0.071, 0.112);
    if (o.beard) { m.ball(0.092, o.beard, 0, hy - 0.092, 0.03, { s: [1, 0.75, 0.95] }, seg); m.soft(0.08, 0.018, 0.02, o.beard, 0, hy - 0.052, 0.122); }
    if (o.glasses) for (const x of [-1, 1]) m.soft(0.07, 0.05, 0.02, o.glasses, x * 0.045, hy + 0.012, 0.133, {}, 0.3);
    const st = o.style ?? 'short', h = o.hair;
    if (st !== 'bald' && st !== 'mohawk' && o.hat !== 'helmet') { m.add(new THREE.SphereGeometry(0.143, seg + 4, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), h, 0, hy + 0.028, -0.012, { r: [-14, 0, 0], s: [0.97, 0.98, 1.02] }); m.ball(0.12, h, 0, hy - 0.005, -0.035, { s: [1.03, 1, 0.95] }, seg); }
    if (st === 'spike') for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; m.add(new THREE.ConeGeometry(0.045, 0.13, 6), h, Math.sin(a) * 0.075, hy + 0.15, Math.cos(a) * 0.075 - 0.02, { r: [Math.cos(a) * 34 - 12, 0, -Math.sin(a) * 34] }); }
    if (st === 'curly') for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.05 + (i / 14) * 0.08; m.lump(0.052, h, Math.sin(a) * r, hy + 0.165 - r * 0.7, Math.cos(a) * r - 0.025); }
    if (st === 'mohawk') for (let i = 0; i < 6; i++) m.add(new THREE.ConeGeometry(0.035, 0.12, 6), h, 0, hy + 0.165 - Math.abs(i - 2) * 0.018, 0.08 - i * 0.045, { r: [-i * 16 + 20, 0, 0] });
    if (st === 'long' || st === 'tail') { m.soft(0.215, st === 'long' ? 0.33 : 0.16, 0.09, h, 0, hy - (st === 'long' ? 0.12 : 0.03), -0.095, {}, 0.4); if (st === 'tail') m.spin([[0, -0.38], [0.03, -0.32], [0.05, -0.18], [0.04, -0.05], [0, 0]], h, 0, hy + 0.07, -0.15, { r: [22, 0, 0] }, 8); }
    if (st === 'bun') m.ball(0.062, h, 0, hy + 0.13, -0.1, {}, 10);
    const hc = o.hatC ?? '#c8452f';
    if (o.hat === 'cap') { m.add(new THREE.SphereGeometry(0.152, seg + 2, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hc, 0, hy + 0.045, -0.008, { r: [-6, 0, 0] }); m.soft(0.17, 0.018, 0.12, hc, 0, hy + 0.05, 0.16, { r: [8, 0, 0] }); }
    if (o.hat === 'helmet') { m.add(new THREE.SphereGeometry(0.166, seg + 4, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hc, 0, hy + 0.02, -0.01, { r: [-8, 0, 0] }); m.ring(0.158, 0.012, '#22252e', 0, hy + 0.02, -0.01, { r: [82, 0, 0] }); }
    if (o.hat === 'band') { m.cyl(0.139, 0.139, 0.034, hc, 0, hy + 0.062, -0.006, {}, seg + 4); for (const x of [-1, 1]) m.soft(0.03, 0.2, 0.012, hc, x * 0.03, hy - 0.03, -0.16, { r: [16, 0, x * 10] }); }
    if (o.hat === 'turban') { for (let i = 0; i < 3; i++) m.ring(0.112 - i * 0.026, 0.044, hc, 0, hy + 0.08 + i * 0.042, -0.01, { r: [80 + i * 8, i * 40, 0] }); m.ball(0.09, hc, 0, hy + 0.14, -0.01); }
    if (o.hat === 'straw') { m.cyl(0.02, 0.3, 0.13, hc, 0, hy + 0.13, -0.01, {}, 18); }
    if (o.hat === 'bucket') { m.cyl(0.115, 0.15, 0.1, hc, 0, hy + 0.11, 0, {}, 16); m.cyl(0.15, 0.21, 0.05, hc, 0, hy + 0.055, 0, {}, 18); }
    if (o.hat === 'visor') m.soft(0.24, 0.07, 0.06, hc, 0, hy + 0.02, 0.105, {}, 0.4);
  }
  for (const s of [1, -1]) {
    const L = s > 0; m.bone = L ? 3 : 5; const bare = sl === 'none' ? skin : top, fore = sl === 'long' ? top : skin, bw = 0.6 + w * 0.4;
    m.ball(0.074 * bw, bare, s * 0.205, 1.415, 0, {}, seg); m.spin([[0.05, 1.12], [0.056, 1.2], [0.064 * bw, 1.3], [0.066 * bw, 1.4]], sl === 'short' ? skin : bare, s * 0.225, 0, 0, {}, seg); if (sl === 'short') m.spin([[0.07 * bw, 1.25], [0.078 * bw, 1.27], [0.075 * bw, 1.42]], top, s * 0.22, 0, 0, {}, seg);
    m.bone = L ? 4 : 6; m.ball(0.05, fore, s * 0.235, 1.13, 0, {}, 8); m.spin([[0.034, 0.88], [0.043, 0.95], [0.053 * bw, 1.06], [0.048, 1.13]], fore, s * 0.235, 0, 0, {}, seg); if (o.glove) m.cyl(0.05, 0.046, 0.06, glove, s * 0.235, 0.905, 0, {}, seg);
    m.soft(0.066, 0.105, 0.082, glove, s * 0.235, 0.825, 0.006, {}, 0.42); m.pill(0.015, 0.035, glove, s * 0.205, 0.84, 0.045, { r: [30, 0, 0] }, 6);
    m.bone = L ? 7 : 9; const cloth = o.shorts || o.lungi ? skin : legs; m.spin([[0.062, 0.48], [0.07, 0.6], [0.086 * bw, 0.78], [0.094 * bw * hipW, 0.92], [0.06, 0.98]], o.lungi ? skin : cloth, s * 0.1, 0, 0, {}, seg); if (o.shorts) m.spin([[0.098 * bw, 0.62], [0.1 * bw, 0.78], [0.1 * bw, 0.94]], legs, s * 0.1, 0, 0, {}, seg);
    m.bone = L ? 8 : 10; m.ball(0.063, cloth, s * 0.1, 0.5, 0.002, {}, 8); m.spin([[0.044, 0.1], [0.05, 0.2], [0.068 * bw, 0.36], [0.062, 0.49]], cloth, s * 0.1, 0, -0.004, {}, seg); if (o.vest) m.soft(0.1, 0.12, 0.06, '#2a2d36', s * 0.1, 0.5, 0.05, {}, 0.4); m.cyl(0.056, 0.058, 0.11, shoe, s * 0.1, 0.13, 0, {}, seg);
    m.bone = L ? 11 : 12; m.soft(0.1, 0.085, 0.25, shoe, s * 0.1, 0.05, 0.045, {}, 0.42); m.soft(0.106, 0.026, 0.262, '#e8e2d4', s * 0.1, 0.014, 0.045, {}, 0.4);
  }
  return m.done();
}

const SPHERE = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7);
/** A jointed person drawn in one or two calls. Faces +z; `hand` holds whatever the right hand carries. */
export class Figure {
  root = new THREE.Group(); bones: THREE.Bone[]; hand = new THREE.Object3D(); left = new THREE.Object3D(); mat: THREE.MeshToonMaterial; now: Pose = [...REST]; mesh: THREE.SkinnedMesh; private tall: number;
  constructor(public outfit: Outfit, o: { line?: number; seg?: number; geo?: THREE.BufferGeometry } = {}) {
    this.tall = outfit.tall ?? 1; const g = o.geo ?? body(outfit, o.seg ?? 10); this.bones = bonesAt.map(([x, y, z], i) => { const b = new THREE.Bone(), up: number = parent[i]!, q = up >= 0 ? bonesAt[up as 0]! : [0, 0, 0]; b.position.set(x - q[0]!, y - q[1]!, z - q[2]!); return b; });
    this.bones.forEach((b, i) => { if (parent[i]! >= 0) this.bones[parent[i]!]!.add(b); }); this.mat = toon(); this.mesh = new THREE.SkinnedMesh(g, this.mat); this.mesh.add(this.bones[0]!); this.mesh.updateMatrixWorld(true); const sk = new THREE.Skeleton(this.bones); this.mesh.bind(sk); this.mesh.castShadow = true; this.mesh.boundingSphere = SPHERE; this.root.add(this.mesh);
    if (o.line) { const l = new THREE.SkinnedMesh(g, ink(o.line)); l.bind(sk, this.mesh.bindMatrix); l.boundingSphere = SPHERE; this.root.add(l); }
    for (const b of this.bones) b.rotation.order = 'XZY'; this.bones[0]!.rotation.order = this.bones[1]!.rotation.order = this.bones[2]!.rotation.order = 'YXZ';
    this.hand.position.set(0, -0.3, 0.02); this.left.position.set(0, -0.3, 0.02); this.bones[6]!.add(this.hand); this.bones[4]!.add(this.left); this.root.scale.setScalar(this.tall); this.set(REST);
  }
  /** Moves towards a pose; `k` 1 snaps to it. */
  to(p: Pose, k = 1) { const n = this.now; for (let i = 0; i < N; i++) n[i]! += (p[i]! - n[i]!) * k; this.set(n); }
  private set(p: Pose) {
    const b = this.bones, v = (i: number) => p[i]!, reach = (i: number) => 0.42 * Math.cos(v(i) - v(2)) * Math.cos(v(i + 1)) + 0.41 * Math.cos(v(i) - v(2) - v(i + 2)) + 0.09, stand = Math.max(reach(18), reach(22)) + 0.03;
    b[0]!.position.set(0, stand + (0.95 - stand) * v(26) + v(0), v(1)); b[0]!.rotation.set(v(2), v(3), v(4)); b[1]!.rotation.set(v(5), v(6), v(7)); b[2]!.rotation.set(v(8), v(9), 0);
    b[3]!.rotation.set(-v(10), v(12), v(11)); b[4]!.rotation.x = -v(13); b[5]!.rotation.set(-v(14), -v(16), -v(15)); b[6]!.rotation.x = -v(17);
    b[7]!.rotation.set(-v(18), 0, v(19)); b[8]!.rotation.x = v(20); b[9]!.rotation.set(-v(22), 0, -v(23)); b[10]!.rotation.x = v(24); b[11]!.rotation.x = v(18) - v(20) - v(2) + v(21); b[12]!.rotation.x = v(22) - v(24) - v(2) + v(25);
  }
  flash(c: string | null, k = 0.7) { if (c) { this.mat.emissive.set(c); this.mat.emissiveIntensity = k; } else this.mat.emissiveIntensity = 0; }
}
export const makeBody = (o: Outfit, seg = 8) => body(o, seg);
