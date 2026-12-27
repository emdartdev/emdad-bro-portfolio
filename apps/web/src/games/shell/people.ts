import * as THREE from 'three';
import { REST, type Pose } from './figure.ts';

/** People made by `assets-src/people`: one mesh, one picture, the same 13 bones as the drawn figures, so every pose works for both. */
export type Look = { geo: THREE.BufferGeometry; map: THREE.Texture; at: number[][]; tall: number; faces: string[] };
const UP = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 8, 10] as const;
export async function loadLook(url: string, signal?: AbortSignal): Promise<Look> {
  const get = async (u: string) => { const r = await fetch(u, signal ? { signal } : {}); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
  const [bin, map] = await Promise.all([get(`${url}.dat`).then((r) => r.arrayBuffer()).then(async (b) => { const z = new Uint8Array(b); return z[0] === 0x1f && z[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }),
    get(`${url}.webp`).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })).then((i) => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; t.addEventListener('dispose', () => i.close()); return t; })]);
  const len = new DataView(bin).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, len))) as { n: number; t: number; at: number[][]; tall: number; faces: Record<string, number> }, n = h.n; let o = 4 + len; const take = (bytes: number) => { const a = o; o += bytes + ((4 - (bytes % 4)) % 4); return a; }, shorts = (at: number, c: number, k: number) => { const s = new Int16Array(bin, at, c), f = new Float32Array(c); for (let i = 0; i < c; i++) f[i] = (s[i]! / 32767) * k; return f; };
  const g = new THREE.BufferGeometry(), put = (name: string, a: ArrayLike<number> & ArrayBufferView, size: number, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a as never, size, norm));
  put('position', shorts(take(n * 6), n * 3, 2.5), 3); put('normal', Float32Array.from(new Int8Array(bin, take(n * 3), n * 3), (v) => v / 127), 3); const uv = Float32Array.from(new Uint16Array(bin, take(n * 4), n * 2), (v) => v / 65535); for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i]!; put('uv', uv, 2);
  put('skinIndex', new Uint8Array(bin, take(n * 4), n * 4), 4); put('skinWeight', new Uint8Array(bin, take(n * 4), n * 4), 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, take(h.t * 6), h.t * 3), 1));
  const faces = Object.keys(h.faces); if (faces.length) { g.morphTargetsRelative = true; g.morphAttributes['position'] = faces.map((f) => { const c = h.faces[f]!, idx = new Uint16Array(bin, take(c * 2), c), d = shorts(take(c * 6), c * 3, 0.1), a = new Float32Array(n * 3); idx.forEach((v, i) => { a.set(d.subarray(i * 3, i * 3 + 3), v * 3); }); const b = new THREE.BufferAttribute(a, 3); b.name = f; return b; }); }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.8); return { geo: g, map, at: h.at, tall: h.tall, faces };
}
export const freeLook = (l: Look) => { l.geo.dispose(); l.map.dispose(); };

export class Person {
  root = new THREE.Group(); bones: THREE.Bone[]; hand = new THREE.Object3D(); left = new THREE.Object3D(); mesh: THREE.SkinnedMesh; now: Pose = [...REST]; private leg: readonly [number, number, number, number]; private hx: number; private hz: number;
  constructor(public look: Look, public mat: THREE.Material, size = 1) {
    const at = look.at; this.bones = at.map(([x, y, z], i) => { const b = new THREE.Bone(), q = UP[i]! >= 0 ? at[UP[i]!]! : [0, 0, 0]; b.position.set(x! - q[0]!, y! - q[1]!, z! - q[2]!); return b; }); this.bones.forEach((b, i) => { if (UP[i]! >= 0) this.bones[UP[i]!]!.add(b); });
    const m = this.mesh = new THREE.SkinnedMesh(look.geo, mat); m.add(this.bones[0]!); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.bones)); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = look.geo.boundingSphere; this.root.add(m); this.root.scale.setScalar(size);
    for (const b of this.bones) b.rotation.order = 'XZY'; for (let i = 0; i < 3; i++) this.bones[i]!.rotation.order = 'YXZ';
    this.leg = [at[7]![1]! - at[8]![1]!, at[8]![1]! - at[11]![1]!, at[11]![1]!, at[0]![1]! - at[7]![1]!]; this.hx = at[0]![0]!; this.hz = at[0]![2]!; this.hand.position.set(0, -0.31, 0.035); this.left.position.copy(this.hand.position); this.bones[6]!.add(this.hand); this.bones[4]!.add(this.left); this.set(REST);
  }
  to(p: Pose, k = 1) { const n = this.now; for (let i = 0; i < n.length; i++) n[i]! += (p[i]! - n[i]!) * k; this.set(n); }
  /** Like `Figure`, with this person's own leg length, so the feet stay on the ground. */
  private set(p: Pose) {
    const b = this.bones, v = (i: number) => p[i]!, [a, s, f, h] = this.leg, all = a + s + f, reach = (i: number) => a * Math.cos(v(i) - v(2)) * Math.cos(v(i + 1)) + s * Math.cos(v(i) - v(2) - v(i + 2)) + f, stand = Math.max(reach(18), reach(22)), k = all / 0.92;
    b[0]!.position.set(this.hx, h + stand + (all - stand) * v(26) + v(0) * k, this.hz + v(1)); b[0]!.rotation.set(v(2), v(3), v(4)); b[1]!.rotation.set(v(5), v(6), v(7)); b[2]!.rotation.set(v(8), v(9), 0);
    b[3]!.rotation.set(-v(10), v(12), v(11)); b[4]!.rotation.x = -v(13); b[5]!.rotation.set(-v(14), -v(16), -v(15)); b[6]!.rotation.x = -v(17); b[7]!.rotation.set(-v(18), 0, v(19)); b[8]!.rotation.x = v(20); b[9]!.rotation.set(-v(22), 0, -v(23)); b[10]!.rotation.x = v(24); b[11]!.rotation.x = v(18) - v(20) - v(2) + v(21); b[12]!.rotation.x = v(22) - v(24) - v(2) + v(25);
  }
  /** Face shapes: open, smile, blink, angry, worry. 0 to 1. */
  face(name: string, k: number) { const i = this.look.faces.indexOf(name), m = this.mesh.morphTargetInfluences; if (i >= 0 && m) m[i] = k; }
  get canTalk() { return this.look.faces.length > 0; }
  dispose() { this.mesh.skeleton.dispose(); this.root.removeFromParent(); }
}
/** Cloth, skin and hair in one material. Hair is cut out of its picture. */
export const skinOf = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0, alphaTest: 0.42, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });

/** One person of a small game: their own material, a flash when hit, and eyes that blink. */
export class Folk extends Person {
  private m: THREE.MeshStandardMaterial; private wink = 1 + Math.random() * 4; private mouth = 0;
  constructor(look: Look, size = 1, env = 0.4) { const m = skinOf(look.map); m.envMapIntensity = env; super(look, m, size); this.m = m; }
  flash(c: string | null, k = 0.7) { if (c) { this.m.emissive.set(c); this.m.emissiveIntensity = k; } else this.m.emissiveIntensity = 0; }
  tint(c: string) { this.m.color.set(c); }
  /** Blinks, and moves the lips by `say` (0 to 1). */
  live(dt: number, say = 0) { if (!this.canTalk) return; this.wink -= dt; if (this.wink < -0.13) this.wink = 1.6 + Math.random() * 3.6; this.face('blink', this.wink < 0 ? 1 - Math.abs(this.wink + 0.065) / 0.065 : 0); this.mouth += (say - this.mouth) * Math.min(1, dt * 22); this.face('open', this.mouth); }
  override dispose() { super.dispose(); this.m.dispose(); }
}
/** The people of one game. Give it to `stage.own`, so their shapes and pictures go away with the game. */
export class Troupe {
  private looks = new Map<string, Look>();
  private coming = new Map<string, Promise<void>>(); private off = new AbortController();
  static async load(names: readonly string[]): Promise<Troupe> { const t = new Troupe(); await t.need(names); return t; }
  /** Brings people in when they are needed, each of them once. */
  async need(names: readonly string[]): Promise<void> { await Promise.all([...new Set(names)].filter((n) => !this.looks.has(n)).map((n) => { let p = this.coming.get(n); if (!p) { p = loadLook(`/games/people/${n}`, this.off.signal).then((l) => { if (this.off.signal.aborted) freeLook(l); else this.looks.set(n, l); }).finally(() => this.coming.delete(n)); this.coming.set(n, p); } return p; })); }
  look(n: string): Look { const l = this.looks.get(n); if (!l) throw new Error(`nobody called ${n}`); return l; }
  has(n: string) { return this.looks.has(n); }
  make(n: string, size = 1, env?: number) { return new Folk(this.look(n), size, env); }
  dispose() { this.off.abort(); for (const l of this.looks.values()) freeLook(l); this.looks.clear(); }
}
