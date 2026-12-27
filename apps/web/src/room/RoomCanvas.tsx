import type { Content } from '@room/shared';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BufferAttribute, BufferGeometry, CanvasTexture, DepthTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, type Texture, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera, type ShaderMaterial } from 'three';
import { drawNote, handReady, openNote, stickyNotes, type StickyNote } from './notes.ts';
import { audio } from '../audio/engine.ts';
import { imageUrl } from '../lib/api.ts';
import { lower, rateGpu, settings } from '../lib/quality.ts';
import { set, useRoom } from '../lib/store.ts';
import { curve } from '../os/core/input.ts';
import type { Level } from '../os/core/route.ts';
import type { OsScreen } from '../os/screen.ts';
import { openLite, toggleLamp } from '../os/useOs.ts';
import { cloth, defaultArt, drawClock, drawVu } from './art.ts';
import { crtMaterial, photoMaterial, rainMaterial, roomMaterial, shared, steamMaterial } from './materials.ts';
import { picture } from './pictures.ts';
import { LEVELS, Rig, sourceCamera } from './rig.ts';
import data from './room.json';
import { openPacked, unpackShapes } from './shape.ts';

type V3 = [number, number, number];
type Quad = [V3, V3, V3, V3];
export type Pointer = (t: 'down' | 'move' | 'up' | 'wheel' | 'leave', x: number, y: number, d?: number) => string;
export type HotspotId = keyof typeof data.hotspots;
export const hotspots: { id: HotspotId; label: string }[] = [
  { id: 'monitor', label: 'Use the computer' }, { id: 'polaroid', label: 'About me' }, { id: 'diskbox', label: 'Projects' }, { id: 'controller', label: 'Arcade' }, { id: 'boombox', label: 'Play or pause radio' }, { id: 'lamp', label: 'Lamp on or off' },
  { id: 'hanging', label: 'Look at the wall cloth' }, { id: 'wall_1', label: 'Look at picture 1' }, { id: 'wall_2', label: 'Look at picture 2' }, { id: 'wall_3', label: 'Look at picture 3' }, { id: 'wall_4', label: 'Look at picture 4' }, { id: 'guitar', label: 'Strum the guitar' }, { id: 'tea', label: 'Tea, still hot' }, { id: 'clock', label: 'Alarm clock' },
];
/** What each object does. Shared by the mouse and the keyboard list. */
export function useHotspots(go: (p: string) => void, content: Content) {
  return (id: HotspotId) => {
    audio.start(); set({ hover: null });
    const note = stickyNotes(content.settings).find((n) => n.id === id); if (note) { audio.sfx('tap'); openNote(note); return; }
    const page = { monitor: '/os', polaroid: '/about', diskbox: '/projects', controller: '/arcade' }[id as string];
    if (page) { audio.sfx('tap'); go(page); } else if (id === 'lamp') toggleLamp(); else if (id === 'tea') audio.sfx('glass'); else if (id === 'guitar') audio.sfx('strum'); else if (id === 'clock') audio.sfx('clock');
    else if (id === 'boombox') { audio.sfx('tap'); if (useRoom.getState().player.list.length) audio.toggle(); else go('/fm'); }
    else { const f = content.frames.find((x) => x.slot === id), own = f?.image_path ? { src: imageUrl(f.image_path)!, full: imageUrl(f.image_path, 2160)!, alt: f.alt } : defaultArt(id); set({ viewer: { title: id === 'hanging' ? 'Wall cloth' : `Picture ${id.slice(-1)}`, index: 0, items: [own] } }); }
  };
}
/** Page position of an object's centre, for the keyboard label. */
export const located: { at: ((id: HotspotId) => { x: number; y: number }) | null } = { at: null };

function quadGeometry(q: Quad) {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(q.flat()), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2)); g.setIndex([0, 3, 2, 0, 2, 1]); return g;
}
function glassGeometry() {
  const c = data.quads.crt, g = new PlaneGeometry(c.w, c.h, 24, 18), p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / c.w, v = p.getY(i) / c.h; p.setZ(i, -c.bulge * (u * u + v * v)); } return g;
}
const canvasTex = (c: HTMLCanvasElement) => { const t = new CanvasTexture(c); t.minFilter = LinearFilter; t.generateMipmaps = false; return t; };

function Photo({ slot, content, seen }: { slot: string; content: Content; seen: boolean }) {
  const mat = useMemo(photoMaterial, []), geo = useMemo(() => quadGeometry(data.quads[slot as 'wall_1'] as unknown as Quad), [slot]), inv = useThree((s) => s.invalidate), f = content.frames.find((x) => x.slot === slot), path = f?.image_path, crop = JSON.stringify(f?.crop ?? null);
  useEffect(() => {
    if (!seen) return; let live = true, tex: Texture | null = null; const q = data.quads[slot as 'wall_1'] as unknown as Quad, c = (JSON.parse(crop) as { x: number; y: number; w: number; h: number } | null) ?? { x: 0, y: 0, w: 1, h: 1 };
    const use = (t: Texture, w: number, h: number, k: typeof c) => {
      if (!live) { t.dispose(); return; } tex = t; t.anisotropy = 8; const a = (w * k.w) / (h * k.h), b = new Vector3(...q[0]).distanceTo(new Vector3(...q[1])) / new Vector3(...q[0]).distanceTo(new Vector3(...q[3]));
      mat.uniforms['uPhoto']!.value = t; mat.uniforms['uCrop']!.value.set(k.x, k.y, k.w, k.h); mat.uniforms['uFill']!.value.set(a > b ? b / a : 1, a > b ? 1 : a / b); inv();
    };
    const load = (u: string, k: typeof c) => picture(u, 'low').then((t) => { const i = t.image as { width: number; height: number }; use(t, i.width, i.height, k); }), whole = { x: 0, y: 0, w: 1, h: 1 };
    const plain = async () => { if (slot === 'hanging') { const k = cloth(); use(new CanvasTexture(k), k.width, k.height, whole); } else await load(defaultArt(slot).src, whole).catch(() => {}); };
    void (path ? load(imageUrl(path)!, c).catch(plain) : plain());
    return () => { live = false; tex?.dispose(); };
  }, [slot, path, crop, mat, inv, seen]);
  return <mesh geometry={geo} material={mat} />;
}

const NOTE_IDS = ['note_1', 'note_2', 'note_3', 'note_4', 'note_5', 'note_6', 'note_7'] as const;
/** One sticky note: written from the settings, and a little brighter under the mouse. */
function Note({ id, note, hot, seen }: { id: (typeof NOTE_IDS)[number]; note: StickyNote | undefined; hot: boolean; seen: boolean }) {
  const mat = useMemo(photoMaterial, []), geo = useMemo(() => quadGeometry(data.quads[id] as unknown as Quad), [id]), inv = useThree((s) => s.invalidate), key = JSON.stringify(note ?? null);
  useEffect(() => {
    if (!seen) return; let live = true, tex: Texture | null = null;
    void handReady().then(() => { if (!live) return; tex = new CanvasTexture(drawNote(note)); tex.minFilter = LinearMipmapLinearFilter; tex.anisotropy = 8; mat.uniforms['uPhoto']!.value = tex; inv(); });
    return () => { live = false; tex?.dispose(); };
  }, [key, mat, inv, seen]);
  useEffect(() => { mat.uniforms['uGain']!.value = hot ? 1.34 : 1.16; inv(); }, [hot, mat, inv]);
  return <mesh geometry={geo} material={mat} />;
}

function Scene3D({ level, screen, pointer, content, act, onLost, awake, onWarm }: { level: Level; screen: OsScreen; pointer: Pointer; content: Content; act: (id: HotspotId) => void; onLost: () => void; awake: boolean; onWarm: () => void }) {
  const { gl, size, camera, invalidate, scene } = useThree(), quality = useRoom((s) => s.quality), reduced = useRoom((s) => s.reduced), lamp = useRoom((s) => s.lamp), frames = useRef({ n: 0, t: 0 });
  const aspect = size.width / size.height, rig = useMemo(() => new Rig(level, aspect), []), room = useMemo(roomMaterial, []), rain = useMemo(rainMaterial, []), steam = useMemo(steamMaterial, []), glass = useMemo(glassGeometry, []);
  const tex = useMemo(() => { const t = new CanvasTexture(screen.canvas); t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t; }, [screen]), crt = useMemo(() => crtMaterial(tex, new Vector2(512, 384)), [tex]);
  const clock = useMemo(() => { const c = document.createElement('canvas'); drawClock(c, new Date(), true); return { c, t: canvasTex(c), g: quadGeometry(data.quads.clock as unknown as Quad), last: 0 }; }, []), vu = useMemo(() => { const c = document.createElement('canvas'); drawVu(c, null); return { c, t: canvasTex(c), lit: false }; }, []);
  const [meshes, setMeshes] = useState<Mesh[]>([]), loaded = useRef({ geo: false, pic: false, warm: false }), timer = useRef(0), lampAt = useRef({ v: 1, from: 1, t: 1 });
  // The first frame waits until the shapes, one picture and the graphics card's own programs are there. The card prepares those while the files are still on their way, and the page stays free.
  const check = () => { const l = loaded.current; if (l.geo && l.pic && l.warm) onWarm(); };
  useEffect(() => {
    // Two stand-ins for shapes that are still on their way: the room itself, and the same shapes when their depth is measured.
    let live = true; const bare = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3)), probes = [new Mesh(bare, room), new Mesh(bare, new MeshBasicMaterial({ side: DoubleSide }))]; scene.add(...probes);
    const done = () => { scene.remove(...probes); };
    void gl.compileAsync(scene, camera).catch(() => {}).then(() => { done(); if (live) { loaded.current.warm = true; check(); } });
    return () => { live = false; done(); };
  }, [gl]);
  useEffect(() => { if (awake) { invalidate(); requestAnimationFrame(() => requestAnimationFrame(() => set({ ready: true }))); } }, [awake, invalidate]);

  useEffect(() => { // shapes, then one depth picture per source camera so hidden surfaces are never painted
    let live = true; const targets: WebGLRenderTarget[] = [];
    openPacked('/room/room.dat').then(async (b) => {
      const parts = unpackShapes(b).map((p) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p.position, 3)); g.setIndex(new BufferAttribute(p.index, 1)); return g; });
      const s = new Scene(), m = new MeshBasicMaterial({ side: DoubleSide }), n = settings[useRoom.getState().quality].depth; for (const g of parts) { const c = new Mesh(g, m); c.frustumCulled = false; s.add(c); }
      await gl.compileAsync(s, sourceCamera('room')); if (!live) { m.dispose(); return; }
      LEVELS.forEach((l, i) => {
        const cam = sourceCamera(l), h = cam.aspect > 1 ? Math.round(n / cam.aspect) : n, w = cam.aspect > 1 ? n : Math.round(n * cam.aspect), rt = new WebGLRenderTarget(w, h, { depthTexture: new DepthTexture(w, h, UnsignedIntType) }); targets.push(rt);
        gl.setRenderTarget(rt); gl.clear(); gl.render(s, cam); shared.uDepth.value[i] = rt.depthTexture as DepthTexture; shared.uVP.value[i]!.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      }); gl.setRenderTarget(null); m.dispose();
      setMeshes(parts.map((g) => { const c = new Mesh(g, room); c.matrixAutoUpdate = false; c.frustumCulled = false; return c; })); loaded.current.geo = true; check();
    }).catch(() => { if (live) onLost(); });
    return () => { live = false; targets.forEach((t) => { t.depthTexture?.dispose(); t.dispose(); }); shared.uDepth.value = []; };
  }, [gl]);

  const kind = settings[quality].pics, want = useRef<(off: boolean) => void>(() => {});
  useEffect(() => { // the picture for where the visitor is comes first, the rest when idle
    let live = true; const made: Texture[] = [], asked = new Set<string>();
    const load = async (i: number, off: boolean) => {
      const key = `${LEVELS[i]}_${off ? 'off' : 'on'}`; if (asked.has(key)) return; asked.add(key);
      try { const t = await picture(`/room/${key}_${kind}.webp`, loaded.current.pic ? 'low' : 'high'); if (!live) { t.dispose(); return; } t.anisotropy = 8; made.push(t); gl.initTexture(t); (off ? shared.uOff : shared.uOn).value[i] = t; (off ? shared.uHaveOff : shared.uHave).value.setComponent(i, 1); invalidate(); if (!off && !loaded.current.pic) { loaded.current.pic = true; check(); } }
      catch { asked.delete(key); if (!off && !loaded.current.pic && live) onLost(); }
    };
    const first = LEVELS.indexOf(useRoom.getState().ready ? rig.level : level), idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 800));
    want.current = () => LEVELS.forEach((_, i) => void load(i, true));
    void load(first, false).then(() => idle(async () => { for (const i of [0, 1, 2]) if (live) await load(i, false); if (live && kind !== 'low') idle(async () => { for (const i of [first, 0, 1, 2]) if (live) await load(i, true); }); if (live && !useRoom.getState().lamp) want.current(true); }));
    return () => { live = false; made.forEach((t) => t.dispose()); shared.uOn.value = []; shared.uOff.value = []; shared.uHave.value.set(0, 0, 0); shared.uHaveOff.value.set(0, 0, 0); };
  }, [kind, gl]);

  useEffect(() => { screen.setScale(level === 'screen' ? settings[quality].screen : 3); }, [screen, quality, level]);
  const drawn = useRef(0); // a texture cannot change size, so a new canvas size starts a new one
  useEffect(() => { if (!lamp) want.current(true); lampAt.current = { v: lampAt.current.v, from: lampAt.current.v, t: 0 }; invalidate(); }, [lamp, invalidate]);
  useEffect(() => { if (reduced) set({ hover: null }); rig.go(level, reduced); invalidate(); }, [level, rig, reduced, invalidate]);
  useEffect(() => { screen.onDirty = () => invalidate(); const un = useRoom.subscribe(() => invalidate()); return () => { screen.onDirty = () => {}; un(); }; }, [screen, invalidate]);
  useEffect(() => { // losing the 3D context twice means this device cannot hold it
    let lost = 0; const c = gl.domElement, f = (e: Event) => { e.preventDefault(); if (++lost > 1) onLost(); }; c.addEventListener('webglcontextlost', f); return () => c.removeEventListener('webglcontextlost', f);
  }, [gl, onLost]);

  useEffect(() => { // look around, zoom
    const el = gl.domElement.parentElement!.parentElement!, pts = new Map<number, { x: number; y: number }>(); let last = { x: 0, y: 0 }, gap = 0, z0 = 1; const wide = () => (2 * Math.atan(rig.pose.tan * aspect) * 180) / Math.PI / el.clientWidth;
    const dist = () => { const [a, b] = [...pts.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
    const down = (e: PointerEvent) => { audio.start(); if (rig.level === 'screen') return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; gap = dist(); z0 = rig.zoom; rig.dragging = true; };
    const move = (e: PointerEvent) => {
      if (rig.level === 'screen') { if (!useRoom.getState().reduced && e.pointerType === 'mouse' && location.pathname !== '/contact' && !location.pathname.endsWith('/play')) { rig.look.x = (e.clientX / el.clientWidth - 0.5) * 2; rig.look.y = -(e.clientY / el.clientHeight - 0.5) * 2; invalidate(); } return; }
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size > 1) { if (gap) rig.zoom = z0 * (dist() / gap); } else { const k = wide(); rig.look.x -= (e.clientX - last.x) * k; rig.look.y += (e.clientY - last.y) * k; } last = { x: e.clientX, y: e.clientY }; rig.limit(aspect); invalidate();
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); gap = 0; const p = [...pts.values()][0]; if (p) last = p; else rig.dragging = false; };
    const wheel = (e: WheelEvent) => { if (rig.level === 'screen') return; rig.zoom *= e.deltaY < 0 ? 1.06 : 1 / 1.06; rig.limit(aspect); invalidate(); };
    el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: true });
    return () => { el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); };
  }, [gl, rig, aspect, invalidate]);

  const project = (x: number, y: number, z: number) => { const v = new Vector3(x, y, z).project(camera); return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height }; };
  located.at = (id) => { const h = data.hotspots[id]; return project((h.min[0]! + h.max[0]!) / 2, h.max[1]!, (h.min[2]! + h.max[2]!) / 2); };

  useFrame((st, rawDt) => {
    const dt = Math.min(rawDt, 0.1), game = location.pathname.endsWith('/play'), now = st.clock.elapsedTime, on = useRoom.getState(), fx = quality !== 'low' && !reduced;
    if (game) rig.look.x = rig.look.y = 0; // the glass keeps still under a game
    rig.update(camera as PerspectiveCamera, aspect, dt, now, reduced || quality === 'low'); shared.uW.value.set(rig.pose.w0, rig.pose.w1, rig.pose.w2); shared.uTime.value = now;
    const L = lampAt.current, to = on.lamp ? 1 : 0; // relay click: 0.12 s of flicker, then a 0.35 s fade
    if (L.t < 0.47) { L.t += dt; L.v = reduced ? to : L.t < 0.12 ? L.from + (to - L.from) * (Math.floor(L.t / 0.04) % 2 ? 0.7 : 0.15) : L.from + (to - L.from) * Math.min(1, 0.4 + ((L.t - 0.12) / 0.35) * 0.6); } else L.v = to;
    shared.uLamp.value = L.v; shared.uFan.value += ((fx && level !== 'screen' ? 0.13 : 0) - shared.uFan.value) * Math.min(1, dt * 2); shared.uFanAngle.value += dt * (0.25 + 0.75 * L.v) * 1.5;
    if (screen.tick(performance.now())) { if (drawn.current !== screen.canvas.width) { drawn.current = screen.canvas.width; tex.dispose(); } tex.needsUpdate = true; }
    const c = data.quads.crt, [cx, cy, cz] = c.center as V3, a = project(cx - c.w / 2, cy + c.h / 2, cz - c.bulge / 2), b = project(cx + c.w / 2, cy - c.h / 2, cz - c.bulge / 2), rect = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }, u = crt.uniforms;
    u['uSize']!.value.set(screen.size.w, screen.size.h); u['uRow']!.value = (rect.h * gl.getPixelRatio()) / screen.size.h; u['uFlicker']!.value = reduced ? 0 : 1; u['uAspect']!.value = c.w / c.h;
    if (level === 'screen' && !rig.moving) { const o = on.crt; if (!o || Math.abs(o.x - rect.x) + Math.abs(o.y - rect.y) + Math.abs(o.w - rect.w) > 1) set({ crt: rect }); } else if (on.crt) set({ crt: null });
    const sec = Math.floor(Date.now() / 500); if (sec !== clock.last) { clock.last = sec; drawClock(clock.c, new Date(), sec % 2 === 0 || reduced); clock.t.needsUpdate = true; }
    const lv = audio.levels(); if (lv || vu.lit) { drawVu(vu.c, lv); vu.t.needsUpdate = true; vu.lit = !!lv; }
    const busy = !rig.settled || L.t < 0.47 || (fx && level !== 'screen');
    if (busy) { const f = frames.current; f.n++; f.t += rawDt; if (rawDt > 0.5) { f.n = 0; f.t = 0; } else if (f.t > 3) { if (f.n / f.t < 22 && on.ready && quality !== 'low') set({ quality: lower(quality) }); f.n = 0; f.t = 0; }
      // Rain, steam and the slow sway need no more than 30 pictures a second; a move, a look around or the lamp gets every one.
      clearTimeout(timer.current); if (rig.settled && L.t >= 0.47) timer.current = window.setTimeout(invalidate, 26); else invalidate(); }
    else { clearTimeout(timer.current); if (!game) timer.current = window.setTimeout(invalidate, screen.animated || lv ? 83 : 500); frames.current = { n: 0, t: 0 }; }
  });
  useEffect(() => () => clearTimeout(timer.current), []);
  if (import.meta.env.DEV) Object.assign(window, { __room: { scene, rig, shared, gl } });

  const notes = useMemo(() => stickyNotes(content.settings), [content.settings]), hoverLabel = useRoom((s) => s.hover?.label), ready = useRoom((s) => s.ready), seen = ready || level !== 'screen'; // someone who comes straight to the computer gets the pictures on the wall afterwards
  const spots: { id: HotspotId; label: string }[] = [...(level === 'screen' ? [] : hotspots), ...(level === 'room' && matchMedia('(pointer: coarse)').matches ? [] : notes)]; // too small for a finger from across the room
  const px = (e: ThreeEvent<PointerEvent | WheelEvent>): [number, number] => { const [u, v] = curve(e.uv!.x, e.uv!.y); return [u * screen.size.w, (1 - v) * screen.size.h]; };
  const cur = (c: string) => { gl.domElement.style.cursor = c; }, crtOn = level === 'screen', cq = data.quads.crt, st = data.quads.steam as V3, v = data.quads.vu;
  return (
    <>
      {meshes.map((m, i) => <primitive key={i} object={m} />)}
      {['polaroid', 'hanging', 'wall_1', 'wall_2', 'wall_3', 'wall_4'].map((s) => <Photo key={s} slot={s} content={content} seen={seen} />)}
      {NOTE_IDS.map((id) => { const n = notes.find((x) => x.id === id); return <Note key={id} id={id} note={n} seen={seen} hot={!!n && hoverLabel === n.label} />; })}
      <mesh geometry={glass} material={crt} position={cq.center as V3}
        {...(crtOn ? { onPointerDown: (e: ThreeEvent<PointerEvent>) => { audio.start(); (e.target as Element).setPointerCapture(e.pointerId); pointer('down', ...px(e)); }, onPointerMove: (e: ThreeEvent<PointerEvent>) => { if (e.uv) cur(pointer('move', ...px(e))); }, onPointerUp: (e: ThreeEvent<PointerEvent>) => { if (e.uv) pointer('up', ...px(e)); else pointer('leave', 0, 0); }, onPointerCancel: () => pointer('leave', 0, 0), onPointerOut: () => cur(''), onWheel: (e: ThreeEvent<WheelEvent>) => pointer('wheel', ...px(e), e.deltaY * 0.4) } : {})} />
      <mesh geometry={clock.g}><meshBasicMaterial map={clock.t} toneMapped={false} /></mesh>
      <mesh position={v.center as V3}><planeGeometry args={[v.w, v.h]} /><meshBasicMaterial map={vu.t} toneMapped={false} /></mesh>
      {quality !== 'low' && !reduced && <><mesh material={rain} position={[-0.17, 1.61, -0.135]}><planeGeometry args={[0.9, 0.98]} /></mesh><mesh material={steam} position={[st[0], st[1] + 0.085, st[2]]}><planeGeometry args={[0.08, 0.17]} /></mesh></>}
      {spots.map(({ id, label }) => {
        const h = data.hotspots[id], pad = id === 'tea' || id === 'controller' || id === 'polaroid' || id === 'clock' ? 0.014 : id.startsWith('note_') ? 0.006 : 0.004, stuck = id === 'polaroid' || id === 'guitar' || id.startsWith('note_'),
          // The boxes of the monitor and the lamp reach in front of the notes and the guitar, so they step aside for those.
          behind = (e: ThreeEvent<PointerEvent | MouseEvent>) => (id === 'monitor' || id === 'lamp') && e.intersections.some((i) => i.object.userData['stuck']), tip = (e: ThreeEvent<PointerEvent>) => { if (behind(e)) return; e.stopPropagation(); if (e.pointerType === 'mouse' && !rig.dragging) { cur('pointer'); set({ hover: { label, x: e.nativeEvent.clientX, y: e.nativeEvent.clientY } }); } };
        // never drawn, only felt by the pointer; it borrows a material so that no extra one is prepared
        return <mesh key={id} visible={false} material={crt} userData={{ stuck }} position={[0, 1, 2].map((i) => (h.min[i]! + h.max[i]!) / 2) as V3} onClick={(e) => { if (behind(e)) return; e.stopPropagation(); if (e.delta < 7) act(id); }} onPointerMove={tip} onPointerOut={() => { cur(''); set({ hover: null }); }}><boxGeometry args={[0, 1, 2].map((i) => h.max[i]! - h.min[i]! + pad * 2) as V3} /></mesh>;
      })}
    </>
  );
}

export function RoomCanvas(p: { level: Level; screen: OsScreen; pointer: Pointer; content: Content; go: (p: string) => void; paused: boolean }) {
  const quality = useRoom((s) => s.quality), act = useHotspots(p.go, p.content), [awake, setAwake] = useState(false);
  return (
    <Canvas flat linear frameloop={p.paused || !awake ? 'never' : 'demand'} dpr={Math.min(devicePixelRatio, settings[quality].dpr)} gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }} style={{ touchAction: 'none' }} aria-hidden="true" onCreated={({ gl }) => { gl.debug.checkShaderErrors = import.meta.env.DEV; /* asking for errors makes the page wait for the graphics card */ gl.capabilities.getMaxAnisotropy(); /* asked now, while the card has nothing else to do */ const q = rateGpu(gl.getContext()); if (q) set({ quality: q }); }}>
      <Scene3D level={p.level} screen={p.screen} pointer={p.pointer} content={p.content} act={act} onLost={openLite} awake={awake} onWarm={() => setAwake(true)} />
    </Canvas>
  );
}
export type { ShaderMaterial };
