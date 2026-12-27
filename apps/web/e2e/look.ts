/** Dev helper: node e2e/look.ts <url path> <out prefix> <script.js> [w] [h] [touch]. The script can call shot('name'). */
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [path = '/', out = 'look', script = '', w = '1280', h = '800', touch = ''] = process.argv.slice(2), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await (await b.newContext({ viewport: { width: Number(w), height: Number(h) }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1 })).newPage();
const seen = new Set<string>(); p.on('console', (m) => { if (seen.has(m.text()) || seen.size > 12) return; seen.add(m.text()); if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 400)); }); p.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 400)));
await p.goto(`${process.env['BASE'] ?? 'http://localhost:5173'}${path}`); const shot = async (n: string) => { await p.screenshot({ path: `${out}-${n}.jpg`, quality: 80, type: 'jpeg' }); };
try { if (script) await new (Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (...a: unknown[]) => Promise<void>)('p', 'shot', 'log', readFileSync(script, 'utf8'))(p, shot, console.log); else { await p.waitForTimeout(4000); await shot('1'); } } catch (e) { console.log('FAILED', (e as Error).message.slice(0, 600)); await shot('fail'); process.exitCode = 1; } await b.close();
