/** Plays whole rounds without drawing, for tests. */
import { who } from './levels.ts';
import { Round, type Look, type Opts, type RoundId, type Wish } from './sim.ts';
export const cast = (n = 6): Look[] => Array.from({ length: n }, (_, i) => ({ who: who[i]!, paint: '', hat: 0 })); const still: Wish = { x: 0, z: 0, jump: false, dive: false };
/** `me`: 'bot' plays well, 'idle' stands still. */
export function play(id: RoundId, seed: number, me: 'bot' | 'idle', o: number | Opts = {}, n = 6) { const r = new Round(id, cast(n), seed, o); let k = 0; while (!r.over && k++ < 60 * 240) r.step(1 / 60, [me === 'bot' ? null : { ...still }]); return r; }
