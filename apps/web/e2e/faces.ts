/** Makes the small pictures of people for story panels and choice cards: `node e2e/faces.ts [name ...]` with the dev server running. */
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const at = new URL('../public/games/', import.meta.url), out = new URL('people/face/', at); mkdirSync(out, { recursive: true });
const list = (f: string) => (existsSync(new URL(f, at)) ? readdirSync(new URL(f, at)).filter((n) => n.endsWith('.dat')).map((n) => ({ name: n.slice(0, -4), url: `/games/${f}${n.slice(0, -4)}` })) : []);
const all = [...list('people/'), ...list('emd-theft-auto/people/')], only = process.argv.slice(2), todo = only.length ? all.filter((p) => only.includes(p.name)) : all;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await b.newPage(); await page.goto(process.env['AT'] ?? 'http://localhost:5173/play'); await page.waitForLoadState('load');
const pictures = await page.evaluate(async (people) => {
  const at = (p: string) => import(/* @vite-ignore */ p), { loadLook, Folk } = await at('/src/games/shell/people.ts'), { pose } = await at('/src/games/shell/figure.ts'), T = await at('/src/games/shell/three.ts'), N = 320, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), made: [string, string][] = []; r.setPixelRatio(1); r.setSize(N * 2, N * 2); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high';
  for (const [i, p] of people.entries()) {
    const l = await loadLook(p.url), s = new T.Scene(), who = new Folk(l), key = new T.DirectionalLight('#ffe9cf', 3.4), rim = new T.DirectionalLight('#9fc4ff', 3.2), cam = new T.PerspectiveCamera(20, 1, 0.1, 20); key.position.set(-1.6, 3.4, 2.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.01; Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 2.6, bottom: -1 }); rim.position.set(2.4, 2.2, -2.6); s.add(key, rim, new T.HemisphereLight('#cfdcff', '#a8755c', 1.5), who.root);
    who.to(pose([{ sp: [2, 10, 0], hd: [2, -6], la: [6, 9, 0, 22], ra: [10, 10, 0, 28] }, { sp: [-2, -8, 0], hd: [0, 6], la: [22, 4, -60, 98], ra: [26, 4, -62, 92] }, { sp: [3, 6, 3], hd: [4, -10], la: [-16, 38, -70, 92], ra: [4, 8, 0, 16] }][i % 3]!)); who.root.rotation.y = 0.34; who.face('smile', 0.35);
    const neck = l.at[2][1], hi = l.tall + 0.03, lo = neck - (hi - neck) * 0.92, y = (hi + lo) / 2, d = (hi - lo) / 2 / Math.tan((10 * Math.PI) / 180); cam.position.set(0, y + 0.08, d); cam.lookAt(0, y, 0); r.render(s, cam); g.clearRect(0, 0, N, N); g.drawImage(r.domElement, 0, 0, N, N); made.push([p.name, c.toDataURL('image/webp', 0.86)]); who.dispose(); l.geo.dispose(); l.map.dispose();
  } r.dispose(); return made;
}, todo);
for (const [name, url] of pictures) writeFileSync(new URL(`${name}.webp`, out), Buffer.from(url.split(',')[1]!, 'base64')); await b.close(); console.log(`${pictures.length} faces`);
