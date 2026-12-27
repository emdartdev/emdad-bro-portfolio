import * as THREE from 'three';

/** Vehicles modelled in Blender (`assets-src/cars`). White parts take the paint of each single car; lamps, glass, chrome and rubber know what they are. */
export type Car = { geo: THREE.BufferGeometry; size: number; wheels: readonly (readonly [x: number, y: number, z: number, r: number, w: number, style: number])[]; seat: readonly [number, number, number]; /** Bones and height, for robots. */ at?: number[][]; tall?: number; rig?: Rig };
/** How somebody sits on a motorcycle. axis: a point (y, z) and the direction (y, z) that the handlebar turns around. grip, peg: where the left hand and foot are. seat: y, z. lean: how far the back bends. turn: how far the bar turns. */
export type Rig = { axis: readonly [number, number, number, number]; grip: readonly [number, number, number]; peg: readonly [number, number, number]; seat: readonly [number, number]; lean: number; turn: number; tall?: number };
/** One file for all games. A name that starts with "wheel" is a wheel of radius 1. */
export async function loadCars(names: readonly string[], signal?: AbortSignal, url = '/games/cars.dat'): Promise<Map<string, Car>> {
  const r = await fetch(url, signal ? { signal } : {}); if (!r.ok) throw new Error(`${url}: ${r.status}`); let bin = await r.arrayBuffer(); const z = new Uint8Array(bin); if (z[0] === 0x1f && z[1] === 0x8b) bin = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const top = new DataView(bin).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, top))) as Record<string, [number, number]>, out = new Map<string, Car>();
  const read = (name: string) => {
    if (out.has(name)) return; const at = list[name]; if (!at) throw new Error(`no vehicle ${name}`); let o = 4 + top + at[0]; const len = new DataView(bin).getUint32(o, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, o + 4, len))) as { n: number; t: number; size: number; wheels?: Car['wheels']; seat?: Car['seat']; at?: number[][]; tall?: number; rig?: Rig }; o += 4 + len; const n = h.n, take = (b: number) => { const a = o; o += b + ((4 - (b % 4)) % 4); return a; };
    const g = new THREE.BufferGeometry(), p = new Int16Array(bin, take(n * 6), n * 3), v = new Int8Array(bin, take(n * 3), n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { P[i] = (p[i]! / 32767) * h.size; N[i] = v[i]! / 127; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('tone', new THREE.BufferAttribute(new Uint8Array(bin, take(n * 4), n * 4), 4, true)); g.setAttribute('kind', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(bin, take(n), n)), 1)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, take(h.t * 6), h.t * 3), 1)); g.computeBoundingSphere();
    const c: Car = { geo: g, size: h.size, wheels: h.wheels ?? [], seat: h.seat ?? [0, 0, 0], ...(h.at ? { at: h.at } : {}), ...(h.tall ? { tall: h.tall } : {}), ...(h.rig ? { rig: h.rig } : {}) }; out.set(name, c); for (const w of c.wheels) read(`wheel${w[5]}`);
  }; for (const n of names) read(n); return out;
}
/** Paint, glass, chrome, rubber and lamps in one material, so a whole car is one draw. Works on single meshes too: set `color` for the paint and `userData.lamps` (front, back, red siren, blue siren). */
export function carMat(o: { env?: number; instanced?: boolean } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 1, envMapIntensity: o.env ?? 1.25 }), lamps = { value: new THREE.Vector4(0.6, 0.6, 0, 0) }, inst = o.instanced ?? true; m.userData['lamps'] = lamps.value;
  m.onBeforeCompile = (s) => {
    s.uniforms['uLamps'] = lamps;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 tone; attribute float kind; ${inst ? 'attribute vec4 lamps;' : 'uniform vec4 uLamps;'} varying vec4 vT; flat varying float vK; flat varying vec4 vL;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvT = tone; vK = kind; vL = ${inst ? 'lamps' : 'uLamps'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT; flat varying float vK; flat varying vec4 vL; vec3 gT; float gK;')
      .replace('#include <color_fragment>', `gK = floor(vK + 0.5); gT = pow(vT.rgb, vec3(2.2)); { vec3 p = diffuseColor.rgb; ${inst ? 'p = vColor.rgb;' : ''} diffuseColor.rgb = gK == 1.0 ? p : gK == 8.0 ? p * gT : gT; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gK == 1.0 ? 0.26 : gK == 2.0 ? 0.06 : gK == 3.0 ? 0.2 : gK == 6.0 || gK == 8.0 ? 0.9 : gK > 3.5 ? 0.18 : 0.62;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gK == 1.0 ? 0.28 : gK == 2.0 ? 0.55 : gK == 3.0 ? 0.95 : 0.0;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gK == 4.0 ? gT * vL.x : gK == 5.0 ? gT * vL.y : gK == 7.0 ? gT * (gT.r > gT.b ? vL.z : vL.w) : vec3(0.0);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vT.a; reflectedLight.indirectSpecular *= vT.a * vT.a; reflectedLight.directDiffuse *= 0.55 + 0.45 * vT.a;');
  }; m.customProgramCacheKey = () => `car-${inst}`; return m;
}
type Lot = { car: Car; mesh: THREE.InstancedMesh; lamps: THREE.InstancedBufferAttribute; n: number };
/** Draws many vehicles: `begin()`, `put()` for each one, `end()`. */
export class Garage {
  lots = new Map<string, Lot>(); mat = carMat(); private o = new THREE.Object3D(); private B = new THREE.Matrix4(); private c = new THREE.Color(); private e = new THREE.Euler(0, 0, 0, 'YXZ');
  constructor(scene: THREE.Object3D, public cars: Map<string, Car>, max: number | ((name: string) => number)) {
    const top = typeof max === 'number' ? () => max : max; let all = 0; for (const [k] of cars) if (!k.startsWith('wheel')) all += top(k); all = Math.min(all, typeof max === 'number' ? max : 60) * 6;
    for (const [k, car] of cars) { const n = k.startsWith('wheel') ? all : top(k), g = car.geo.clone(), lamps = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); lamps.setUsage(THREE.DynamicDrawUsage); g.setAttribute('lamps', lamps); const mesh = new THREE.InstancedMesh(g, this.mat, n); mesh.setColorAt(0, this.c.set('#fff')); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); this.lots.set(k, { car, mesh, lamps, n: 0 }); car.geo.dispose(); }
  }
  begin() { for (const l of this.lots.values()) l.n = 0; }
  /** `lamps`: front, back, red siren, blue siren. `turned` is how far the wheels have rolled, in metres. */
  put(name: string, M: THREE.Matrix4, paint: THREE.Color, lamps: readonly [number, number, number, number], turned = 0, steer = 0, wheels = true): boolean {
    const l = this.lots.get(name); if (!l || l.n >= l.mesh.instanceMatrix.count) return false; const i = l.n++; l.mesh.setMatrixAt(i, M); l.mesh.setColorAt(i, paint); l.lamps.setXYZW(i, ...lamps); if (!wheels) return true;
    for (const [x, y, z, r, w, st] of l.car.wheels) for (const s of x ? [1, -1] : [1]) { const q = this.lots.get(`wheel${st}`)!; if (q.n >= q.mesh.instanceMatrix.count) continue; this.o.position.set(x * s, y, z); this.o.rotation.copy(this.e.set(turned / r, z > 0 ? steer : 0, 0)); this.o.scale.set((w / 2) * s, r, r * s); this.o.updateMatrix(); const k = q.n++; q.mesh.setMatrixAt(k, this.B.multiplyMatrices(M, this.o.matrix)); }
    return true;
  }
  end() { for (const l of this.lots.values()) { l.mesh.count = l.n; if (!l.n) continue; l.mesh.instanceMatrix.needsUpdate = l.lamps.needsUpdate = true; if (l.mesh.instanceColor) l.mesh.instanceColor.needsUpdate = true; } }
}
