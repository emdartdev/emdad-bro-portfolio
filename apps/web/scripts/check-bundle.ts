/** Fails the build if a secret key reached the browser files, or the first download is too heavy. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { first } from '../src/games/files.ts';

const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
const all = files('dist'), KB = 1024; let bad = false; const fail = (m: string) => { bad = true; console.error(`FAIL ${m}`); };
for (const f of all.filter((x) => /\.(js|html|css|json)$/.test(x))) {
  const t = readFileSync(f, 'utf8'); if (/sb_secret_[A-Za-z0-9]/.test(t)) fail(`secret key found in ${f}`);
  for (const m of t.matchAll(/eyJ[\w-]+\.(eyJ[\w-]+)\./g)) if (/service_role/.test(Buffer.from(m[1]!, 'base64url').toString())) fail(`service key found in ${f}`);
}
const gz = (f: string) => gzipSync(readFileSync(f)).length, js = (re: RegExp) => all.filter((f) => f.endsWith('.js') && re.test(f)).reduce((n, f) => n + gz(f), 0);
const size = (f: string) => (existsSync(f) ? statSync(f).size : 0);
const code = js(/[\\/](index|RoomApp|rig|three|rolldown|vendor|jsx|preload)[^\\/]*\.js$/), room = size('dist/room/room.dat') + size('dist/room/room_on_high.webp');
console.log(`first code ${(code / KB) | 0} KB gzip, room files ${(room / KB) | 0} KB`);
if (code > 520 * KB) fail('first code is over 520 KB'); if (room > 1400 * KB) fail('room files are over 1.4 MB'); if (code + room > 2500 * KB) fail('room needs more than 2.5 MB');
// What a game loads before its menu: the engine, its own code and cover, and its model files, against the budgets in docs/ARCHITECTURE.md. People come after that, a few for each chapter.
const withImports = (f: string, seen = new Set<string>()): Set<string> => { if (seen.has(f)) return seen; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) withImports(join('dist/assets', m[1]!), seen); return seen; };
const chunk = (n: string) => all.filter((f) => f.endsWith('.js') && basename(f).startsWith(`${n}-`)), sizes: string[] = [];
for (const [g, [l]] of Object.entries(first)) { const own = chunk(g), code = new Set([...own, ...chunk('GameShell')].flatMap((f) => [...withImports(f)])), n = [...code].reduce((a, f) => a + gz(f), 0) + size(`dist/games/${g}.webp`) + l.split(' ').reduce((a, m) => a + size(`dist/games/${m}.dat`), 0); sizes.push(`${g} ${(n / KB / KB).toFixed(1)}`); if (!own.length) fail(`${g} has no code of its own`); if (!size(`dist/games/${g}.webp`)) fail(`${g} has no cover`); if (n > 4 * KB * KB) fail(`${g} is over 4 MB`); }
console.log(`games, MB before the menu: ${sizes.join(', ')}`);
process.exit(bad ? 1 : 0);
