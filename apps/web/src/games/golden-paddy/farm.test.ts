import { describe, expect, it } from 'vitest';
import { rng } from '../shell/kit.ts';
import { crops, Day, Farm, fresh, helper, items, makerIds, makers, penIds, value, type Item } from './farm.ts';
import { bitsOf, done, needs, years } from './story.ts';

const farm = () => new Farm(fresh(1000)), en = (w: unknown) => (Array.isArray(w) ? String(w[0]) : String(w));
describe('Golden Paddy', () => {
  it('plants, waits and harvests two for one', () => { const f = farm(); expect(f.harvest(0, 1000)).toBe(''); expect(f.n('paddy')).toBe(10); expect(f.plant(0, 'paddy', 1000)).toBe(''); expect(f.n('paddy')).toBe(9); f.s.plots[0]!.g = undefined!; expect(f.harvest(0, 1005)).not.toBe(''); expect(f.harvest(0, 1012)).toBe(''); expect(f.n('paddy')).toBe(11); });
  it('grows while you are away', () => { const f = farm(); f.plant(3, 'paddy', 1000); const later = new Farm(JSON.parse(JSON.stringify(f.s))); expect(later.grown(3, 90000)).toBe(1); });
  it('nobody can get stuck without seeds or coins', () => { const f = farm(); f.s.coins = 0; f.s.have = {}; f.s.plots = [null]; expect(f.plant(0, 'paddy', 0)).toBe(''); });
  it('keeps to the barn, and selling makes room', () => { const f = farm(); f.s.have = { paddy: f.room }; expect(en(f.harvest(0, 1000))).toMatch(/full/); expect(f.sell('paddy', 10)).toBeGreaterThan(0); expect(f.harvest(0, 1000)).toBe(''); });
  it('makers work one thing after another', () => { const f = farm(), r = makers.ricemill.make[0]!; expect(f.make('ricemill', r, 1000)).toBe(''); expect(f.make('ricemill', r, 1000)).toBe(''); expect(en(f.make('ricemill', r, 1000))).toMatch(/missing/); expect(f.take('ricemill', 1014)).toBeNull(); expect(f.take('ricemill', 1016)).toEqual({ id: 'rice', n: 1 }); expect(f.take('ricemill', 1016)).toBeNull(); expect(f.take('ricemill', 1031)).not.toBeNull(); });
  it('making things is worth more than selling what goes in', () => { for (const m of makerIds) for (const r of makers[m].make) { const cost = Object.entries(r.from).reduce((a, [i, n]) => a + value[i as Item] * n!, 0); expect(value[r.id] * r.out, r.id).toBeGreaterThan(cost); } });
  it('orders ask only for what the farm can make', () => { const f = farm(); for (let i = 0; i < 300; i++) { const o = f.order(); expect(Object.keys(o.want).length).toBeGreaterThan(0); for (const k of Object.keys(o.want)) expect(f.known()).toContain(k); } });
  it('birds eat half of a ripe field unless somebody chases them', () => {
    const f = farm(), w = { rain: false, birds: true, goat: false }; let d = new Day(f, rng(3)), saw = 0; for (let t = 0; t < 200 && !saw; t++) if (d.step(0.5, 1000, w).includes('birds')) saw = 1; expect(saw).toBe(1); const p = d.birds!.plot, c = f.s.coins; expect(d.shoo(p)).toBe('birds'); expect(f.s.coins).toBe(c + 2); expect(f.count('birds')).toBe(1);
    d = new Day(f, rng(3)); let ate = 0; for (let t = 0; t < 400 && !ate; t++) if (d.step(0.5, 1000, w).includes('ate')) ate = 1; expect(ate).toBe(1); expect(f.s.plots.filter((x) => x?.b).length).toBe(1);
  });
  it('rain makes the fields grow faster', () => { const f = farm(); f.plant(3, 'paddy', 1000); f.rain(4); expect(f.grown(3, 1002)).toBeCloseTo(8 / 12); });
  it('the golden seed waits for the last chapter', () => { const f = farm(); expect(f.plant(3, 'sona', 0)).not.toBe(''); f.sona = true; expect(f.plant(3, 'sona', 0)).toBe(''); });
  it('an old save without a chapter still opens', () => { const s = fresh(0); delete s.c; delete s.chap; (s as unknown as { task: number }).task = 4; const f = new Farm(s); expect(f.count('cut')).toBe(0); expect(f.harvest(0, 100)).toBe(''); expect(f.count('cut')).toBe(1); });
  it('a patient player goes through the whole year, and no chapter takes too long', () => {
    const f = new Farm(fresh(0)), took: number[] = []; let t = 0; f.sona = false;
    for (const y of years) { f.s.c = {}; f.sona = y.id === 'nabanna'; const from = t; const d = new Day(f, rng(took.length + 5)); while (!done(f, y) && t - from < 3600) { t += 3; f.did('time', 3); const { extra, must } = needs(f, y); helper(f, t, extra, must); if (y.gift && !f.count('gift')) f.gift(y.gift.want, y.gift.coins); d.step(3, t, y.weather); if (d.goat && d.goat.t > 4) d.shoo(d.goat.plot); for (const i of items) expect(f.n(i)).toBeGreaterThanOrEqual(0); expect(f.s.coins).toBeGreaterThanOrEqual(0); } took.push(Math.round((t - from) / 6) / 10); if (process.env['OUT']) console.log(`${y.id} ${took.at(-1)}min level ${f.level} coins ${f.s.coins} plots ${f.s.plots.length} goals ${bitsOf(f, y)}`); }
    expect(Math.max(...took)).toBeLessThan(30); expect(took[0]!).toBeLessThan(3); expect(years.every((y) => y.work.length > 0)).toBe(true); expect(penIds.every((p) => f.s.pens[p]) && makerIds.every((m) => f.s.makers[m])).toBe(true); expect(crops.paddy.time).toBeLessThan(20);
  }, 60000);
});
