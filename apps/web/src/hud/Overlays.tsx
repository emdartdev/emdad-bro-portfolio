import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { set, useRoom } from '../lib/store.ts';

function useDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!, back = document.activeElement as HTMLElement | null; d.showModal(); return () => { d.close(); back?.focus?.({ preventScroll: true }); }; }, []);
  return { ref, onCancel: (e: { preventDefault(): void }) => { e.preventDefault(); close(); } };
}

export function ImageViewer() {
  const v = useRoom((s) => s.viewer)!, close = () => set({ viewer: null }), dlg = useDialog(close);
  const [zoom, setZoom] = useState(1), [pan, setPan] = useState({ x: 0, y: 0 }), pts = useRef(new Map<number, { x: number; y: number }>()), start = useRef({ x: 0, y: 0, px: 0, py: 0, d: 0, z: 1 });
  const n = v.items.length, item = v.items[v.index]!;
  const go = (d: number) => { set({ viewer: { ...v, index: (v.index + d + n) % n } }); setZoom(1); setPan({ x: 0, y: 0 }); };
  const z = (k: number) => { const q = Math.min(5, Math.max(1, zoom * k)); setZoom(q); if (q === 1) setPan({ x: 0, y: 0 }); };
  const gap = () => { const [a, b] = [...pts.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); start.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, d: gap(), z: zoom }; };
  const move = (e: PointerEvent) => {
    if (!pts.current.has(e.pointerId)) return; pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); const s = start.current;
    if (pts.current.size === 2 && s.d) setZoom(Math.min(5, Math.max(1, (s.z * gap()) / s.d))); else if (zoom > 1) setPan({ x: s.px + e.clientX - s.x, y: s.py + e.clientY - s.y });
  };
  const up = (e: PointerEvent) => { const two = pts.current.size === 2; pts.current.delete(e.pointerId); const dx = e.clientX - start.current.x; if (!two && zoom === 1 && n > 1 && Math.abs(dx) > 60) go(dx > 0 ? -1 : 1); };
  return (
    <dialog {...dlg} className="viewer" aria-label={`${v.title} pictures`} onKeyDown={(e) => { if (e.key === 'ArrowRight' && n > 1) go(1); if (e.key === 'ArrowLeft' && n > 1) go(-1); if (e.key === '+' || e.key === '=') z(1.4); if (e.key === '-') z(1 / 1.4); }}>
      <header><strong>{v.title}{n > 1 ? `, image ${v.index + 1} of ${n}` : ''}</strong><button className="btn" onClick={close}>Close</button></header>
      <div className="stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => pts.current.delete(e.pointerId)} onWheel={(e) => z(e.deltaY < 0 ? 1.15 : 1 / 1.15)} onDoubleClick={() => z(zoom > 1 ? 0.01 : 2.5)}>
        <img key={item.full} src={zoom > 1 ? item.full : item.src} srcSet={item.full === item.src ? undefined : `${item.src} 1080w, ${item.full} 2160w`} sizes={zoom > 1 ? '2160px' : '100vw'} alt={item.alt} draggable={false} style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }} />
        {n > 1 && <><button className="arrow left" aria-label="Previous image" onClick={() => go(-1)}>&lt;</button><button className="arrow right" aria-label="Next image" onClick={() => go(1)}>&gt;</button></>}
      </div>
      <footer><span>{item.alt}</span><span className="row"><button className="btn" onClick={() => z(1 / 1.4)}>Zoom out</button><button className="btn" onClick={() => z(0.01)}>Fit</button><button className="btn" onClick={() => z(1.4)}>Zoom in</button></span></footer>
    </dialog>
  );
}

export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url), h = u.hostname.replace(/^www\.|^m\./, '');
    const yt = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? (u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]) : null;
    if (yt && /^[\w-]{6,20}$/.test(yt)) return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1`;
    const vm = h === 'vimeo.com' ? u.pathname.match(/^\/(\d+)/)?.[1] : null;
    return vm ? `https://player.vimeo.com/video/${vm}?autoplay=1&dnt=1` : null;
  } catch { return null; }
}
export function VideoOverlay() {
  const url = useRoom((s) => s.video)!, close = () => set({ video: null }), dlg = useDialog(close), src = embedUrl(url);
  return (
    <dialog {...dlg} className="viewer" aria-label="Video"><header><strong>Video</strong><button className="btn" onClick={close}>Close</button></header>
      <div className="stage">{src ? <iframe src={src} title="Video" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /> : <p>This video opens on its own site. <a href={url} target="_blank" rel="noopener">Watch the video</a></p>}</div></dialog>
  );
}
