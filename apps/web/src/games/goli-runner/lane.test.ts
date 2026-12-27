import { describe, expect, it } from 'vitest';
import { guides } from '../guides.ts';
import { DECK, FLYS, lx, Run, things, type Hands, type Kind, type Rules } from './sim.ts';
import { free, levels, match, shouts, stop, tellers } from './story.ts';

const DT = 1 / 60, NONE: Hands = { left: false, right: false, up: false, down: false }, base: Rules = { mode: 'run', far: 0, pace: [10, 10], hard: [0, 0], tools: ['kolshi'], wishes: [], route: [['lane', 100]], hearts: 3 };
const play = (r: Rules, seed: number, max = 200, each?: (g: Run) => void) => { const g = new Run(r, seed); for (let i = 0; i < 60 * max && !g.over; i++) { g.step(DT, null); each?.(g); } return g; };
/** An empty lane with one thing in it, 20 m ahead of a runner at full speed. */
function set(k: Kind, lane = 1, o: object = {}) { const g = new Run(base, 1); g.course.make = () => {}; g.course.things = [{ id: 1, k, lane, s: 20, len: things[k][1], c: 0, ...o }]; g.course.marbles = []; g.course.rows = []; g.v = 10; g.near = 0; return g; }
const go = (g: Run, n: number, h: Partial<Hands> = {}) => { const seen: string[] = []; for (let i = 0; i < n; i++) { g.step(DT, { ...NONE, ...(i ? {} : h) }); for (const e of g.events) seen.push(e.t); } return seen; };
const until = (g: Run, s: number) => { while (g.s < s) g.step(DT, NONE); };

describe('Goli Runner: the rules', () => {
  it('steps between three lanes and not beyond them', () => { const g = set('kolshi', 0); go(g, 15, { right: true }); expect(g.x).toBeCloseTo(lx(2)); go(g, 15, { right: true }); expect(g.lane).toBe(2); go(g, 15, { left: true }); expect(g.x).toBeCloseTo(0); });
  it('jumps over what is low, and is knocked when it does not', () => { const a = set('kolshi'); until(a, 17.6); expect(go(a, 60, { up: true })).not.toContain('hit'); const b = set('kolshi'); until(b, 17.6); expect(go(b, 60)).toContain('hit'); expect(b.hearts).toBe(2); });
  it('slides under what is high, and a jump does not help there', () => { const a = set('cloth'); until(a, 18); expect(go(a, 60, { down: true })).not.toContain('hit'); const b = set('cloth'); until(b, 18); expect(go(b, 60, { up: true })).toContain('hit'); });
  it('goes around what is big: neither a jump nor a slide passes it', () => { for (const h of [{ up: true }, { down: true }]) { const g = set('rick'); until(g, 17); expect(go(g, 60, h)).toContain('hit'); } const c = set('rick'); until(c, 14); expect(go(c, 90, { left: true })).not.toContain('hit'); });
  it('bumps back from the side of a rickshaw without losing a heart', () => { const g = set('rick', 0); until(g, 19.4); const e = go(g, 30, { left: true }); expect(e).toContain('bump'); expect(e).not.toContain('hit'); expect(g.lane).toBe(1); expect(g.near).toBeGreaterThan(0.7); });
  it('loses a heart on the second brush while Chacha is near', () => { const g = set('pots', 0); until(g, 18.8); g.near = 0.9; g.tired = 3; const e = go(g, 14, { left: true }); expect(e).toContain('hit'); });
  it('falls into a gap and comes up on the other side', () => { const g = set('gap'); until(g, 18.2); const e = go(g, 120); expect(e).toContain('fall'); expect(g.s).toBeGreaterThan(21); expect(g.hearts).toBe(2); expect(g.pit).toBeNull(); expect(g.y).toBeGreaterThanOrEqual(0); });
  it('runs up the planks and along the bench', () => { const g = set('deck'); until(g, 20); expect(g.y).toBeCloseTo(DECK, 1); expect(g.decks).toBe(1); until(g, 26); expect(g.y).toBeCloseTo(0); expect(g.hits).toBe(0); });
  it('cannot step onto the bench from the ground beside it', () => { const g = set('deck', 0); until(g, 20.5); expect(go(g, 20, { left: true })).toContain('bump'); expect(g.lane).toBe(1); });
  it('meets a ringing rickshaw exactly where the lane was made for it', () => { const g = set('ring', 1, { way: 0.5 }); expect(g.at(g.course.things[0]!)[0]).toBeGreaterThan(28); until(g, 16.5); expect(go(g, 40)).toContain('hit'); });
  it('lets an umbrella take one knock', () => { const g = set('rick'); g.power.chhata = 20; const e = go(g, 150); expect(e).toContain('save'); expect(g.hearts).toBe(3); expect(g.has('chhata')).toBe(false); });
  it('flies over everything with the kite, and lands where nothing stands', () => {
    for (let seed = 1; seed < 12; seed++) { const g = new Run({ ...free, hearts: 3 }, seed); for (let i = 0; i < 60 * 14; i++) g.step(DT, null); const at = g.s, had = g.hits, m = g.got; g.course.marbles = [{ s: at + 1, x: g.x, y: 0.9, k: 0, g: 'patang', c: 0 }]; let top = 0; for (let i = 0; i < 60 * (FLYS + 0.4); i++) { g.step(DT, NONE); top = Math.max(top, g.y); } expect(top).toBeGreaterThan(4); expect(g.hits).toBe(had); expect(g.got).toBeGreaterThan(m); }
  });
  it('pulls marbles in with the magnet, and counts twice with the jar', () => { const g = set('rick', 0); g.power.magnet = 9; g.power.jar = 9; g.course.marbles = [0, 1, 2].map((l) => ({ s: 12 + l * 3, x: lx(l), y: 0.55, k: 0 as const, c: 0 })); until(g, 24); expect(g.got).toBe(6); });
  it('ends after the last heart', () => { const g = new Run({ ...base, tools: ['rick'], hard: [1, 1] }, 3); let n = 0; while (!g.over && n++ < 60 * 120) g.step(DT, NONE); expect(g.over).toBe(true); expect(g.won).toBe(false); expect(g.hearts).toBe(0); });
});

describe('Goli Runner: every lane has a way through', () => {
  it('can be run without one knock, whatever the place, the speed and the seed', () => {
    for (const place of ['lane', 'bazar', 'roofs', 'ghat'] as const) for (let seed = 1; seed <= 16; seed++) { const g = play({ ...free, far: 700, mode: 'run', hard: [0.4, 1], pace: [12, 18], route: [[place, 700]] }, seed); expect([place, seed, g.hits, g.bumps, g.won]).toEqual([place, seed, 0, 0, true]); }
  });
  it.each(levels.map((l) => [l.id, l] as const))('%s: can be won, with every star', (_id, l) => {
    const n = 6, stars = Array.from({ length: n }, (_, i) => play(l, i * 37 + 5)); if (process.env['OUT']) console.log(l.id, stars.map((g) => `${g.won ? 'won' : 'lost'} ${g.time.toFixed(0)}s got${g.got} finds${g.finds} decks${g.decks} slid${g.slid} jumps${g.jumps} hits${g.hits}`).join(' | '));
    expect(stars.filter((g) => g.won).length).toBe(n); expect(stars.filter((g) => g.bits() === 7).length).toBeGreaterThanOrEqual(2);
  });
  it('goes on for a long time without an end, and forgets what is behind', () => { const g = play(free, 9, 170); expect(g.over).toBe(false); expect(g.s).toBeGreaterThan(2200); expect(g.course.things.length).toBeLessThan(90); expect(g.course.marbles.length).toBeLessThan(260); });
  it('has friends who are neither hopeless nor perfect', () => { let won = 0, near = 0; for (let i = 1; i <= 12; i++) { const g = play(match, i); if (g.won) won++; const d = g.pals.map((p) => Math.abs(p.s - g.s)); if (Math.min(...d) < 40) near++; } expect(won).toBeGreaterThanOrEqual(8); expect(near).toBeGreaterThanOrEqual(9); let lost = 0; for (let i = 1; i <= 8; i++) { const g = new Run({ ...match, hearts: 99 }, i); let k = 0; while (!g.over && k++ < 60 * 200) { const h = g.brain(); g.step(DT, k % 420 < 150 ? { ...NONE } : h); } if (!g.won) lost++; } expect(lost).toBeGreaterThanOrEqual(5); });
});

describe('Goli Runner: the story', () => {
  it('has twelve chapters in two languages, and everybody in them is known', () => {
    expect(levels.length).toBe(12); expect(new Set(levels.map((l) => l.id)).size).toBe(12);
    for (const l of levels) { for (const t of [l.name, l.place, l.brief, l.cry, ...l.goals]) { expect(t[0]).toBeTruthy(); expect(t[1]).toMatch(/[ঀ-৿]/); } for (const s of [...(l.before ?? []), ...(l.after ?? [])]) { expect(tellers[s.who]).toBeTruthy(); expect(s.text[1]).toMatch(/[ঀ-৿]/); } expect(l.route.reduce((a, r) => a + r[1], 0)).toBe(l.far); }
  });
  it('keeps its spoken words short', () => { const all = [...levels.flatMap((l) => [...(l.before ?? []), ...(l.after ?? [])]), ...Object.values(shouts), ...Object.values(stop)].filter((s) => s.voiced); const n = all.reduce((a, s) => a + s.text[0].length, 0); if (process.env['OUT']) console.log('voiced', n); expect(n).toBeLessThanOrEqual(520); });
  it('changes places only where one piece of the town ends', () => { for (const l of [...levels, match]) for (const [i, [, len]] of l.route.entries()) if (i < l.route.length - 1) expect(len % 40).toBe(0); for (const [, len] of free.route) expect(len % 40).toBe(0); });
  it('has a guide', () => { expect(guides['goli-runner']).toBeTruthy(); });
});
