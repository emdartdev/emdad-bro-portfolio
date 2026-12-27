import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { grit } from './facade.ts';

/** `r` in degrees, `s` one number or three, `to` the colour at the top of the part. */
export type At = { r?: readonly [number, number, number]; s?: number | readonly [number, number, number]; to?: string; bone?: number };
const D = Math.PI / 180, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Color(), B = new THREE.Color(), K = new THREE.Color();

/** Collects coloured parts and joins them into one mesh, so a whole house or person is one draw call. */
export class Mold {
  private parts: THREE.BufferGeometry[] = []; bone = 0; /** What the parts are made of, for `craftMat`. Below 0 for plain colours. */ protected kind = -1;
  constructor(private skinned = false) {}
  add(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, at: At = {}): this {
    const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
    const pos = n.getAttribute('position'), k = pos.count, col = new Float32Array(k * 3); A.set(c);
    if (at.to) { B.set(at.to); n.computeBoundingBox(); const lo = n.boundingBox!.min.y, h = n.boundingBox!.max.y - lo || 1; for (let i = 0; i < k; i++) K.copy(A).lerp(B, (pos.getY(i) - lo) / h).toArray(col, i * 3); n.boundingBox = null; } else for (let i = 0; i < k; i++) A.toArray(col, i * 3);
    n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.deleteAttribute('uv'); n.deleteAttribute('uv1'); if (this.kind >= 0) n.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(k).fill(this.kind), 1));
    if (this.skinned) { const b = at.bone ?? this.bone, si = new Uint16Array(k * 4), sw = new Float32Array(k * 4); for (let i = 0; i < k; i++) { si[i * 4] = b; sw[i * 4] = 1; } n.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); n.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    const r = at.r ?? [0, 0, 0], s = at.s ?? 1; typeof s === 'number' ? S.setScalar(s) : S.set(s[0], s[1], s[2]);
    n.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ')), S)); this.parts.push(n); return this;
  }
  box(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, at?: At) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, at); }
  /** A box with soft edges. */
  soft(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, at?: At, r = 0.2) { return this.add(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.45 ? 1 : 2, Math.min(w, h, d) * r), c, x, y, z, at); }
  cyl(top: number, bottom: number, h: number, c: string, x = 0, y = 0, z = 0, at?: At, seg = 12) { return this.add(new THREE.CylinderGeometry(top, bottom, h, seg), c, x, y, z, at); }
  ball(r: number, c: string, x = 0, y = 0, z = 0, at?: At, seg = 12) { return this.add(new THREE.SphereGeometry(r, seg, Math.max(6, (seg * 0.7) | 0)), c, x, y, z, at); }
  /** A sphere with flat faces, for leaves and rocks. */
  lump(r: number, c: string, x = 0, y = 0, z = 0, at?: At, d = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), c, x, y, z, at); }
  pill(r: number, len: number, c: string, x = 0, y = 0, z = 0, at?: At, seg = 10) { return this.add(new THREE.CapsuleGeometry(r, len, 4, seg), c, x, y, z, at); }
  ring(r: number, tube: number, c: string, x = 0, y = 0, z = 0, at?: At, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, tube, 8, 24, arc), c, x, y, z, at); }
  spin(pts: readonly (readonly [number, number])[], c: string, x = 0, y = 0, z = 0, at?: At, seg = 14) { return this.add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), c, x, y, z, at); }
  /** An outline drawn in (z, y), pushed out to a width and narrower at the top. */
  hull(pts: readonly (readonly [number, number])[], w: number, top: number, c: string, x = 0, y = 0, z = 0, at?: At) {
    const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2), p = g.getAttribute('position'), ys = pts.map((q) => q[1]), hi = Math.max(...ys), lo = Math.min(...ys);
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - (1 - top) * ((p.getY(i) - lo) / (hi - lo || 1)))); g.computeVertexNormals(); return this.add(g, c, x, y, z, at);
  }
  /** A finished shape that already has its colours, in the place where it belongs. */
  raw(g: THREE.BufferGeometry) { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k); this.parts.push(n); return this; }
  get empty() { return !this.parts.length; }
  done(): THREE.BufferGeometry { if (!this.parts.length) return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)); const g = mergeGeometries(this.parts)!; for (const p of this.parts) p.dispose(); this.parts = []; return g; }
}

/** Four steps of light, for the drawn look. */
export function steps(): THREE.DataTexture { const t = new THREE.DataTexture(new Uint8Array([105, 170, 235, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
export const plain = (o: THREE.MeshLambertMaterialParameters = {}) => grit(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }));
export const shiny = (o: THREE.MeshStandardMaterialParameters = {}) => grit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o }), 0.6);
/** Drawn look with a bright rim, for people and creatures. */
export function toon(o: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps(), ...o });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0) * 0.45 * diffuseColor.rgb;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rim'; return m;
}
/** A dark shell around a model: its back faces, pushed out along the normals. */
export function ink(width = 0.012, c = '#1a1226'): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${width.toFixed(4)};`); }; m.customProgramCacheKey = () => `ink${width}`; return m;
}
export function solid(m: Mold, mat: THREE.Material = plain(), shadow = true): THREE.Mesh { const o = new THREE.Mesh(m.done(), mat); o.castShadow = o.receiveShadow = shadow; return o; }

type Spot = { x: number; y: number; z: number; ry?: number; s?: number; c?: string };
/** Many copies of one shape in one draw call. */
export function many(g: THREE.BufferGeometry, mat: THREE.Material, at: readonly Spot[], shadow = true): THREE.InstancedMesh {
  const o = new THREE.InstancedMesh(g, mat, Math.max(1, at.length)); o.count = at.length; at.forEach((a, i) => { M.compose(P.set(a.x, a.y, a.z), Q.setFromEuler(E.set(0, a.ry ?? 0, 0)), S.setScalar(a.s ?? 1)); o.setMatrixAt(i, M); if (a.c) o.setColorAt(i, A.set(a.c)); });
  o.castShadow = o.receiveShadow = shadow; o.computeBoundingSphere(); return o;
}
