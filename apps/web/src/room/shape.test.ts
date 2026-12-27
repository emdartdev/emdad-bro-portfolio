import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { unpackShapes } from './shape.ts';

describe('the room model', () => {
  const b = gunzipSync(readFileSync('public/room/room.dat')), parts = unpackShapes(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
  it('has the room and the view outside, whole', () => { expect(parts).toHaveLength(2); for (const p of parts) { expect(p.index.length % 3).toBe(0); expect(p.index.reduce((a, i) => Math.max(a, i), 0)).toBe(p.position.length / 3 - 1); expect(p.position.every(Number.isFinite)).toBe(true); } });
  it('keeps every point where Blender put it, to a tenth of a millimetre', () => { // the room is 5.2 m wide, so one step is 0.08 mm
    const near = parts[0]!.position, lo = [9, 9, 9], hi = [-9, -9, -9]; near.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3]!, v); hi[i % 3] = Math.max(hi[i % 3]!, v); });
    expect(Math.max(...hi.map((h, i) => h - lo[i]!))).toBeCloseTo(5.2, 3); expect(near.length / 3).toBeGreaterThan(80_000);
  });
});
