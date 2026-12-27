import { B, defs, facing, ID, isOpen, OPEN } from './blocks.ts';
import type { Cell, Site } from './blueprints.ts';
import { SY, touches, type Body, type Hit, type World } from './world.ts';
type Edit = [number, number, number, number][];
const turns = new Set(['door', 'stairs', 'slope', 'rail', 'pane']), soft = (v: number) => ['plant', 'rug'].includes(defs[v & ID]!.shape);
/** The rules of building, with no drawing, so tests can play it. */
export class Builder {
  undo: Edit[] = []; onRight: (x: number, y: number, z: number, mine: boolean) => void = () => {}; body: Body = { x: 65, y: 14, z: 96, vx: 0, vy: 0, vz: 0, ground: false, fly: false }; yaw = 0; pitch = -0.1;
  constructor(public w: World, public site: Site | null) {}
  dir(): [number, number, number] { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  eye(): [number, number, number] { return [this.body.x, this.body.y + 1.55, this.body.z]; }
  aim(): Hit | null { return this.w.ray(this.eye(), this.dir(), this.site && !this.site.done ? 9 : 6.5, this.site?.wants); }
  private write(l: Edit, mine = true) { const back: Edit = []; for (const [x, y, z, v] of l) { const old = this.w.get(x, y, z); if (this.w.set(x, y, z, v)) back.push([x, y, z, old]); if (this.site?.changed(x, y, z)) this.onRight(x, y, z, mine); } return back; }
  private edit(l: Edit) { const b = this.write(l); if (!b.length) return false; this.undo.push(b); if (this.undo.length > 20) this.undo.shift(); return true; }
  /** Puts a block on the aimed face, or fills the aimed outline cell with the block it needs. Grass and flowers make room. */
  place(h: Hit | null, block: number): boolean {
    if (!h) return false; const want = h.ghost ? this.site!.cell(h.x, h.y, h.z)! : null, here = !!want || soft(this.w.get(h.x, h.y, h.z)), x = here ? h.x : h.x + h.nx, y = here ? h.y : h.y + h.ny, z = here ? h.z : h.z + h.nz, old = this.w.get(x, y, z) & ID; if (!this.w.inside(x, y, z) || (old && old !== B.water && !want && !soft(old))) return false;
    let v = want ? want.v : block; const id = v & ID; if (id !== B.water && !soft(id) && touches(this.body, x, y, z)) { if (!want) return false; this.lift(y + 1); }
    if (!want && turns.has(defs[id]!.shape)) v = facing(v, Math.round(this.yaw / (Math.PI / 2)) + (['stairs', 'slope'].includes(defs[id]!.shape) ? 2 : 0)); const l: Edit = [[x, y, z, v]]; if (!want && id === B.door && !this.w.get(x, y + 1, z) && y + 1 < SY) l.push([x, y + 1, z, v]); return this.edit(l);
  }
  /** Filling an outline under the builder lifts them onto it. */
  private lift(y: number) { this.body.y = Math.max(this.body.y, y + 0.001); this.body.vy = 0; }
  /** The block a friend from the island takes next, as far from the builder's hands as possible. */
  next(): Cell | null { const s = this.site; if (!s || s.done) return null; const [ex, , ez] = this.eye(), d = this.dir(), far = (c: { x: number; z: number }) => Math.hypot(c.x + 0.5 - ex - d[0] * 4, c.z + 0.5 - ez - d[2] * 4), l = s.open().filter((c) => s.wants(c.x, c.y, c.z) && !touches(this.body, c.x, c.y, c.z)); if (!l.length) return null; return l.reduce((a, b) => (far(b) > far(a) ? b : a)); }
  /** The friend puts it there. If the builder was quicker, they take another one. */
  help(c = this.next()): Cell | null { if (c && !this.site!.wants(c.x, c.y, c.z)) c = this.next(); if (!c || touches(this.body, c.x, c.y, c.z)) return null; this.write([[c.x, c.y, c.z, c.v]], false); return c; }
  remove(h: Hit | null): boolean { if (!h || h.ghost || h.y <= 0) return false; const v = this.w.get(h.x, h.y, h.z), l: Edit = [[h.x, h.y, h.z, 0]]; if ((v & ID) === B.door) for (const d of [-1, 1]) if ((this.w.get(h.x, h.y + d, h.z) & ID) === B.door) l.push([h.x, h.y + d, h.z, 0]); if (soft(this.w.get(h.x, h.y + 1, h.z)) && !soft(v)) l.push([h.x, h.y + 1, h.z, 0]); return this.edit(l); }
  toggleDoor(h: Hit | null): boolean { if (!h || (this.w.get(h.x, h.y, h.z) & ID) !== B.door) return false; const open = !isOpen(this.w.get(h.x, h.y, h.z)); for (const d of [-1, 0, 1]) { const v = this.w.get(h.x, h.y + d, h.z); if ((v & ID) === B.door) this.w.set(h.x, h.y + d, h.z, open ? v | OPEN : v & ~OPEN); } return true; }
  pick(h: Hit | null): number { if (!h) return 0; return (h.ghost ? this.site!.cell(h.x, h.y, h.z)!.v : this.w.get(h.x, h.y, h.z)) & ID; }
  back(): boolean { const l = this.undo.pop(); if (!l) return false; this.write(l); return true; }
  look(dx: number, dy: number) { this.yaw -= dx * 0.0024; this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - dy * 0.0024)); }
}
