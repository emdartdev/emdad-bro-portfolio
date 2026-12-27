import { describe, expect, it } from 'vitest';
import { landY, makeRoad, near, onBridge, place, shapes, trackIds } from './roads.ts';
import { cars, drivers, GATES, Race, type Drive, type Rules } from './sim.ts';
import { nights, shouts, tellers } from './story.ts';

const idle: Drive = { gas: 0, steer: 0, slide: false, nitro: false };
const garage = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4]; // the car somebody owns when they reach a night
function run(ev: Rules, me: 'good' | 'idle', seed = 5, car = 0) { const r = new Race(ev, cars[car]!, seed); r.me.pace = r.me.spec.top * 1.02; let n = 0; while (!r.over && n++ < 60 * 400) r.step(1 / 60, me === 'good' ? null : idle); return r; }
describe('Monsoon Nitro: the roads', () => {
  it('every road is a closed ring that never crosses itself or turns too sharply', () => {
    for (const id of trackIds) { const t = makeRoad(id); expect(t.len, id).toBeGreaterThan(1500); expect(Math.max(...t.k.map(Math.abs)), id).toBeLessThan(1 / 24); const a = place(t, t.len - 0.01), b = place(t, 0); expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1); for (let i = 0; i < t.n; i += 4) for (let j = i + 24; j < t.n - (i < 24 ? 24 - i : 0); j += 4) expect(Math.hypot(t.x[i]! - t.x[j]!, t.z[i]! - t.z[j]!), id).toBeGreaterThan(30); expect(t.ramps).toHaveLength(4); let climb = 0; for (let i = 0; i < t.n; i++) climb = Math.max(climb, Math.abs(t.y[(i + 1) % t.n]! - t.y[i]!) / 3); expect(climb, id).toBeLessThan(0.24); }
  });
  it('the land knows where the road is, and never covers it', () => {
    for (const id of trackIds) { const t = makeRoad(id), w = shapes[id].w; for (let s = 0; s < t.len; s += 17) for (const d of [-w, -4, 0, 4, w]) { const p = place(t, s, d), q = near(id, p.x, p.z); expect(Math.abs(q.d - d), `${id} ${s}`).toBeLessThan(1.6); expect(Math.abs(q.y - p.y), `${id} ${s}`).toBeLessThan(1.95); expect(landY(id, p.x, p.z), id).toBeLessThan(p.y + 1.6); } }
    for (const id of ['delta', 'pass'] as const) { const t = makeRoad(id); let most = 0; for (let s = 0; s < t.len; s += 9) { const p = place(t, s); if (onBridge(id, p.x, p.z) > 0.99) most = Math.max(most, p.y - landY(id, p.x, p.z)); } expect(most, id).toBeGreaterThan(id === 'delta' ? 3 : 14); }
  });
});
describe('Monsoon Nitro: the races', () => {
  it('a good driver can finish every night of the story, and win the two higher goals of most', () => {
    let all = 0; nights.forEach((e, i) => { let bits = 0; for (const s of [5, 9, 14, 22]) { const r = run(e, 'good', s, garage[i]); expect(r.over, e.id).toBe(true); bits |= r.bits(); } expect(bits & 1, e.id).toBe(1); all += (bits >> 1) & 1; }); expect(all).toBeGreaterThan(6);
  }, 90_000);
  it('standing still wins nothing', () => { for (const e of nights) { const r = run(e, 'idle'); expect(e.mode === 'race' || e.mode === 'drift' || r.over, e.id).toBe(true); expect(r.bits(), e.id).toBe(0); } }, 60_000);
  it('a rush drops the last car, a duel ends with the first one over the line', () => { const r = run(nights.find((e) => e.mode === 'rush')!, 'idle'); expect(r.me.out).toBe(true); expect(r.placeOf(r.me)).toBe(6); const d = run(nights.find((e) => e.mode === 'duel')!, 'idle'); expect(d.lost).toBe(true); expect(d.placeOf(d.me)).toBe(2); });
  it('gates give time, and time that is over ends the drive', () => { const e = nights.find((n) => n.id === 'medicine')!, r = run(e, 'good', 5, 1); expect(r.gates).toBe(GATES); expect(r.left).toBeGreaterThan(0); const q = run(e, 'idle'); expect(q.time).toBeCloseTo(e.limit!, 0); expect(q.lost).toBe(true); });
  it('a slide scores more the longer it goes on, and a wall takes the open points away', () => {
    const e = nights.find((n) => n.mode === 'drift')!, r = new Race({ ...e, traffic: 0 }, cars[0]!, 3), me = r.me; me.s = 300; me.v = 50; for (let i = 0; i < 50; i++) r.step(1 / 60, { gas: 1, steer: Math.floor(i / 12) % 2 ? 0.9 : -0.9, slide: true, nitro: false }); expect(r.chain).toBeGreaterThan(1.2); expect(r.slidNow).toBeGreaterThan(20); me.d = r.road.w; me.a = 0.6; me.push = 3; r.step(1 / 60, { gas: 1, steer: 0, slide: false, nitro: false }); expect(r.slidNow).toBe(0);
  });
  it('cars stay on the road and numbers stay sane', () => { for (const e of [nights[1]!, nights[10]!]) { const r = new Race(e, cars[5]!, 3); for (let i = 0; i < 60 * 50; i++) { r.step(1 / 60, { gas: 1, steer: Math.sin(i / 40) > 0 ? 1 : -1, slide: i % 200 < 90, nitro: true }); for (const c of r.cars) { expect(Math.abs(c.d)).toBeLessThanOrEqual(r.road.w); expect(Number.isFinite(c.v + c.s + c.a)).toBe(true); } } } });
  it('nitro empties the tank and makes the car faster; drifting fills it', () => { const go = (d: Partial<Drive>, gas: number) => { const r = new Race({ ...nights[0]!, rivals: [], mode: 'race', traffic: 0 }, cars[0]!, 3), me = r.me; me.s = 260; me.v = 40; me.gas = gas; for (const c of r.road.cans) c.off = 99; for (let i = 0; i < 60; i++) r.step(1 / 60, { gas: 1, steer: 0, slide: false, nitro: false, ...d }); return me; }, a = go({ nitro: true }, 0.8), b = go({}, 0.8); expect(a.gas).toBeLessThan(b.gas - 0.2); expect(a.v).toBeGreaterThan(b.v + 2); expect(go({ steer: 0.9, slide: true }, 0.4).gas).toBeGreaterThan(go({}, 0.4).gas + 0.08); });
  it('the calm air behind a car and a good start make you faster', () => { const r = new Race({ ...nights[2]!, traffic: 0 }, cars[0]!, 4), me = r.me, o = r.cars[1]!; r.launch(1); expect(me.v).toBeGreaterThan(18); me.v = o.v = 55; me.s = 200; o.s = 212; me.d = o.d = 0; let best = 0; for (let i = 0; i < 90; i++) { o.s = me.s + 12; o.d = me.d; o.v = me.v; r.step(1 / 60, { gas: 1, steer: 0, slide: false, nitro: false }); best = Math.max(best, me.draft); } expect(best).toBeGreaterThan(0.9); });
});
describe('Monsoon Nitro: the story', () => {
  it('has twelve nights in two languages, each with three goals and people who exist', () => { expect(nights).toHaveLength(12); expect(new Set(nights.map((n) => n.id)).size).toBe(12); const bangla = /[\u0980-\u09ff]/; for (const n of nights) { expect(n.goals).toHaveLength(3); for (const [en, bn] of [n.name, n.place, n.brief, ...n.goals]) { expect(en.length).toBeGreaterThan(2); expect(bangla.test(bn), en).toBe(true); expect(bangla.test(en), en).toBe(false); } for (const s of [...(n.before ?? []), ...(n.after ?? []), ...Object.values(n.on ?? {})]) { expect(tellers[s.who], s.id).toBeTruthy(); expect(bangla.test(s.text[1])).toBe(true); } for (const r of n.rivals) expect(drivers[r]).toBeTruthy(); } });
  it('speaks little: about 330 letters of voice', () => { const all = [...Object.values(shouts), ...nights.flatMap((n) => [...(n.before ?? []), ...(n.after ?? []), ...Object.values(n.on ?? {})])].filter((s) => s.voiced); expect(all.reduce((a, s) => a + s.text[0].length, 0)).toBeLessThan(400); });
});
