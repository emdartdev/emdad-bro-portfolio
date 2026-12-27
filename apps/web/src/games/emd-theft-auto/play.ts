import { expect } from 'vitest';
import { Pilot, Run, type Mission } from './missions.ts';
import { Salt } from './sim.ts';
import { lines } from './story.ts';

/** Plays a mission with the player made of code. Used by the tests only. */
export function play(m: Mission, seed: number, max = 420) {
  const s = new Salt(seed, 12, 10), g = new Run(s), bot = new Pilot(g); s.fill(); g.start(m); let t = 0, tries = 0; const log: string[] = [];
  while (t < max * 60 && g.state !== 'won') {
    t++; if (g.state === 'scene') { expect(lines[g.scene], g.scene).toBeTruthy(); g.sceneOver(); continue; } if (g.state === 'choice') { g.choose(0); continue; } if (g.state === 'failed') { log.push(`${g.ch}/${g.i} ${g.reason[0]} @${Math.round(t / 60)}s`); if (++tries > 6) break; g.retry(); continue; }
    const i = bot.input(1 / 60); s.step(1 / 60, i); g.tick(1 / 60, i); if (!Number.isFinite(s.pos.x + s.pos.z + s.me.hp)) throw new Error('not a number');
  }
  return { g, s, t: Math.round(t / 60), log };
}
export function finish(m: Mission, seed: number, max?: number) { const r = play(m, seed, max), p = r.s.pos; expect(r.g.state, `stuck in chapter ${r.g.ch} step ${r.g.i} "${r.g.goal?.text[0]}" at ${p.x.toFixed(0)},${p.z.toFixed(0)} in ${r.s.car?.kind ?? 'shoes'} after ${r.t}s; ${r.log.join('; ')}`).toBe('won'); }
