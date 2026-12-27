import { linkKinds, site } from '@room/shared';
import { ownPortrait } from '../../lib/portrait.ts';
import type { ProgramId } from '../core/route.ts';
import type { Ctx, OsNode, Program } from '../core/types.ts';
import { area, C, message, scroll, text } from '../core/ui.ts';
import type { IconName } from '../render/icons.ts';

type Btn = Extract<OsNode, { kind: 'button' }>;
const btn = (id: string, label: string, x: number, y: number, w: number, h: number, action: Btn['action'], look: Btn['look'] = 'plain', o: Partial<Btn> = {}): Btn =>
  ({ id, kind: 'button', look, label, x, y, w, h, action, ...o });
const go = (path: string) => ({ type: 'go', path }) as const;
const rect = (id: string, x: number, y: number, w: number, h: number, fill?: string, stroke?: string): OsNode =>
  ({ id, kind: 'rect', x, y, w, h, ...(fill ? { fill } : {}), ...(stroke ? { stroke } : {}) });
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const gameAccents: Record<string, string> = { 'emd-theft-auto': '#ff5c9d', 'highway-hungama': '#ffb52e', 'potka-panic': '#ff8a3a', 'goli-runner': '#ffc531', blockwright: '#9fe07a', 'cube-friends': '#ff7fb0', 'checkpoint-city': '#ff9a6b', 'monsoon-nitro': '#37b6ff', 'rooftop-kings': '#ff5d73', 'rickshaw-raptors': '#ffd45e', 'steel-delta': '#9fb0c8', 'last-island': '#ff9a6b', 'bamboo-fort': '#c9a14a', 'golden-paddy': '#8ee66b' };

const home: Program = {
  title: () => site.os.name, icon: 'pc',
  layout(c) {
    const a = area(c), k = c.size.compact;
    const items: [string, IconName, string][] = [['About me', 'about', '/about'], ['Projects', 'projects', '/projects'], ['Arcade', 'arcade', '/arcade'], [site.radio.name, 'fm', '/fm'], ['Contact', 'contact', '/contact']];
    const px = k ? 6 : 34, pw = a.w - px * 2, py = a.y + (k ? 4 : 14), ph = a.h - (k ? 8 : 42), head = k ? 0 : 26;
    const cw = pw / 3, ch = (ph - head) / 2;
    return [
      rect('home-p', px, py, pw, ph, 'rgb(20 28 57 / 0.9)', C.border),
      ...(k ? [] : [rect('home-h', px, py, pw, head, C.select), text(c, 'home-t', 'PROGRAM MANAGER', px, py + 5, pw, { font: 'head', align: 'center', level: 2 })]),
      ...items.map(([label, icon, path], i) => {
        const row = i < 3 ? 0 : 1, col = row ? i - 3 + 0.5 : i;
        return btn(`home-${i}`, label, px + col * cw + 5, py + head + row * ch + 5, cw - 10, ch - 10, go(path), 'icon', { icon });
      }),
      ...(k ? [] : [rect('home-kb', a.w / 2 - 88, a.y + a.h - 23, 176, 19, 'rgb(12 18 34 / 0.78)'), text(c, 'home-k', 'ARROWS + ENTER / CLICK', 0, a.y + a.h - 22, a.w, { align: 'center', color: C.teal })]),
    ];
  },
};

function tabs(c: Ctx, on: 0 | 1): OsNode[] {
  const y = c.size.top + (c.size.compact ? 0 : 6), h = c.size.compact ? 42 : 28, n = c.data.content.ventures.length, w = c.size.compact ? c.size.w / 2 : 110;
  const x = c.size.compact ? 0 : on ? 10 : 184;
  return [btn('tab-bio', 'Bio', x, y, w, h, go('/about'), 'tab', { on: on === 0 }), btn('tab-ven', `Ventures (${n})`, x + w, y, w, h, go('/about/ventures'), 'tab', { on: on === 1 })];
}

const about: Program = {
  title: () => 'About me', icon: 'about',
  layout(c) {
    const a = area(c), s = c.data.content.settings, k = c.size.compact;
    const portrait = (x: number, y: number, w: number, h: number): OsNode => ({ id: 'portrait', kind: 'image', x, y, w, h, src: c.data.imageUrl(s.portrait_path, 480) ?? ownPortrait.src, alt: s.portrait_path ? s.portrait_alt || `Portrait of ${s.owner_name}` : ownPortrait.alt, fit: 'cover', dither: true, empty: 'Portrait soon' });
    const roles = s.owner_role.split(' & ');
    if (k) return [
      rect('bg', 0, a.y, a.w, a.h, C.panel), ...tabs(c, 0),
      scroll(c, 'bio', 'Biography', 0, a.y + 44, a.w, a.h - 44, (w) => {
        const t = text(c, 'bio-n', s.owner_name, 84, 4, w - 88, { font: 'head', level: 2, color: C.gold }), r = text(c, 'bio-r', s.owner_role, 84, t.h + 6, w - 88, { color: C.teal });
        const at = text(c, 'bio-h', site.owner.handle, 84, r.y + r.h + 2, w - 88, { color: C.gold }); return [portrait(8, 4, 68, 88), t, r, at, text(c, 'bio-b', s.bio, 8, Math.max(100, at.y + at.h + 8), w - 8)];
      }),
    ];
    const x = 184, top = a.y + 40;
    return [
      rect('bg', 0, a.y, a.w, a.h, C.panel), portrait(8, a.y + 6, 168, a.h - 12), ...tabs(c, 0),
      text(c, 'bio-n', s.owner_name, x, top + 2, 300, { font: 'head', size: 24, level: 2, color: C.gold }),
      ...roles.map((r, i) => text(c, `bio-r${i}`, r, x, top + 32 + i * 17, 220, { color: C.teal })),
      text(c, 'bio-p', s.place, c.size.w - 134, top + 32, 116, { align: 'right', color: C.dim }),
      text(c, 'bio-h', site.owner.handle, c.size.w - 134, top + 49, 116, { align: 'right', color: C.gold }),
      rect('bio-l', x, top + 70, c.size.w - x - 10, 1, C.border),
      scroll(c, 'bio', 'Biography', x, top + 76, c.size.w - x - 8, a.y + a.h - top - 82, (w) => [text(c, 'bio-b', s.bio, 0, 0, w - 4)]),
    ];
  },
};

function twoPane(c: Ctx, id: string, rows: { label: string; path: string; sub?: string; icon?: IconName; accent?: string }[], sel: number, detail: (x: number, y: number, w: number, h: number) => OsNode[], o: { y?: number; listW?: number; back?: Btn; rowH?: number; replace?: boolean } = {}): OsNode[] {
  const a = area(c), y = o.y ?? a.y, h = a.y + a.h - y, rowH = o.rowH ?? c.size.row, lw = c.size.compact ? a.w : (o.listW ?? 172);
  const showDetail = sel >= 0;
  const bh = o.back ? c.size.row : 0;
  const list = (w: number): OsNode[] => [
    ...(o.back ? [{ ...o.back, x: 0, y, w, h: bh }] : []),
    scroll(c, `${id}-list`, 'List', 0, y + bh, w, h - bh, () => rows.map((r, i) => btn(`${id}-${i}`, r.label, 0, i * rowH, rows.length * rowH > h - bh ? w - 18 : w, rowH, go(r.path), 'row', { on: i === sel, ...(r.sub ? { sub: r.sub } : {}), ...(r.icon ? { icon: r.icon } : {}), ...(r.accent ? { accent: r.accent } : {}) })), 0),
  ];
  if (c.size.compact) return [rect('bg', 0, a.y, a.w, a.h, C.panel), ...(showDetail ? detail(0, a.y, a.w, a.h) : list(a.w))];
  return [rect('bg', 0, a.y, a.w, a.h, C.panel), ...list(lw), rect(`${id}-v`, lw, y, 1, h, C.border), ...(showDetail ? detail(lw + 1, y, a.w - lw - 1, h) : [])];
}

const ventures: Program = {
  title: () => 'About me', icon: 'about',
  layout(c) {
    const vs = c.data.content.ventures, k = c.size.compact, slug = c.state.route.a;
    const found = vs.findIndex((v) => v.slug === slug);
    if (slug && found < 0) return [rect('bg', 0, c.size.top, c.size.w, c.size.h, C.panel), ...message(c, 'nf', 'Not found', 'There is no venture at this address.')];
    const sel = found >= 0 ? found : k ? -1 : 0, y = c.size.top + (k ? 44 : 38);
    return [
      ...twoPane(c, 'ven', vs.map((v) => ({ label: v.name, path: `/about/ventures/${v.slug}` })), sel, (x, dy, w, h) => {
        const v = vs[sel]!; const logo = c.data.imageUrl(v.logo_path, 480), tx = x + (logo ? 66 : 12), visit = v.url ? (k ? 46 : 42) : 0;
        const n = text(c, 'v-n', v.name, tx, dy + 8, w - (tx - x) - 8, { font: 'head', size: k ? 16 : 24, level: 2, color: C.gold });
        const r = text(c, 'v-r', v.role, tx, n.y + n.h + 1, w - (tx - x) - 8, { color: C.teal }), top = Math.max(r.y + r.h + 6, dy + (logo ? 62 : 0));
        return [
          ...(k ? [] : [rect('v-h', x, dy, w, top - dy, C.panel2)]),
          ...(logo ? [{ id: 'v-logo', kind: 'image', x: x + 10, y: dy + 8, w: 48, h: 48, src: logo, alt: `${v.name} logo`, fit: 'contain' } as OsNode] : []), n, r,
          scroll(c, `v-${v.slug}`, `About ${v.name}`, x, top + 4, w, dy + h - top - 6 - visit, (iw) => {
            const b = text(c, 'v-b', v.body || v.summary, 12, 2, iw - 12), s = text(c, 'v-s', 'Services', 12, b.y + b.h + 8, iw, { font: 'head', color: C.gold, level: 3 });
            return [b, ...(v.services.length ? [s, text(c, 'v-sl', v.services.join(', '), 12, s.y + s.h + 2, iw - 12)] : [])];
          }),
          ...(v.url ? [btn('v-go', 'Visit site', x + w - 122, dy + h - visit + 2, 112, visit - 8, { type: 'link', url: v.url }, 'main')] : []),
        ];
      }, { y: k && sel >= 0 ? c.size.top : y }), ...(k && sel >= 0 ? [] : tabs(c, 1)),
    ];
  },
};

const projects: Program = {
  title: (c) => c.data.content.categories.find((x) => x.slug === c.state.route.a)?.name ?? 'Projects', icon: 'projects',
  accent: (c) => c.data.content.categories.find((x) => x.slug === c.state.route.a)?.accent,
  layout(c) {
    const a = area(c), k = c.size.compact, { categories, projects: all } = c.data.content, { a: cat, b: slug } = c.state.route;
    if (!cat) {
      const cols = k ? 2 : 3, rowsN = k ? 3 : 2, g = k ? 4 : 10, m = k ? 5 : 12, w = (a.w - m * 2 - g * (cols - 1)) / cols, h = k ? 50 : (a.h - m * 2 - g) / 2;
      void rowsN;
      return [...categories.map((f, i) => {
        const n = all.filter((p) => p.category_id === f.id).length, sub = `${n} ${n === 1 ? 'disk' : 'disks'}`;
        return btn(`cat-${i}`, f.name, m + (i % cols) * (w + g), a.y + m + Math.floor(i / cols) * (h + g), w, h, go(`/projects/${f.slug}`), k ? 'row' : 'tile', { icon: 'folder', accent: f.accent, sub });
      })];
    }
    const folder = categories.find((f) => f.slug === cat), bg = rect('bg', 0, a.y, a.w, a.h, C.panel);
    const back = btn('back', '< All folders', 0, 0, 0, 0, go('/projects'), 'row');
    if (!folder) return [bg, ...message(c, 'nf', 'Not found', 'There is no folder at this address.')];
    const list = all.filter((p) => p.category_id === folder.id);
    if (!list.length) return [bg, { ...back, x: 0, y: a.y, w: k ? a.w : 172, h: c.size.row }, ...message(c, 'empty', 'Empty folder', 'Disk empty. New work is being copied.')];
    const found = list.findIndex((p) => p.slug === slug);
    if (slug && found < 0) return [bg, ...message(c, 'nf', 'Not found', 'There is no project at this address.')];
    const sel = found >= 0 ? found : k ? -1 : 0;
    return twoPane(c, 'prj', list.map((p) => ({ label: p.title, path: `/projects/${cat}/${p.slug}`, icon: 'disk' as const, accent: folder.accent })), sel, (x, y, w, h) => {
      const p = list[sel]!, d = c.data.detail?.project.id === p.id ? c.data.detail : null, media = d?.media ?? [];
      const n = text(c, 'p-n', p.title, x + 10, y + 5, w - 20, { font: 'head', size: k ? 16 : 24, level: 2, color: C.gold, max: 1 });
      const r = text(c, 'p-r', [p.year_label, p.role].filter(Boolean).join(', '), x + 10, n.y + n.h + 1, w - 20, { color: C.teal, max: 1 }), top = r.y + r.h + 5;
      const links = [...p.links.map((l) => ({ label: linkKinds[l.kind], action: { type: 'link', url: l.url } as const })), ...(p.video_url && !p.links.some((l) => l.kind === 'watch') ? [{ label: linkKinds.watch, action: { type: 'video', url: p.video_url } as const }] : [])].slice(0, 3);
      const fh = links.length ? (k ? 48 : 42) : 0, bw = links.length ? Math.min(130, (w - 12 - links.length * 8) / links.length) : 0;
      return [
        rect('p-h', x, y, w, top - y, C.panel2), rect('p-a', x, top - 2, w, 2, folder.accent), n, r,
        scroll(c, `p-${p.id}`, `About ${p.title}`, x, top + 2, w, y + h - top - 4 - fh, (iw) => {
          const tw = (iw - 26) / 3, th = Math.round(tw * 0.7), out: OsNode[] = []; let cy = 6;
          const shots = media.slice(0, 3);
          if (shots.length) {
            shots.forEach((m, i) => out.push(btn(`img-${i}`, i === 2 && media.length > 3 ? `+${media.length - 2} more` : '', 10 + i * (tw + 6), cy, tw, th, { type: 'image', index: i }, 'ghost', { image: c.data.imageUrl(m.path, 480), aria: `Open image ${i + 1} of ${media.length}: ${m.alt}` })));
            cy += th + 8;
          } else if (p.cover_path) { out.push({ id: 'p-c', kind: 'image', x: 10, y: cy, w: iw - 14, h: Math.round(iw * 0.45), src: c.data.imageUrl(p.cover_path, 1080), alt: p.cover_alt, fit: 'cover' }); cy += Math.round(iw * 0.45) + 8; }
          if (c.data.detailError) { const e = text(c, 'p-e', "Can't read the pictures on this disk.", 10, cy, iw - 14, { color: C.error }); out.push(e); cy += e.h + 6; }
          const b = text(c, 'p-b', p.body, 10, cy, iw - 14); out.push(b);
          if (p.tools.length) out.push(text(c, 'p-t', `Tools: ${p.tools.join(', ')}`, 10, b.y + b.h + 8, iw - 14, { color: C.teal }));
          return out;
        }),
        ...links.map((l, i) => btn(`lnk-${i}`, l.label, x + 10 + i * (bw + 8), y + h - fh + 2, bw, fh - 8, l.action, i ? 'plain' : 'main')),
      ];
    }, { back });
  },
};

const arcade: Program = {
  title: () => 'Arcade', icon: 'arcade',
  layout(c) {
    const games = c.data.content.games, k = c.size.compact, slug = c.state.route.a, found = games.findIndex((g) => g.slug === slug), a = area(c);
    if (slug && found < 0) return [rect('bg', 0, a.y, a.w, a.h, C.panel), ...message(c, 'nf', 'Not found', 'There is no cartridge at this address.')];
    const sel = found >= 0 ? found : k ? -1 : 0;
    return twoPane(c, 'gam', games.map((g) => ({ label: g.title, path: `/arcade/${g.slug}`, icon: 'cartridge' as const, accent: gameAccents[g.slug] ?? C.gold })), sel, (x, y, w, h) => {
      const g = games[sel]!, ph = k ? Math.max(70, h - 76) : h - 104, keys = c.size.compact ? 'Touch controls' : 'Keyboard, mouse, touch', bw = k ? 100 : 86;
      const by = k ? y + ph + 12 : y + h - 52; // on the computer the title has a row to itself
      const play = g.playable ? btn('play', 'PLAY', x + w - bw - 10, by, bw, k ? 46 : 42, go(`/arcade/${g.slug}/play`), 'main') : btn('play', 'Coming soon', x + w - bw - 10, by, bw, 42, go(`/arcade/${g.slug}`), 'plain', { disabled: true });
      const t = text(c, 'g-t', g.title, x + 10, y + ph + 8, w - (k ? bw + 28 : 20), { font: 'head', size: k ? 16 : 24, level: 2, color: C.gold }), s = text(c, 'g-s', g.tagline, x + 10, t.y + t.h + 2, w - bw - 28, { max: 2 });
      return [
        { id: 'g-p', kind: 'image', x, y, w, h: ph, src: g.preview_path ? c.data.imageUrl(g.preview_path, 1080) : `/games/${g.slug}.webp`, alt: `${g.title} preview`, fit: 'cover', top: true },
        t, s, ...(k ? [] : [text(c, 'g-k', keys, x + 10, y + h - 24, w - 20, { color: C.teal })]), play,
      ];
    }, { rowH: k ? 48 : Math.max(21, Math.min(76, Math.floor(a.h / games.length))) }); // on the computer every game is in sight at once
  },
};

const fm: Program = {
  title: () => site.radio.name, icon: 'fm',
  layout(c) {
    const a = area(c), k = c.size.compact, p = c.data.player, bg = rect('bg', 0, a.y, a.w, a.h, C.panel);
    if (!p.list.length && p.station === 'All') return [bg, ...message(c, 'none', 'Station closed', 'No songs on air yet. The first ones are being recorded.')];
    const n = p.stations.length, m = k ? 4 : 12, sw = Math.min(92, (a.w - m * 2 - (n - 1) * 6) / n), sy = a.y + (k ? 2 : 6), sh = k ? 34 : 28, t = p.track;
    const picking = k && !c.state.route.a, lw = k ? a.w : 206, ly = sy + sh + (k ? 4 : 22), rowH = k ? 42 : 38, by = a.y + a.h - 42;
    // Phones show the songs first and the player after a choice; wide screens show both.
    const list = (h: number) => scroll(c, 'fm-list', 'Songs', 0, ly, lw, h, () => p.list.map((s, i) => btn(`song-${i}`, s.title, 0, i * rowH, p.list.length * rowH > h ? lw - 18 : lw, rowH, { type: 'song', slug: s.slug }, 'row', { sub: `${s.language}, ${mmss(s.duration_s)}`, on: s.id === t?.id })), 0);
    const top = k ? ly : ly + 4, cs = k ? 0 : 96, x0 = k ? 0 : lw + 14, tx = k ? 8 : x0 + cs + 14, tw = a.w - tx - m, bw = (a.w - m * 2 - 24) / 4;
    const long = !!t && !k && text(c, 'x', t.title, 0, 0, tw, { font: 'head', size: 24 }).lines.length > 2;
    const title = t ? text(c, 'fm-t', t.title, tx, top + 18, tw, { font: 'head', size: k || long ? 16 : 24, level: 2, color: C.gold, max: k ? 1 : long ? 3 : 2 }) : null;
    const py = k ? by - 18 : top + cs + 44;
    return [
      bg, ...p.stations.map((s, i) => btn(`st-${i}`, s, m + i * (sw + 6), sy, sw, sh, { type: 'station', name: s }, 'tab', { on: s === p.station })),
      ...(k ? [] : [{ id: 'tuner', kind: 'tuner', x: m, y: sy + sh + 5, w: a.w - m * 2, h: 12, stops: n, at: Math.max(0, p.stations.indexOf(p.station)) } as OsNode]),
      ...(picking ? [list(a.y + a.h - ly)] : [
        ...(k ? [] : [list(by - 8 - ly), rect('fm-v', lw, ly, 1, by - 8 - ly, C.border)]),
        ...(t && title ? [
          ...(cs ? [{ id: 'cover', kind: 'image', x: x0, y: top, w: cs, h: cs, src: c.data.imageUrl(t.cover_path, 480), alt: `${t.title} cover`, fit: 'cover', empty: '♪' } as OsNode] : []),
          p.error ? text(c, 'fm-e', 'NO SIGNAL', tx, top, tw, { color: C.error }) : text(c, 'fm-n', p.playing ? 'NOW PLAYING' : 'READY', tx, top, tw, { color: C.teal }), title,
          text(c, 'fm-a', k ? `${t.artist}, ${t.language}` : t.artist, tx, title.y + title.h + 3, tw, { max: 1 }),
          ...(k ? [] : [text(c, 'fm-c', site.radio.credit, x0, top + cs + 12, a.w - x0 - m, { color: C.dim, max: 1 })]),
          text(c, 'fm-0', mmss(p.time), k ? m : x0, py, 40), { id: 'fm-p', kind: 'progress', x: (k ? m : x0) + 40, y: py + 5, w: a.w - m - 40 - (k ? m : x0) - 40, h: 8, value: p.duration ? p.time / p.duration : 0, label: `${mmss(p.time)} of ${mmss(p.duration)}` } as OsNode,
          text(c, 'fm-1', mmss(p.duration), a.w - m - 36, py, 36, { align: 'right' }),
        ] : []),
        btn('prev', k ? 'Prev' : 'Previous', m, by, bw, 34, { type: 'do', name: 'prev' }), btn('toggle', p.playing ? 'Pause' : 'Play', m + bw + 8, by, bw, 34, { type: 'do', name: 'toggle' }, 'main'),
        btn('next', p.error ? 'Next song' : 'Next', m + (bw + 8) * 2, by, bw, 34, { type: 'do', name: 'next' }), btn('power', 'Power off', m + (bw + 8) * 3, by, bw, 34, { type: 'do', name: 'power' }),
      ]),
    ];
  },
};

const contact: Program = {
  title: () => 'Contact', icon: 'contact',
  layout(c) {
    const a = area(c), dial = c.data.contact === 'dial';
    return [
      rect('bg', 0, a.y, a.w, a.h, C.term),
      text(c, 'c-1', dial ? 'ATDT EMDAD' : 'CONNECT 2400', 14, a.y + 8, 200, { color: C.ok, level: 2 }),
      ...(dial ? [text(c, 'c-2', 'DIALLING...', 14, a.y + 28, 200, { color: C.ok }), btn('skip', 'Skip', a.w - 104, a.y + a.h - 50, 90, c.size.compact ? 42 : 36, { type: 'do', name: 'skip' })] : [text(c, 'c-3', 'Tell me what you want to build.', 124, a.y + 8, a.w - 130, { color: C.cream, max: 1 })]),
    ];
  },
};

const help: Program = {
  title: () => 'Help', icon: 'help',
  layout(c) {
    const a = area(c), k = c.size.compact, bh = k ? 42 : 34;
    const keys = [['1 to 5', 'Open a program'], ['Arrows', 'Select or scroll'], ['Enter', 'Open selection'], ['Esc', 'Go back'], ['M / L', 'Sound / lamp'], ['?', 'This help'], ['Drag or swipe', 'Look around'], ['Wheel or pinch', 'Scroll text, zoom in the room']];
    const cx = k ? 128 : 190;
    return [
      rect('bg', 0, a.y, a.w, a.h, C.panel),
      scroll(c, 'keys', 'Keys', 0, a.y + 6, a.w, a.h - bh - 20, (w) => keys.flatMap(([key, what], i) => [text(c, `h-k${i}`, key!, 16, i * 24, cx - 20, { color: C.gold }), text(c, `h-w${i}`, what!, cx, i * 24, w - cx, { max: 1 })])),
      btn('lite', 'Open simple view', 14, a.y + a.h - bh - 8, 170, bh, { type: 'do', name: 'lite' }),
    ];
  },
};

export const programs: Record<ProgramId, Program> = { home, about, ventures, projects, arcade, fm, contact, help };

/** The bars around every program. */
export function frame(c: Ctx): OsNode[] {
  const { w, h, top, bottom, compact } = c.size, p = programs[c.state.route.program], b = compact ? 40 : 34, y = h - bottom;
  const isHome = c.state.route.program === 'home';
  const bar = (id: string, label: string, i: number, path: string, icon?: IconName) => btn(id, label, (compact ? 8 : 14) + i * ((w - (compact ? 14 : 24)) / 3), y + 4, (w - (compact ? 14 : 24)) / 3 - (compact ? 4 : 8), bottom - 10, go(path), 'plain', icon ? { icon } : {});
  const content = c.data.status === 'error' && !c.data.content.ventures.length ? message(c, 'err', "Can't read the disk.", 'The content did not load.', true) : p.layout(c);
  return [
    { id: 'wall', kind: 'skyline', x: 0, y: top, w, h: h - top - bottom },
    ...content,
    rect('bar-t', 0, 0, w, top, C.bar), ...(p.accent?.(c) ? [rect('bar-a', 0, top - 4, w, 4, p.accent(c))] : []),
    { id: 'bar-i', kind: 'icon', icon: p.icon, x: 13, y: (top - 24) / 2 - 1, w: 24, h: 24 },
    text(c, 'bar-n', p.title(c), 44, (top - 18) / 2, w - 44 - b * (compact ? 2 : 3) - 12, { font: 'head', color: C.ink, level: 1, max: 1 }),
    btn('sound', '', w - b * (compact ? 2 : 3) - 12, 1, b, top - 3, { type: 'do', name: 'sound' }, 'bar', { icon: c.data.muted ? 'soundOff' : 'soundOn', aria: c.data.muted ? 'Turn sound on' : 'Turn sound off' }),
    ...(compact ? [] : [btn('full', '', w - b * 2 - 12, 1, b, top - 3, { type: 'do', name: 'fullscreen' }, 'bar', { icon: 'full', aria: 'Fullscreen' })]),
    btn('help', '', w - b - 12, 1, b, top - 3, go('/help'), 'bar', { icon: 'help', aria: 'Help' }),
    rect('bar-b', 0, y, w, bottom, C.trim),
    isHome ? bar('nav-os', site.os.name, 0, '/os', compact ? undefined : 'pc') : bar('nav-os', compact ? '< Back' : site.os.name, 0, compact ? '@back' : '/os', compact ? undefined : 'pc'), bar('nav-desk', 'Desk', 1, '/desk'), bar('nav-room', 'Room', 2, '/'),
  ];
}
