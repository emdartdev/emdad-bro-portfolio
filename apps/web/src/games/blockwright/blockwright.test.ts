import { describe, expect, it } from 'vitest';
import { B, defs, facing, ID, isOpen, LAYERS, opaque } from './blocks.ts';
import { blueprints, island, Site } from './blueprints.ts';
import { Builder } from './game.ts';
import { Job } from './job.ts';
import { buildMesh, meshOf, parts } from './mesh.ts';
import { levels, looks, tellers } from './story.ts';
import { chunkId, FLOOR, NX, NY, NZ, SEA, SX, walk, World } from './world.ts';

const home = island(new World(7)), packed = home.pack(), fresh = () => new World(7).unpack(packed);
describe('world', () => {
  it('has 55 blocks, all with a name in both languages and a picture', () => { expect(defs.length - 1).toBe(55); for (const d of defs) { expect(d.name[0].length * d.name[1].length).toBeGreaterThan(0); for (const t of d.tex) expect(t).toBeLessThan(LAYERS); } });
  it('is the same for the same seed', () => { expect(new World(5).generate().pack()).toEqual(new World(5).generate().pack()); expect(new World(5).generate().pack()).not.toEqual(new World(6).generate().pack()); });
  it('has a canal, a hill, rice fields, and a river all around', () => { const w = home; expect(w.get(Math.round(w.creek(50)), SEA - 1, 50) & ID).toBe(B.water); expect(w.land(90, 38)).toBeGreaterThan(17); expect(Math.abs(w.land(68, 66) - (FLOOR - 1))).toBeLessThan(3); for (const [x, z] of [[1, 1], [126, 60], [64, 126], [2, 64]] as const) expect(w.get(x, SEA - 1, z) & ID).toBe(B.water); let rice = 0; for (let x = 8; x < 40; x++) for (let z = 56; z < 92; z++) if ((w.get(x, SEA, z) & ID) === B.rice) rice++; expect(rice).toBeGreaterThan(60); });
  it('saves and loads exactly', () => { const w = fresh(); w.set(50, 20, 50, facing(B.stairs, 2)); const p = w.pack(); expect(p.length).toBeLessThan(400_000); expect(new World(3).unpack(p).chunks).toEqual(w.chunks); expect(() => new World(1).unpack(p.slice(0, 100))).toThrow(); });
  it('still opens a world from the first version', () => { const o: number[] = []; for (let c = 0; c < 72; c++) { o.push(1, c === 0 ? B.stairs | (3 << 5) : B.stone); for (let n = 4095; n > 0; n -= 255) o.push(Math.min(255, n), c < 36 ? B.stone : 0); } const w = new World(4).unpackOld(new Uint8Array(o)); expect(w.get(16, 0, 16)).toBe(facing(B.stairs, 3)); expect(w.get(40, 5, 40)).toBe(B.stone); expect(w.get(40, 20, 41)).toBe(0); expect(() => new World(4).unpackOld(new Uint8Array(o.slice(0, 40)))).toThrow(); });
});
describe('meshing', () => {
  const outward = (m: ReturnType<typeof buildMesh>['solid'], mid: [number, number, number]) => { for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => Array.from(m.pos.slice(m.idx[i + k]! * 3, m.idx[i + k]! * 3 + 3))) as [number[], number[], number[]], u = b.map((v, j) => v - a[j]!), v = c.map((q, j) => q - a[j]!), n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], d = [0, 1, 2].reduce((s, j) => s + n[j]! * ((a[j]! + b[j]! + c[j]!) / 3 - mid[j]!), 0); expect(d).toBeGreaterThan(0); } };
  it('merges flat ground and faces outward', () => { const w = new World(1); for (let x = 16; x < 32; x++) for (let z = 16; z < 32; z++) for (let y = 0; y < 3; y++) w.set(x, y, z, B.stone); const m = buildMesh(w.padded(1 + NX)).solid; expect(m.idx.length / 6).toBeLessThan(110); outward(m, [8, 1.5, 8]); });
  it('draws every block, and slopes close on all sides, whichever way they turn', () => { for (let i = 1; i < defs.length; i++) { const m = meshOf([{ x: 5, y: 5, z: 5, v: i }]); expect(parts.reduce((s, k) => s + m[k].idx.length, 0), defs[i]!.name[0]).toBeGreaterThanOrEqual(24); } for (const id of [B.tileTop, B.tinTop, B.thatchTop, B.stairs]) for (let r = 0; r < 4; r++) { const m = meshOf([{ x: 5, y: 5, z: 5, v: facing(id, r) }]).solid; if (id !== B.stairs) outward(m, [5.5 + [0, -0.17, 0, 0.17][r]!, 5.33, 5.5 + [0.17, 0, -0.17, 0][r]!]); } });
  it('is quick enough for a phone', () => { const t = performance.now(); let n = 0; for (let i = 0; i < NX * NY * NZ; i += 3) if (!home.empty(i)) { buildMesh(home.padded(i), SEA); n++; } expect((performance.now() - t) / n).toBeLessThan(60); });
});
describe('moving', () => {
  const flat = () => { const w = new World(1); for (let x = 0; x < 30; x++) for (let z = 0; z < 30; z++) w.set(x, 4, z, B.stone); const b = new Builder(w, null); Object.assign(b.body, { x: 10.5, y: 5.2, z: 10.5 }); return b; }, go = (b: Builder, n: number, x: number, z: number, jump = false) => { for (let i = 0; i < n; i++) walk(b.w, b.body, { x, z, up: 0, jump }, 1 / 60); };
  it('lands, is stopped by a wall, walks through flowers, climbs stairs and slopes, and jumps one block', () => {
    const b = flat(); go(b, 30, 0, 0); expect(b.body.ground).toBe(true); expect(b.body.y).toBeCloseTo(5, 2); b.w.set(12, 5, 10, B.marigold); b.w.set(13, 5, 10, B.brick); b.w.set(13, 6, 10, B.brick); go(b, 90, 1, 0); expect(b.body.x).toBeLessThan(12.71); expect(b.body.x).toBeGreaterThan(12.5); b.w.set(13, 6, 10, 0); go(b, 60, 1, 0, true); expect(b.body.x).toBeGreaterThan(13);
    for (const id of [B.stairs, B.tileTop]) { const s = flat(); s.w.set(10, 5, 12, facing(id, 0)); s.w.set(10, 6, 13, facing(id, 0)); s.w.set(10, 5, 13, B.stone); go(s, 20, 0, 0); let top = 0; for (let i = 0; i < 100; i++) { go(s, 1, 0, 1); top = Math.max(top, s.body.y); } expect(top).toBeGreaterThan(6.9); }
  });
  it('keeps 20 undo steps, works doors as pairs, and lets grass make room', () => { const b = flat(), up = { nx: 0, ny: 1, nz: 0, ghost: false, dist: 2 }; for (let i = 0; i < 25; i++) b.place({ x: i, y: 4, z: 20, ...up }, B.brick); let n = 0; while (b.back()) n++; expect(n).toBe(20); const h = { x: 3, y: 4, z: 3, ...up }; b.place(h, B.door); expect(b.w.get(3, 6, 3) & ID).toBe(B.door); b.toggleDoor({ ...h, y: 5 }); expect(isOpen(b.w.get(3, 6, 3))).toBe(true); b.remove({ ...h, y: 6 }); expect(b.w.get(3, 5, 3)).toBe(0); b.w.set(6, 5, 6, B.tuft); b.place({ x: 6, y: 5, z: 6, ...up }, B.brick); expect(b.w.get(6, 5, 6) & ID).toBe(B.brick); b.w.set(6, 6, 6, B.marigold); b.remove({ x: 6, y: 5, z: 6, ...up }); expect(b.w.get(6, 6, 6)).toBe(0); });
});
describe('buildings', () => {
  it('has one for every chapter, on its own ground', () => { expect(blueprints.map((b) => b.id)).toEqual(levels.map((l) => l.bp)); const seen = new Map<string, string>(); for (const b of blueprints) for (const c of b.cells) { const k = `${c.x + b.at[0]},${c.y + b.at[1]},${c.z + b.at[2]}`; expect(seen.get(k) ?? '', `${b.id} at ${k}`).toBe(''); seen.set(k, b.id); expect(c.y + b.at[1]).toBeLessThan(47); } });
  // A player who flies around the site and only places what the crosshair is on.
  it.each(blueprints.map((b) => [b.id, b] as const))('%s can be finished by aiming and placing', (_, bp) => {
    const w = fresh(), site = new Site(bp, w); site.prepare(); const g = new Builder(w, site), all = site.total; g.body.fly = true; let placed = 0;
    for (let n = 0; n < all + 5 && !site.done; n++) {
      const t = site.open().filter((c) => site.wants(c.x, c.y, c.z)); let ok = false;
      search: for (const c of t) for (const [dx, dy, dz] of [[0, 3.5, 2.6], [0, 3.5, -2.6], [2.6, 3.5, 0], [-2.6, 3.5, 0], [0, 1, 4], [0, 1, -4], [4, 1, 0], [-4, 1, 0], [0.2, 4, 0.2]]) { Object.assign(g.body, { x: c.x + 0.5 + dx!, y: c.y + dy! - 1, z: c.z + 0.5 + dz! }); const e = g.eye(), d = [c.x + 0.5 - e[0], c.y + 0.5 - e[1], c.z + 0.5 - e[2]], l = Math.hypot(...(d as [number, number, number])); if (opaque(w.get(Math.floor(e[0]), Math.floor(e[1]), Math.floor(e[2])))) continue; g.yaw = Math.atan2(-d[0]!, -d[2]!); g.pitch = Math.asin(d[1]! / l); const h = g.aim(); if (h?.ghost && g.place(h, B.dirt)) { ok = true; placed++; break search; } }
      expect(ok, `stuck with ${site.left.size} left on layer ${site.layer}`).toBe(true);
    }
    expect(site.done).toBe(true); expect(placed).toBe(all);
  });
  it('starts small', () => { expect(blueprints[0]!.cells.length).toBeLessThan(150); const w = fresh(), r = new Site(blueprints.find((b) => b.id === 'ruin')!, w); r.prepare(); expect(r.total).toBeLessThan(r.bp.cells.length * 0.55); });
  it('notices wrong and removed blocks', () => { const w = fresh(), s = new Site(blueprints[0]!, w); s.prepare(); const c = s.open()[0]!; w.set(c.x, c.y, c.z, B.dirt); expect(s.changed(c.x, c.y, c.z)).toBe(false); w.set(c.x, c.y, c.z, c.v); expect(s.changed(c.x, c.y, c.z)).toBe(true); w.set(c.x, c.y, c.z, 0); s.changed(c.x, c.y, c.z); expect(s.left.size).toBe(s.total); });
  it('leaves every finished building whole when the next ones come', () => { const w = fresh(), all = blueprints.map((b) => { const s = new Site(b, w); s.stamp(); return s; }); for (const s of all) { s.check(); expect(s.left.size, s.bp.id).toBe(0); } });
});
describe('story', () => {
  it('has twelve chapters with people, talks and an old tile on dry land', () => { expect(levels.length).toBe(12); const w = fresh(); for (const l of levels) { for (const s of [...l.before!, ...l.after!]) expect(tellers[s.who], s.who).toBeDefined(); for (const [q] of l.lives) expect(looks[q]).toBeDefined(); const [x, z] = l.tile.at; expect(w.land(x, z), l.id).toBeGreaterThanOrEqual(SEA); expect((w.get(x, SEA, z) & ID) === B.water, l.id).toBe(false); expect(w.land(Math.floor(l.from[0]), Math.floor(l.from[1])), `${l.id} start`).toBeGreaterThanOrEqual(l.id === 'boat' ? 0 : SEA); } });
  // Somebody who needs a second for each block still gets the star for time, with the help of the island.
  it.each(levels.map((l, i) => [l.id, l, i] as const))('%s can be done in time', (_, l, i) => { const w = fresh(), s = new Site(blueprints[i]!, w); s.prepare(); const g = new Builder(w, s), j = new Job(l, s, Math.min(5, i)); g.onRight = (_x, _y, _z, m) => j.right(m); g.body.y = 40; let hand = 8; for (let n = 0; n < 60 * 60 * 20 && !s.done; n++) { if (j.step(1 / 60)) g.help(); if ((hand -= 1 / 60) <= 0) { hand = 1; const c = s.open().find((q) => s.wants(q.x, q.y, q.z)); if (c) g.place({ ...c, nx: 0, ny: 1, nz: 0, ghost: true, dist: 1 }, 1); } } expect(s.done).toBe(true); if (process.env['OUT']) console.log(`${l.id} ${s.total} blocks ${j.t.toFixed(0)} s of ${l.time}`); expect(j.t, `${s.total} blocks`).toBeLessThan(l.time); expect(j.bits() & 3).toBe(3); expect(j.best).toBeGreaterThan(20); });
  it('counts the race, the tile and the flowers', () => { const l = levels.find((q) => q.rival)!, w = fresh(), s = new Site(blueprints.find((b) => b.id === l.bp)!, w); s.stamp(); const j = new Job(l, s, 0); j.rival = 1; expect(j.bits()).toBe(1); const k = new Job(levels[0]!, s, 0, { tile: true, t: 9 }); expect(k.bits()).toBe(7); expect(new Job(levels[3]!, s, 0, { planted: 6 }).extra).toBe(true); });
});
void chunkId; void SX;
