import type { OsNode, OsSize } from './core/types.ts';
import { LANDSCAPE } from './core/types.ts';
import { drawNodes, drawTitle, loadFonts } from './render/draw.ts';

/** The picture on the CRT. Redraws only when something changed, and rain at 12 frames a second. */
export class OsScreen {
  /** Canvas pixels per screen pixel: 3 normally, 4 on fast computers. */
  scale = 3; canvas = document.createElement('canvas'); size: OsSize = LANDSCAPE; nodes: OsNode[] = []; title: string | null = '';
  focus: string | null = null; pressed: string | null = null; showFocus = false; still = false;
  version = 0; private dirty = true; private last = -1; private opened = 0; private g = this.canvas.getContext('2d')!;
  onDirty = () => {};
  /** Dark while a game is on the glass, so nothing of the OS shows around its edge. */
  private off = false; setOff(v: boolean) { if (v !== this.off) { this.off = v; this.mark(); } }
  constructor() { this.resize(LANDSCAPE); void loadFonts().then(() => this.mark()); }
  setScale(n: number) { if (n === this.scale) return; this.scale = n; this.resize(this.size); }
  resize(s: OsSize) { if (s === this.size && this.canvas.width === s.w * this.scale) return; this.size = s; this.canvas.width = s.w * this.scale; this.canvas.height = s.h * this.scale; this.mark(); }
  mark = () => { this.dirty = true; this.onDirty(); };
  /** Programs open in four hard steps, not a fade. */
  open() { this.opened = performance.now(); this.mark(); }
  get animated() { return !this.still && (this.title !== null || this.nodes.some((n) => n.kind === 'skyline') && this.nodes[1]?.id.startsWith('home') || this.nodes[1]?.id.startsWith('cat')); }
  /** Returns true when the picture changed. */
  tick(now: number): boolean {
    const step = Math.floor(now / 83), opening = now - this.opened < 200;
    if (!this.dirty && !opening && !(this.animated && step !== this.last)) return false;
    this.dirty = false; this.last = step; const g = this.g, t = this.still ? 1 : step * 0.083;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0); g.clearRect(0, 0, this.size.w, this.size.h);
    if (this.off) { g.fillStyle = '#060a16'; g.fillRect(0, 0, this.size.w, this.size.h); }
    else if (this.title !== null) drawTitle(g, this.size, this.title, t);
    else {
      drawNodes(g, this.nodes, { focus: this.focus, pressed: this.pressed, time: t, redraw: this.mark, showFocus: this.showFocus, width: this.size.w });
      const k = Math.floor((now - this.opened) / 45);
      if (k < 4 && !this.still) { const a = this.size.h - this.size.top - this.size.bottom, h = (a * (3 - k)) / 8; g.fillStyle = '#0c1222'; g.fillRect(0, this.size.top, this.size.w, h); g.fillRect(0, this.size.h - this.size.bottom - h, this.size.w, h); this.dirty = true; }
    }
    this.version++; return true;
  }
}
