import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filesOf } from './files.ts';
import { games } from './index.ts';

describe('files fetched ahead', () => {
  it.each(Object.keys(games))('%s: every file is there', (g) => { const l = filesOf(g); expect(l.length).toBeGreaterThan(1); for (const u of l) expect(existsSync(`public${u}`), u).toBe(true); });
});
