import type { Ctx, Font, Measure, OsNode } from './types.ts';

export const C = {
  night: '#0c1222', cream: '#fff6e4', dim: '#c9c3b6', bar: '#ede4d0', trim: '#cfc3a4', ink: '#1b1a33', panel: '#17203f', panel2: '#212c55',
  border: '#8fa0d8', select: '#7a1f4b', gold: '#ffc94a', teal: '#5fe0d0', pink: '#ff7fb0', ok: '#6fdc8c', error: '#ff9a8a', term: '#06140f',
};
export const isBangla = (s: string) => /[\u0980-\u09ff]/.test(s);

/** Wraps on spaces only, so joined Bangla letters are never split. Long unbroken Latin words are cut. */
export function wrap(text: string, width: number, font: Font, size: number, measure: Measure): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (measure(next, font, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      while (!isBangla(word) && word.length > 1 && measure(word, font, size) > width) {
        let n = word.length - 1;
        while (n > 1 && measure(word.slice(0, n), font, size) > width) n--;
        out.push(word.slice(0, n)); word = word.slice(n);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}

type TextOpts = { font?: Font; size?: number; color?: string; align?: 'left' | 'center' | 'right'; level?: 1 | 2 | 3; max?: number; lineH?: number };
export function text(c: Ctx, id: string, s: string, x: number, y: number, w: number, o: TextOpts = {}): OsNode & { kind: 'text' } {
  const { font = 'body', size = 16, color = C.cream, align, level, max } = o;
  const lineH = o.lineH ?? Math.round(size * (font === 'head' ? 1.15 : 1.06)) + (isBangla(s) ? 5 : 0);
  let lines = wrap(s, w, font, size, c.measure);
  if (max && lines.length > max) lines = [...lines.slice(0, max - 1), lines[max - 1]!.replace(/.{0,2}$/, '...')];
  return { id, kind: 'text', x, y, w, h: lines.length * lineH, lines, font, size, color, lineH, ...(align ? { align } : {}), ...(level ? { level } : {}) };
}

export const area = (c: Ctx) => ({ x: 0, y: c.size.top, w: c.size.w, h: c.size.h - c.size.top - c.size.bottom });

/** A scrolling region. `build` receives the inner width and returns children positioned from y = 0. */
export function scroll(c: Ctx, id: string, label: string, x: number, y: number, w: number, h: number, build: (w: number) => OsNode[], pad = 8): OsNode {
  const children = build(w - 20);
  const content = Math.max(0, ...children.map((n) => n.y + n.h)) + pad;
  const offset = Math.max(0, Math.min(c.state.scroll[id] ?? 0, content - h));
  return { id, kind: 'scroll', label, x, y, w, h, content, offset, children };
}

export function message(c: Ctx, id: string, title: string, body: string, retry = false): OsNode[] {
  const a = area(c), w = Math.min(a.w - 24, 420), x = (a.w - w) / 2, b = text(c, `${id}-b`, body, x + 14, 0, w - 28, { color: C.cream });
  const h = 50 + b.h + (retry ? 46 : 0), y = a.y + (a.h - h) / 2;
  return [
    { id: `${id}-p`, kind: 'rect', x, y, w, h, fill: C.panel, stroke: C.border },
    text(c, `${id}-t`, title, x + 14, y + 12, w - 28, { font: 'head', color: C.gold, level: 2 }), { ...b, y: y + 36 },
    ...(retry ? [{ id: `${id}-r`, kind: 'button', look: 'main', label: 'Try again', x: x + 14, y: y + h - 46, w: 100, h: 34, action: { type: 'do', name: 'retry' } } as OsNode] : []),
  ];
}
