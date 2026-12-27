import { describe, expect, test } from 'vitest';
import { missions, sideMission, sides } from './missions.ts';
import { finish } from './play.ts';
import { allLines, lineOf } from './story.ts';
describe('a simple player can finish the first half of the story and the small jobs', () => {
  for (const m of missions.slice(0, 5)) test(`${m.n}. ${m.title[0]}`, () => finish(m, 5 + m.n), 60000);
  for (const d of sides) test(d.title[0], () => finish(sideMission(d), 3, 300), 60000);
});
test('every spoken line exists and has both languages', () => { const ids = new Set(allLines().map((l) => l.id)); expect(ids.size).toBe(allLines().length); for (const l of allLines()) { expect(l.text[0].length).toBeGreaterThan(1); expect(l.text[1]).toMatch(/[ঀ-৿]/); } expect(lineOf('m1a-1')?.who).toBe('nanu'); const src = missions.map((m) => m.chapters.map((c) => c.steps.map((s) => s.scene ?? '').join()).join()).join(); for (const k of ['m1a', 'm10c']) expect(src).toContain(k); });
