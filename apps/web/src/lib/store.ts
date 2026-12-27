import type { Media, Track } from '@room/shared';
import { stationLanguages } from '@room/shared';
import { create } from 'zustand';
import type { Player } from '../os/core/types.ts';
import { detectQuality, type Quality } from './quality.ts';

export type ViewItem = { src: string; full: string; alt: string };
type State = {
  muted: boolean; lamp: boolean; quality: Quality; reduced: boolean; ready: boolean;
  focus: string | null; keyboard: boolean; pressed: string | null; scroll: Record<string, number>;
  hover: { label: string; x: number; y: number } | null;
  viewer: { title: string; items: ViewItem[]; index: number } | null; video: string | null;
  contact: 'dial' | 'form'; player: Player; /** The background music, and whether it has started in this visit. */
  music: Track | null; started: boolean; first: string | null; /** Whether games play Emdad FM softly. */ gameMusic: boolean; /** Loudness of songs in games: 0.5 soft, 1 normal, 1.7 loud. */ gameVolume: number; /** Language of the games. */ lang: 'en' | 'bn'; /** Games cover the whole screen instead of the computer's glass. */ gameFull: boolean; /** Every song on Emdad FM, whatever the station. */ songs: Track[];
  /** Where the picture on the CRT sits on the page, in CSS pixels. */
  crt: { x: number; y: number; w: number; h: number } | null;
};
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
export const save = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };
const media = (q: string) => typeof matchMedia !== 'undefined' && matchMedia(q).matches;

export const useRoom = create<State>(() => ({
  muted: read('room:muted') === '1', lamp: true, quality: detectQuality(), reduced: media('(prefers-reduced-motion: reduce)'), ready: false,
  focus: null, keyboard: false, pressed: null, scroll: {}, hover: null, viewer: null, video: null, contact: 'dial', crt: null, music: null, started: false, first: null, gameMusic: read('room:gamemusic') !== '0', gameVolume: Number(read('room:gamevolume')) || 1, lang: (read('room:gamelang') ?? (typeof navigator !== 'undefined' && navigator.language?.startsWith('bn') ? 'bn' : 'en')) === 'bn' ? 'bn' : 'en', songs: [],
  gameFull: (read('room:gameview') ?? (media('(pointer: coarse)') ? 'full' : 'computer')) === 'full',
  player: { track: null, list: [], station: 'All', stations: ['All'], playing: false, time: 0, duration: 0, error: false },
}));
export const set = useRoom.setState;

const stationOf = (t: Track) => (stationLanguages.includes(t.language) ? t.language : 'World');
/** Stations come from the languages of published songs. Until the visitor chooses, the first song is on the player. */
export function loadTracks(all: Track[], station = useRoom.getState().player.station, musicId = useRoom.getState().music?.id ?? null) {
  const stations = ['All', ...[...stationLanguages, 'World'].filter((l) => all.some((t) => stationOf(t) === l))];
  const at = stations.includes(station) ? station : 'All', list = all.filter((t) => at === 'All' || stationOf(t) === at);
  const first = all[0] ?? null, music = all.find((t) => t.id === musicId) ?? first;
  set((s) => {
    const p = s.player, chosen = p.track && (p.playing || p.time > 0 || p.track.id !== s.first), track = chosen ? p.track : first;
    return { songs: all, music, first: first?.id ?? null, player: { ...p, stations, station: at, list, track, duration: chosen ? p.duration : (first?.duration_s ?? 0) } };
  });
}
export const mediaItems = (m: Media[], url: (p: string, w: 1080 | 2160) => string): ViewItem[] => m.map((x) => ({ src: url(x.path, 1080), full: url(x.path, 2160), alt: x.alt }));
