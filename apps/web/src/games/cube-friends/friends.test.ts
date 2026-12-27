import { describe, expect, it, vi } from 'vitest';
import { courses, hats, hatStars, own, who, type CourseId } from './levels.ts';
import { cast, play } from './play.ts';
import { Round, rounds, type RoundId } from './sim.ts';
import { names, tales, tellers } from './story.ts';
vi.setConfig({ testTimeout: 60_000 });

describe('the rounds', () => {
  it('a cup of three typical rounds takes 4 to 6 minutes', () => { let t = 0; for (const r of rounds.slice(0, 3)) t += play(r.id, 5, 'bot').time; const all = t + 3 * 13 + 10; console.log('cup seconds', all); expect(all).toBeGreaterThan(200); expect(all).toBeLessThan(360); });
  it.each(['steps', 'coins', 'tiles', 'tail', 'spin', 'paint'] as RoundId[])('%s can be won and lost, and always ends', (id) => { const w = [1, 2, 3, 4, 5].map((s) => play(id, s, 'bot')), l = [6, 7, 8].map((s) => play(id, s, 'idle')); console.log(id, JSON.stringify([...w, ...l].map((r) => [r.spot, +r.time.toFixed(0), +r.friends[0]!.score.toFixed(0)]))); expect(w.some((r) => r.spot === 1)).toBe(true); for (const r of l) expect(r.spot).toBeGreaterThan(2); for (const r of [...w, ...l]) expect(r.time).toBeLessThanOrEqual(r.limit + 0.1); });
  it('coins end after 60 seconds', () => expect(play('coins', 4, 'idle').time).toBeCloseTo(60, 0));
  it('the ribbon is always with one friend or on the ground', () => { const r = new Round('tail', cast(), 3); let last = -1, took = 0; for (let i = 0; i < 3600; i++) { r.step(1 / 60, []); if (r.tail !== last && r.tail >= 0) took++; last = r.tail; expect(r.tail).toBeLessThan(6); } const all = r.friends.reduce((a, f) => a + f.score, 0); console.log('ribbon taken', took, 'held', all.toFixed(0)); expect(took).toBeGreaterThan(8); expect(all).toBeLessThanOrEqual(60.1); });
  it('paint covers the yard and counts right', () => { const r = play('paint', 2, 'bot', { teams: [0, 0, 0, 1, 1, 1] }); const mine = r.ink.filter((x) => x === 0).length, theirs = r.ink.filter((x) => x === 1).length; expect(r.friends[0]!.score).toBe(mine); expect(r.friends[5]!.score).toBe(theirs); expect(mine + theirs).toBeGreaterThan(110); });
});
describe('the courses', () => {
  it.each(Object.keys(courses) as CourseId[])('friends finish %s on their own', (course) => { const r = play('steps', 2, 'idle', { course, limit: 230 }); console.log(course, r.friends.map((f) => (f.done ? f.done.toFixed(0) : f.out ? 'out' : `at ${f.mind.best}/${r.level.path.length}`)).join(' '), 'rescues', r.rescues); if (r.level.tide) return; expect(r.friends.slice(1).filter((f) => f.done > 0).length).toBeGreaterThan(3); expect(r.rescues).toBeLessThan(3); });
  it.each(Object.keys(courses) as CourseId[])('%s has every ribbon above ground', (c) => { const l = courses[c](); for (const b of l.ribbons) expect(l.pieces.some((q) => Math.abs(q.p[0] - b[0]) < q.s[0] / 2 && Math.abs(q.p[2] - b[2]) < q.s[2] / 2 && b[1] - q.p[1] - q.s[1] / 2 < 1.5)).toBe(true); });
});
describe('the story', () => {
  it.each(tales.map((t) => [t.id, t] as const))('%s can be won, and is fair', (_, t) => {
    const l = [1, 2, 3, 4, 5].map((s) => { const r = new Round(t.round, [t.id === 'grey' ? 'mango' : 'noodle', ...t.foes].map((w) => ({ who: w as (typeof who)[number], paint: '', hat: 0 })), s, t); let k = 0; while (!r.over && k++ < 60 * 260) r.step(1 / 60, [null]); return r; }), got = l.map((r) => [r.met(t.win), r.met(t.extra[0]), r.met(t.extra[1])].map(Number).join('')), f = l[0]!.friends[0]!;
    console.log(t.id, got.join(' '), 'spot', l.map((r) => r.spot).join(''), 'time', l.map((r) => r.time.toFixed(0)).join(' '), 'coins', f.coins, 'score', l.map((r) => r.friends[0]!.score.toFixed(0)).join(' '), 'falls', l.map((r) => `${r.friends[0]!.falls}+${r.friends[0]!.knocks}`).join(' ')); expect(l.some((r) => r.met(t.win))).toBe(true);
  });
  it('is told completely in both languages', () => { const seen = new Set<string>(); for (const t of tales) { expect(names[t.foes[0]!]).toBeTruthy(); for (const s of [...(t.before ?? []), ...(t.after ?? [])]) { expect(tellers[s.who]).toBeTruthy(); expect(s.text[0].length).toBeGreaterThan(3); expect(/[ঀ-৿]/.test(s.text[1])).toBe(true); expect(seen.has(s.id)).toBe(false); seen.add(s.id); } } });
  it('has a colour for every friend and a price for every hat', () => { for (const w of who) expect(own[w]).toMatch(/^#/); expect(hats.length).toBe(hatStars.length); });
});
