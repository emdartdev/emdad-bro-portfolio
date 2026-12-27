export type ProgramId = 'home' | 'about' | 'ventures' | 'projects' | 'arcade' | 'fm' | 'contact' | 'help';
export type Level = 'room' | 'desk' | 'screen';
export type OsRoute = { program: ProgramId; a?: string; b?: string };
export type SiteRoute = { level: Level; os: OsRoute; play?: string };

/** The address is the source of truth for what is on screen. */
export function parseRoute(path: string): SiteRoute | null {
  const p = path.split('/').filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const [root, a, b, extra] = p;
  const os = (program: ProgramId, a?: string, b?: string): SiteRoute => ({ level: 'screen', os: { program, ...(a ? { a } : {}), ...(b ? { b } : {}) } });
  if (extra) return null;
  if (!root) return { level: 'room', os: { program: 'home' } };
  switch (root) {
    case 'desk': return a ? null : { level: 'desk', os: { program: 'home' } };
    case 'os': return a ? null : os('home');
    case 'help': return a ? null : os('help');
    case 'contact': return a ? null : os('contact');
    case 'about': return !a ? os('about') : a === 'ventures' ? os('ventures', b) : null;
    case 'projects': return os('projects', a, b);
    case 'fm': return b ? null : os('fm', a);
    case 'arcade':
      if (b) return b === 'play' && a ? { ...os('arcade', a), play: a } : null;
      return os('arcade', a);
    default: return null;
  }
}

/** Where Esc and Back lead: always one step out. */
export function parentPath(path: string): string {
  const r = parseRoute(path);
  if (!r || r.level === 'room') return '/';
  if (r.level === 'desk') return '/';
  const { program, a, b } = r.os;
  if (r.play) return `/arcade/${a}`;
  if (program === 'home') return '/desk';
  if (program === 'projects' && b) return `/projects/${a}`;
  if (program === 'projects' && a) return '/projects';
  if (program === 'ventures' && a) return '/about/ventures';
  if (program === 'ventures') return '/about';
  if (program === 'arcade' && a) return '/arcade';
  if (program === 'fm' && a) return '/fm';
  return '/os';
}

export const programPaths = ['/about', '/projects', '/arcade', '/fm', '/contact'] as const;
