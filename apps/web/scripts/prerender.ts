/** Writes the plain page of every public address into its own HTML file. */
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { site, type Content, type ProjectDetail } from '@room/shared';
import type * as Entry from '../src/entry-server.tsx';

try { loadEnvFile('.env'); } catch { /* the host provides the variables */ }
const app = (await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)) as typeof Entry;
const env = process.env, SB = env['VITE_SUPABASE_URL'] || env['SUPABASE_URL'], KEY = env['VITE_SUPABASE_PUBLISHABLE_KEY'] || env['SUPABASE_PUBLISHABLE_KEY'];
// Vercel names the site's own address, so SITE_URL is only needed for another host or to choose between two addresses.
const home = env['VERCEL_PROJECT_PRODUCTION_URL'], SITE = (env['SITE_URL'] || (home ? `https://${home}` : '')).replace(/\/$/, '');
const rest = async (q: string) => { const r = await fetch(`${SB}/rest/v1/${q}`, { headers: { apikey: KEY! }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${q}: ${r.status}`); return r.json(); };

let content: Content = app.fallbackContent, details = new Map<string, ProjectDetail>();
if (SB && KEY) {
  // Same public data the API serves. A failure stops the build rather than publishing old content.
  const o = 'select=*&order=sort_order', [s, ventures, categories, projects, games, tracks, frames, media] = await Promise.all([rest('site_settings?select=*'), rest(`ventures?${o}`), rest(`project_categories?${o}`), rest(`projects?${o}`), rest(`games?${o}`), rest(`tracks?${o}`), rest('room_frames?select=*'), rest(`project_media?${o}`)]);
  content = app.contentSchema.parse({ settings: s[0], ventures, categories, projects, games, tracks, frames });
  details = new Map(content.projects.map((p) => [`/projects/${content.categories.find((c) => c.id === p.category_id)!.slug}/${p.slug}`, app.projectDetailSchema.parse({ project: p, media: media.filter((m: { project_id: string }) => m.project_id === p.id) })]));
} else console.warn('No Supabase settings: using the built-in starting content.');

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
// The styles and the start-up script go inside each page, so the first paint needs one request. The security policy allows that one script by its hash.
const boot = await readFile('public/boot.js', 'utf8'), hash = `sha256-${createHash('sha256').update(boot).digest('base64')}`;
const rules = await readFile('vercel.json', 'utf8');
// The host may leave the headers out of its copy of this file; then there is nothing to compare, and the check on this computer has already run.
if (!rules.includes('Content-Security-Policy')) console.warn('No security headers in this copy of vercel.json: the fingerprint of boot.js was not compared.');
else if (!rules.includes(hash)) throw new Error(`boot.js changed. Put '${hash}' in the Content-Security-Policy in vercel.json.`);
let shell = (await readFile('dist/index.html', 'utf8')).replace('<script src="/boot.js"></script>', () => `<script>${boot}</script>`);
const link = shell.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"[^>]*>/); if (!link || shell.includes('boot.js"')) throw new Error('The page shell changed: styles or boot script not found.');
const css = await readFile(`dist${link[1]}`, 'utf8'); shell = shell.replace(link[0], () => `<style>${css}</style>`);
// The room's code is asked for together with the page, not after the first file has run: boot.js reads this list when the visitor gets the room.
const names = await readdir('dist/assets'), room = names.find((f) => /^RoomApp-.*\.js$/.test(f)); if (!room || !shell.includes('<img id="still"')) throw new Error('The page shell changed: room code or first picture not found.');
const need = [room, ...[...(await readFile(`dist/assets/${room}`, 'utf8')).matchAll(/from\s*["']\.\/([\w-]+\.js)["']/g)].map((m) => m[1]!).filter((f) => !shell.includes(f))];
shell = shell.replace('<img id="still"', () => `<img id="still" data-code="${[...new Set(need)].map((f) => `/assets/${f}`).join(' ')}"`);
const paths = app.publicPaths(content), st = content.settings;
const person = { '@context': 'https://schema.org', '@type': 'Person', name: st.owner_name, alternateName: site.owner.handle, jobTitle: st.owner_role, ...(SITE ? { url: SITE } : {}), sameAs: st.socials.map((x) => x.url), worksFor: content.ventures.map((v) => ({ '@type': 'Organization', name: v.name, ...(v.url ? { url: v.url } : {}) })) };
const page = (p: string, noindex = false) => {
  const m = app.pageMeta(p, content), img = m.image.startsWith('/') ? SITE + m.image : m.image;
  const head = [`<title>${esc(m.title)}</title>`, `<meta name="description" content="${esc(m.description)}">`, `<meta property="og:title" content="${esc(m.title)}">`, `<meta property="og:description" content="${esc(m.description)}">`, '<meta property="og:type" content="website">', `<meta property="og:image" content="${esc(img)}">`, '<meta name="twitter:card" content="summary_large_image">',
    ...(SITE ? [`<link rel="canonical" href="${SITE}${p}">`, `<meta property="og:url" content="${SITE}${p}">`] : []), ...(noindex ? ['<meta name="robots" content="noindex">'] : []), `<script type="application/ld+json">${json(person)}</script>`, `<script type="application/json" id="content">${json(content)}</script>`].join('\n    ');
  // Function replacements: page text may contain "$&", which a plain string would expand.
  return shell.replace('<!--head-->', () => head).replace('<!--app-->', () => app.render(p, content, details.get(p) ?? null));
};
const put = async (f: string, t: string) => { const to = join('dist', f); await mkdir(dirname(to), { recursive: true }); await writeFile(to, t); };
await Promise.all([...paths.map((p) => put(p === '/' ? 'index.html' : `${p.slice(1)}.html`, page(p))), put('404.html', page('/not/a/real/page', true)), put('app.html', shell.replace('<!--head-->', '<title>Admin</title><meta name="robots" content="noindex">').replace('<!--app-->', '')),
  put('robots.txt', `User-agent: *\nDisallow: /admin\n${SITE ? `Sitemap: ${SITE}/sitemap.xml\n` : ''}`), ...(SITE ? [put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('')}</urlset>`)] : [])]);
console.log(`Pre-rendered ${paths.length} pages`);
