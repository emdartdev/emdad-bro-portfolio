import { site, type Game } from '@room/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/engine.ts';
import { useRoom } from '../../lib/store.ts';
import { fetchAhead } from '../files.ts';
import { games, type GameEntry } from '../index.ts';
import { iconUrl } from '../../os/render/icons.ts';
import { Guide, LangSwitch } from './Guide.tsx';
import { useWords } from './lang.ts';
import type { GameHandle } from './types.ts';
import { useGameView } from './view.ts';
import './game.css';

/** Only the code of a game, nothing it draws. */
export const loadGame = async (slug: string): Promise<void> => { if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) await games[slug]?.load(); };
type Phase = 'controls' | 'loading' | 'play' | 'paused' | 'error';
export default function GameShell({ slug, game, exit }: { slug: string; game: Game | undefined; exit: () => void }) {
  const entry: GameEntry | undefined = game?.playable ? games[slug] : undefined, touch = matchMedia('(pointer: coarse)').matches, [phase, setPhase] = useState<Phase>('controls'), [help, setHelp] = useState(false), [try_, setTry] = useState(0);
  const host = useRef<HTMLDivElement>(null), handle = useRef<GameHandle | null>(null), now = useRef(phase), main = useRef<HTMLButtonElement>(null); now.current = phase;
  const pause = useCallback(() => { if (now.current !== 'play') return; now.current = 'paused'; handle.current?.pause(); setHelp(false); setPhase('paused'); }, []);
  const resume = useCallback(() => { if (now.current !== 'paused') return; now.current = 'play'; setPhase('play'); handle.current?.resume(); }, []);
  const view = useGameView(pause), { lang, w } = useWords(), look = w(view.full ? 'toComputer' : 'full');
  const leave = useRef(exit); leave.current = exit;
  useEffect(() => { void entry?.load().catch(() => { /* Start shows the error */ }); audio.gameStarted(); return () => audio.gameEnded(); }, [entry]);
  useEffect(() => (entry && !try_ ? fetchAhead(slug) : undefined), [entry, slug, try_]);
  useEffect(() => {
    if (!try_ || !entry) return; let dead = false; const el = host.current!; setPhase('loading');
    const save = { get<T>(k: string) { try { const v = localStorage.getItem(`game:${slug}:${k}`); return v ? (JSON.parse(v) as T) : null; } catch { return null; } }, set(k: string, v: unknown) { try { localStorage.setItem(`game:${slug}:${k}`, JSON.stringify(v)); } catch { /* storage blocked */ } } };
    const st = useRoom.getState();
    entry.load().then((m) => (dead ? null : m.default.mount(el, { slug, /* Asked again each time, so a game can change its language from the pause menu. */ get lang() { return useRoom.getState().lang; }, quality: st.quality, input: touch ? 'touch' : 'keyboard', reduced: st.reduced, audio: audio.game(), save, pause, onExit: () => leave.current() }))).then(async (h) => { if (!h) return; if (!dead) await h.warm().catch(() => {}); if (dead) { h.dispose(); return; } handle.current = h; now.current = 'play'; setPhase('play'); h.resume(); }).catch((e: unknown) => { console.error(e); if (!dead) setPhase('error'); });
    return () => { dead = true; handle.current?.dispose(); handle.current = null; el.replaceChildren(); };
  }, [try_, entry, slug, touch, pause]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code !== 'Escape' && !(e.code === 'KeyP' && now.current !== 'controls')) return; e.preventDefault(); e.stopPropagation(); if (now.current === 'play') pause(); else if (now.current === 'paused') resume(); else if (now.current !== 'loading') leave.current(); }, hide = () => { if (document.hidden) pause(); };
    addEventListener('keydown', key, true); document.addEventListener('visibilitychange', hide); addEventListener('blur', pause); return () => { removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', hide); removeEventListener('blur', pause); };
  }, [pause, resume]);
  useEffect(() => { if (phase !== 'play' && phase !== 'loading') main.current?.focus(); }, [phase, help, view.ready]);
  const go = () => { view.enter(); resume(); }, where = view.can && <div className="g-where" role="group" aria-label={w('where')}><button type="button" aria-pressed={!view.full} onClick={() => view.choose(false)}>{w('computer')}</button><button type="button" aria-pressed={view.full} onClick={() => view.choose(true)}>{w('full')}</button></div>;
  const list = entry && <Guide slug={slug} touch={touch} list={touch ? entry.touch : entry.keys} about={game!.how_to_play} />;
  return (
    <div className="game" data-phase={phase} data-view={view.full ? 'full' : 'computer'} style={view.style} role="application" aria-label={game?.title ?? 'Game'}>
      <div ref={host} className="g-host" inert={phase === 'loading'} />
      {phase === 'play' && <NowPlaying />}
      {phase === 'play' && <div className="g-tools">{view.can && <button className="btn g-view" aria-label={look} title={look} onClick={(e) => { e.currentTarget.blur(); view.choose(!view.full); }}><img src={iconUrl(view.full ? 'pc' : 'full')} alt="" /></button>}<button className="btn g-menu-btn" onClick={pause}>{w('menu')}</button></div>}
      {phase === 'controls' && <section className="g-cover" aria-label={w('controls')}><div className="g-wide" lang={lang}><header><h2>{game?.title ?? w('none')}</h2>{entry && <LangSwitch />}</header>{entry ? list : <p>{game ? w('soon') : w('noneText')}</p>}<div className="row g-foot">{entry && <button ref={main} className="btn btn-main" onClick={() => { view.enter(); audio.start(); audio.gameMusic(); setTry(1); }}>{w('start')}</button>}<button className="btn" onClick={exit}>{w('back')}</button>{entry && where}</div>{entry && <p className="g-saved">{w('saved')} {w('voices')}</p>}</div></section>}
      {phase === 'loading' && <p className="game-wait" role="status">{w('loading')}</p>}
      {phase === 'paused' && <section className="g-cover" role="dialog" aria-modal="true" aria-label={w('paused')}><div className={help ? 'g-wide' : ''} lang={lang}><header><h2>{help ? w('guide') : w('paused')}</h2><LangSwitch /></header>{help ? list : <><Song />{where}</>}<div className={help ? 'row' : 'g-stack'}><button ref={main} className="btn btn-main" onClick={go}>{w('resume')}</button><button className="btn" onClick={() => setHelp(!help)}>{help ? w('backOne') : w('guide')}</button><button className="btn" onClick={exit}>{w('quit')}</button></div></div></section>}
      {!view.full && <div className="g-glass" />}
      {phase === 'error' && <section className="g-cover" role="alert"><div><h2>{w('error')}</h2><p>{w('errorText')}</p><div className="row"><button ref={main} className="btn btn-main" onClick={() => setTry((n) => n + 1)}>{w('again')}</button><button className="btn" onClick={exit}>{w('back')}</button></div></div></section>}
    </div>
  );
}
/** Emdad FM inside the pause menu: what is on, the next song, and off. */
function Song() {
  const { player: p, gameMusic: on, muted, gameVolume: v } = useRoom(), { w } = useWords(); if (!p.list.length) return null; const t = p.track;
  return <div className="g-song"><span><small>{site.radio.name}</small>{muted ? w('muted') : !on ? w('off') : p.playing && t ? t.title : w('ready')}</span>{on && !muted && <button className="btn" onClick={() => audio.step(1)}>{w('nextSong')}</button>}<button className="btn" aria-pressed={on} onClick={() => audio.setGameMusic(!on)}>{on ? w('musicOff') : w('musicOn')}</button>{on && !muted && <label>{w('loud')}<input type="range" min={0.3} max={2} step={0.05} value={v} onChange={(e) => audio.setGameVolume(Number(e.target.value))} /></label>}</div>;
}
/** Names each new song for a few seconds. */
function NowPlaying() { const t = useRoom((s) => (s.player.playing && !s.muted ? s.player.track : null)); return t ? <p key={t.id} className="g-now" aria-live="polite">{site.radio.name}: {t.title}</p> : null; }
