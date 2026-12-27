import * as THREE from 'three';

type Drawn = THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>;
const flip = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide } as const;
/** Just enough of a scene for `renderer.compile`: a list of things to prepare. */
const listed = (l: THREE.Object3D[]) => ({ traverse: (f: (o: THREE.Object3D) => void) => l.forEach(f), traverseVisible: () => {} }) as unknown as THREE.Scene;
const wearing = (o: THREE.Object3D, material: THREE.Material) => Object.create(o, { material: { value: material } }) as THREE.Object3D;

/**
 * Hands the graphics card every program a scene needs, all at once. It then builds them side by side. Left alone, three.js asks for one when it first draws with it
 * and waits for it before asking for the next: that waiting was most of the time a game took to start.
 * `into` is the picture the scene is drawn to, because the programs depend on it. Returns the stand-ins, to be freed later.
 */
export function askPrograms(r: THREE.WebGLRenderer, things: THREE.Object3D[], scene: THREE.Scene, cam: THREE.Camera, into: THREE.WebGLRenderTarget | null): THREE.Material[] {
  const was = r.getRenderTarget(), made = new Map<string, THREE.MeshDepthMaterial>(), casters: THREE.Object3D[] = [];
  r.setRenderTarget(into); r.compile(listed(things), cam, scene);
  if (r.shadowMap.enabled) { // the shadows are drawn with materials of three.js itself, which it chooses like this
    for (const o of things) { const m = o as Drawn; if (!m.castShadow || !m.isMesh) continue; for (const x of [m.material].flat()) {
      const side = x.shadowSide ?? flip[x.side], own = m.customDepthMaterial; if (own) { own.side = side; casters.push(wearing(m, own)); continue; }
      const t = x as THREE.MeshStandardMaterial, cut = x.alphaTest > 0, map = cut ? t.map : null, alphaMap = cut ? t.alphaMap : null, key = cut ? x.uuid : String(side);
      let d = made.get(key); if (!d) { d = new THREE.MeshDepthMaterial({ side, map, alphaMap, alphaTest: x.alphaTest }); made.set(key, d); } casters.push(wearing(m, d));
    } }
    const fog = scene.fog; scene.fog = null; r.compile(listed(casters), cam, scene); scene.fog = fog;
  }
  r.setRenderTarget(was); return [...made.values()];
}
/** The same for the passes that finish the picture. */
export function askPasses(r: THREE.WebGLRenderer, quad: THREE.Mesh, cam: THREE.Camera, list: THREE.Material[], into: THREE.WebGLRenderTarget | null) { const was = r.getRenderTarget(); r.setRenderTarget(into); r.compile(listed(list.map((m) => wearing(quad, m))), cam); r.setRenderTarget(was); }
/** Waits, without holding up the page, until the card has built everything it was asked for. */
export async function programsReady(r: THREE.WebGLRenderer, most = 15_000) { const end = performance.now() + most; while (!allBuilt(r) && performance.now() < end) await new Promise((f) => setTimeout(f, 12)); }
export const allBuilt = (r: THREE.WebGLRenderer) => r.getContext().isContextLost() || !(r.info.programs ?? []).some((p) => !(p as unknown as { isReady(): boolean }).isReady());
