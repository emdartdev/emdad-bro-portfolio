import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { bakedContent, getContent, getProject, imageUrl } from '../lib/api.ts';
import { loadTracks, mediaItems, save, set, useRoom } from '../lib/store.ts';
import { audio } from '../audio/engine.ts';
import { buttons, firstFocus, hitTest, moveFocus } from './core/input.ts';
import { parentPath, parseRoute, programPaths } from './core/route.ts';
import type { Ctx, OsAction, OsData, OsSize } from './core/types.ts';
import { frame, programs } from './programs/index.ts';
import { measure } from './render/draw.ts';
import type { OsScreen } from './screen.ts';
import { site } from '@room/shared';

/** Starts with the content baked into the page and asks for news. When nothing changed, or the server is silent, the page stays as it is. */
export const contentQuery = { queryKey: ['content'], queryFn: getContent, staleTime: 60_000, initialData: bakedContent, initialDataUpdatedAt: 0 };
export const toggleMute = () => set((s) => { const muted = !s.muted; save('room:muted', muted ? '1' : '0'); audio.start(); setTimeout(() => audio.setMuted(muted)); return { muted }; });
export const toggleLamp = () => set((s) => { audio.start(); audio.sfx(s.lamp ? 'lampOff' : 'lampOn'); return { lamp: !s.lamp }; });
export const goFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); };
export const openLite = () => { save('room:lite', '1'); location.assign(`${location.pathname}?view=lite`); };

/** Everything the OS needs, from address and data to nodes, input and actions. */
export function useOs(screen: OsScreen, size: OsSize) {
  const { pathname } = useLocation(), navigate = useNavigate(), site_ = useMemo(() => parseRoute(pathname), [pathname]);
  const route = site_ ?? { level: 'screen' as const, os: { program: 'home' as const } };
  const s = useRoom();
  const q = useQuery(contentQuery), content = q.data ?? bakedContent();
  const list = content.projects.filter((p) => p.category_id === content.categories.find((c) => c.slug === route.os.a)?.id);
  const shown = route.os.program === 'projects' && route.os.a ? (list.find((p) => p.slug === route.os.b) ?? (route.os.b || size.compact ? undefined : list[0])) : undefined;
  const d = useQuery({ queryKey: ['project', route.os.a, shown?.slug], queryFn: () => getProject(route.os.a!, shown!.slug), enabled: !!shown, staleTime: 60_000 });

  useEffect(() => { loadTracks(content.tracks, undefined, content.settings.theme_track_id); }, [content.tracks, content.settings.theme_track_id]);
  // A shared song link selects that song; the visitor still presses play.
  useEffect(() => { const t = route.os.program === 'fm' && content.tracks.find((x) => x.slug === route.os.a); if (t && !useRoom.getState().player.playing) set((p) => ({ player: { ...p.player, track: t, duration: t.duration_s } })); }, [content.tracks, route.os.a, route.os.program]);

  // The song list follows the song that is on, also after Next.
  useEffect(() => {
    if (route.os.program !== 'fm') return; const n = live.current?.nodes.find((x) => x.id === 'fm-list'); if (n?.kind !== 'scroll') return;
    const row = n.children.find((x) => x.kind === 'button' && x.on); if (row && (row.y < n.offset || row.y + row.h > n.offset + n.h)) set((p) => ({ scroll: { ...p.scroll, 'fm-list': Math.max(0, Math.min(n.content - n.h, row.y - (n.h - row.h) / 2)) } }));
  }, [s.player.track?.id, s.player.station, route.os.program, route.os.a]);
  // Browsers allow music only after a click or key. The wait lets that same click act first, so pressing Play or Sound off always wins.
  useEffect(() => {
    const first = (e: Event) => { if (e.type === 'click' || !(e.target as HTMLElement).closest?.('button, a, input, textarea, select')) setTimeout(() => audio.begin()); };
    // Ordinary buttons and links share one tap; the computer's own controls and the 3D objects make theirs.
    const own = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.('.hud a, .hud button, .viewer button, .contact button, .contact a');
    const tap = (e: Event) => { if (own(e.target)) { audio.start(); audio.sfx('tap'); } }, over = (e: PointerEvent) => { const b = own(e.target); if (e.pointerType === 'mouse' && b && !b.contains(e.relatedTarget as Node | null)) audio.sfx('hover'); };
    addEventListener('click', first); addEventListener('keydown', first); addEventListener('click', tap, true); addEventListener('pointerover', over);
    return () => { removeEventListener('click', first); removeEventListener('keydown', first); removeEventListener('click', tap, true); removeEventListener('pointerover', over); };
  }, []);
  // Getting the sound ready takes a moment, so it waits until the room stands.
  useEffect(() => { if (!s.ready) return; const f = () => { if (!useRoom.getState().muted) audio.tryNow(); }; if ('requestIdleCallback' in window) requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 300); }, [s.ready]);
  // Moving between places: in and out of the computer, near and far in the room, deeper and back between screens.
  const from = useRef(pathname);
  useEffect(() => {
    const a = parseRoute(from.current), b = parseRoute(pathname), old = from.current; from.current = pathname; if (old === pathname || !a || !b || b.play || (a.os.program === 'fm' && b.os.program === 'fm')) return;
    const deep = (p: string) => (p === '/os' ? 0 : p.split('/').filter(Boolean).length);
    audio.sfx(a.level !== b.level ? (b.level === 'screen' ? 'enter' : a.level === 'screen' ? 'leave' : b.level === 'desk' ? 'near' : 'far') : deep(pathname) < deep(old) ? 'back' : 'open');
  }, [pathname]);
  useEffect(() => { if (s.hover) audio.sfx('hover'); }, [s.hover?.label]);
  const looking = !!s.viewer, was = useRef(false); useEffect(() => { if (looking !== was.current) { was.current = looking; audio.sfx(looking ? 'open' : 'back'); } }, [looking]);
  useEffect(() => { if (!s.video) return; audio.hold(); return () => audio.release(); }, [s.video]);

  const ctx = useMemo<Ctx>(() => ({
    state: { route: route.os, focus: s.focus, scroll: s.scroll }, size, measure,
    data: { content, status: q.isError ? 'error' : 'ready', detail: d.data ?? null, detailError: d.isError, player: s.player, muted: s.muted, contact: s.contact, imageUrl } satisfies OsData,
  }), [route.os, s.focus, s.scroll, size, content, q.isError, d.data, d.isError, s.player, s.muted, s.contact]);
  const nodes = useMemo(() => (route.level === 'screen' ? frame(ctx) : []), [ctx, route.level]);
  const live = useRef({ nodes, ctx, pathname, route, media: d.data?.media ?? [], title: shown?.title ?? '' }); live.current = { nodes, ctx, pathname, route, media: d.data?.media ?? [], title: shown?.title ?? '' };

  const program = route.level === 'screen' ? route.os.program : null;
  useEffect(() => { if (program) { screen.open(); } }, [program, route.os.a, screen]);
  useEffect(() => { set({ focus: program ? firstFocus(live.current.nodes) : null }); }, [program, route.os.a, route.os.b]);
  useEffect(() => {
    if (program !== 'contact') { set({ contact: 'dial' }); return; }
    if (useRoom.getState().reduced) { set({ contact: 'form' }); return; }
    audio.sfx('dial'); const t = setTimeout(() => set({ contact: 'form' }), 1750); return () => clearTimeout(t);
  }, [program]);

  screen.resize(size); screen.nodes = nodes; screen.title = route.level === 'screen' ? null : site.room.title;
  screen.focus = s.focus; screen.pressed = s.pressed; screen.showFocus = s.keyboard; screen.still = s.reduced;
  useEffect(() => { screen.mark(); }, [screen, nodes, route.level, s.focus, s.pressed, s.keyboard, s.reduced]);

  const scrollBy = useCallback((id: string, by: number) => {
    const n = live.current.nodes.find((x) => x.id === id); if (n?.kind !== 'scroll') return false;
    const max = Math.max(0, n.content - n.h), to = Math.max(0, Math.min(max, n.offset + by)); if (to === n.offset) return false;
    set((p) => ({ scroll: { ...p.scroll, [id]: to } })); return true;
  }, []);

  const act = useCallback((a: OsAction, id = '') => {
    audio.start(); if (id) audio.sfx('tap');
    switch (a.type) {
      case 'go': void navigate(a.path === '@back' ? parentPath(live.current.pathname) : a.path); break;
      case 'link': window.open(a.url, '_blank', 'noopener'); break;
      case 'video': set({ video: a.url }); break;
      case 'image': set({ viewer: { title: live.current.title, index: a.index, items: mediaItems(live.current.media, (p, w) => imageUrl(p, w)!) } }); break;
      case 'station': loadTracks(live.current.ctx.data.content.tracks, a.name); break;
      case 'song': { const t = live.current.ctx.data.content.tracks.find((x) => x.slug === a.slug); if (t) { audio.play(t); void navigate(`/fm/${t.slug}`, { replace: !!live.current.route.os.a }); } break; }
      case 'scroll': scrollBy(a.id, a.by); break;
      case 'do':
        ({ sound: toggleMute, fullscreen: goFull, toggle: () => audio.toggle(), next: () => audio.step(1), prev: () => audio.step(-1), power: () => audio.off(), retry: () => void q.refetch(), lite: openLite, skip: () => set({ contact: 'form' }) })[a.name]();
    }
  }, [navigate, scrollBy, q]);

  /* ---------- pointer, in OS pixels */
  const drag = useRef<{ id: string | null; x: number; y: number; from: number; scroller: string | null; moved: boolean; bar: boolean } | null>(null);
  const pointer = useCallback((type: 'down' | 'move' | 'up' | 'wheel' | 'leave', x: number, y: number, delta = 0): string => {
    const hit = hitTest(live.current.nodes, x, y), node = hit?.node.kind === 'button' && !hit.node.disabled ? hit.node : null;
    if (type === 'wheel') { const sc = hit?.scroller ?? live.current.nodes.filter((n) => n.kind === 'scroll').pop(); if (sc) scrollBy(sc.id, delta); return ''; }
    if (type === 'down') {
      const sc = hit?.scroller ?? null, bar = !!sc && hit?.node === sc && x > sc.x + sc.w - 18;
      drag.current = { id: node?.id ?? null, x, y, from: sc?.offset ?? 0, scroller: sc?.id ?? null, moved: false, bar };
      if (sc && bar) { if (y < sc.y + 16) scrollBy(sc.id, -48); else if (y > sc.y + sc.h - 16) scrollBy(sc.id, 48); }
      set({ pressed: node?.id ?? null, keyboard: false, ...(node ? { focus: node.id } : {}) });
    } else if (type === 'move' && drag.current) {
      const g = drag.current, sc = live.current.nodes.find((n) => n.id === g.scroller);
      if (!g.moved && Math.hypot(x - g.x, y - g.y) > 7) { g.moved = true; set({ pressed: null }); }
      if (g.moved && sc?.kind === 'scroll') scrollBy(sc.id, (g.bar ? (g.from + (y - g.y) * (sc.content / sc.h)) : g.from - (y - g.y)) - sc.offset);
    } else if (type === 'up') {
      const g = drag.current; drag.current = null; set({ pressed: null });
      if (g && !g.moved && node && node.id === g.id) act(node.action, node.id);
    } else if (type === 'leave') { drag.current = null; set({ pressed: null }); }
    return node ? 'pointer' : '';
  }, [act, scrollBy]);

  /* ---------- keyboard */
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const { nodes: ns, route: r, pathname: path } = live.current, st = useRoom.getState(), t = e.target as HTMLElement;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || r.play || st.viewer || st.video) return;
      if (t.closest('input, textarea, select, [data-keys="own"]')) { if (e.key === 'Escape') t.blur(); return; }
      const k = e.key, on = r.level === 'screen'; let used = true;
      if (/^[1-5]$/.test(k)) void navigate(programPaths[Number(k) - 1]!);
      else if (k === 'Escape') { if (path !== '/') void navigate(parentPath(path)); }
      else if (k === 'm' || k === 'M') toggleMute();
      else if (k === 'l' || k === 'L') toggleLamp();
      else if (k === '?') void navigate('/help');
      else if (on && k.startsWith('Arrow')) {
        const dir = k.slice(5).toLowerCase() as 'up', next = moveFocus(ns, st.focus, dir), sc = ns.filter((n) => n.kind === 'scroll').pop();
        const vertical = dir === 'up' || (dir as string) === 'down', toBar = !next || /^(nav-|sound|full|help)/.test(next);
        if (!(vertical && toBar && sc && scrollBy(sc.id, dir === 'up' ? -32 : 32)) && next) {
          set({ focus: next, keyboard: true }); audio.sfx('move'); const b = buttons(ns).find((q) => q.node.id === next);
          if (b?.scroller) { const over = b.y + b.h - (b.scroller.y + b.scroller.h), under = b.scroller.y - b.y; if (over > 0) scrollBy(b.scroller.id, over + 4); else if (under > 0) scrollBy(b.scroller.id, -under - 4); }
          document.getElementById(`os-${next}`)?.focus({ preventScroll: true });
        }
      } else if (on && (k === 'PageDown' || k === 'PageUp')) { const sc = ns.filter((n) => n.kind === 'scroll').pop(); if (sc) scrollBy(sc.id, k === 'PageDown' ? sc.h - 24 : 24 - sc.h); }
      else if (k === 'Enter' && document.activeElement === document.body) {
        if (!on) void navigate('/os'); else { const b = buttons(ns).find((q) => q.node.id === st.focus); if (b) act(b.node.action, b.node.id); }
      } else used = false;
      if (used) { e.preventDefault(); audio.start(); }
      if (k === 'Tab') set({ keyboard: true });
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [act, navigate, scrollBy]);

  const onFocus = useCallback((id: string) => { if (useRoom.getState().focus !== id) set({ focus: id }); }, []);
  return { route, notFound: !site_, nodes, act, pointer, onFocus, content, title: `${programs[route.os.program].title(ctx)}`, navigate };
}
