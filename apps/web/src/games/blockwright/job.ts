import type { Site } from './blueprints.ts';
import type { Level } from './story.ts';
/** What is counted while one building goes up: time, how smoothly you work, what you found and planted, and the race. */
export type Tally = { t: number; best: number; tile: boolean; planted: number; rival: number; mine: number };
export const GAP = 1.5;
export class Job {
  t = 0; streak = 0; best = 0; tile = false; planted = 0; rival = 0; mine = 0; private gap = 9; private crewT = 2.5;
  constructor(public level: Level, public site: Site, public crew: number, old?: Partial<Tally>) { if (old) for (const k of ['t', 'best', 'planted', 'rival', 'mine'] as const) this[k] = Number(old[k]) || 0; this.tile = !!old?.tile; }
  get tally(): Tally { return { t: this.t, best: this.best, tile: this.tile, planted: this.planted, rival: this.rival, mine: this.mine }; }
  /** One block went in the right place. */
  right(mine: boolean) { if (!mine) return; this.mine++; this.streak = this.gap <= GAP ? this.streak + 1 : 1; this.gap = 0; this.best = Math.max(this.best, this.streak); }
  /** Returns true when a friend has carried the next block here. */
  step(dt: number): boolean { if (this.site.done) return false; this.t += dt; this.gap += dt; if (this.gap > GAP) this.streak = 0; if (this.level.rival) this.rival = Math.min(1, this.rival + dt / this.level.rival); if (!this.crew || this.t < 6) return false; if ((this.crewT -= dt) > 0) return false; this.crewT = 4.4 / this.crew; return true; }
  get late() { return this.t > this.level.time; }
  get extra() { const x = this.level.extra; return x.kind === 'tile' ? this.tile : x.kind === 'streak' ? this.best >= x.n : this.planted >= x.n; }
  bits() { return this.site.done ? 1 | (this.late || (this.level.rival && this.rival >= 1) ? 0 : 2) | (this.extra ? 4 : 0) : 0; }
}
