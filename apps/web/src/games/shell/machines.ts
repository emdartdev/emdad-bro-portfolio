import * as THREE from 'three';
import { Person } from './people.ts';
import type { GunId } from './shooter.ts';
import { carMat, loadCars, type Car } from './vehicles.ts';

/** Things modelled in Blender that stand alone: guns, hands and robots (`assets-src/cars/guns.py`, `robots.py`). Give it to `stage.own`. */
export class Models {
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private constructor(private all: Map<string, Car>, private env: number) {}
  static async load(names: readonly string[], url: string, env = 1, signal?: AbortSignal) { return new Models(await loadCars(names, signal, url), env); }
  get(n: string): Car { const c = this.all.get(n); if (!c) throw new Error(`no model ${n}`); return c; }
  geo(n: string) { return this.get(n).geo; }
  /** One material for each paint, shared by every mesh that wears it. */
  mat(paint = '#ffffff') { let m = this.mats.get(paint); if (!m) { m = carMat({ instanced: false, env: this.env }); m.color.set(paint); this.mats.set(paint, m); } return m; }
  mesh(n: string, paint?: string) { const o = new THREE.Mesh(this.geo(n), this.mat(paint)); o.castShadow = o.receiveShadow = true; return o; }
  dispose() { for (const c of this.all.values()) c.geo.dispose(); for (const m of this.mats.values()) m.dispose(); }
}
const GUNS: readonly GunId[] = ['pistol', 'smg', 'rifle', 'shotgun', 'sniper', 'lmg'];
/** The guns lie along +z with the grip at the origin, in metres. */
export async function loadGuns(ids: readonly GunId[] = GUNS, hands = true, env = 0.9, signal?: AbortSignal): Promise<Models> { const m = await Models.load([...ids, ...(hands ? ['handr', 'handl'] : [])], '/games/guns.dat', env, signal); for (const n of [...ids, ...(hands ? ['handr', 'handl'] : [])]) m.geo(n).scale(0.1, 0.1, 0.1); return m; }
/** A robot with the same 13 bones as the people, so it takes every pose. */
export class Robot extends Person {
  private m: THREE.MeshStandardMaterial;
  constructor(car: Car, paint: string, size = 1, env = 1) {
    const g = car.geo; if (!g.hasAttribute('skinIndex')) { const k = g.getAttribute('kind') as THREE.BufferAttribute, n = k.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const v = k.getX(i); si[i * 4] = v >> 4; sw[i * 4] = 255; k.setX(i, v % 16); } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.9); }
    const m = carMat({ instanced: false, env }); m.color.set(paint); (m.userData['lamps'] as THREE.Vector4).set(1.4, 1, 0, 0); super({ geo: g, map: null as never, at: car.at!, tall: car.tall ?? 1.75, faces: [] }, m, size); this.m = m;
  }
  flash(c: string | null, k = 0.7) { if (c) { this.m.emissive.set(c); this.m.emissiveIntensity = k; } else this.m.emissiveIntensity = 0; }
  /** 0 when switched off, 1 awake, more when angry. */
  eyes(k: number) { (this.m.userData['lamps'] as THREE.Vector4).x = k; }
  override dispose() { super.dispose(); this.m.dispose(); }
}
