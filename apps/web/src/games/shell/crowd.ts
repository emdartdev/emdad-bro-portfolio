import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { poses, run, type Pose } from './figure.ts';
import { Folk, skinOf, type Look as Body } from './people.ts';

const P = new THREE.Vector3(), Q = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler(), S = new THREE.Vector3(), T = new THREE.Quaternion();
/** One of the hand-made people in one pose as a plain shape, with something in the right hand and something on the body. What they hold keeps its own colours: it points at the white corner of the picture. */
export function statueOf(who: Body, p: Pose, held?: THREE.BufferGeometry, worn?: THREE.BufferGeometry, size = 1): THREE.BufferGeometry {
  const f = new Folk(who, size); f.to(p, 1); f.root.updateMatrixWorld(true); const src = who.geo, g = new THREE.BufferGeometry(), a = src.getAttribute('position'), n = src.getAttribute('normal'), c = a.count, pos = new Float32Array(c * 3), nor = new Float32Array(c * 3);
  for (let i = 0; i < c; i++) { P.fromBufferAttribute(a, i); Q.fromBufferAttribute(n, i).multiplyScalar(0.01).add(P); f.mesh.applyBoneTransform(i, P); f.mesh.applyBoneTransform(i, Q); P.applyMatrix4(f.mesh.matrixWorld); Q.applyMatrix4(f.mesh.matrixWorld).sub(P).normalize(); P.toArray(pos, i * 3); Q.toArray(nor, i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', src.getAttribute('uv').clone()); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(1), 3)); g.setIndex(src.getIndex()!.clone());
  const all = [g], W = 512, extra = (e: THREE.BufferGeometry) => { const k = e.getAttribute('position').count, uv = new Float32Array(k * 2); for (let i = 0; i < k; i++) { uv[i * 2] = 10 / W; uv[i * 2 + 1] = 1 - 12 / W; } e.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); e.setIndex(Array.from({ length: k }, (_, i) => i)); for (const x of Object.keys(e.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(x)) e.deleteAttribute(x); all.push(e); };
  if (held) extra(held.clone().applyMatrix4(f.hand.matrixWorld)); if (worn) extra(worn.clone().scale(size, size, size)); const out = mergeGeometries(all)!; for (const x of all) x.dispose(); f.dispose(); return out;
}
/** `who` is one of the people of a `Troupe`; what they hold and wear is freed by the crowd. */
export type Look = { who: Body; held?: THREE.BufferGeometry; worn?: THREE.BufferGeometry; walk?: (k: number) => Pose; still?: Pose; act: readonly [Pose, Pose]; size?: number };
const STEPS = 8;
/** Many small people drawn with few calls: every kind has a few ready poses, and each one shows the pose that fits. */
export class Crowd<K extends string> {
  private sets = new Map<K, THREE.InstancedMesh[]>(); root = new THREE.Group();
  constructor(scene: THREE.Object3D, looks: Record<K, Look>, private max = 60) {
    for (const k of Object.keys(looks) as K[]) { const l = looks[k], mat = skinOf(l.who.map); mat.vertexColors = true; mat.envMapIntensity = 0.5; const list: Pose[] = Array.from({ length: STEPS }, (_, i) => (l.walk ?? ((q: number) => run(q, 0.7)))((i / STEPS) * Math.PI * 2)); list.push(l.still ?? poses.carry, l.act[0], l.act[1]); this.sets.set(k, list.map((p) => { const m = new THREE.InstancedMesh(statueOf(l.who, p, l.held, l.worn, l.size), mat, max); m.count = 0; m.visible = false; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; this.root.add(m); return m; })); l.held?.dispose(); l.worn?.dispose(); } scene.add(this.root);
  }
  begin() { for (const s of this.sets.values()) for (const m of s) m.count = 0; }
  /** `phase` is how far the person has walked, `act` 0 to 1 how far a stroke has gone, or below 0 for none. */
  put(k: K, x: number, y: number, z: number, yaw: number, moving: boolean, phase: number, act = -1, size = 1, tint?: THREE.Color) { const s = this.sets.get(k)!, i = act >= 0 ? (act < 0.45 ? STEPS + 1 : STEPS + 2) : moving ? ((Math.floor(phase * STEPS) % STEPS) + STEPS) % STEPS : STEPS, m = s[i]!; if (m.count >= this.max) return; m.setMatrixAt(m.count, M.compose(P.set(x, y, z), T.setFromEuler(E.set(0, yaw, 0)), S.setScalar(size))); m.setColorAt(m.count, tint ?? WHITE); m.count++; }
  end() { for (const s of this.sets.values()) for (const m of s) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } } }
}
const WHITE = new THREE.Color('#ffffff');
/** Things that come and go in numbers, all with the same shape. */
export class Pile {
  mesh: THREE.InstancedMesh; constructor(scene: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, private max: number, shadow = true) { this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.count = 0; this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = shadow; scene.add(this.mesh); }
  begin() { this.mesh.count = 0; } put(x: number, y: number, z: number, ry = 0, s: number | readonly [number, number, number] = 1, c?: THREE.Color, rx = 0, rz = 0) { const m = this.mesh; if (m.count >= this.max) return; if (typeof s === 'number') S.setScalar(s); else S.set(s[0], s[1], s[2]); m.setMatrixAt(m.count, M.compose(P.set(x, y, z), T.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S)); if (c) m.setColorAt(m.count, c); m.count++; }
  end() { const m = this.mesh; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
