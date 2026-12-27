import * as THREE from 'three';

type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; grow: number; r: number; g: number; b: number; a: number; fall: number; drag: number; kind: number; add: number; rot: number };
/** kind: 0 soft glow, 1 disc, 2 smoke, 3 ring, 4 star, 5 paper. add: 1 lights up what is behind it. */
export type Puff = { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; t?: number; size?: number; grow?: number; c?: string; a?: number; fall?: number; drag?: number; kind?: number; add?: number };
const MAX = 900, C = new THREE.Color(), R = Math.random, S = (n: number) => (R() - 0.5) * 2 * n;
const vert = `attribute vec3 at; attribute vec4 tint; attribute vec4 more; varying vec2 q; varying vec4 col; varying vec2 k; varying float e;
void main(){ q = position.xy * 2.0; col = tint; k = more.zw; e = more.y; float s = sin(more.y), c = cos(more.y); vec4 p = viewMatrix * vec4(at, 1.0); p.xy += mat2(c, s, -s, c) * position.xy * more.x; gl_Position = projectionMatrix * p; }`;
const frag = `varying vec2 q; varying vec4 col; varying vec2 k; varying float e;
void main(){ float r = length(q), a = 0.0;
 if (k.x < 0.5) a = pow(max(0.0, 1.0 - r), 1.8); else if (k.x < 1.5) a = smoothstep(1.0, 0.85, r); else if (k.x < 2.5) { vec2 w = q + 0.22 * sin(q.yx * 3.1 + e * vec2(5.0, 3.0)); a = smoothstep(1.0, 0.0, r + 0.2 * sin(w.x * 4.3 + e * 9.0) * cos(w.y * 4.9 - e * 6.0) + 0.09 * sin(w.x * 10.0 - e * 4.0) * sin(w.y * 9.0 + e * 11.0)) * (1.0 - smoothstep(0.7, 1.0, r)); } // e is the turn of the puff, so no two look the same
 else if (k.x < 3.5) a = smoothstep(1.0, 0.9, r) * smoothstep(0.62, 0.86, r); else if (k.x < 4.5) a = max(0.0, 1.0 - (abs(q.x) * abs(q.y) * 26.0 + r)); else a = step(abs(q.y), 0.55);
 a *= col.a; if (a < 0.004) discard; gl_FragColor = vec4(col.rgb, 1.0);
 #include <colorspace_fragment>
 gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - k.y)); // times a only now: before the colour change it would turn faint dust white
}`;
/** Every spark, puff, flame and beam of a game, in two draw calls. */
export class Fx {
  mesh: THREE.Mesh; beams: THREE.InstancedMesh; private bits: Bit[] = []; private rays: { a: THREE.Vector3; b: THREE.Vector3; t: number; life: number; w: number; c: THREE.Color }[] = []; private geo = new THREE.InstancedBufferGeometry(); private at: THREE.InstancedBufferAttribute; private tint: THREE.InstancedBufferAttribute; private more: THREE.InstancedBufferAttribute; shake = 0;
  constructor(scene: THREE.Scene, private calm = false) {
    const q = new THREE.PlaneGeometry(1, 1); this.geo.setAttribute('position', q.getAttribute('position')); this.geo.setIndex(q.index); const dyn = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute('at', (this.at = dyn(3))); this.geo.setAttribute('tint', (this.tint = dyn(4))); this.geo.setAttribute('more', (this.more = dyn(4))); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
    this.beams = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), 64); this.beams.frustumCulled = false; this.beams.count = 0; this.beams.setColorAt(0, C); scene.add(this.mesh, this.beams);
  }
  add(p: Puff) { if (this.bits.length >= MAX) this.bits.shift(); C.set(p.c ?? '#ffffff'); const t = p.t ?? 0.5; this.bits.push({ x: p.x, y: p.y, z: p.z, vx: p.vx ?? 0, vy: p.vy ?? 0, vz: p.vz ?? 0, t, life: t, size: (p.size ?? 0.2) * (p.kind === 2 ? 0.9 + R() * 0.55 : 1), grow: p.grow ?? 0, r: C.r, g: C.g, b: C.b, a: p.a ?? 1, fall: p.fall ?? 0, drag: p.drag ?? 0, kind: p.kind ?? 0, add: p.add ?? 0, rot: p.kind === 0 || p.kind === 3 ? 0 : R() * 6 }); }
  /** Always a whole number: the loops count down to zero. */
  private n(k: number) { return Math.max(1, Math.round(this.calm ? k * 0.4 : k)); }
  sparks(x: number, y: number, z: number, c = '#ffd98a', k = 10, v = 5) { for (let i = this.n(k); i--;) this.add({ x, y, z, vx: S(v), vy: R() * v, vz: S(v), t: 0.25 + R() * 0.3, size: 0.05 + R() * 0.07, c, fall: 12, kind: 1, add: 0.8 }); }
  dust(x: number, y: number, z: number, c = '#cdb894', k = 5, size = 0.35) { for (let i = this.n(k); i--;) this.add({ x: x + S(0.2), y: y + 0.08, z: z + S(0.2), vx: S(1), vy: R() * 0.8, vz: S(1), t: 0.5 + R() * 0.4, size, grow: 1, c, a: 0.42, drag: 2, kind: 2 }); }
  /** The flash of a landed blow. */
  bang(x: number, y: number, z: number, c = '#ffe08a', s = 1) { this.add({ x, y, z, t: 0.14, size: 1.3 * s, grow: 3 * s, c, kind: 4, add: 1 }); this.add({ x, y, z, t: 0.2, size: 0.4 * s, grow: 5 * s, c: '#ffffff', kind: 3, add: 0.7, a: 0.8 }); this.sparks(x, y, z, c, 8 * s, 5); }
  boom(x: number, y: number, z: number, s = 1) {
    this.add({ x, y: y + 0.4 * s, z, t: 0.22, size: 4 * s, grow: 9 * s, c: '#fff2c4', add: 1 }); this.add({ x, y: y + 0.3, z, t: 0.35, size: s, grow: 14 * s, c: '#ffcf8a', kind: 3, add: 0.8, a: 0.7 });
    for (let i = this.n(16); i--;) this.add({ x: x + S(0.4 * s), y: y + R() * s * 0.7, z: z + S(0.4 * s), vx: S(4 * s), vy: R() * 5 * s, vz: S(4 * s), t: 0.3 + R() * 0.35, size: (0.7 + R() * 0.7) * s, grow: 1.4, c: ['#ff8a2a', '#ffc23d', '#ff5a1f'][(R() * 3) | 0]!, drag: 3, kind: 2, add: 0.8 });
    for (let i = this.n(12); i--;) this.add({ x: x + S(0.6 * s), y: y + R() * s, z: z + S(0.6 * s), vx: S(1.6 * s), vy: 1 + R() * 2 * s, vz: S(1.6 * s), t: 1 + R() * 0.9, size: (0.8 + R()) * s, grow: 1.3 * s, c: '#4a444c', a: 0.55, drag: 1.2, kind: 2 }); this.sparks(x, y + 0.4, z, '#ffd070', 18 * s, 10 * s);
  }
  confetti(x: number, y: number, z: number, k = 60) { for (let i = this.n(k); i--;) this.add({ x: x + S(2), y, z: z + S(1), vx: S(5), vy: 5 + R() * 6, vz: S(3), t: 1.8 + R(), size: 0.16, c: ['#ff5d73', '#ffd45e', '#5fe0d0', '#9f8bff', '#8ee66b'][(R() * 5) | 0]!, fall: 7, drag: 1, kind: 5 }); }
  beam(a: THREE.Vector3Like, b: THREE.Vector3Like, c = '#ffe9a8', w = 0.03, t = 0.07) { if (this.rays.length > 63) this.rays.shift(); this.rays.push({ a: new THREE.Vector3().copy(a), b: new THREE.Vector3().copy(b), t, life: t, w, c: new THREE.Color(c) }); }
  jolt(k: number) { if (!this.calm) this.shake = Math.min(1.2, Math.max(this.shake, k)); }
  clear() { this.bits = []; this.rays = []; this.shake = 0; }
  private o = new THREE.Object3D();
  /** Call last, after the camera has its place for this frame. */
  draw(dt: number, cam: THREE.Camera) {
    let n = 0; const A = this.at.array, T = this.tint.array, K = this.more.array;
    for (let i = 0; i < this.bits.length; i++) { const b = this.bits[i]!; if ((b.t -= dt) <= 0) continue; this.bits[n] = b; const d = Math.max(0, 1 - b.drag * dt); b.vx *= d; b.vz *= d; b.vy = b.vy * d - b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.size += b.grow * dt; if (b.kind === 5) b.rot += dt * 6; const f = b.t / b.life; A[n * 3] = b.x; A[n * 3 + 1] = b.y; A[n * 3 + 2] = b.z; T[n * 4] = b.r; T[n * 4 + 1] = b.g; T[n * 4 + 2] = b.b; T[n * 4 + 3] = b.a * Math.min(1, f * 1.8); K[n * 4] = b.size; K[n * 4 + 1] = b.rot; K[n * 4 + 2] = b.kind; K[n * 4 + 3] = b.add; n++; }
    this.bits.length = n; this.geo.instanceCount = n; this.at.needsUpdate = this.tint.needsUpdate = this.more.needsUpdate = true;
    this.rays = this.rays.filter((r) => (r.t -= dt) > 0); this.beams.count = this.rays.length; this.rays.forEach((r, i) => { const k = r.t / r.life; this.o.position.copy(r.a); this.o.lookAt(r.b); this.o.scale.set(r.w * k, r.w * k, r.a.distanceTo(r.b)); this.o.updateMatrix(); this.beams.setMatrixAt(i, this.o.matrix); this.beams.setColorAt(i, r.c); }); this.beams.instanceMatrix.needsUpdate = true; this.beams.instanceColor!.needsUpdate = true;
    if (this.shake > 0.002) { const s = this.shake * 0.22; cam.position.x += S(s); cam.position.y += S(s); cam.position.z += S(s); this.shake *= Math.exp(-dt * 7); }
  }
}
const glow = (c: string, body: string, n: { value: number }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, t: n }, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 q; uniform vec3 c; uniform float t; void main(){ float a = ${body}; gl_FragColor = vec4(c * a, a);\n#include <colorspace_fragment>\n}` });
/** A column of light with a ring on the floor: a place to go to. Put it at the floor. */
export function beacon(c = '#59e0ff', r = 1.5, h = 9): THREE.Group {
  const g = new THREE.Group(), t = { value: 0 }, a = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, true).translate(0, h / 2, 0), glow(c, 'pow(max(0.0, 1.0 - q.y), 2.4) * (0.42 + 0.12 * sin(q.y * 26.0 - t * 5.0))', t)), b = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.5, r * 2.5).rotateX(-Math.PI / 2).translate(0, 0.03, 0), glow(c, 'smoothstep(1.0, 0.96, length(q - 0.5) * 2.0) * (smoothstep(0.76, 0.82, length(q - 0.5) * 2.0) * 0.8 + 0.12 + 0.35 * smoothstep(0.05, 0.0, abs(length(q - 0.5) * 2.0 - fract(t * 0.55) * 0.8)))', t)); a.renderOrder = b.renderOrder = 6; a.onBeforeRender = () => { t.value = (performance.now() / 1000) % 1000; }; g.add(a, b); return g;
}
/** A wall of light with radius 1 and height 1, for waves that run outwards: scale it. */
export function halo(c = '#ff7a3a'): THREE.Mesh { const t = { value: 0 }, m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), glow(c, 'pow(max(0.0, 1.0 - q.y), 1.6) * (0.85 + 0.15 * sin(q.x * 240.0 + t * 20.0))', t)); m.renderOrder = 6; m.frustumCulled = false; m.onBeforeRender = () => { t.value = (performance.now() / 1000) % 1000; }; return m; }
