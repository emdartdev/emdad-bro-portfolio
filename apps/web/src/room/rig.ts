import { PerspectiveCamera, Vector3 } from 'three';
import type { Level } from '../os/core/route.ts';
import data from './room.json';

const D = Math.PI / 180, tan = Math.tan, atan = Math.atan;
export const LEVELS: Level[] = ['room', 'desk', 'screen'];
type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; tan: number; w0: number; w1: number; w2: number };
const base = Object.fromEntries(LEVELS.map((l) => {
  const c = data.cameras[l], p = c.position as [number, number, number], t = c.target as [number, number, number], dx = t[0] - p[0], dy = t[1] - p[1], dz = t[2] - p[2];
  return [l, { p, yaw: atan(dx / -dz), pitch: atan(dy / Math.hypot(dx, dz)), half: tan((c.hfov / 2) * D), aspect: c.aspect }];
})) as unknown as Record<Level, { p: [number, number, number]; yaw: number; pitch: number; half: number; aspect: number }>;
const crt = data.quads.crt;

/** Framing for a screen shape. Only the angle and lens change, never the position, so the picture stays exact. */
export function framing(level: Level, aspect: number): Pose & { yawMax: number; pitchMax: number; zoom: number } {
  const b = base[level], i = LEVELS.indexOf(level), portrait = Math.min(1, Math.max(0, (1.35 - aspect) / 0.75));
  let v: number, yaw = b.yaw;
  if (level === 'screen') {
    const d = Math.abs(b.p[2] - crt.center[2]!); // whole glass visible, with some casing around it
    v = Math.max(crt.h / 2 / d / (aspect > 1 ? 0.85 : 0.8), crt.w / 2 / d / 0.95 / aspect);
  } else {
    const wide = tan((level === 'room' ? 39.6 : 39) / 2 * D), tall = tan((level === 'room' ? 42 : 46) / 2 * D);
    v = wide + (tall - wide) * portrait;
    if (level === 'room') yaw = b.yaw + portrait * atan((0.62 - b.p[0]) / 3.35) + (1 - portrait) * atan(0.09 / 3.7); // from the calendar to the guitar
    v = Math.min(v, tan(atan(b.half) - 3.5 * D) / aspect);
  }
  // Look limits shrink on wide screens so the edge of the picture is never reached.
  const spareX = (atan(b.half) - atan(v * aspect)) / D - 0.7 - Math.abs(yaw - b.yaw) / D, spareY = (atan(b.half / b.aspect) - atan(v)) / D - 0.7;
  const [yl, pl] = level === 'room' ? [12, 5] : level === 'desk' ? [8, 4] : [1, 1];
  return { x: b.p[0], y: b.p[1], z: b.p[2], yaw, pitch: b.pitch, tan: v, w0: +(i === 0), w1: +(i === 1), w2: +(i === 2), yawMax: Math.max(0, Math.min(yl, spareX)), pitchMax: Math.max(0, Math.min(pl, spareY)), zoom: level === 'room' ? 1.25 : level === 'desk' ? 1.15 : 1 };
}

/** How a camera move speeds up and slows down again. */
const strong = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3), soft = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

export class Rig {
  pose: Pose; private from: Pose; /** The move under way: how far along in seconds, how long, and its rhythm. */ private move = { at: 1, of: 1, ease: soft };
  level: Level; look = { x: 0, y: 0 }; private cur = { x: 0, y: 0 }; zoom = 1; private zcur = 1; dragging = false; private dir = new Vector3();
  constructor(level: Level, aspect: number) { this.level = level; this.pose = { ...framing(level, aspect) }; this.from = { ...this.pose }; }
  get moving() { return this.move.at < this.move.of; }
  /** A new choice during a move redirects from wherever the camera is now. */
  go(level: Level, instant: boolean) {
    if (level === this.level) return; const prev = this.level; this.level = level; this.from = { ...this.pose }; this.look = { x: 0, y: 0 }; this.zoom = 1;
    if (instant) { this.move.at = this.move.of; this.cur = { x: 0, y: 0 }; this.zcur = 1; return; }
    // It starts below zero, so the first picture of a move is always the place it starts from.
    this.move = { at: -1, of: level === 'screen' ? (prev === 'room' ? 1.25 : 0.9) : prev === 'screen' ? 0.8 : 1.1, ease: level === 'screen' || prev === 'screen' ? strong : soft };
  }
  limit(aspect: number) { const f = framing(this.level, aspect); this.look.x = Math.max(-f.yawMax, Math.min(f.yawMax, this.look.x)); this.look.y = Math.max(-f.pitchMax, Math.min(f.pitchMax, this.look.y)); this.zoom = Math.max(1, Math.min(f.zoom, this.zoom)); }
  update(cam: PerspectiveCamera, aspect: number, dt: number, time: number, still: boolean) {
    const m = this.move; if (m.at < m.of) m.at = m.at < 0 ? 0 : Math.min(m.of, m.at + dt);
    const to = framing(this.level, aspect), k = m.at < m.of ? m.ease(m.at / m.of) : 1, f = this.from, p = this.pose;
    for (const q of Object.keys(p) as (keyof Pose)[]) p[q] = f[q] + (to[q] - f[q]) * k;
    this.limit(aspect); const e = 1 - Math.exp(-dt / 0.09); this.cur.x += (this.look.x - this.cur.x) * e; this.cur.y += (this.look.y - this.cur.y) * e; this.zcur += (this.zoom - this.zcur) * e;
    const sway = still || this.dragging || this.level === 'screen' ? 0 : Math.min(0.4, to.yawMax * 0.1), s = Math.sin((time / 9) * Math.PI * 2) * sway;
    const yaw = p.yaw + (this.cur.x + s) * D, pitch = p.pitch + (this.cur.y + s * 0.25) * D;
    cam.position.set(p.x, p.y, p.z); this.dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).add(cam.position); cam.lookAt(this.dir);
    cam.fov = (2 * atan(p.tan / this.zcur)) / D; cam.aspect = aspect; cam.near = 0.05; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  get settled() { return !this.moving && Math.abs(this.look.x - this.cur.x) + Math.abs(this.look.y - this.cur.y) + Math.abs(this.zoom - this.zcur) < 0.002; }
}
/** The picture's own camera, used to project it back onto the shapes. */
export function sourceCamera(l: Level): PerspectiveCamera {
  const b = base[l], c = new PerspectiveCamera((2 * atan(b.half / b.aspect)) / D, b.aspect, 0.1, 60);
  c.position.set(...b.p); c.lookAt(new Vector3(...(data.cameras[l].target as [number, number, number]))); c.updateMatrixWorld(); return c;
}
/** Style for the loading picture, matched to the first camera so the change to 3D cannot be seen. */
export function stillStyle(level: Level, w: number, h: number) {
  const b = base[level], f = framing(level, w / h), full = (h / 2 / f.tan) * b.half * 2, shift = (tan(f.yaw - b.yaw) * h) / 2 / f.tan;
  return { width: full, height: full / b.aspect, left: w / 2 - full / 2 - shift, top: h / 2 - full / b.aspect / 2 };
}
