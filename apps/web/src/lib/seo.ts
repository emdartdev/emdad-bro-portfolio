import { site, type Content } from '@room/shared';
import { parseRoute } from '../os/core/route.ts';
import { imageUrl } from './api.ts';

export function pageMeta(path: string, c: Content) {
  const r = parseRoute(path), s = c.settings, base = { title: s.seo_title, description: s.seo_description, image: s.share_image_path ? imageUrl(s.share_image_path)! : '/share.jpg' };
  if (!r || r.level !== 'screen' || r.os.program === 'home') return base;
  const { program: p, a, b } = r.os, T = (t: string, d: string, image = base.image) => ({ title: `${t} | ${s.owner_name}`, description: d.slice(0, 200) || base.description, image });
  const cat = c.categories.find((x) => x.slug === a), pr = c.projects.find((x) => x.slug === b && x.category_id === cat?.id), v = c.ventures.find((x) => x.slug === a), g = c.games.find((x) => x.slug === a), t = c.tracks.find((x) => x.slug === a);
  switch (p) {
    case 'about': return T('About', s.bio.split('\n').filter(Boolean)[1] ?? s.bio);
    case 'ventures': return v ? T(v.name, v.body) : T('Ventures', c.ventures.map((x) => x.name).join(', '));
    case 'projects': return pr ? T(pr.title, pr.body, imageUrl(pr.cover_path) ?? base.image) : cat ? T(cat.name, `${cat.name} projects by ${s.owner_name}.`) : T('Projects', `Work by ${s.owner_name}: ${c.categories.map((x) => x.name).join(', ')}.`);
    case 'arcade': return g ? T(g.title, `${g.tagline} ${g.how_to_play}`) : T('Arcade', 'Original games to play in the browser.');
    case 'fm': return t ? T(t.title, `${t.title} by ${t.artist} on ${site.radio.name}.`, imageUrl(t.cover_path) ?? base.image) : T(site.radio.name, site.radio.credit);
    case 'contact': return T('Contact', 'Tell me what you want to build.');
    default: return T('Help', base.description);
  }
}
export function publicPaths(c: Content): string[] {
  return ['/', '/desk', '/os', '/about', '/about/ventures', '/projects', '/arcade', '/fm', '/contact', '/help', ...c.ventures.map((v) => `/about/ventures/${v.slug}`),
    ...c.categories.flatMap((k) => [`/projects/${k.slug}`, ...c.projects.filter((p) => p.category_id === k.id).map((p) => `/projects/${k.slug}/${p.slug}`)]), ...c.games.map((g) => `/arcade/${g.slug}`), ...c.tracks.map((t) => `/fm/${t.slug}`)];
}
