import * as THREE from 'three';
import { Garage, loadCars, type Car } from '../shell/vehicles.ts';
import { spec, type Kind, type Vehicle } from './sim.ts';

export const paints: Record<Kind, readonly string[]> = { sedan: ['#a6332c', '#e4ddd0', '#2f6d92', '#c79a35', '#3a3f4c', '#6b9a7a', '#b0b6bc', '#8a3f5e'], sport: ['#e23b2e', '#c9ced4', '#1f2730', '#f0b429', '#7a3fc0', '#1f8f86', '#2f9a5a', '#f06a9a'], bike: ['#c8372f', '#2d5f9e', '#e0a52e', '#30343f', '#2f8f7a', '#d96f2f', '#7a4fa3', '#cfd4da'], cng: ['#2f8f4e', '#2f8f4e', '#2a8a58', '#2f8f4e', '#38944a', '#2f8f4e', '#2a7f48', '#2f8f4e'], van: ['#ece4d6', '#f2f0ea', '#6c8fa8', '#c98652', '#8c9a78', '#a33a30', '#4c5a78', '#b9bfc6'], truck: ['#c8452f', '#2f6f8f', '#d8a024', '#3f7a52', '#8a4a86', '#d8c23a', '#4a5a78', '#b0552e'], suv: ['#3a4654', '#dcd6ca', '#5a2e2a', '#2f4a3c', '#15181e', '#8a8f98', '#7a6a4a', '#2b3a5a'], police: ['#f4f6f7'], boat: ['#f0ece2', '#c8452f', '#2f7f8d', '#f0ece2', '#d8a024', '#f0ece2', '#30343f', '#f0ece2'], patrol: ['#f4f6f7'] };
export const kinds = Object.keys(spec) as Kind[];
/** Draws every vehicle of the city, one shape at a time. */
export class Fleet {
  static load = (signal?: AbortSignal) => loadCars(kinds, signal);
  private g: Garage; private o = new THREE.Object3D(); private A = new THREE.Matrix4(); private c = new THREE.Color();
  constructor(scene: THREE.Scene, private cars: Map<string, Car>, max = 34) { this.g = new Garage(scene, cars, (k) => (k === 'patrol' ? 8 : k === 'boat' ? 4 : max)); }
  seat(k: Kind) { return this.cars.get(k)!.seat; }
  matrix(v: Vehicle, wet = 0): THREE.Matrix4 { this.o.position.set(v.x, v.y + wet, v.z); this.o.rotation.set(-v.pitch, v.h, v.lean * (v.kind === 'bike' ? 1.3 : v.kind === 'boat' ? 0.8 : -0.22), 'YXZ'); this.o.scale.setScalar(1); this.o.updateMatrix(); return this.o.matrix; }
  draw(cars: readonly Vehicle[], x: number, z: number, t: number, night: number, far = 330) {
    this.g.begin(); for (const v of cars) { const d = Math.max(Math.abs(v.x - x), Math.abs(v.z - z)); if (d > far) continue; const sea = v.kind === 'boat' || v.kind === 'patrol', M = this.A.copy(this.matrix(v, sea ? -0.72 + Math.sin(t * 1.3 + v.id) * 0.1 : 0)), dead = v.hp <= 0, off = dead || v.role === 'parked', call = (v.kind === 'police' && v.role === 'police' && !dead) || v.kind === 'patrol' ? 1 : 0, beat = Math.sin(t * 13 + v.id), front = dead ? 0 : off ? 0.12 : 0.7 + night * 3.2, back = dead ? 0 : off ? 0.1 : 0.35 + night * 1.1 + (v.brake ? 2.6 : 0);
      this.g.put(v.kind, M, this.c.set(paints[v.kind][v.tint % paints[v.kind].length]!).multiplyScalar(dead ? 0.22 : 1), [front, back, call * Math.max(0, beat) * 5 + 0.06, call * Math.max(0, -beat) * 5 + 0.06], v.roll, v.st * spec[v.kind].steer * 0.8, d < 190); } this.g.end();
  }
}
