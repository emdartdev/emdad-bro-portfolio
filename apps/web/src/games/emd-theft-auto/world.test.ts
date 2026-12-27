import { expect, test } from 'vitest';
import { blocked, clear, dry, joined, onRoad, route, sacks, shops, spots, XS, ZS } from './world.ts';
test('every story place, shop and sack is dry and free of walls', () => {
  const bad: string[] = []; for (const [k, s] of Object.entries(spots)) { if (['ferry', 'boat', 'charDock'].includes(k)) { if (dry(s.x, s.z)) bad.push(`${k} should be water`); continue; } if (!dry(s.x, s.z)) bad.push(`${k} is in the water`); if (!['c604', 'tower', 'mansion'].includes(k) && blocked(s.x, s.z, 0.5)) bad.push(`${k} is in a wall`); }
  sacks.forEach(([x, z]) => { if (!dry(x, z) || blocked(x, z, 0.4)) bad.push(`sack ${x},${z}`); }); for (const s of shops) if (blocked(s.x, s.z, 1)) bad.push(s.id); if (!clear(304, 172, 304, 200, 0.5)) bad.push('bank front door'); if (!clear(304, 205, 304, 226, 0.4)) bad.push('bank back door'); const o = onRoad(210, 240); if (blocked(o.x, o.z, 2)) bad.push('onRoad'); expect(bad).toEqual([]);
});
test('roads are free and all crossings can be reached', () => { for (const x of XS) for (let z = 0; z <= ZS.at(-1)!; z += 4) expect(blocked(x, z, 5), `${x},${z}`).toBe(false); for (let i = 0; i < XS.length; i++) for (let j = 0; j < ZS.length; j++) { const r = route([0, 0], [i, j]); expect(r[0]).toEqual([0, 0]); expect(r.at(-1)).toEqual([i, j]); for (let k = 1; k < r.length; k++) expect(joined(r[k - 1]!, r[k]!)).toBe(true); } });
