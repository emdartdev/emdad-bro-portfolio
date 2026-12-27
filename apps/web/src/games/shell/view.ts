import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { save, set, useRoom } from '../../lib/store.ts';
import { tubeShape } from './tube.ts';

const shape = tubeShape();
/** Games are laid out for at least this width, then scaled down to the glass, so menus keep their wide layout. */
const WIDE = 920, SMALLEST = 0.7;
export function tubeStyle(r: { x: number; y: number; w: number; h: number }, curved = true): CSSProperties {
  const w = Math.max(r.w, Math.min(WIDE, r.w / SMALLEST)), k = r.w / w;
  return { left: r.x, top: r.y, right: 'auto', bottom: 'auto', width: w, height: r.h / k, transform: k < 1 ? `scale(${k})` : 'none', transformOrigin: '0 0', ...(curved ? { clipPath: shape } : {}) };
}
const flat = () => new URLSearchParams(location.search).get('view') === 'flat';
const roomy = () => innerWidth >= 700 && innerHeight >= 480;

/** Where a game is shown: on the glass of the computer, with the room around it, or over the whole screen. The choice is remembered. Small screens always use the whole screen. */
export function useGameView(onLeftFull: () => void) {
  const [can, setCan] = useState(roomy), full = useRoom((s) => s.gameFull) || !can, crt = useRoom((s) => s.crt), mine = useRef(false), left = useRef(onLeftFull); left.current = onLeftFull;
  useEffect(() => { const f = () => setCan(roomy()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const quit = useCallback(() => { if (mine.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {}); mine.current = false; }, []);
  /** Asks the browser for the whole screen too. Only works straight after a click; a refusal still leaves the game over the whole page. */
  const enter = useCallback(() => { if (!roomy() || !useRoom.getState().gameFull || document.fullscreenElement) return; void document.documentElement.requestFullscreen?.().then(() => { mine.current = true; }).catch(() => {}); }, []);
  const choose = useCallback((f: boolean) => { save('room:gameview', f ? 'full' : 'computer'); set({ gameFull: f }); if (f) enter(); else quit(); }, [enter, quit]);
  useEffect(() => { const f = () => { if (!document.fullscreenElement && mine.current) { mine.current = false; left.current(); } }; document.addEventListener('fullscreenchange', f); return () => { document.removeEventListener('fullscreenchange', f); quit(); }; }, [quit]);
  return { can, full, ready: full || !!crt, style: full ? undefined : crt ? tubeStyle(crt, !flat()) : ({ visibility: 'hidden' } as CSSProperties), choose, enter };
}
