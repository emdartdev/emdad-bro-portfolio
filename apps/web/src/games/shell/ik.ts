import * as THREE from 'three';
import type { Person } from './people.ts';

/* Hands and feet that really hold something. A limb of two bones bends so that its end sits on a point; everything is in the space of the person's root. */
const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Vector3(), L = new THREE.Vector3(), M = new THREE.Matrix4(), M0 = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qp = new THREE.Quaternion(), Qu = new THREE.Quaternion(), S = new THREE.Vector3();
export type Limb = 'la' | 'ra' | 'll' | 'rl';
/** Most of the turning of an arm happens in the forearm, as in real people, so the cloth at the shoulder does not wring. */
const V0 = new THREE.Vector3(), V1 = new THREE.Vector3();
const at: Record<Limb, readonly [up: number, low: number, parent: number, side: 1 | -1]> = { la: [3, 4, 1, 1], ra: [5, 6, 1, 1], ll: [7, 8, 0, -1], rl: [9, 10, 0, -1] };
/** Turns a bone's own frame (`down` it points along `rest`, its hinge is x) into one where it points along `dir` with the hinge `hinge`. */
function frame(rest: THREE.Vector3, dir: THREE.Vector3, hinge: THREE.Vector3, out: THREE.Quaternion) {
  Y.copy(rest).negate().normalize(); X.set(1, 0, 0).addScaledVector(Y, -Y.x).normalize(); Z.crossVectors(X, Y); Mr.makeBasis(X, Y, Z).transpose(); Y.copy(dir).negate().normalize(); X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize(); Z.crossVectors(X, Y); M0.makeBasis(X, Y, Z).multiply(Mr); out.setFromRotationMatrix(M0);
}
/** Where a bone stands in the space of the root. */
export function boneFrame(p: Person, i: number, out: THREE.Matrix4): THREE.Matrix4 { const b = p.bones[i]!; b.updateMatrix(); if (i === 0) return out.copy(b.matrix); boneFrame(p, i === 1 || i === 7 || i === 9 ? 0 : i === 2 || i === 3 || i === 5 ? 1 : i === 11 ? 8 : i === 12 ? 10 : i - 1, out); return out.multiply(b.matrix); }
const rest = new THREE.Vector3(), HAND = new THREE.Vector3(0, -0.285, 0.03), hingeV = new THREE.Vector3(), end = new THREE.Vector3();
/** Puts the end of a limb on `target`. `pole` is the way the elbow or the knee points. `foot` is how the shoe stands. `k` mixes it with the pose that is already there. */
export function reach(p: Person, limb: Limb, target: THREE.Vector3, pole: THREE.Vector3, k = 1, foot?: THREE.Quaternion): void {
  if (k <= 0) return; const [iu, il, ip, side] = at[limb], u = p.bones[iu]!, l = p.bones[il]!, leg = side < 0; boneFrame(p, ip, M); Qp.setFromRotationMatrix(M); P.copy(u.position).applyMatrix4(M); if (leg) end.copy(p.bones[limb === 'll' ? 11 : 12]!.position); else end.copy(HAND);
  const a = l.position.length(), b = end.length(); T.copy(target).sub(P); let d = T.length(); N.copy(T).divideScalar(d || 1); d = THREE.MathUtils.clamp(d, Math.abs(a - b) + 0.02, (a + b) * 0.9985); const c = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), s = Math.sqrt(1 - c * c); U.copy(pole).addScaledVector(N, -pole.dot(N)); if (U.lengthSq() < 1e-6) U.set(0, 0, leg ? 1 : -1).addScaledVector(N, -N.z); U.normalize();
  E.copy(N).multiplyScalar(a * c).addScaledVector(U, a * s); L.copy(N).multiplyScalar(d).sub(E); hingeV.crossVectors(N, U).multiplyScalar(side); rest.copy(l.position); frame(rest, E, hingeV, Qu); if (!leg) { V0.copy(rest).normalize().applyQuaternion(Qp); V1.copy(E).normalize(); if (V0.dot(V1) > -0.9) { Q.setFromUnitVectors(V0, V1).multiply(Qp); Qu.slerp(Q, 0.62); } } Q.copy(Qp).invert().multiply(Qu); if (k < 1) u.quaternion.slerp(Q, k); else u.quaternion.copy(Q); if (k < 1) Qu.copy(Qp).multiply(u.quaternion);
  rest.copy(end); const low = new THREE.Quaternion(); frame(rest, L, hingeV, low); Q.copy(Qu).invert().multiply(low); if (k < 1) l.quaternion.slerp(Q, k); else l.quaternion.copy(Q); if (leg && foot) { const f = p.bones[limb === 'll' ? 11 : 12]!; Q.copy(low).invert().multiply(foot); if (k < 1) f.quaternion.slerp(Q, k); else f.quaternion.copy(Q); }
  void S;
}

/* ---------- a body that tumbles */
/** 0 hips, 1 neck, 2 crown, 3/4 shoulders, 5/6 elbows, 7/8 hands, 9/10 thighs, 11/12 knees, 13/14 ankles. */
const POINTS = 15, sticks: readonly (readonly [number, number, number])[] = [[0, 1, 1], [1, 2, 1], [3, 4, 1], [1, 3, 1], [1, 4, 1], [0, 3, 1], [0, 4, 1], [9, 10, 1], [0, 9, 1], [0, 10, 1], [1, 9, 1], [1, 10, 1], [3, 5, 1], [5, 7, 1], [4, 6, 1], [6, 8, 1], [9, 11, 1], [11, 13, 1], [10, 12, 1], [12, 14, 1], [2, 3, 1], [2, 4, 1]];
/** Pairs that may come closer, but not closer than this part of their usual distance: elbows and knees do not fold through the body. */
const far: readonly (readonly [number, number, number])[] = [[3, 7, 0.45], [4, 8, 0.45], [9, 13, 0.5], [10, 14, 0.5], [2, 0, 0.82], [11, 12, 0.7], [13, 14, 0.6], [5, 0, 0.5], [6, 0, 0.5], [11, 1, 0.55], [12, 1, 0.55]];
const thick = [0.13, 0.12, 0.13, 0.1, 0.1, 0.06, 0.06, 0.05, 0.05, 0.1, 0.1, 0.08, 0.08, 0.07, 0.07];
export class Rag {
  p: THREE.Vector3[] = Array.from({ length: POINTS }, () => new THREE.Vector3()); private o: THREE.Vector3[] = Array.from({ length: POINTS }, () => new THREE.Vector3()); private len: number[] = []; private min: number[] = []; private acc = 0; still = 0;
  /** Takes over from the pose the person is in now, in world space, moving with `v` and turning about the hips by `w`. */
  constructor(private who: Person, v: THREE.Vector3, w: THREE.Vector3) {
    who.root.updateMatrixWorld(true); const b = who.bones, q = this.p, k = who.root.scale.x; [0, 1, 2, 3, 5, 4, 6, 0, 0, 7, 9, 8, 10, 11, 12].forEach((i, j) => b[i]!.getWorldPosition(q[j]!)); q[1]!.copy(b[2]!.getWorldPosition(new THREE.Vector3())); q[2]!.set(0, 0.2, 0.01).applyMatrix4(b[2]!.matrixWorld); q[7]!.copy(HAND).applyMatrix4(b[4]!.matrixWorld); q[8]!.copy(HAND).applyMatrix4(b[6]!.matrixWorld); void k;
    this.len = sticks.map(([a, c]) => q[a]!.distanceTo(q[c]!)); const at = who.look.at, full = (a: number, c: number) => Math.hypot(at[a]![0]! - at[c]![0]!, at[a]![1]! - at[c]![1]!, at[a]![2]! - at[c]![2]!) * k, straight = [full(3, 4) + 0.28 * k, full(5, 6) + 0.28 * k, full(7, 8) + full(8, 11), full(9, 10) + full(10, 12), full(0, 2) + 0.2 * k, 0.3, 0.3, 0.5, 0.5, 0.75, 0.75]; this.min = far.map((f, i) => straight[i]! * f[2]);
    const c = q[0]!, r = new THREE.Vector3(); for (let i = 0; i < POINTS; i++) { r.subVectors(q[i]!, c); r.cross(w).negate().add(v); r.x += (Math.random() - 0.5) * 0.8; r.z += (Math.random() - 0.5) * 0.8; this.o[i]!.copy(q[i]!).addScaledVector(r, -1 / 60); }
  }
  /** `floor` is the height under a point; `pull` draws the hips to where the rules say the person lies. */
  step(dt: number, floor: (x: number, z: number) => number, pull: THREE.Vector3 | null) {
    this.acc = Math.min(this.acc + dt, 0.1); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; const h = 1 / 60; let move = 0; for (let i = 0; i < POINTS; i++) { const p = this.p[i]!, o = this.o[i]!, vx = (p.x - o.x) * 0.995, vy = (p.y - o.y) * 0.995, vz = (p.z - o.z) * 0.995; o.copy(p); p.x += vx; p.y += vy - 15 * h * h; p.z += vz; move = Math.max(move, Math.abs(vx) + Math.abs(vz)); } this.still = move < 0.012 ? this.still + h : 0;
      if (pull) { const dx = pull.x - this.p[0]!.x, dz = pull.z - this.p[0]!.z; for (let i = 0; i < POINTS; i++) { const p = this.p[i]!; p.x += dx * 0.09; p.z += dz * 0.09; const o = this.o[i]!; o.x += dx * 0.055; o.z += dz * 0.055; } }
      for (let n = 0; n < 7; n++) { sticks.forEach(([a, c], i) => { const p = this.p[a]!, q = this.p[c]!, x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, d = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = ((d - this.len[i]!) / d) * 0.5; p.x += x * f; p.y += y * f; p.z += z * f; q.x -= x * f; q.y -= y * f; q.z -= z * f; }); far.forEach(([a, c], i) => { const p = this.p[a]!, q = this.p[c]!, d = p.distanceTo(q); if (d >= this.min[i]!) return; const f = ((d - this.min[i]!) / (d || 1e-6)) * 0.4, x = q.x - p.x, y = q.y - p.y, z = q.z - p.z; p.x += x * f; p.y += y * f; p.z += z * f; q.x -= x * f; q.y -= y * f; q.z -= z * f; });
        for (let i = 0; i < POINTS; i++) { const p = this.p[i]!, y = floor(p.x, p.z) + thick[i]!; if (p.y < y) { const o = this.o[i]!, up = p.y - o.y; p.y = y; o.y = y + Math.min(0.02, -up * -0.22); o.x += (p.x - o.x) * 0.075; o.z += (p.z - o.z) * 0.075; } } } }
  }
  private inv = new THREE.Matrix4(); private q2 = new THREE.Quaternion(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private c = new THREE.Vector3(); private l = new THREE.Vector3();
  /** Moves the bones to the points. The root of the person must stand still at the middle of the world, unturned. */
  wear() {
    const who = this.who, p = this.p, B = who.bones, k = who.root.scale.x, { a, b, c, l } = this; who.root.updateMatrixWorld(true); this.inv.copy(who.root.matrixWorld).invert(); const q = (i: number, v: THREE.Vector3) => v.copy(p[i]!).applyMatrix4(this.inv), turn = (left: THREE.Vector3, up: THREE.Vector3, out: THREE.Quaternion) => { Y.copy(up).normalize(); X.copy(left).addScaledVector(Y, -left.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); return out.setFromRotationMatrix(M); }; void k;
    a.copy(q(9, l)).sub(q(10, b)); q(1, c).sub(q(0, b)); const hip = new THREE.Quaternion(), chest = new THREE.Quaternion(), head = new THREE.Quaternion(); turn(a, c, hip); B[0]!.position.copy(q(0, l)); B[0]!.quaternion.copy(hip); a.copy(q(3, l)).sub(q(4, b)); turn(a, c, chest); B[1]!.quaternion.copy(this.q2.copy(hip).invert().multiply(chest)); c.copy(q(2, l)).sub(q(1, b)); turn(a, c, head); B[2]!.quaternion.copy(this.q2.copy(chest).invert().multiply(head));
    const limb = (s: number, e: number, h: number, u: number, side: 1 | -1, parent: THREE.Quaternion, def: THREE.Vector3) => { const U1 = q(e, new THREE.Vector3()).sub(q(s, b)), L1 = q(h, new THREE.Vector3()).sub(q(e, b)), H = new THREE.Vector3().crossVectors(U1, L1).multiplyScalar(-side); if (H.lengthSq() < 4e-5) H.copy(def); else H.normalize(); const up = new THREE.Quaternion(), low = new THREE.Quaternion(); frame(rest.copy(B[u + 1]!.position), U1, H, up); B[u]!.quaternion.copy(this.q2.copy(parent).invert().multiply(up)); const foot = side < 0; end.copy(foot ? B[u === 7 ? 11 : 12]!.position : HAND); frame(rest.copy(end), L1, H, low); B[u + 1]!.quaternion.copy(this.q2.copy(up).invert().multiply(low)); if (foot) B[u === 7 ? 11 : 12]!.quaternion.setFromEuler(new THREE.Euler(0.35, 0, 0)); };
    const cx = new THREE.Vector3(1, 0, 0).applyQuaternion(chest), hx = new THREE.Vector3(1, 0, 0).applyQuaternion(hip); limb(3, 5, 7, 3, 1, chest, cx); limb(4, 6, 8, 5, 1, chest, cx); limb(9, 11, 13, 7, -1, hip, hx); limb(10, 12, 14, 9, -1, hip, hx);
  }
}
/** Remembers a pose of all bones, to melt one way of moving into another. */
export class Freeze { private q: THREE.Quaternion[] = []; private at = new THREE.Vector3(); private root = new THREE.Vector3(); private turn = new THREE.Quaternion(); private w = new THREE.Vector3(); private wq = new THREE.Quaternion();
  take(p: Person) { this.q = p.bones.map((b) => b.quaternion.clone()); p.root.updateMatrixWorld(true); p.bones[0]!.getWorldPosition(this.at); this.root.copy(p.root.position); p.bones[0]!.getWorldQuaternion(this.turn); }
  /** `k` 0 is the remembered pose, 1 the pose that the person has now. */
  blend(p: Person, k: number) { if (k >= 1 || !this.q.length) return; p.bones.forEach((b, i) => { if (i) b.quaternion.copy(Q.copy(this.q[i]!).slerp(b.quaternion, k)); }); p.root.updateMatrixWorld(true); const h = p.bones[0]!, m = p.mesh.matrixWorld; this.w.copy(h.position).applyMatrix4(m); this.w.lerpVectors(this.at, this.w, k); h.getWorldQuaternion(this.wq); this.wq.copy(Q.copy(this.turn).slerp(this.wq, k)); h.position.copy(this.w.applyMatrix4(M.copy(m).invert())); p.mesh.getWorldQuaternion(Qp); h.quaternion.copy(Qp.invert().multiply(this.wq)); } }
