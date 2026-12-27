import type { GameAudio } from '../../audio/engine.ts';
import type { Lang } from './lang.ts';

export type Spoken = { id: string; text: readonly [en: string, bn: string] };
/** How long a line stays when nobody speaks it, in seconds. */
export const reading = (t: string, lang: Lang) => Math.min(9, 1.5 + t.length / (lang === 'bn' ? 13 : 15));
/** Speaks a line from its recorded file in `public/games/<slug>/voice/<en|bn>/<id>.mp3`, or not at all. The words are always on the screen too. Where a game has no Bangla recording, the English one is heard under the Bangla words. */
export class Voice {
  private have: Record<Lang, Set<string>> = { en: new Set(), bn: new Set() }; private el: HTMLAudioElement | null = null; private ear: AnalyserNode | null = null; private src: MediaElementAudioSourceNode | null = null; private on = false; private buf = new Uint8Array(256); private off = new AbortController(); private t = 0; private words = 0; private ended = true; private spoken = false; private fade = 0;
  private at: string;
  constructor(private a: GameAudio, slug: string) { this.at = `/games/${slug}/voice/`; void fetch(`${this.at}list.json`, { signal: this.off.signal }).then((r) => (r.ok ? r.json() : null)).then((l: Partial<Record<Lang, string[]>> | null) => { if (l) for (const k of ['en', 'bn'] as const) this.have[k] = new Set(l[k] ?? []); }).catch(() => { /* the words are enough */ }); }
  has(id: string, lang: Lang) { return this.have[lang].has(id); }
  /** Starts a line. `done` tells when it is over. */
  say(l: Spoken, words: Lang) {
    const lang: Lang = this.has(l.id, words) ? words : 'en';
    this.stop(); const text = l.text[words === 'bn' ? 1 : 0]; this.t = 0; this.words = reading(text, words); this.ended = false; this.spoken = false; if (!this.has(l.id, lang) || !this.a.ctx || !this.a.voice) return;
    if (!this.el) { this.el = new Audio(); this.el.preload = 'auto'; this.src = this.a.ctx.createMediaElementSource(this.el); this.ear = this.a.ctx.createAnalyser(); this.ear.fftSize = 256; this.src.connect(this.ear).connect(this.a.voice); }
    const e = this.el; this.spoken = true; this.fade = 0; e.src = `${this.at}${lang}/${l.id}.mp3`; e.onended = () => { if (this.spoken) { this.ended = true; this.duck(false); } }; e.onerror = () => { this.spoken = false; this.duck(false); }; this.duck(true); void e.play().catch(() => { this.spoken = false; this.duck(false); });
  }
  private duck(on: boolean) { if (on === this.on) return; this.on = on; this.a.speak(on); }
  /** Moves time on. True once the line is over. */
  step(dt: number): boolean { this.t += dt; if (this.spoken) { if (this.ended) this.fade += dt; if (this.t > 24) this.ended = true; return this.ended && this.fade > 0.25; } return this.t > this.words; }
  get part() { return this.spoken ? 0 : Math.min(1, this.t / this.words); }
  /** 0 to 1, for the lips. Without a recording the lips stay almost still, as nobody hears a voice. */
  get loud(): number { if (this.spoken && !this.ended && this.ear) { this.ear.getByteTimeDomainData(this.buf); let s = 0; for (const v of this.buf) s += ((v - 128) / 128) ** 2; return Math.min(1, Math.sqrt(s / this.buf.length) * 5.5); } return !this.spoken && this.t < this.words * 0.72 ? Math.max(0, Math.sin(this.t * 13) * 0.3 + Math.sin(this.t * 7.3) * 0.25) : 0; }
  pause() { this.el?.pause(); } resume() { if (this.spoken && !this.ended) void this.el?.play().catch(() => {}); }
  stop() { if (this.el) { this.el.pause(); } this.spoken = false; this.ended = true; this.duck(false); }
  dispose() { this.off.abort(); this.stop(); if (this.el) { this.el.removeAttribute('src'); this.el.load(); } this.src?.disconnect(); this.ear?.disconnect(); }
}
