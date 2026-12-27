import type { Two } from '../guides.ts';
import type { Base } from './base.ts';
import { button, el } from './kit.ts';
import type { Spoken } from './voice.ts';

/** Someone who speaks in a story: a name, a picture from `public/games/people/face` and a colour. */
export type Teller = { name: Two; face: string; c: string };
export type Said = Spoken & { who: string; /** Recorded by `scripts/voices.ts`. */ voiced: boolean };
/** Writes down one talk. A fourth value of 1 means the line is also spoken. */
export const talk = (id: string, rows: readonly (readonly [who: string, en: string, bn: string, voiced?: 1])[]): Said[] => rows.map(([who, en, bn, v], i) => ({ id: `${id}-${i + 1}`, who, text: [en, bn] as const, voiced: v === 1 }));

/** Short calls during play, spoken by the voice of the game: `calls({ fight: ['Fight!', 'লড়ো!'] })`. */
export const calls = <K extends string>(o: Record<K, Two>, who = 'voice'): Record<K, Said> => Object.fromEntries(Object.entries<Two>(o).map(([id, text]) => [id, { id, who, text, voiced: true }])) as Record<K, Said>;

/** A comic-like panel at the bottom: who speaks, their face, and their words one after another. A click, Enter or Space goes on. */
export class Talk {
  private i = -1; private img = el('img'); private name = el('b'); private words = el('p'); private dots = el('span', 'g-dots'); private over = false;
  constructor(private b: Base, box: HTMLElement, private who: Record<string, Teller>, private lines: readonly Said[], private done: () => void) {
    const t = b.t.bind(b), side = el('div', 'g-bust'), text = el('div', 'g-words'), go = button(t(['Next', 'তারপর']), () => this.next(), 'btn btn-main'), skip = button(t(['Skip', 'বাদ দাও']), () => this.end()); this.img.alt = ''; side.append(this.img); const r = el('div', 'row'); r.append(this.dots, skip, go); text.append(this.name, this.words, r); box.append(side, text); this.words.setAttribute('aria-live', 'polite');
    (box.parentElement ?? box).addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button')) this.next(); }); this.next();
  }
  private next() {
    if (this.over) return; const l = this.lines[++this.i]; if (!l) { this.end(); return; } const w = this.who[l.who]!, face = `/games/people/face/${w.face}.webp`, s = this.b.t(l.text); if (!this.img.src.endsWith(face)) { this.img.src = face; this.img.style.animation = 'none'; void this.img.offsetWidth; this.img.style.animation = ''; }
    this.img.parentElement!.parentElement!.style.setProperty('--who', w.c); this.name.textContent = this.b.t(w.name); this.words.replaceChildren(...s.split(' ').map((x, i) => { const e = el('span', '', `${x} `); e.style.animationDelay = `${(i * 0.055).toFixed(2)}s`; return e; })); this.dots.textContent = this.lines.map((_, i) => (i === this.i ? '●' : '○')).join(''); this.b.voice.say(l, this.b.ctx.lang);
  }
  private end() { if (this.over) return; this.over = true; this.b.voice.stop(); this.b.close(); this.done(); }
  step(dt: number) { if (this.over) return; const v = this.b.voice; this.img.style.transform = this.b.ctx.reduced ? '' : `scale(${(1 + v.loud * 0.03).toFixed(3)}) rotate(${(v.loud * 0.8).toFixed(2)}deg)`; if (v.step(dt * 0.8)) this.next(); }
}
