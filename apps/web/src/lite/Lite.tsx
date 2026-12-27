import { linkKinds, site, type Content, type ProjectDetail } from '@room/shared';
import type { ReactNode } from 'react';
import { audioUrl, imageUrl } from '../lib/api.ts';
import { ownPortrait } from '../lib/portrait.ts';
import { ContactForm } from '../os/ContactForm.tsx';
import { parseRoute } from '../os/core/route.ts';

const Ext = ({ href, children, main }: { href: string; children: ReactNode; main?: boolean }) => <a className={`btn ${main ? 'btn-main' : ''}`} href={href} target="_blank" rel="noopener">{children}</a>;
const Img = ({ path, alt, w, h, cls }: { path: string | null; alt: string; w?: number; h?: number; cls?: string }) => path ? <img className={cls} src={imageUrl(path)!} srcSet={`${imageUrl(path, 480)} 480w, ${imageUrl(path)} 1080w`} sizes="(max-width: 760px) 100vw, 720px" alt={alt} width={w} height={h} loading="lazy" /> : null;

/** The whole site as plain, fast HTML. Also what search engines and pre-rendering use. `q` keeps the simple view on while browsing. */
export function Lite({ path, content: c, detail, q = '', detailError }: { path: string; content: Content; detail?: ProjectDetail | null; q?: string; detailError?: boolean }) {
  const s = c.settings, r = parseRoute(path), { program, a, b } = r?.os ?? { program: 'home' as const }, L = (p: string) => p + q, home = !r || r.level !== 'screen' || program === 'home';
  const cat = c.categories.find((x) => x.slug === a), project = cat && c.projects.find((p) => p.category_id === cat.id && p.slug === b), venture = program === 'ventures' && a ? c.ventures.find((v) => v.slug === a) : null, game = program === 'arcade' && a ? c.games.find((g) => g.slug === a) : null;
  const missing = !r || (program === 'projects' && ((a && !cat) || (b && !project))) || (program === 'ventures' && a && !venture) || (program === 'arcade' && a && !game) || (program === 'fm' && a && !c.tracks.some((t) => t.slug === a));
  const Ventures = () => <ul className="cards five">{c.ventures.map((v) => <li key={v.id}><a href={L(`/about/ventures/${v.slug}`)}><Img path={v.logo_path} alt="" cls="logo" /><strong>{v.name}</strong><span>{v.role}</span></a></li>)}</ul>;
  const Folders = () => <ul className="cards three">{c.categories.map((x) => { const n = c.projects.filter((p) => p.category_id === x.id).length; return <li key={x.id}><a href={L(`/projects/${x.slug}`)} style={{ borderTopColor: x.accent }}><strong>{x.name}</strong><span>{n} {n === 1 ? 'project' : 'projects'}</span></a></li>; })}</ul>;
  const Games = () => <ul className="cards three">{c.games.map((g) => <li key={g.slug}><a href={L(`/arcade/${g.slug}`)}><strong>{g.title}</strong><span>{g.tagline}</span></a></li>)}</ul>;
  const Bio = () => <>{s.bio.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</>;
  let body: ReactNode;
  if (missing) body = <><h1>Page not found</h1><p>There is nothing at this address.</p><p><a className="btn btn-main" href={L('/')}>Go to the first page</a></p></>;
  else if (home) body = <>
    <div className="hero"><div><h1>{s.owner_name}</h1><p>{s.owner_role}</p></div><a className="btn btn-main" href={L('/contact')}>Contact me</a></div>
    <h2>About</h2><Bio /><h2>Ventures</h2><Ventures /><h2>Projects</h2><Folders /><h2>Arcade</h2><Games /></>;
  else if (program === 'about') body = <><h1>About me</h1><div className="bio">{s.portrait_path ? <Img path={s.portrait_path} alt={s.portrait_alt} cls="portrait" /> : <img className="portrait" src={ownPortrait.src} alt={ownPortrait.alt} width={1080} height={1080} />}<div><h2>{s.owner_name}</h2><p className="teal">{s.owner_role}<br />{site.owner.handle}, {s.place}</p><Bio /></div></div><h2>Ventures</h2><Ventures /></>;
  else if (program === 'ventures') body = venture ? <><p><a href={L('/about/ventures')}>All ventures</a></p><Img path={venture.logo_path} alt={`${venture.name} logo`} cls="logo" /><h1>{venture.name}</h1><p className="teal">{venture.role}</p><p>{venture.body}</p>{venture.services.length > 0 && <><h2>Services</h2><ul>{venture.services.map((x) => <li key={x}>{x}</li>)}</ul></>}{venture.url && <Ext href={venture.url} main>Visit site</Ext>}</> : <><h1>Ventures</h1><Ventures /></>;
  else if (program === 'projects') {
    if (project) body = <><p><a href={L(`/projects/${a}`)}>{cat!.name}</a></p><h1>{project.title}</h1><p className="teal">{[project.year_label, project.role].filter(Boolean).join(', ')}</p><Img path={project.cover_path} alt={project.cover_alt} /><p className="pre">{project.body}</p>{project.tools.length > 0 && <p>Tools: {project.tools.join(', ')}</p>}
      <p className="row">{project.links.map((l, i) => <Ext key={l.url} href={l.url} main={!i}>{linkKinds[l.kind]}</Ext>)}{project.video_url && !project.links.some((l) => l.kind === 'watch') && <Ext href={project.video_url}>Watch</Ext>}</p>{detailError && <p className="err">The pictures did not load. Refresh to try again.</p>}
      {detail?.media.map((m) => <a key={m.id} href={imageUrl(m.path, 2160)!}><Img path={m.path} alt={m.alt} w={m.width} h={m.height} /></a>)}</>;
    else if (cat) { const list = c.projects.filter((p) => p.category_id === cat.id); body = <><p><a href={L('/projects')}>All folders</a></p><h1>{cat.name}</h1>{list.length ? <ul className="cards two">{list.map((p) => <li key={p.id}><a href={L(`/projects/${cat.slug}/${p.slug}`)}><Img path={p.cover_path} alt={p.cover_alt} /><strong>{p.title}</strong><span>{p.year_label}</span></a></li>)}</ul> : <p>Disk empty. New work is being copied.</p>}</>; }
    else body = <><h1>Projects</h1><Folders /></>;
  } else if (program === 'arcade') body = game ? <><p><a href={L('/arcade')}>All games</a></p><h1>{game.title}</h1><p>{game.tagline}</p><p>{game.how_to_play}</p><img src={game.preview_path ? imageUrl(game.preview_path)! : `/games/${game.slug}.webp`} alt={`${game.title} preview`} width={960} height={540} />{game.playable ? <p><a className="btn btn-main" href={`/arcade/${game.slug}/play`}>Play</a> Needs a browser with 3D graphics.</p> : <p>Coming soon.</p>}</> : <><h1>Arcade</h1><Games /></>;
  else if (program === 'fm') body = <><h1>{site.radio.name}</h1><p>{site.radio.credit}</p>{c.tracks.length ? <ul className="tracks">{c.tracks.map((t) => <li key={t.id} id={t.slug}><strong>{t.title}</strong> <span className="teal">{t.artist}, {t.language}</span><audio controls preload="none" src={audioUrl(t.audio_path)} /></li>)}</ul> : <p>No songs on air yet. The first ones are being recorded.</p>}</>;
  else if (program === 'contact') body = <><h1>Contact</h1><p>Tell me what you want to build.</p><ContactForm settings={s} look="plain" /></>;
  else body = <><h1>Help</h1><p>This is the simple view: the same content as the 3D room, as ordinary pages. Use the links at the top to move around.</p></>;
  return (
    <div className="lite">
      <header><a className="name" href={L('/')}>{s.owner_name}</a><nav aria-label="Main">{([['About', '/about'], ['Projects', '/projects'], ['Arcade', '/arcade'], [site.radio.name, '/fm'], ['Contact', '/contact']] as const).map(([l, p]) => <a key={p} href={L(p)}>{l}</a>)}<a href="/?view=room">Enter the room</a></nav></header>
      {home && !missing && <img className="still" src="/room/still.webp" alt="A 2002 Dhaka bedroom at dusk: a desk with a glowing beige computer, a lamp, a boombox and a neon bird in the window" width={1200} height={630} loading="lazy" />}
      <main>{body}</main>
      <footer>{s.place} · {s.owner_name}</footer>
    </div>
  );
}
