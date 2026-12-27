import type { Two } from '../guides.ts';

/** The farm without drawing. Times are seconds; `now` always comes from the caller, so tests can move the clock. */
export type Crop = 'paddy' | 'mustard' | 'corn' | 'marigold' | 'cane' | 'chilli' | 'jute' | 'sona';
export type Item = Crop | 'feed' | 'rice' | 'egg' | 'duckegg' | 'milk' | 'honey' | 'pitha' | 'gur' | 'sweetpitha' | 'mishti' | 'pickle' | 'garland' | 'bag';
/** Why something did not work, or nothing when it did. */
export type No = Two | '';
export const itemName: Record<Item, Two> = {
  paddy: ['Paddy', 'ধান'], mustard: ['Mustard', 'সরিষা'], corn: ['Corn', 'ভুট্টা'], marigold: ['Marigold', 'গাঁদা'], cane: ['Sugarcane', 'আখ'], chilli: ['Chilli', 'মরিচ'], jute: ['Jute', 'পাট'], sona: ['Golden paddy', 'সোনালি ধান'],
  feed: ['Feed', 'খাবার'], rice: ['Rice', 'চাল'], egg: ['Egg', 'ডিম'], duckegg: ['Duck egg', 'হাঁসের ডিম'], milk: ['Milk', 'দুধ'], honey: ['Honey', 'মধু'], pitha: ['Pitha', 'পিঠা'], gur: ['Gur', 'গুড়'], sweetpitha: ['Sweet pitha', 'গুড়ের পিঠা'], mishti: ['Mishti', 'মিষ্টি'], pickle: ['Pickle', 'আচার'], garland: ['Garland', 'মালা'], bag: ['Jute bag', 'পাটের ব্যাগ'],
};
export const value: Record<Item, number> = { paddy: 3, mustard: 6, corn: 9, marigold: 12, cane: 14, chilli: 20, jute: 28, sona: 40, feed: 7, rice: 14, egg: 16, duckegg: 26, milk: 30, honey: 34, pitha: 48, gur: 40, sweetpitha: 72, mishti: 124, pickle: 74, garland: 58, bag: 92 };
export const items = Object.keys(itemName) as Item[];
export const crops: Record<Crop, { time: number; level: number; xp: number }> = { paddy: { time: 12, level: 1, xp: 1 }, mustard: { time: 30, level: 2, xp: 2 }, corn: { time: 45, level: 3, xp: 3 }, marigold: { time: 60, level: 4, xp: 4 }, cane: { time: 75, level: 5, xp: 5 }, chilli: { time: 110, level: 7, xp: 7 }, jute: { time: 160, level: 9, xp: 10 }, sona: { time: 40, level: 99, xp: 12 } };
export const cropIds = Object.keys(crops) as Crop[];

export type MakerId = 'ricemill' | 'feedmill' | 'oven' | 'press' | 'sweets' | 'garlands' | 'loom'; export type Recipe = { id: Item; out: number; from: Partial<Record<Item, number>>; time: number; level: number };
export const makers: Record<MakerId, { name: Two; level: number; cost: number; make: readonly Recipe[] }> = {
  ricemill: { name: ['Rice Mill', 'চালকল'], level: 1, cost: 0, make: [{ id: 'rice', out: 1, from: { paddy: 3 }, time: 15, level: 1 }] },
  feedmill: { name: ['Feed Mill', 'খাবারের কল'], level: 2, cost: 60, make: [{ id: 'feed', out: 3, from: { paddy: 3, mustard: 1 }, time: 15, level: 2 }] },
  oven: { name: ['Clay Oven', 'মাটির চুলা'], level: 3, cost: 150, make: [{ id: 'pitha', out: 1, from: { rice: 1, egg: 1 }, time: 40, level: 3 }, { id: 'sweetpitha', out: 1, from: { rice: 1, gur: 1 }, time: 60, level: 5 }, { id: 'pickle', out: 1, from: { chilli: 2, mustard: 2 }, time: 80, level: 7 }] },
  press: { name: ['Sugar Press', 'আখ মাড়াই কল'], level: 5, cost: 400, make: [{ id: 'gur', out: 1, from: { cane: 2 }, time: 50, level: 5 }] },
  sweets: { name: ['Sweet Shop', 'মিষ্টির দোকান'], level: 6, cost: 800, make: [{ id: 'mishti', out: 1, from: { milk: 2, gur: 1 }, time: 90, level: 6 }] },
  garlands: { name: ['Garland House', 'মালার ঘর'], level: 7, cost: 1000, make: [{ id: 'garland', out: 1, from: { marigold: 3 }, time: 45, level: 7 }] },
  loom: { name: ['Jute Loom', 'পাটের তাঁত'], level: 9, cost: 1800, make: [{ id: 'bag', out: 1, from: { jute: 2 }, time: 120, level: 9 }] },
};
export const makerIds = Object.keys(makers) as MakerId[];
export type PenId = 'hens' | 'cows' | 'bees' | 'ducks';
export const pens: Record<PenId, { name: Two; one: Two; level: number; cost: number; more: number; start: number; max: number; gives: Item; eats: boolean; time: number }> = {
  hens: { name: ['Hen Yard', 'মুরগির খোপ'], one: ['hen', 'মুরগি'], level: 2, cost: 80, more: 40, start: 3, max: 6, gives: 'egg', eats: true, time: 35 },
  cows: { name: ['Cow Shed', 'গোয়ালঘর'], one: ['cow', 'গরু'], level: 4, cost: 300, more: 180, start: 2, max: 4, gives: 'milk', eats: true, time: 70 },
  bees: { name: ['Bee Boxes', 'মৌবাক্স'], one: ['bee box', 'মৌবাক্স'], level: 6, cost: 500, more: 220, start: 2, max: 4, gives: 'honey', eats: false, time: 100 },
  ducks: { name: ['Duck Pond', 'হাঁসের পুকুর'], one: ['duck', 'হাঁস'], level: 8, cost: 900, more: 260, start: 3, max: 6, gives: 'duckegg', eats: true, time: 60 },
};
export const penIds = Object.keys(pens) as PenId[];

export type Order = { who: number; want: Partial<Record<Item, number>>; coins: number; xp: number; /** When the next one comes, 0 if this one waits. */ at: number };
/** `g`: a golden ear that gives five. `b`: birds took half of it. */
export type Plot = { c: Crop; t: number; g?: 1; b?: 1 };
/** What happened since this chapter began: `cut`, `cut:corn`, `made:rice`, `sent`, `birds`, `goat`, `gold`, `chain`, `gift`, `time` and so on. */
export type Count = Record<string, number>;
export type Save = { v: 1; coins: number; xp: number; have: Partial<Record<Item, number>>; plots: (Plot | null)[]; pens: Partial<Record<PenId, number[]>>; makers: Partial<Record<MakerId, { r: Item; end: number }[]>>; orders: Order[]; barn: number; sent: number; seed: number; /** The chapter being played, and what was done in it. */ chap?: string; c?: Count };
export const PLOTS = 24, QUEUE = 4, ORDERS = 4, TOP = 20, FOLK = 6;
export const needXp = (l: number) => Math.round(12 * l ** 1.75); export const plotCost = (n: number) => Math.round((20 * (n - 5) ** 1.65) / 5) * 5; export const barnCost = (l: number) => Math.round((120 * l ** 1.7) / 10) * 10;
export const fresh = (now: number): Save => { const s: Save = { v: 1, coins: 60, xp: 0, have: { paddy: 8 }, plots: [{ c: 'paddy', t: now - 99 }, { c: 'paddy', t: now - 99 }, { c: 'paddy', t: now - 99 }, null, null, null], pens: {}, makers: { ricemill: [] }, orders: [], barn: 1, sent: 0, seed: 7, c: {} }; for (let i = 0; i < ORDERS; i++) s.orders.push(new Farm(s).order()); return s; };
const opens = (l: number): Two => [`Opens at level ${l}`, `${bn(l)} নম্বর ধাপে খুলবে`], POOR: Two = ['Not enough coins', 'টাকা কম আছে'], FULL: Two = ['The barn is full', 'গোলা ভরে গেছে'], LACK: Two = ['Something is missing', 'কিছু একটা কম আছে'], WAIT: Two = ['Not ready yet', 'এখনো হয়নি'];
const bn = (n: number) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]!);

export class Farm {
  /** How many fields were cut one after another without a rest. */
  chain = 0; private chainT = -9; /** The golden seed is only there for the last chapter. */ sona = false;
  constructor(public s: Save) { s.c ??= {}; }
  private rnd() { this.s.seed = (Math.imul(this.s.seed, 1664525) + 1013904223) >>> 0; return this.s.seed / 4294967296; }
  get level() { let l = 1, x = this.s.xp; while (l < TOP && x >= needXp(l)) { x -= needXp(l); l++; } return l; }
  get part() { let l = 1, x = this.s.xp; while (l < TOP && x >= needXp(l)) { x -= needXp(l); l++; } return l >= TOP ? 1 : x / needXp(l); }
  n(i: Item) { return this.s.have[i] ?? 0; } get stored() { return items.reduce((a, i) => a + this.n(i), 0); } get room() { return 40 + this.s.barn * 25; } add(i: Item, n: number) { this.s.have[i] = this.n(i) + n; }
  /** Counts something for the chapter. */
  did(k: string, n = 1) { const c = this.s.c!; c[k] = (c[k] ?? 0) + n; } count(k: string) { return this.s.c![k] ?? 0; }
  may(c: Crop) { return c === 'sona' ? this.sona : crops[c].level <= this.level; }
  /** Everything this farm can have by now. */
  known(l = this.level): Item[] { const out: Item[] = cropIds.filter((c) => crops[c].level <= l); for (const m of makerIds) if (this.s.makers[m]) for (const r of makers[m].make) if (r.level <= l && r.id !== 'feed' && Object.keys(r.from).every((i) => out.includes(i as Item) || this.source(i as Item))) out.push(r.id); for (const p of penIds) if (this.s.pens[p]) out.push(pens[p].gives); return out; }
  private source(i: Item): boolean { return (i in crops && crops[i as Crop].level <= this.level) || penIds.some((p) => pens[p].gives === i && this.s.pens[p]) || makerIds.some((m) => !!this.s.makers[m] && makers[m].make.some((r) => r.id === i)); }
  order(): Order {
    const k = this.known(), want: Order['want'] = {}, l = this.level, kinds = 1 + (this.rnd() < 0.35 + l * 0.05 ? 1 : 0) + (l > 5 && this.rnd() < 0.4 ? 1 : 0); let sum = 0;
    for (let i = 0; i < kinds; i++) { const id = k[Math.min(k.length - 1, Math.floor(this.rnd() ** 0.7 * k.length))]!; if (want[id]) continue; const n = Math.max(1, Math.round((id in crops ? 3 + this.rnd() * (3 + l * 0.7) : 1 + this.rnd() * (1 + l * 0.22)))); want[id] = n; sum += value[id] * n; }
    let who = Math.floor(this.rnd() * FOLK); while (this.s.orders.some((o) => o.who === who) && this.s.orders.length < FOLK) who = (who + 1) % FOLK; return { who, want, coins: Math.round(sum * (1.25 + this.rnd() * 0.3)), xp: Math.max(2, Math.round(sum * 0.22)), at: 0 };
  }
  /** 0 to 1, or -1 for an empty plot. */
  grown(i: number, now: number) { const p = this.s.plots[i]; return p ? Math.min(1, Math.max(0, (now - p.t) / crops[p.c].time)) : -1; }
  /** Planting uses one of what you have, or a few coins. The first paddy is always free, so nobody can get stuck. */
  seedCost(c: Crop) { return this.n(c) > 0 || c === 'sona' || c === 'paddy' ? 0 : Math.ceil(value[c] * 1.2); }
  plant(i: number, c: Crop, now: number): No {
    if (this.s.plots[i] !== null) return ['Something grows here', 'এখানে কিছু একটা আছে']; if (!this.may(c)) return opens(crops[c].level); const k = this.seedCost(c); if (k > this.s.coins) return POOR;
    if (c !== 'sona' && this.n(c) > 0) this.add(c, -1); else this.s.coins -= k; const g = this.s.plots.filter((p) => p?.g).length < 2 && this.rnd() < 0.07; this.s.plots[i] = { c, t: now, ...(g ? { g: 1 as const } : {}) }; this.did('sow'); this.did(`sow:${c}`); return '';
  }
  /** What a ripe plot gives. */
  yields(p: Plot) { return p.g ? 5 : p.b ? 1 : 2; }
  harvest(i: number, now: number): No {
    const p = this.s.plots[i]; if (!p || this.grown(i, now) < 1) return WAIT; const n = this.yields(p); if (this.stored + n > this.room) return FULL; this.add(p.c, n); this.s.xp += crops[p.c].xp * (p.g ? 2 : 1); this.s.plots[i] = null; this.did('cut'); this.did(`cut:${p.c}`); if (p.g) { this.did('gold'); this.s.coins += 5; }
    this.chain = now - this.chainT < 1.2 ? this.chain + 1 : 1; this.chainT = now; if (this.chain > 5) this.s.coins++; this.s.c!['chain'] = Math.max(this.count('chain'), this.chain); return '';
  }
  buyPlot(): No { const n = this.s.plots.length; if (n >= PLOTS) return ['You have all the land', 'সব জমিই তোমার']; if (this.s.coins < plotCost(n)) return POOR; this.s.coins -= plotCost(n); this.s.plots.push(null); return ''; }
  buyBarn(): No { if (this.s.barn >= 10) return ['The barn is as big as it gets', 'গোলা আর বড় হবে না']; const c = barnCost(this.s.barn); if (this.s.coins < c) return POOR; this.s.coins -= c; this.s.barn++; return ''; }
  buyMaker(m: MakerId): No { const d = makers[m]; if (this.s.makers[m]) return ['You have this', 'এটা তোমার আছে']; if (d.level > this.level) return opens(d.level); if (this.s.coins < d.cost) return POOR; this.s.coins -= d.cost; this.s.makers[m] = []; return ''; }
  canMake(r: Recipe) { return r.level <= this.level && Object.entries(r.from).every(([i, n]) => this.n(i as Item) >= n!); }
  make(m: MakerId, r: Recipe, now: number): No { const q = this.s.makers[m]; if (!q) return ['Build it first', 'আগে এটা বানাও']; if (r.level > this.level) return opens(r.level); if (q.length >= QUEUE) return ['The line is full', 'আর জায়গা নেই']; if (!this.canMake(r)) return LACK; for (const [i, n] of Object.entries(r.from)) this.add(i as Item, -n!); q.push({ r: r.id, end: Math.max(now, q.at(-1)?.end ?? 0) + r.time }); return ''; }
  /** Takes finished goods out of a maker. Returns what came out. */
  take(m: MakerId, now: number): { id: Item; n: number } | null { const q = this.s.makers[m], f = q?.[0]; if (!q || !f || f.end > now) return null; const r = makers[m].make.find((x) => x.id === f.r)!; if (this.stored + r.out > this.room) return null; q.shift(); this.add(r.id, r.out); this.did(`made:${r.id}`, r.out); this.s.xp += Math.max(1, Math.round(r.time / 14)); return { id: r.id, n: r.out }; }
  /** Each animal is a time: 0 is hungry, otherwise when its gift is ready. */
  buyPen(p: PenId): No { const d = pens[p], a = this.s.pens[p]; if (d.level > this.level) return opens(d.level); if (a && a.length >= d.max) return ['No more room', 'আর জায়গা নেই']; const c = this.penCost(p); if (this.s.coins < c) return POOR; this.s.coins -= c; if (a) a.push(0); else this.s.pens[p] = Array.from({ length: d.start }, () => 0); return ''; }
  penCost(p: PenId) { const a = this.s.pens[p]; return a ? pens[p].more * (a.length - pens[p].start + 1) : pens[p].cost; }
  feed(p: PenId, i: number, now: number): No { const a = this.s.pens[p], d = pens[p]; if (!a || a[i] !== 0) return ['Not hungry', 'খিদে নেই']; if (d.eats) { if (this.n('feed') < 1) return ['No feed. Make some in the Feed Mill', 'খাবার নেই। খাবারের কলে বানাও']; this.add('feed', -1); } a[i] = now + d.time; return ''; }
  gather(p: PenId, i: number, now: number): No { const a = this.s.pens[p], t = a?.[i]; if (!a || !t || t > now) return WAIT; if (this.stored + 1 > this.room) return FULL; this.add(pens[p].gives, 1); this.did(`got:${pens[p].gives}`); this.s.xp += Math.round(pens[p].time / 12); a[i] = 0; return ''; }
  has(w: Partial<Record<Item, number>>) { return Object.entries(w).every(([i, n]) => this.n(i as Item) >= n!); }
  canSend(o: Order) { return !o.at && this.has(o.want); }
  send(k: number, now: number): No { const o = this.s.orders[k]!; if (!this.canSend(o)) return LACK; for (const [i, n] of Object.entries(o.want)) this.add(i as Item, -n!); this.s.coins += o.coins; this.s.xp += o.xp; this.s.sent++; this.did('sent'); this.s.orders[k] = { ...this.order(), at: now + 4 }; return ''; }
  refuse(k: number, now: number) { this.s.orders[k] = { ...this.order(), at: now + 25 }; }
  /** Gives goods to the village for a chapter. */
  gift(w: Partial<Record<Item, number>>, coins = 0): No { if (!this.has(w) || this.s.coins < coins) return LACK; for (const [i, n] of Object.entries(w)) this.add(i as Item, -n!); this.s.coins -= coins; this.s.xp += Math.round(Object.entries(w).reduce((a, [i, n]) => a + value[i as Item] * n!, coins * 0.4) * 0.2); this.did('gift'); return ''; }
  sell(i: Item, n: number): number { n = Math.min(n, this.n(i)); if (n < 1) return 0; const c = Math.max(1, Math.floor(value[i] * 0.7 * n)); this.add(i, -n); this.s.coins += c; return c; }
  tick(now: number) { for (const o of this.s.orders) if (o.at && now >= o.at) o.at = 0; }
  /** Rain makes everything grow faster for a while. */
  rain(dt: number) { for (const p of this.s.plots) if (p) p.t -= dt * 1.5; }
}

export type Weather = { rain: boolean; birds: boolean; goat: boolean };
/** The small surprises of a day: weaver birds on ripe fields, a hungry goat, and showers. They only happen while someone plays. */
export class Day {
  birds: { plot: number; t: number; n: number } | null = null; goat: { plot: number; t: number; x: number } | null = null; rain = 0; private bT = 25; private gT = 60; private rT = 12;
  /** `wait` is how long the birds sit before they eat; a scarecrow makes them slower. */
  constructor(private f: Farm, private r: () => number, public wait = 13) {}
  step(dt: number, now: number, w: Weather): ('birds' | 'ate' | 'goat' | 'chewed' | 'rain' | 'dry')[] {
    const out: ('birds' | 'ate' | 'goat' | 'chewed' | 'rain' | 'dry')[] = [], f = this.f, at = (ok: (i: number) => boolean) => { const l = f.s.plots.map((_, i) => i).filter(ok); return l.length > 2 ? l[Math.floor(this.r() * l.length)]! : -1; };
    if (this.birds) { const b = this.birds, p = f.s.plots[b.plot]; if (!p || f.grown(b.plot, now) < 1) this.birds = null; else if ((b.t += dt) > this.wait) { if (!p.g) p.b = 1; this.birds = null; out.push('ate'); } } else if (w.birds && (this.bT -= dt) <= 0) { const i = at((k) => f.grown(k, now) >= 1 && !f.s.plots[k]!.b); this.bT = i < 0 ? 5 : 30 + this.r() * 30; if (i >= 0) { this.birds = { plot: i, t: 0, n: 3 + Math.floor(this.r() * 4) }; out.push('birds'); } }
    if (this.goat) { const g = this.goat, p = f.s.plots[g.plot]; if ((g.t += dt) > 16 || !p) { if (p && g.t > 16) { p.t = now; delete p.b; out.push('chewed'); } this.goat = null; } } else if (w.goat && (this.gT -= dt) <= 0) { const i = at((k) => { const g = f.grown(k, now); return g > 0.2; }); this.gT = i < 0 ? 8 : 55 + this.r() * 50; if (i >= 0) { this.goat = { plot: i, t: 0, x: this.r() < 0.5 ? -1 : 1 }; out.push('goat'); } }
    if (this.rain > 0) { f.rain(dt); if ((this.rain -= dt) <= 0) out.push('dry'); } else if (w.rain && (this.rT -= dt) <= 0) { this.rain = 18 + this.r() * 10; this.rT = 45 + this.r() * 30; out.push('rain'); } return out;
  }
  /** Chases the birds or the goat away from a plot. */
  shoo(plot: number): 'birds' | 'goat' | '' { if (this.birds?.plot === plot) { this.birds = null; this.f.did('birds'); this.f.s.coins += 2; return 'birds'; } if (this.goat?.plot === plot) { this.goat = null; this.f.did('goat'); this.f.s.coins += 5; return 'goat'; } return ''; }
}

/** A patient player. The tests use it to see that the farm always goes on. `extra` is what the chapter still needs. */
export function helper(f: Farm, now: number, extra: Partial<Record<Item, number>> = {}, must: { maker?: MakerId; pen?: PenId; plots?: number; coins?: number } = {}) {
  const l = f.level; f.tick(now); for (let i = 0; i < f.s.plots.length; i++) if (f.grown(i, now) >= 1) f.harvest(i, now); for (const m of makerIds) while (f.take(m, now)); for (const p of penIds) f.s.pens[p]?.forEach((_, i) => { f.gather(p, i, now); f.feed(p, i, now); });
  const spare = (w: Order['want']) => Object.entries(w).every(([i, n]) => f.n(i as Item) - (extra[i as Item] ?? 0) >= n! || !extra[i as Item]); f.s.orders.forEach((o, k) => { if (f.canSend(o) && spare(o.want)) f.send(k, now); else if (!o.at && (Object.keys(o.want).some((i) => !f.known().includes(i as Item)) || !spare(o.want))) f.refuse(k, now); });
  const lack: Partial<Record<Item, number>> = { ...extra }; for (const o of f.s.orders) for (const [i, n] of Object.entries(o.want)) lack[i as Item] = (lack[i as Item] ?? 0) + n!; const want = (i: Item) => (lack[i] ?? 0) + 2 - f.n(i);
  for (const m of [...makerIds].reverse()) if (f.s.makers[m]) for (const r of makers[m].make) { const line = f.s.makers[m]!; if (r.id === 'feed' ? f.n('feed') < 6 : want(r.id) > line.length) { if (line.length < 2 && (extra[r.id] || Object.entries(r.from).every(([i, n]) => !extra[i as Item] || f.n(i as Item) - n! >= extra[i as Item]!))) f.make(m, r, now); for (const i of Object.keys(r.from)) lack[i as Item] = (lack[i as Item] ?? 0) + 2; } }
  const can = cropIds.filter((c) => f.may(c)); f.s.plots.forEach((p, i) => { if (p) return; const c = i % 3 === 0 && f.n('paddy') < 9 ? 'paddy' : i % 9 === 1 && l > 1 && f.n('mustard') < 3 ? 'mustard' : can.slice().sort((a, b) => want(b) - want(a))[0]!; if (f.plant(i, c, now)) f.plant(i, 'paddy', now); lack[c] = (lack[c] ?? 0) - 2; });
  if (f.stored > f.room * 0.75) for (const i of items) { const keep = Math.max(5, (extra[i] ?? 0) + 2); if (f.n(i) > keep + 1 && i !== 'feed') f.sell(i, f.n(i) - keep); }
  if (must.maker && !f.s.makers[must.maker]) { f.buyMaker(must.maker); return; } if (must.pen && !f.s.pens[must.pen]) { f.buyPen(must.pen); return; } if (must.plots && f.s.plots.length < must.plots) { f.buyPlot(); return; } if (must.coins && f.s.coins < must.coins * 1.2) return;
  const base = (must.coins ?? 0); for (const m of makerIds) if (f.s.coins - makers[m].cost >= base) f.buyMaker(m); for (const p of penIds) if (!f.s.pens[p] && f.s.coins - pens[p].cost >= base) f.buyPen(p); if (f.s.coins > barnCost(f.s.barn) * 1.3 + base && f.stored > f.room * 0.6) f.buyBarn(); if (f.s.coins > base + plotCost(f.s.plots.length) * 1.4) f.buyPlot();
}
