/**
 * How long a game takes from Start to its first picture, in the built site (`pnpm build`, `npx vite preview`).
 *   node e2e/start.ts <picture folder or -> <slug> [slug...]
 */
import { chromium } from '@playwright/test';
const [dir, ...list] = process.argv.slice(2) as [string, ...string[]];
type Win = { __game?: { stage: { frames: number; renderer: { info: { programs: unknown[] } } } }; __long: number[] };
for (const g of list) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), bad: string[] = [];
  p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) bad.push(m.text().slice(0, 200)); }); await p.route('**/api/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  await p.goto(`http://localhost:4173/arcade/${g}/play?view=flat&test`); await p.waitForTimeout(2500); // somebody reads the guide
  await p.evaluate(() => { const w = window as unknown as Win; w.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__long.push(e.duration | 0); }).observe({ type: 'longtask' }); });
  const t = Date.now(); await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.waitForFunction(() => ((window as unknown as Win).__game?.stage.frames ?? 0) >= 2 && document.querySelector('.g-panel .btn-main'), null, { timeout: 40000 }); const ms = Date.now() - t; await p.waitForTimeout(Number(process.env.STAY ?? 1500));
  const r = await p.evaluate(() => { const w = window as unknown as Win; return { n: w.__game!.stage.renderer.info.programs.length, long: w.__long.filter((x) => x > 100) }; }); if (dir !== '-') await p.screenshot({ path: `${dir}/${g}.png` });
  console.log(`${g}: first picture ${ms} ms, ${r.n} programs, page blocked ${r.long.join(' ')} ${bad.join(' / ')}`); await b.close();
}
