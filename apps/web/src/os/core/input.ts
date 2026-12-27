import type { OsNode } from './types.ts';

export type Hit = { node: OsNode; scroller: (OsNode & { kind: 'scroll' }) | null };
export const CURVE = 0.04;
/** The thin dark margin a real tube has around its picture. It also keeps the rounded corners off the buttons. */
export const INSET = 1.03;

/** Glass position to picture position. The CRT shader uses exactly the same formula. */
export function curve(u: number, v: number): [number, number] {
  const x = u * 2 - 1, y = v * 2 - 1;
  return [(x * (INSET + CURVE * y * y)) / 2 + 0.5, (y * (INSET + CURVE * x * x)) / 2 + 0.5];
}

const inside = (n: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= n.x && y >= n.y && x < n.x + n.w && y < n.y + n.h;

/** Flattens scroll areas into screen positions, dropping what is scrolled out of view. */
type Scroller = OsNode & { kind: 'scroll' };
export type Spot = { node: OsNode & { kind: 'button' }; x: number; y: number; w: number; h: number; scroller: Scroller | null };
export function buttons(nodes: OsNode[]): Spot[] {
  const out: Spot[] = [];
  for (const n of nodes) {
    if (n.kind === 'button' && !n.disabled) out.push({ node: n, x: n.x, y: n.y, w: n.w, h: n.h, scroller: null });
    if (n.kind === 'scroll') for (const c of n.children) if (c.kind === 'button' && !c.disabled) out.push({ node: c, x: n.x + c.x, y: n.y + c.y - n.offset, w: c.w, h: c.h, scroller: n });
  }
  return out;
}

export function hitTest(nodes: OsNode[], x: number, y: number): Hit | null {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]!;
    if (!inside(n, x, y) || n.kind === 'skyline') continue;
    if (n.kind === 'scroll') {
      const cx = x - n.x, cy = y - n.y + n.offset;
      if (n.content > n.h && x > n.x + n.w - 18) return { node: n, scroller: n };
      const c = [...n.children].reverse().find((q) => q.kind === 'button' && inside(q, cx, cy));
      return { node: c ?? n, scroller: n };
    }
    if (n.kind === 'button' || n.kind === 'rect') return { node: n, scroller: null };
  }
  return null;
}

const isBar = (id: string) => /^(nav-|sound|full|help)/.test(id);
/** Nearest control in an arrow direction. */
export function moveFocus(nodes: OsNode[], from: string | null, dir: 'left' | 'right' | 'up' | 'down'): string | null {
  const all = buttons(nodes), cur = all.find((b) => b.node.id === from);
  if (!cur) return firstFocus(nodes);
  const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, horiz = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
  let best: string | null = null, score = Infinity;
  for (const b of all) {
    if (b === cur || (horiz && isBar(b.node.id) !== isBar(cur.node.id))) continue;
    const dx = b.x + b.w / 2 - cx, dy = b.y + b.h / 2 - cy, along = (horiz ? dx : dy) * sign, across = Math.abs(horiz ? dy : dx);
    if (along < 6) continue;
    const s = along + across * 2.2 + (isBar(b.node.id) ? 1000 : 0); // the bars come last
    if (s < score) { score = s; best = b.node.id; }
  }
  return best;
}
/** The first control inside the program itself, not in the bars. */
export function firstFocus(nodes: OsNode[]): string | null {
  const all = buttons(nodes).filter((b) => !/^(sound|full|help|nav-|tab-|back)/.test(b.node.id));
  return (all.find((b) => b.node.on) ?? all[0])?.node.id ?? null;
}
