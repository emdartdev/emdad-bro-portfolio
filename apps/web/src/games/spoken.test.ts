import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allLines, BOTH, BUDGET, cost } from './spoken.ts';

describe('spoken lines', () => {
  it('stay inside the limit Emdad set for all games together', async () => {
    const all = await allLines(), sum: Record<string, [lines: number, letters: number]> = {}; for (const l of all) { const s = (sum[l.game] ??= [0, 0]); s[0]++; s[1] += cost(l); } const total = all.reduce((a, l) => a + cost(l), 0); if (process.env['OUT']) { writeFileSync(process.env['OUT'], JSON.stringify(all, null, 1)); console.log(JSON.stringify(sum), total); }
    expect(Object.keys(sum).length).toBe(14); expect(total).toBeLessThanOrEqual(BUDGET);
  });
  it('all have a recording, and every recording belongs to a line', async () => {
    const all = await allLines(), at = (g: string) => `public/games/${g}/voice`; for (const g of new Set(all.map((l) => l.game))) {
      const list = JSON.parse(readFileSync(`${at(g)}/list.json`, 'utf8')) as Record<'en' | 'bn', string[]>, ids = all.filter((l) => l.game === g).map((l) => l.id).sort(); expect([...list.en].sort(), g).toEqual(ids); if (g === BOTH) expect([...list.bn].sort(), g).toEqual(ids);
      for (const k of ['en', 'bn'] as const) for (const i of list[k]) expect(statSync(`${at(g)}/${k}/${i}.mp3`).size, `${g} ${k} ${i}`).toBeGreaterThan(2500);
    }
  });
  it('are named so that they can be files', async () => { for (const l of await allLines()) { expect(l.id).toMatch(/^[a-z0-9-]+$/i); expect(l.en.trim()).toBeTruthy(); expect(l.bn).toMatch(/[ঀ-৿]/); } });
});
