import * as THREE from 'three';
import { mix, pose, poses, run, type Pose } from '../shell/figure.ts';
import { clamp } from '../shell/kit.ts';
import { Freeze, Rag, reach, type Limb } from '../shell/ik.ts';
import type { Folk } from '../shell/people.ts';
import type { Rig } from '../shell/vehicles.ts';
import { HIT, LAST, type Act, type Tool } from './sim.ts';

/* One person on one motorcycle. The hands hold the real grips, the boots stand on the real pegs, and everything else (weight, hits, fear, falling) is added on top of that. x is left, z is forward, in metres of the bike. */
const V = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3(), AX = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), F = new THREE.Quaternion(), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), BASE = pose({ free: 1, la: [40, 20, 0, 40], ra: [40, 20, 0, 40], ll: [70, 12, 80], rl: [70, 12, 80] });
const ease = (k: number) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, part = (t: number, a: number, b: number) => ease((t - a) / (b - a)), HIP = 0.105;
/** Up and down again: 0 before `a`, 1 from `b` to `c`, 0 after `d`. */
const wave = (t: number, a: number, b: number, c: number, d: number) => part(t, a, b) * (1 - part(t, c, d));
export type Ride1 = { /** Where the bike stands: position, heading, slope, lean. */ x: number; y: number; z: number; yaw: number; pitch: number; lean: number; v: number; steer: number; gas: number; brake: number; duck: number; air: number; wob: number; act: Act | null; /** The one to hit, in the world. */ aim: THREE.Vector3 | null; tool: Tool | null; cheer: number; look: number };
type Spring = { x: number; v: number }; const spring = (s: Spring, to: number, k: number, c: number, dt: number) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; };

export class Puppet {
  bike = new THREE.Matrix4(); /** How far the bar is turned. */ turn = 0; held: { at: THREE.Vector3; dir: THREE.Vector3 } | null = null; rag: Rag | null = null; private fit = 0.3; private hold: 1 | -1 = 1; private roll: Spring = { x: 0, v: 0 }; private twist: Spring = { x: 0, v: 0 }; private bend: Spring = { x: 0, v: 0 }; private sit: Spring = { x: 0, v: 0 }; private hang: Spring = { x: 0, v: 0 }; private foot = 1; private lastY = 0; private vy = 0; private freeze = new Freeze(); private mode: 'ride' | 'down' | 'run' | 'mount' = 'ride'; private melt = 1; private meltT = 0.4; private step = 0; private seed = Math.random() * 9; private tuck = 0; private arm: number; private look = 0; private cheer = 0;
  constructor(public f: Folk, public rig: Rig) {
    f.root.rotation.order = 'YXZ'; f.mesh.frustumCulled = false; const at = f.look.at, d = (a: number, b: number) => Math.hypot(at[a]![0]! - at[b]![0]!, at[a]![1]! - at[b]![1]!, at[a]![2]! - at[b]![2]!); this.arm = d(3, 4) + 0.285; for (this.fit = Math.max(0.02, rig.lean); this.fit < 1.15; this.fit += 0.02) if (this.shoulder(this.fit).distanceTo(V.set(...rig.grip)) < this.arm * 0.93) break;
  }
  private shoulder(L: number) { const at = this.f.look.at, p = L * 0.35, y1 = at[1]![1]! - at[0]![1]!, z1 = at[1]![2]!, y2 = at[3]![1]! - at[1]![1]!, z2 = at[3]![2]! - at[1]![2]!; return W.set(at[3]![0]!, this.rig.seat[0] + HIP + y1 * Math.cos(p) - z1 * Math.sin(p) + y2 * Math.cos(L) - z2 * Math.sin(L), this.rig.seat[1] + y1 * Math.sin(p) + z1 * Math.cos(p) + y2 * Math.sin(L) + z2 * Math.cos(L)); }
  /** Somebody hit us from `side` (1 is left), with this much strength. */
  shove(side: number, k: number) { this.roll.v += side * 9 * k; this.twist.v -= side * 7 * k; this.bend.v += 5 * k; }
  private change(m: Puppet['mode'], secs: number) { if (this.mode === m) return; this.freeze.take(this.f); this.mode = m; this.melt = 0; this.meltT = secs; }
  private blend(dt: number) { if (this.melt >= 1) return; this.melt = Math.min(1, this.melt + dt / this.meltT); this.freeze.blend(this.f, ease(this.melt)); }
  /** The bar and its wheel turn around the head of the frame. */
  front(out: THREE.Matrix4): THREE.Matrix4 { const [y, z, dy, dz] = this.rig.axis; AX.set(0, dy, dz).normalize(); out.makeRotationAxis(AX, this.turn); P.set(0, y, z); T.copy(P).applyMatrix4(out); out.setPosition(P.x - T.x, P.y - T.y, P.z - T.z); return out; }
  private place(r: Ride1) { const f = this.f; this.bike.compose(V.set(r.x, r.y, r.z), Q.setFromEuler(E.set(r.pitch, r.yaw, -r.lean)), T.set(1, 1, 1)); f.root.position.set(r.x, r.y, r.z); f.root.quaternion.copy(Q); }

  ride(r: Ride1, dt: number, t: number) {
    this.change('ride', 0.3); this.rag = null; const f = this.f, g = this.rig, B = f.bones, h = Math.min(dt, 0.033), s = t + this.seed, still = 1 - ease(r.v / 3.2); this.foot += ((r.air > 0.05 ? 0 : still) - this.foot) * Math.min(1, dt * 9); this.cheer += (r.cheer - this.cheer) * Math.min(1, dt * 6); this.turn += (clamp(r.steer * 0.55 * (1 - Math.min(0.92, r.v / 26)) - r.lean * 0.05 + Math.sin(s * 31) * r.wob * 0.09, -g.turn, g.turn) - this.turn) * Math.min(1, dt * 12);
    const lean = r.lean + this.foot * 0.06; this.place({ ...r, lean }); const vy = dt > 0 ? (r.y - this.lastY) / dt : 0; this.lastY = r.y; if (dt > 0) { const a = clamp((vy - this.vy) / dt, -60, 60); this.vy = vy; this.sit.v -= a * 0.010; } this.sit.x = clamp(this.sit.x, -0.11, 0.1); spring(this.sit, r.air > 0.05 ? 0.085 : Math.sin(s * 23) * 0.0025 * Math.min(1, r.v / 20), 210, 17, h);
    const a = r.act, at = a?.t ?? 0, sd = a?.side ?? 1, punch = a?.k === 'punch' ? 1 : 0, kick = a?.k === 'kick' ? 1 : 0, swing = a?.k === 'swing' ? 1 : 0; const win = a ? wave(at, 0, HIT[a.k] * 0.5, HIT[a.k] * 0.62, HIT[a.k]) : 0, go = a ? wave(at, HIT[a.k] * 0.55, HIT[a.k], HIT[a.k] + 0.09, LAST[a.k]) : 0;
    this.tuck += (clamp((r.v - 27) / 16, 0, 1) - this.tuck) * Math.min(1, dt * 1.6); const duck = ease(r.duck * 7), L = this.fit + this.tuck * 0.14 + duck * 0.42 - (r.brake ? 0.07 : 0) + spring(this.bend, 0, 120, 13, h) * 0.6 + Math.sin(s * 1.7) * 0.008 - go * 0.1 * (punch + swing) + (r.air > 0.05 ? 0.1 : 0) - this.foot * 0.05 - this.cheer * 0.2;
    const inside = lean, away = kick * go * sd, rz = spring(this.roll, 0, 95, 9, h) * 0.55 - inside * 0.2 + away * 0.3 - (punch * go * 0.2 + swing * go * 0.26 - (punch + swing) * win * 0.1) * sd + Math.sin(s * 29) * r.wob * 0.06, tw = spring(this.twist, 0, 90, 9, h) * 0.6 + (punch * (go * 0.62 - win * 0.32) + swing * (go * 0.6 - win * 0.5)) * sd - inside * 0.12, p = L * 0.35; f.to(BASE, 1);
    B[0]!.position.set(clamp(inside, -0.9, 0.9) * 0.085 - away * 0.07 + this.foot * 0.02, g.seat[0] + HIP + this.sit.x + away * sd * 0.05 - duck * 0.01, g.seat[1] - duck * 0.05 - (r.brake ? -0.03 : 0) - (r.air > 0.05 ? 0.06 : 0) - this.tuck * 0.02); B[0]!.rotation.set(p, tw * 0.25, rz * 0.35 - spring(this.hang, inside * 0.12, 60, 12, h)); B[1]!.rotation.set(L - p, tw * 0.75, rz * 0.75);
    this.look += (r.look - this.look) * Math.min(1, dt * 7); B[2]!.rotation.set(-L * (0.84 - duck * 0.18) + 0.03 + Math.sin(s * 0.9) * 0.02 * this.foot, this.look - tw * 0.5 + inside * 0.22 + this.foot * Math.sin(s * 0.55) * 0.35, inside * 0.55 - rz * 0.6);
    this.front(M); for (const e of [1, -1] as const) {
      const limb: Limb = e > 0 ? 'la' : 'ra', mine = e === sd; P.set(g.grip[0] * e, g.grip[1], g.grip[2]).applyMatrix4(M); W.set(0.85 * e, -0.42 - this.tuck * 0.1, -0.3 - this.tuck * 0.2); const sh = this.shoulder(L); // about where the shoulder is
      const sy = sh.y, sz = sh.z; let grab = false;
      if (mine && punch) { this.target(r, sd, 0.95, sy - 0.12, sz + 0.3, 0.1); V.set(e * 0.3, sy - 0.12, sz - 0.02); P.lerp(V, win).lerp(T, go); W.lerp(V.set(e * 0.3, -0.5, -0.8), Math.max(win, go)); }
      if (r.tool && !a) { if (this.hold === e) grab = true; } else if (r.tool && mine && swing) { this.hold = sd; grab = true; this.target(r, sd, 0.6, sy + 0.02, sz + 0.24, -0.35); V.set(e * 0.46, sy + 0.3, sz - 0.22); P.lerp(V, Math.max(win, part(at, 0, 0.1) * (1 - go) * (at < HIT.swing ? 1 : 0))).lerp(T, go); W.lerp(V.set(e * 0.5, -0.3, -0.9), Math.max(win, go)); } else if (r.tool && this.hold === e) grab = true;
      if (e < 0 && this.cheer > 0.02 && !a) { V.set(-0.3 + Math.sin(s * 9) * 0.05, sy + 0.5, sz + 0.02); P.lerp(V, this.cheer); W.lerp(V.set(-1, 0, 0.1), this.cheer); }
      T.copy(P); reach(f, limb, T, W); if (grab) this.grip(P, e, r.tool === 'pan' ? 0.85 : 1, swing ? win : 0, swing ? go : 0, swing ? at : 0); if (!r.tool) this.held = null;
    }
    for (const e of [1, -1] as const) {
      const limb: Limb = e > 0 ? 'll' : 'rl', mine = e === sd && kick; P.set(g.peg[0] * e, g.peg[1] + 0.125, g.peg[2] - 0.1); const open = Math.max(0, inside * e); W.set((0.16 + open * 1.5) * e, 0.62 - open * 0.3, 0.85); F.setFromEuler(E.set(0.06, 0.14 * e, 0)); if (e > 0 && this.foot > 0.01) { P.lerp(V.set(0.34, 0.125 - 0.02, g.peg[2] + 0.1), this.foot); F.slerp(Q2.setFromEuler(E.set(0, 0.3, 0.06)), this.foot); W.lerp(V.set(0.35, 0.3, 1), this.foot); }
      if (r.air > 0.05) P.z -= 0.02; if (mine) { V.set(e * 0.34, g.seat[0] + 0.02, g.seat[1] + 0.34); this.target(r, sd, 0.95, 0.78, g.seat[1] + 0.34, 0.24); if (r.aim) T.y = clamp(T.y - 0.66, 0.5, 0.95); P.lerp(V, Math.max(win, 0)).lerp(T, go); W.lerp(V.set(e * 0.2, 1, 0.7), Math.max(win, go)); F.slerp(Q2.setFromEuler(E.set(-0.1, 0, e * 1.35)), Math.max(win * 0.4, go)); } reach(f, limb, P, W, 1, F);
    }
    this.blend(dt);
  }
  /** Where a fist or boot should land, in the space of the bike, `short` of the rival's middle. */
  private target(r: Ride1, side: number, x: number, y: number, z: number, short: number) { T.set(side * x, y, z); if (r.aim) { V.copy(r.aim).applyMatrix4(Q3.copy(this.bike).invert()); if (V.x * side > 0.35 && V.x * side < 2.6 && Math.abs(V.z - z) < 1.6) T.set(V.x - side * short, V.y + 0.26, V.z); } }
  /** What the hand holds, and where it points. */
  private grip(p: THREE.Vector3, e: 1 | -1, len: number, win: number, go: number, t: number) {
    V.set(0.5 * e, 0.82, 0.12); if (win > 0 || go > 0) { const w = t < HIT.swing ? 1 - go : 0; V.lerp(T.set(0.15 * e, 0.62, -0.78), w); V.lerp(T.set(0.96 * e, -0.04 - Math.max(0, t - HIT.swing) * 3, 0.28 + Math.max(0, t - HIT.swing) * 5), go); } V.normalize(); void len; const h = this.held ??= { at: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) }; h.at.copy(p).applyMatrix4(this.bike); h.dir.copy(V).applyQuaternion(this.f.root.quaternion);
  }
  /** Off the bike and over the road. `v` is the speed in the world. */
  down(v: THREE.Vector3, side: number, dt: number, floor: (x: number, z: number) => number, at: THREE.Vector3, hard: number) {
    const f = this.f; if (this.mode !== 'down') { this.mode = 'down'; this.melt = 1; this.held = null; f.root.updateMatrixWorld(true); const sp = v.length(), dir = V.copy(v).setY(0).normalize(); W.set(dir.z, 0, -dir.x).multiplyScalar(3.4 + hard * 3.2); W.addScaledVector(dir, -side * (2 + Math.random() * 3)); this.rag = new Rag(f, T.copy(v).multiplyScalar(0.92).setY(2.6 + Math.min(3, sp * 0.06)), W); }
    this.rag!.step(dt, floor, at); f.root.position.set(0, 0, 0); f.root.quaternion.identity(); this.rag!.wear();
  }
  runTo(x: number, y: number, z: number, yaw: number, v: number, dt: number) { this.change('run', 0.5); this.rag = null; const f = this.f; this.step += v * dt * 1.75; f.root.position.set(x, y, z); f.root.rotation.set(0, yaw, 0); const p = v < 1.2 ? mix(poses.up, run(this.step, 0.2), ease(v / 1.2)) : run(this.step, clamp(v / 8, 0.2, 1)); f.to(p, 1); this.blend(dt); }
  /** Lifts the bike and swings a leg over it. `k` goes from 0 to 1. */
  mount(r: Ride1, k: number, dt: number, t: number) {
    const f = this.f, up = part(k, 0, 0.45), over = part(k, 0.42, 0.95); this.change('mount', 0.28); this.rag = null; this.turn *= 0.9; this.bike.compose(V.set(r.x, r.y, r.z), Q.setFromEuler(E.set(r.pitch, r.yaw, -r.lean)), T.set(1, 1, 1)); f.root.quaternion.setFromEuler(E.set(r.pitch, r.yaw, 0)); f.root.position.set(r.x, r.y, r.z); const e = 1, g = this.rig, at = f.look.at;
    f.to(mix(pose({ hip: [40, 0, 0], sp: [34, 0, 0], hd: [-10, 0], ll: [60, 8, 70], rl: [30, 8, 60, 14] }), pose({ hip: [12, 0, 0], sp: [16, 0, 0], ll: [14, 6, 18], rl: [-6, 6, 14] }), up), 1); const B = f.bones, stand = B[0]!.position.y; B[0]!.position.set(0.56 * e * (1 - over), stand + (g.seat[0] + HIP - stand) * over + Math.sin(over * Math.PI) * 0.16, -0.12 + (g.seat[1] + 0.12) * over); B[0]!.rotation.set(B[0]!.rotation.x * (1 - over) + this.fit * 0.35 * over, (1 - over) * -0.5, Math.sin(over * Math.PI) * 0.3); B[1]!.rotation.set(B[1]!.rotation.x * (1 - over) + this.fit * 0.65 * over, (1 - over) * -0.2, 0); B[2]!.rotation.x = -(B[0]!.rotation.x + B[1]!.rotation.x) * 0.7; void at;
    this.front(M); M.premultiply(Q3.copy(f.root.matrix.compose(f.root.position, f.root.quaternion, T.set(1, 1, 1))).invert().multiply(this.bike)); for (const s of [1, -1] as const) { P.set(g.grip[0] * s, g.grip[1], g.grip[2]).applyMatrix4(M); reach(f, s > 0 ? 'la' : 'ra', T.copy(P), W.set(0.8 * s, -0.5, -0.4)); }
    F.setFromEuler(E.set(0, 0.2, 0)); reach(f, 'll', P.set(0.6 * e * (1 - over) + 0.34 * over, 0.125, 0.1), W.set(0.3, 0.3, 1), 1, F); const lift = Math.sin(over * Math.PI); F.setFromEuler(E.set(0.3 + lift * 0.9, -0.15, 0)); reach(f, 'rl', P.set(0.36 * e * (1 - over) - g.peg[0] * over, 0.13 + lift * 0.95 + g.peg[1] * over, -0.15 - lift * 0.5 + (g.peg[2] + 0.05) * over), W.set(-0.6 * lift, 0.5, 1), 1, F); void t; this.lastY = r.y; this.vy = 0; this.foot = 1; this.blend(dt);
  }
  /** Sitting by the road, out of the race. */
  sitDown(x: number, y: number, z: number, yaw: number, dt: number, p: Pose) { this.change('run', 0.7); this.rag = null; this.f.root.position.set(x, y, z); this.f.root.rotation.set(0, yaw, 0); this.f.to(p, 1); this.blend(dt); }
  get lies() { return this.mode === 'down'; }
  /** Where the middle of the body is. */
  heart(out: THREE.Vector3) { this.f.root.updateMatrixWorld(true); return this.f.bones[1]!.getWorldPosition(out); }
}
const Q3 = new THREE.Matrix4();
/** Leather and cloth stay dull, helmets and visors shine: the picture marks them by a slightly lower alpha. */
export function gloss(f: Folk) { const m = f.mesh.material as THREE.MeshStandardMaterial; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float hard = smoothstep(0.7, 0.78, texture2D(map, vMapUv).a) * (1.0 - smoothstep(0.9, 0.96, texture2D(map, vMapUv).a)); float roughnessFactor = mix(roughness, 0.13, hard);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = 1.0;'); }; m.customProgramCacheKey = () => 'hh-rider'; }
