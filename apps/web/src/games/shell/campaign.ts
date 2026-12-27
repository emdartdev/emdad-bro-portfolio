import type { Two } from '../guides.ts';
import type { Base } from './base.ts';
import { row } from './base.ts';
import { button, el } from './kit.ts';
import type { Said, Teller } from './talk.ts';

/** One level of a story: where it is, three goals, and what people say before and after it. The first goal is always to finish it. */
export type Chapter = { id: string; name: Two; place: Two; /** Whose picture is on the card. */ face: string; c: string; goals: readonly [Two, Two, Two]; before?: readonly Said[]; after?: readonly Said[] };
/** The rules of a story, without drawing: what is open, what is won. Each goal is one bit, so a goal reached once stays reached. */
export class Book<C extends Chapter> {
  constructor(readonly list: readonly C[], public got: Record<string, number> = {}) {}
  stars(id: string) { const g = this.got[id] ?? 0; return (g & 1) + ((g >> 1) & 1) + ((g >> 2) & 1); }
  won(id: string) { return ((this.got[id] ?? 0) & 1) === 1; }
  open(i: number) { return i === 0 || this.won(this.list[i - 1]!.id) || this.won(this.list[i]!.id); }
  get total() { return this.list.reduce((a, c) => a + this.stars(c.id), 0); }
  get max() { return this.list.length * 3; }
  /** The level to play next: the first one that is not won. */
  get next(): C { return this.list.find((c) => !this.won(c.id)) ?? this.list.at(-1)!; }
  get finished() { return this.list.every((c) => this.won(c.id)); }
  /** Adds what was reached in one try. Returns the goals that are new. Without the first goal, nothing counts. */
  add(id: string, bits: number): number { if (!(bits & 1)) return 0; const was = this.got[id] ?? 0; this.got = { ...this.got, [id]: was | bits }; return bits & ~was; }
}
/** Shows a story in the menu and keeps it in the visitor's browser. */
export class Campaign<C extends Chapter> extends Book<C> {
  pick: C; private heard: Set<string>;
  /** `old` holds stars from before a game had goals. */
  constructor(private b: Base, list: readonly C[], private who: Record<string, Teller>, old: Record<string, number> = {}) { const got = b.ctx.save.get<Record<string, number>>('goals'), heard = b.ctx.save.get<string[]>('heard'); super(list, got && typeof got === 'object' ? Object.fromEntries(Object.entries(got).filter(([, n]) => Number.isInteger(n))) : old); this.heard = new Set(Array.isArray(heard) ? heard : []); this.pick = this.next; }
  /** The list of levels, with the chosen one opened below. `more` adds what a level needs before the start, such as a choice of gun. */
  menu(d: HTMLElement, o: { start: (c: C) => void; again: () => void; extra?: HTMLElement[]; go?: Two; more?: (c: C) => (HTMLElement | null)[] }) {
    const { b } = this, g = el('div', 'g-chaps'), t = b.t.bind(b); d.append(el('p', 'g-score', `★ ${b.n(`${this.total} / ${this.max}`)}`), g);
    this.list.forEach((c, i) => { const open = this.open(i), e = el('button', `g-chap${this.won(c.id) ? ' done' : ''}`), im = el('img'); e.type = 'button'; e.style.setProperty('--who', c.c); im.alt = ''; im.loading = 'lazy'; im.src = `/games/people/face/${c.face}.webp`; const s = this.stars(c.id); e.append(im, el('i', '', b.n(i + 1)), el('strong', '', t(c.name)), el('small', '', open ? '★'.repeat(s) + '☆'.repeat(3 - s) : b.tr('Locked', 'তালা দেওয়া'))); e.disabled = !open; e.setAttribute('aria-pressed', String(c === this.pick)); e.onclick = () => { this.pick = c; b.snd.click(); o.again(); }; g.append(e); });
    const c = this.pick, box = el('div', 'g-brief'), got = this.got[c.id] ?? 0, ul = el('ul'); box.style.setProperty('--who', c.c); c.goals.forEach((w, i) => { const li = el('li', got & (1 << i) ? 'done' : '', t(w)); ul.append(li); }); const go = button(t(o.go ?? ['Start', 'শুরু']), () => this.tell(c, 'before', () => o.start(c)), 'btn btn-main'), bs = [go]; if (c.before?.length && this.heard.has(`${c.id}-a`)) bs.push(button(b.tr('Hear the story again', 'গল্পটা আবার শোনো'), () => { this.heard.delete(`${c.id}-a`); this.tell(c, 'before', o.again); }));
    box.append(el('b', '', `${b.n(this.list.indexOf(c) + 1)}. ${t(c.name)}`), el('p', '', t(c.place)), ul, ...(o.more?.(c).filter((x): x is HTMLElement => !!x) ?? []), row(...bs, ...(o.extra ?? []))); d.append(box);
  }
  /** Tells the talk before or after a level the first time, then goes on. */
  tell(c: C, part: 'before' | 'after', done: () => void) { const k = `${c.id}-${part === 'before' ? 'a' : 'z'}`; if (this.heard.has(k)) { done(); return; } this.heard.add(k); this.b.ctx.save.set('heard', [...this.heard]); this.b.tell(this.who, c[part], done); }
  finish(c: C, bits: number): number { const fresh = this.add(c.id, bits); if (fresh) this.b.ctx.save.set('goals', this.got); if ((bits & 1) && c === this.pick) this.pick = this.next; return fresh; }
  /** The three goals with their marks, for the panel after a level. `bits` is this try. */
  marks(c: C, bits: number): HTMLElement { const ul = el('ul', 'g-marks'); c.goals.forEach((w, i) => { const on = !!(bits & (1 << i)) && !!(bits & 1), li = el('li', on ? 'done' : (this.got[c.id] ?? 0) & (1 << i) ? 'had' : '', this.b.t(w)); li.style.animationDelay = `${0.15 + i * 0.28}s`; ul.append(li); }); if (bits & 1) [0, 1, 2].forEach((i) => { if (bits & (1 << i)) setTimeout(() => { if (this.b.panel?.contains(ul)) this.b.snd.pick(); }, 220 + i * 280); }); return ul; }
}
