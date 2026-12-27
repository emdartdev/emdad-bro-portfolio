import { describe, expect, it } from 'vitest';
import { groundY, HALF, land, makeRoad, place, roadY } from './roads.ts';
import { bikeOf, bikes, BUST, idle, Ride, type Drive, type Rules } from './sim.ts';
import { days, endless } from './story.ts';

const DT = 1 / 60, best = (n: number) => [...bikes].filter((b) => b.stars <= n).sort((a, b) => b.top - a.top)[0]!;
const play = (r: Ride, drive: ((r: Ride) => Drive) | null = null, max = 420) => { while (!r.over && r.time < max) r.step(DT, drive ? drive(r) : null); return r; };
const plain: Rules = { seed: 3, lands: [['mustard', 3000]], mode: 'race', rivals: [], traffic: 0, pace: 30, want: 1, wishes: [['near', 1], ['falls', 0]] };
/** Rides along the left lane and does nothing else. */
const steady = (x: Partial<Drive> = {}) => (r: Ride): Drive => { const q = r.me, k = r.road.k[Math.round(q.s / 2)]!; return { ...idle, gas: 1, steer: Math.max(-1, Math.min(1, ((3 - q.d) * 2 - q.vd * 0.3 + k * q.v * q.v * 0.155) / 8)), ...x }; };

describe('the road', () => {
  it('never turns back on itself, and its lands join without steps', () => {
    for (const d of [...days, endless(5)]) { const r = makeRoad(d); for (let i = 1; i < r.n; i++) { expect(r.z[i]! - r.z[i - 1]!).toBeGreaterThan(0.6); expect(Math.abs(r.y[i]! - r.y[i - 1]!)).toBeLessThan(0.65); expect(Math.abs(r.k[i]!)).toBeLessThan(0.022); } }
  });
  it('keeps the land strips from crossing each other', () => { for (const d of days) { const r = makeRoad(d); for (const side of [-1, 1]) for (const D of [9, 30, 60, 140, 320]) for (let s = 0; s < d.lands.reduce((a, l) => a + l[1], 0); s += 8) expect(land(r, s + 8, side * D).z).toBeGreaterThan(land(r, s, side * D).z); } });
  it('has its ground at the height of the road right beside it', () => { const r = makeRoad(days[5]!); for (let s = 100; s < 4000; s += 37) expect(Math.abs(groundY(r, s, HALF + 1) - roadY(r, s))).toBeLessThan(0.1); });
  it('is a real place: a point a metre to the left is a metre away', () => { const r = makeRoad(days[3]!), a = place(r, 900, 0), b = place(r, 900, 1); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(1, 5); });
});
describe('riding', () => {
  it('gets faster with gas, up to what the bike can do, and stops with the brake', () => { const r = new Ride(plain, bikes[0]!); for (let i = 0; i < 900; i++) r.step(DT, steady()(r)); expect(r.me.v).toBeGreaterThan(36); expect(r.me.v).toBeLessThan(41); for (let i = 0; i < 260; i++) r.step(DT, steady({ gas: 0, brake: true })(r)); expect(r.me.v).toBeLessThan(0.5); });
  it('steers left and right', () => { const r = new Ride({ ...plain, lands: [['bridge', 3000]] }, bikes[0]!); for (let i = 0; i < 240; i++) r.step(DT, steady()(r)); const d = r.me.d; for (let i = 0; i < 30; i++) r.step(DT, { ...idle, gas: 1, steer: -1 }); expect(r.me.d).toBeLessThan(d - 1.5); });
  it('flies over a hump when it is fast enough', () => { const r = new Ride({ ...plain, lands: [['haor', 3000]] }, bikes[0]!); let jumps = 0; play(r, (q) => { jumps += q.events.filter((e) => e.t === 'jump').length; return steady()(q); }); expect(r.road.humps.length).toBeGreaterThan(2); expect(jumps).toBeGreaterThan(1); expect(r.air).toBeGreaterThan(0.4); });
  it('falls into the ditch, runs back and gets on again', () => { const r = new Ride(plain, bikes[0]!), seen = new Set<string>(); for (let i = 0; i < 300; i++) r.step(DT, steady()(r)); for (let i = 0; i < 900 && r.me.falls < 1; i++) r.step(DT, { ...idle, gas: 1, steer: 1 }); expect(r.me.falls).toBe(1); for (let i = 0; i < 900; i++) { r.step(DT, steady()(r)); seen.add(r.me.st); } expect([...seen]).toEqual(expect.arrayContaining(['down', 'run', 'mount', 'ride'])); expect(r.me.v).toBeGreaterThan(12); expect(r.me.fix).toBeLessThan(95); });
  it('gives the same ride for the same steps', () => { const a = play(new Ride(days[0]!, bikes[0]!, 9)), b = play(new Ride(days[0]!, bikes[0]!, 9)); expect(a.time).toBe(b.time); expect(a.all.map((q) => q.s)).toEqual(b.all.map((q) => q.s)); });
});
describe('the fight', () => {
  const pair = (x: Partial<Rules> = {}) => { const r = new Ride({ ...plain, lands: [['bridge', 6000]], mode: 'duel', rivals: ['rocky'], want: 3, ...x }, bikes[0]!), [a, b] = r.all as [Ride['me'], Ride['me']]; for (const q of [a, b]) { q.s = 200; q.v = 30; } a.d = 0; b.d = 1.3; b.rest = 9; return { r, a, b }; };
  it('a punch hurts, a kick sends them sideways', () => { const { r, b } = pair(); r.step(DT, { ...idle, gas: 1, punch: true }); const hp = b.hp; for (let i = 0; i < 12; i++) r.step(DT, { ...idle, gas: 1 }); expect(b.hp).toBeLessThan(hp - 8); const q = pair(); q.r.step(DT, { ...idle, gas: 1, kick: true }); for (let i = 0; i < 24; i++) q.r.step(DT, { ...idle, gas: 1 }); expect(q.b.d).toBeGreaterThan(2); });
  it('takes the weapon out of a hand that swings', () => { const { r, a, b } = pair(); b.tool = 'pan'; b.uses = 99; b.act = { k: 'swing', side: -1, t: 0, hit: false, at: 0 }; for (let i = 0; i < 12; i++) r.step(DT, { ...idle, gas: 1, punch: i === 0 }); expect(a.tool).toBe('pan'); expect(b.tool).toBeNull(); expect(r.grabs).toBe(1); });
  it('a rider who is worn out falls, and the one who did it gets the credit', () => { const { r, a, b } = pair(); b.hp = 5; for (let i = 0; i < 12; i++) r.step(DT, { ...idle, gas: 1, punch: i === 0 }); expect(b.st).toBe('down'); expect(a.knocks).toBe(1); });
  it('ducking lets a punch pass overhead', () => { const { r, a, b } = pair(); b.rest = 0; b.act = { k: 'punch', side: -1, t: 0, hit: false, at: 0 }; for (let i = 0; i < 12; i++) r.step(DT, { ...idle, gas: 1, duck: true }); expect(a.hp).toBe(100); });
});
describe('the days', () => {
  it('has twelve days in order, each with three goals and words in both languages', () => { expect(days).toHaveLength(12); for (const d of days) { expect(d.goals).toHaveLength(3); for (const s of [...d.before!, ...d.after!, ...d.on!.map((o) => o[1])]) { expect(s.text[0].length).toBeGreaterThan(0); expect(s.text[1].length).toBeGreaterThan(0); } } expect(new Set(days.flatMap((d) => [...d.before!, ...d.after!, ...d.on!.map((o) => o[1])].map((s) => s.id))).size).toBe(days.reduce((n, d) => n + d.before!.length + d.after!.length + d.on!.length, 0)); });
  days.forEach((d, i) => it(`day ${i + 1} (${d.id}) can be won`, () => { const got: string[] = []; for (let seed = 1; seed <= 6; seed++) { const r = play(new Ride(d, d.bike ? bikeOf(d.bike) : best(i * 1.6), seed)); got.push(`${r.won ? 'won' : 'lost'} ${r.time.toFixed(0)}s falls ${r.me.falls} knocks ${r.me.knocks} place ${r.placeOf(r.me)} fix ${r.me.fix.toFixed(0)} near ${r.nears} left ${r.left.toFixed(0)} eggs ${r.eggs} care ${r.care.toFixed(0)} grip ${r.grip.toFixed(1)} bits ${r.bits()}`); } console.log(d.id, got.join('\n   ')); expect(got.some((g) => g.startsWith('won'))).toBe(true); expect(got.every((g) => !g.includes('NaN'))).toBe(true); }));
  it('a rider who only sits there does not win', () => { for (const d of days) { const r = play(new Ride(d, bikes[0]!), () => idle, 260); expect(r.won).toBe(false); } });
  it('the sergeant holds a rider who stops', () => { const r = play(new Ride(days[4]!, bikes[0]!), () => idle, 60); expect(r.grip).toBeGreaterThanOrEqual(BUST); });
  it('the endless road goes on until the bike is finished', () => { const r = new Ride(endless(3), bikes[0]!, 3); play(r, null, 200); expect(r.me.s).toBeGreaterThan(3500); });
});
