/** Measures how fast the built site opens on a slow line. `pnpm build`, `npx vite preview`, then `node e2e/speed.ts [path] [desktop|phone|both]`. */
import { chromium, devices } from '@playwright/test';

const [path = '/', which = 'both'] = process.argv.slice(2), base = process.env['BASE'] ?? 'http://localhost:4173', rounds = Number(process.env['ROUNDS'] ?? 3);
// A usual home line and a weak phone on 4G, the same values Lighthouse uses for its slow profile.
const kinds = { desktop: { ctx: { viewport: { width: 1366, height: 768 } }, down: 10e6, rtt: 40, cpu: 1 }, phone: { ctx: devices['Pixel 7'], down: 3.2e6, rtt: 150, cpu: 4 } } as const;
// The API is not part of this measurement: it answers with the content that is baked into the page.
const content = (await (await fetch(base)).text()).match(/id="content">(.*?)<\/script>/s)![1]!;
const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;

async function once(kind: keyof typeof kinds) {
  const k = kinds[kind], b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), c = await b.newContext(k.ctx), p = await c.newPage(), s = await c.newCDPSession(p);
  await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: k.rtt, downloadThroughput: k.down / 8, uploadThroughput: k.down / 16 }); await s.send('Emulation.setCPUThrottlingRate', { rate: k.cpu });
  const got = new Map<string, { url: string; at: number; end: number; size: number }>(); let t0 = 0;
  s.on('Network.requestWillBeSent', (e) => { t0 ||= e.timestamp; got.set(e.requestId, { url: e.request.url, at: e.timestamp - t0, end: 0, size: 0 }); }); s.on('Network.loadingFinished', (e) => { const g = got.get(e.requestId); if (g) { g.end = e.timestamp - t0; g.size = e.encodedDataLength; } });
  await p.route('**/api/content', (r) => r.fulfill({ contentType: 'application/json', body: content })); await p.route('**/api/projects/**', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.addInitScript(() => { const w = window as unknown as { __s: { lcp: number; long: number; ready: number } }; w.__s = { lcp: 0, long: 0, ready: 0 }; new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__s.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) w.__s.long += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true }); const look = () => { if (document.querySelector('.scene[data-ready="true"]')) w.__s.ready = performance.now(); else requestAnimationFrame(look); }; requestAnimationFrame(look); });
  await p.goto(base + path, { waitUntil: 'commit' }); await p.waitForFunction(() => (window as unknown as { __s: { ready: number } }).__s.ready > 0, null, { timeout: 40_000 });
  const m = await p.evaluate(() => ({ ...(window as unknown as { __s: { lcp: number; long: number; ready: number } }).__s, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0 }));
  const before = [...got.values()].filter((g) => g.end && g.end * 1000 <= m.ready + 50); await b.close();
  return { fcp: m.fcp, lcp: m.lcp, ready: m.ready, blocked: m.long, kb: before.reduce((n, g) => n + g.size, 0) / 1024, list: before };
}
for (const kind of which === 'both' ? (['desktop', 'phone'] as const) : [which as 'desktop']) {
  const r: Awaited<ReturnType<typeof once>>[] = []; for (let i = 0; i < rounds; i++) r.push(await once(kind));
  const s = (f: (x: (typeof r)[0]) => number) => mid(r.map(f)) / 1000;
  console.log(`${kind} ${path}: first picture ${s((x) => x.fcp).toFixed(2)} s, main picture ${s((x) => x.lcp).toFixed(2)} s, room ready ${s((x) => x.ready).toFixed(2)} s, page blocked ${s((x) => x.blocked).toFixed(2)} s, ${mid(r.map((x) => x.kb)) | 0} KB`);
  if (process.env['LIST']) for (const g of r[0]!.list) console.log(`  ${g.at.toFixed(2)} - ${g.end.toFixed(2)}  ${String((g.size / 1024) | 0).padStart(5)} KB  ${g.url.replace(base, '').slice(0, 70)}`);
}
