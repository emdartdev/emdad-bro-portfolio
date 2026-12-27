import type { Track } from '@room/shared';
import { audioUrl, imageUrl } from '../lib/api.ts';
import { save, set, useRoom } from '../lib/store.ts';
import { MUSIC, musicChain, Sfx, SOUNDS, type SfxName } from './sfx.ts';

type Channel = 'music' | 'effects' | 'radio' | 'game' | 'voice';
export type GameAudio = { ctx: AudioContext | null; out: AudioNode | null; /** For speech. Say `speak(true)` first, so the songs step back, and `speak(false)` after. */ voice: AudioNode | null; speak: (on: boolean) => void; tone: (f: number, t?: number, o?: ToneOpts) => void; noise: (t?: number, f?: number, v?: number) => void };
/** Loudness of Emdad FM on its own, and under a game. */
const RADIO = 0.85, IN_GAME = 0.24;
/** What every song is brought to before that, as an average level, and how far it may be moved. Songs are mastered very differently. */
const LEVEL = 0.16, LIFT = 1.9, CUT = 0.45;
type ToneOpts = { type?: OscillatorType; v?: number; to?: number; at?: number; ch?: Channel };

/** Owns the only AudioContext. Nothing sounds before the visitor's first interaction. Three layers share it: background music, room and computer sounds, and Emdad FM. Only one kind of music plays at a time. */
class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode; private ch = {} as Record<Channel, GainNode>;
  private el: HTMLAudioElement | null = null; private analyser: AnalyserNode | null = null; private bins = new Uint8Array(32);
  private wasPlaying = false; private inGame = false; private gameSongs = false; private held = false; private noiseBuf!: AudioBuffer; private hidden = false; private bg: HTMLAudioElement | null = null; private rest = 0; private bag: string[] = []; private failed = 0; private gameEar: AnalyserNode | null = null; private songEar: AnalyserNode | null = null; private even: GainNode | null = null; private duck: GainNode | null = null; private mix = 0; private avg = 0; private talk = 0; private fx: Sfx | null = null;

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.hidden) void this.ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain(); this.master.connect(c.destination); this.master.gain.value = useRoom.getState().muted ? 0 : 1;
    for (const [k, v] of [['music', 0], ['effects', SOUNDS.music], ['radio', RADIO], ['game', 0.6], ['voice', 1.15]] as const) { this.ch[k] = c.createGain(); this.ch[k].gain.value = v; if (k !== 'game' && k !== 'radio') this.ch[k].connect(this.master); }
    // Games go through a limiter, so many shots at once never crackle. Songs go through two more volumes: one evens out how loud each song was made, one makes room for speech and big sounds.
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.18; this.gameEar = c.createAnalyser(); this.gameEar.fftSize = 512; this.ch.game.connect(lim).connect(this.gameEar).connect(this.master);
    this.even = c.createGain(); this.duck = c.createGain(); this.songEar = c.createAnalyser(); this.songEar.fftSize = 2048; this.ch.radio.connect(this.even).connect(this.duck).connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.fx = new Sfx(c, this.ch.effects);
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; if (this.gameSongs) { if (this.hidden) this.el?.pause(); else this.gameMusic(); } this.tune(); if (!useRoom.getState().player.playing) void (document.hidden ? c.suspend() : c.resume()); });
  }
  tone = (f: number, t = 0.1, { type = 'sine', v = 0.15, to, at = 0, ch = 'effects' }: ToneOpts = {}) => {
    const c = this.ctx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), n = c.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + t);
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, n + t); o.connect(g).connect(this.ch[ch]); o.start(n); o.stop(n + t + 0.02);
  };
  noise = (t = 0.1, f = 1800, v = 0.2, ch: Channel = 'effects', at = 0) => {
    const c = this.ctx; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), n = c.currentTime + at;
    s.buffer = this.noiseBuf; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); s.connect(b).connect(g).connect(this.ch[ch]); s.start(n, Math.random() * 2, t + 0.05);
  };
  /** One soft sound. Silent before the first click, inside games, and when sound is off. A little louder over a song on Emdad FM. */
  sfx(name: SfxName) {
    if (!this.ctx || !this.fx || this.ctx.state !== 'running' || this.inGame || (useRoom.getState().muted && name !== 'soundOff')) return;
    this.ch.effects.gain.value = this.radioOn() ? SOUNDS.radio : SOUNDS.music; this.fx.play(name);
  }
  setMuted(m: boolean) {
    this.sfx(m ? 'soundOff' : 'soundOn'); if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime + (m ? 0.22 : 0), 0.05); setTimeout(() => this.tune());
  }

  /* ---------- background music */
  /** Starts with the visitor's first click or key, unless sound is off. The song is chosen in admin. */
  begin() { this.start(); if (!useRoom.getState().muted) this.tune(true); }
  /** Some browsers let a returning visitor hear sound at once. Where they do, there is no need to wait for a click. */
  tryNow() { this.start(); setTimeout(() => { if (this.ctx?.state === 'running') this.begin(); }, 500); }
  private radioOn() { return !!this.el && !this.el.paused && !this.el.error; }
  /** Fades the background music in or out so that it never plays over a song, a video or a game. */
  private tune(first = false) {
    const c = this.ctx, s = useRoom.getState(), t = s.music; if (!c || !t || (!first && !s.started && (!this.bg || this.bg.paused))) return; // music that is still starting must also obey 'sound off'
    const on = !s.muted && !this.inGame && !this.held && !this.hidden && !this.radioOn(), g = this.ch.music.gain, n = c.currentTime; clearTimeout(this.rest);
    if (!on) { if (this.bg && !this.bg.paused) { g.setTargetAtTime(0, n, 0.07); this.rest = window.setTimeout(() => this.bg?.pause(), 350); } return; }
    if (!this.bg) { this.bg = new Audio(); this.bg.crossOrigin = 'anonymous'; this.bg.preload = 'none'; this.bg.loop = true; musicChain(c, c.createMediaElementSource(this.bg)).connect(this.ch.music); }
    const url = audioUrl(t.audio_path); if (this.bg.src !== url) this.bg.src = url; g.setTargetAtTime(MUSIC, n, 1.1);
    if (this.bg.paused) void this.bg.play().then(() => set({ started: true })).catch(() => {});
  }

  /* ---------- radio */
  private radio(): HTMLAudioElement {
    if (this.el) return this.el;
    const el = (this.el = new Audio()); el.crossOrigin = 'anonymous'; el.preload = 'none';
    const upd = () => set((s) => ({ player: { ...s.player, playing: !el.paused && !el.ended, time: el.currentTime, duration: Number.isFinite(el.duration) && el.duration ? el.duration : (s.player.track?.duration_s ?? 0) } }));
    for (const e of ['play', 'pause', 'durationchange', 'seeked'] as const) el.addEventListener(e, upd);
    el.addEventListener('play', () => this.tune()); for (const e of ['pause', 'error'] as const) el.addEventListener(e, () => setTimeout(() => this.tune(), 350)); // not between two songs
    let last = -1; el.addEventListener('timeupdate', () => { const t = Math.floor(el.currentTime); if (t !== last) { last = t; upd(); } });
    el.addEventListener('ended', () => this.step(1)); el.addEventListener('playing', () => { this.failed = 0; });
    el.addEventListener('error', () => { if (el.getAttribute('src')) set((s) => ({ player: { ...s.player, playing: false, error: true } })); if (this.gameSongs && ++this.failed < 4) setTimeout(() => { if (this.gameSongs && !this.radioOn()) this.step(1); }, 400); }); // a game moves on to another song
    if (this.ctx) { const src = this.ctx.createMediaElementSource(el); this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 64; src.connect(this.analyser).connect(this.ch.radio); if (this.songEar) src.connect(this.songEar); el.addEventListener('loadstart', () => { this.avg = 0; }); }
    const m = navigator.mediaSession;
    if (m) { m.setActionHandler('play', () => this.play()); m.setActionHandler('pause', () => el.pause()); m.setActionHandler('nexttrack', () => this.step(1)); m.setActionHandler('previoustrack', () => this.step(-1)); }
    return el;
  }
  play(track?: Track) {
    this.start(); set({ started: true }); const p = useRoom.getState().player, t = track ?? p.track ?? p.list[0]; if (!t) return;
    const el = this.radio(), url = audioUrl(t.audio_path);
    if (el.src !== url) { el.src = url; set((s) => ({ player: { ...s.player, track: t, time: 0, duration: t.duration_s, error: false } })); }
    const cover = imageUrl(t.cover_path, 480);
    if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, artwork: cover ? [{ src: cover }] : [] });
    void el.play().catch((e: DOMException) => { if (e.name !== 'AbortError') set((s) => ({ player: { ...s.player, playing: false, error: e.name !== 'NotAllowedError' } })); });
  }
  toggle() { if (useRoom.getState().player.playing) this.el?.pause(); else this.play(); }
  /** Songs for a game: shuffled, each once before any comes again, and never the background music. A station with fewer than two songs borrows from all of them. */
  private shuffled(): Track | undefined {
    const { player: { list, track }, music, songs } = useRoom.getState(), fit = (l: Track[]) => l.filter((t) => t.id !== music?.id), own = fit(list), pool = own.length > 1 ? own : fit(songs);
    const next = () => { while (this.bag.length) { const id = this.bag.pop(), t = pool.find((x) => x.id === id); if (t && t.id === track?.id && this.bag.length) { this.bag.unshift(t.id); continue; } if (t) return t; } return undefined; }; // never the same song twice in a row, and none left out
    const t = next(); if (t) return t; this.bag = pool.map((x) => x.id); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j]!, this.bag[i]!]; } return next();
  }
  step(d: 1 | -1) {
    if (this.inGame) { const t = this.shuffled(); if (t) this.play(t); return; }
    const { list, track } = useRoom.getState().player; if (!list.length) return;
    const i = list.findIndex((t) => t.id === track?.id); this.play(list[(i + d + list.length) % list.length]);
  }
  off() { if (this.el) { this.el.pause(); this.el.currentTime = 0; } set((s) => ({ player: { ...s.player, playing: false, time: 0 } })); }
  /** Twenty times a second during a game: evens out the songs, and lowers them under speech and explosions, then lets them rise again slowly. */
  private balance = () => {
    const c = this.ctx, a = this.songEar, g = this.gameEar; if (!c || !a || !g || !this.even || !this.duck || c.state !== 'running') return; const n = c.currentTime, rms = (x: AnalyserNode) => { const b = new Float32Array(x.fftSize); x.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; return Math.sqrt(s / b.length); };
    const song = rms(a); if (song > 0.004) { this.avg = this.avg ? this.avg + (song - this.avg) * 0.02 : song; this.even.gain.setTargetAtTime(Math.min(LIFT, Math.max(CUT, LEVEL / this.avg)), n, 0.9); }
    const loud = Math.min(1, Math.max(0, (rms(g) - 0.05) / 0.2)), to = this.talk > 0 ? 0.32 : 1 - 0.45 * loud, now = this.duck.gain.value; this.duck.gain.setTargetAtTime(to, n, to < now ? 0.06 : 0.6);
  };
  /** Speech in a game: songs step back until it is over. */
  speak(on: boolean) { this.talk = Math.max(0, this.talk + (on ? 1 : -1)); }
  setGameVolume(v: number) { set({ gameVolume: v }); save('room:gamevolume', String(v)); if (this.gameSongs) this.loud(IN_GAME * v); }
  /** Loudness per band, 0 to 1, for the boombox lights. */
  levels(): Uint8Array | null { if (!this.analyser || !useRoom.getState().player.playing) return null; this.analyser.getByteFrequencyData(this.bins); return this.bins; }

  /** Songs wait while a video or a game is open, then carry on at the same loudness. */
  hold() { this.wasPlaying = this.radioOn(); this.held = true; this.el?.pause(); this.tune(); }
  release() { this.held = false; if (this.wasPlaying) void this.el?.play().catch(() => {}); this.wasPlaying = false; this.tune(); }
  /** A game plays Emdad FM too, shuffled, one song after another, far below its own sounds. The visitor can turn that off in the pause menu. */
  gameStarted() { this.start(); this.inGame = true; this.talk = 0; clearInterval(this.mix); this.mix = window.setInterval(this.balance, 50); this.wasPlaying = this.radioOn(); this.held = true; this.failed = 0; if (this.ctx?.state === 'running' && useRoom.getState().gameMusic) this.gameMusic(); else this.el?.pause(); this.tune(); }
  gameMusic() {
    const s = useRoom.getState(); if (!this.ctx || !this.inGame || s.muted || !s.gameMusic || !s.songs.length) return; const again = this.gameSongs || this.wasPlaying; this.gameSongs = true; this.loud(IN_GAME * s.gameVolume);
    const now = s.player.track, keep = again && !!now && now.id !== s.music?.id && !s.player.error; if (keep && this.radioOn()) return; const t = keep ? now : this.shuffled(); if (t) this.play(t); else this.el?.pause();
  }
  setGameMusic(on: boolean) { set({ gameMusic: on }); save('room:gamemusic', on ? null : '0'); if (on) this.gameMusic(); else { this.gameSongs = false; this.el?.pause(); } }
  private loud(v: number) { if (this.ctx) this.ch.radio.gain.setTargetAtTime(v, this.ctx.currentTime, 0.25); }
  gameEnded() { this.inGame = false; clearInterval(this.mix); this.talk = 0; if (this.ctx && this.even && this.duck) { this.even.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4); this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, 0.2); } this.held = false; if (this.wasPlaying) { if (!this.radioOn()) void this.el?.play().catch(() => {}); } else if (this.gameSongs) this.el?.pause(); this.gameSongs = this.wasPlaying = false; this.loud(RADIO); this.tune(); }
  game(): GameAudio { return { ctx: this.ctx, out: this.ctx ? this.ch.game : null, voice: this.ctx ? this.ch.voice : null, speak: (on) => this.speak(on), tone: (f, t, o) => this.tone(f, t, { ...o, ch: 'game' }), noise: (t, f, v) => this.noise(t, f, v, 'game') }; }
}
export const audio = new AudioEngine();
