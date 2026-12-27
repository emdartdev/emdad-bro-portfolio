import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { pageMeta } from './lib/seo.ts';
import { set, useRoom } from './lib/store.ts';
import { ImageViewer, VideoOverlay } from './hud/Overlays.tsx';
import { Hud } from './hud/Hud.tsx';
import { ContactForm } from './os/ContactForm.tsx';
import { curve } from './os/core/input.ts';
import { LANDSCAPE, PORTRAIT } from './os/core/types.ts';
import { Mirror } from './os/mirror/Mirror.tsx';
import { OsScreen } from './os/screen.ts';
import { useOs } from './os/useOs.ts';
import { RoomCanvas, hotspots, located, useHotspots, type Pointer } from './room/RoomCanvas.tsx';
import { audio } from './audio/engine.ts';
import { stickyNotes } from './room/notes.ts';
import { stillStyle } from './room/rig.ts';

const gameShell = () => import('./games/shell/GameShell.tsx'), GameShell = lazy(gameShell);
const flat = new URLSearchParams(location.search).get('view') === 'flat';

function useViewport() {
  const get = () => ({ w: innerWidth, h: innerHeight }), [v, setV] = useState(get);
  useEffect(() => { const f = () => setV(get()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []); return v;
}
/** The OS on its own, without the room: used for testing, and by ?view=flat. */
function Flat({ screen, pointer }: { screen: OsScreen; pointer: Pointer }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const b = box.current!; b.prepend(screen.canvas); let id = 0; const loop = (t: number) => { screen.tick(t); const r = screen.canvas.getBoundingClientRect(), o = useRoom.getState().crt; if (!o || Math.abs(o.x - r.x) + Math.abs(o.w - r.width) + Math.abs(o.y - r.y) > 1) set({ crt: { x: r.x, y: r.y, w: r.width, h: r.height } }); id = requestAnimationFrame(loop); }; id = requestAnimationFrame(loop); set({ ready: true }); return () => { cancelAnimationFrame(id); }; }, [screen]);
  const at = (e: { clientX: number; clientY: number }): [number, number] => { const r = screen.canvas.getBoundingClientRect(); return [((e.clientX - r.x) / r.width) * screen.size.w, ((e.clientY - r.y) / r.height) * screen.size.h]; };
  return <div ref={box} className="flat" style={{ aspectRatio: '4 / 3' }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pointer('down', ...at(e)); }} onPointerMove={(e) => { e.currentTarget.style.cursor = pointer('move', ...at(e)); }} onPointerUp={(e) => pointer('up', ...at(e))} onWheel={(e) => pointer('wheel', ...at(e), e.deltaY * 0.4)} />;
}

export default function RoomApp() {
  const view = useViewport(), phone = view.w < 640 && view.h > view.w, size = phone ? PORTRAIT : LANDSCAPE, screen = useMemo(() => new OsScreen(), []);
  const os = useOs(screen, size), { route, content } = os, ready = useRoom((s) => s.ready), viewer = useRoom((s) => s.viewer), video = useRoom((s) => s.video), crt = useRoom((s) => s.crt), contact = useRoom((s) => s.contact), reduced = useRoom((s) => s.reduced), full = useRoom((s) => s.gameFull) || view.w < 700 || view.h < 480, go = (p: string) => void os.navigate(p), act = useHotspots(go, content);
  useEffect(() => { screen.setOff(!!route.play && !full); }, [screen, route.play, full]);
  // Whoever looks at a game may well play it, so its code comes in quietly.
  const game = route.os.program === 'arcade' ? route.os.a : undefined; useEffect(() => { if (!ready || !game) return; const t = setTimeout(() => { void gameShell().then((m) => m.loadGame(game)).catch(() => { /* Start tries again */ }); }, 600); return () => clearTimeout(t); }, [ready, game]);
  const path = location.pathname, [first] = useState(route.level), [fade, setFade] = useState(false);
  useEffect(() => { document.title = pageMeta(path, content).title; }, [path, content]);
  useEffect(() => { if (!reduced || !ready) return; setFade(true); const t = setTimeout(() => setFade(false), 40); return () => clearTimeout(t); }, [route.level, reduced]);
  useEffect(() => { const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => set({ reduced: q.matches }); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  // The picture that boot.js put under the page keeps its place while the window changes size, and goes when the room is there.
  useEffect(() => { const el = document.getElementById('still'); if (!el || flat) return; if (ready) { el.remove(); return; } for (const [k, v] of Object.entries(stillStyle(first, view.w, view.h))) el.style.setProperty(k, `${v}px`); }, [ready, first, view]);
  // The contact form covers the program area; the inverse of the glass curve is close to flat there.
  let form: CSSProperties | null = null;
  if (route.os.program === 'contact' && route.level === 'screen' && contact === 'form' && crt) {
    const [, t] = flat ? [0, (size.top + 28) / size.h] : curve(0.5, (size.top + 34) / size.h), b = 1 - (size.bottom + 4) / size.h;
    form = phone ? {} : { left: crt.x + crt.w * 0.035, width: crt.w * 0.93, top: crt.y + crt.h * t, height: crt.h * (b - t), fontSize: Math.max(12, (crt.w / size.w) * 15) };
  }
  return (
    <div className="app" data-level={route.level}>
      {flat ? <Flat screen={screen} pointer={os.pointer} /> : <>
        <div className="scene" data-ready={ready}><RoomCanvas level={route.level} screen={screen} pointer={os.pointer} content={content} go={go} paused={!!route.play && full} /></div>
      </>}
      <div className="fade" data-on={fade} />
      <Hud level={flat ? 'screen' : route.level} settings={content.settings} />
      {route.level === 'screen' ? <Mirror nodes={os.nodes} act={os.act} focus={os.onFocus} title={os.title} /> : (
        <main className="mirror" aria-label="Room"><h1>{content.settings.owner_name}</h1><p>{content.settings.owner_role}</p><h2>Things in the room</h2>
          {hotspots.map((h) => <button key={h.id} type="button" onClick={() => act(h.id)} onFocus={() => { const p = located.at?.(h.id); if (p) set({ hover: { label: h.label, ...p } }); }} onBlur={() => set({ hover: null })}>{h.label}</button>)}</main>)}
      <nav className="note-links" aria-label="Sticky notes on the monitor">{stickyNotes(content.settings).map((n) => <a key={n.id} href={n.url} {...(n.url.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener' })} onFocus={() => { const p = located.at?.(n.id); if (p) set({ hover: { label: n.label, ...p } }); }} onBlur={() => set({ hover: null })}>{n.label}{n.url.startsWith('mailto:') ? '' : ' (new tab)'}</a>)}</nav>
      {form && <div className={`contact-over ${phone ? 'sheet' : ''}`} style={form}>{phone && <header><strong>Contact</strong><button className="btn" onClick={() => go('/os')}>Close</button></header>}<ContactForm settings={content.settings} look="crt" onResult={(r) => audio.sfx(r)} /></div>}
      {viewer && <ImageViewer />}{video && <VideoOverlay />}
      {route.play && !full && <div className="game-room" />}
      {route.play && <Suspense fallback={<div className="game"><p className="game-wait">Loading...</p></div>}><GameShell key={route.play} slug={route.play} game={content.games.find((g) => g.slug === route.play)} exit={() => go(`/arcade/${route.play}`)} /></Suspense>}
    </div>
  );
}
