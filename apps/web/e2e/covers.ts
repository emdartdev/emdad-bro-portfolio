/** Dev helper: node e2e/covers.ts <game> [picture...]. Takes the arcade picture and the three guide pictures of a game from the running dev server, without menus or numbers, into the folder in OUT. `e2e/pick.py` then makes the WebP files of the site from the ones that you like. Change the poses below when a game changes its look. */
import { chromium, type Page } from '@playwright/test';
import { fallbackContent } from '@room/shared';
import { mkdirSync, writeFileSync } from 'node:fs';
import { poses, type Tools } from './poses.ts';

const [slug = '', ...only] = process.argv.slice(2), out = process.env['OUT'] ?? 'covers', all = poses[slug]; if (!all) throw new Error(`No poses for ${slug}`);
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), c = await b.newContext({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });
await c.addInitScript(() => { localStorage.setItem('room:gameview', 'full'); localStorage.setItem('room:gamelang', 'en'); }); mkdirSync(out, { recursive: true });
const p: Page = await c.newPage(); p.on('pageerror', (e) => console.log('[pageerror]', (e.stack ?? e.message).slice(0, 400))); await p.route('**/api/content', (r) => r.fulfill({ json: fallbackContent })); const cdp = await c.newCDPSession(p);
const wait = (ms: number) => p.waitForTimeout(ms), ev = <A, R>(f: (a: A) => R, a?: A) => p.evaluate(f as (a: unknown) => R, a as unknown);
const open = async () => {
  await p.goto(`${process.env['BASE'] ?? 'http://localhost:5173'}/arcade/${slug}/play?view=flat&test&quality=${process.env['Q'] ?? 'high'}`); await p.getByRole('button', { name: /^Start/ }).click(); await p.waitForFunction(() => '__game' in window, null, { timeout: 40_000 }); await p.addStyleTag({ content: '.g-hud, .g-tools, .g-panel, .g-touch, .g-map, .fm-now, .g-view, .g-now { visibility: hidden !important; } .g-hud *, .g-panel * { visibility: hidden !important; }' });
  // `__cam(f)`: f gives [x, y, z, look x, look y, look z, field of view] for every frame. `__hold()` stops the game but keeps drawing.
  await ev(() => { const w = window as unknown as { __game: { stage: { drawFn: (a: number, d: number) => void; stepFn: (d: number) => void; camera: { position: { set: (x: number, y: number, z: number) => void }; lookAt: (x: number, y: number, z: number) => void; fov: number; view: { enabled: boolean } | null; clearViewOffset: () => void; updateProjectionMatrix: () => void } } }; __cam: (f: (() => number[]) | null) => void; __hold: (v: boolean) => void }, s = w.__game.stage; let cam: (() => number[]) | null = null, was = s.stepFn; const d0 = s.drawFn; s.drawFn = (a, d) => { d0(a, d); if (!cam) return; const v = cam(); if (s.camera.view?.enabled) s.camera.clearViewOffset(); s.camera.position.set(v[0]!, v[1]!, v[2]!); s.camera.lookAt(v[3]!, v[4]!, v[5]!); s.camera.fov = v[6] ?? 45; s.camera.updateProjectionMatrix(); }; w.__cam = (f) => { cam = f; }; w.__hold = (v) => { if (v) { was = s.stepFn; s.stepFn = () => {}; } else s.stepFn = was; }; });
};
const skip = async () => { for (let i = 0; i < 40; i++) { if (!(await ev(() => !!document.querySelector('.g-talk')))) return; await ev(() => { const l = [...document.querySelectorAll<HTMLButtonElement>('.g-talk button')]; (l.find((x) => /Skip/.test(x.textContent ?? '')) ?? l.at(-1))?.click(); }); await wait(120); } };
const tools: Tools = { p, wait, ev, open, skip };
await open(); for (const [name, pose] of Object.entries(all)) {
  if (only.length && !only.includes(name)) continue; const cover = name.startsWith('cover'), w = 1280, h = cover ? 960 : 720; await p.setViewportSize({ width: w, height: h }); try { await pose(tools); } catch (e) { console.log(name, 'failed:', (e as Error).message.slice(0, 300)); } await wait(120);
  const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 }), file = `${out}/${slug}-${name}.jpg`; writeFileSync(file, Buffer.from(r.data, 'base64')); console.log(file);
} await b.close();
