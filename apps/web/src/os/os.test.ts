import { fallbackContent, type Content } from '@room/shared';
import { describe, expect, test } from 'vitest';
import { buttons, curve, firstFocus, hitTest, moveFocus } from './core/input.ts';
import { parentPath, parseRoute } from './core/route.ts';
import { LANDSCAPE, PORTRAIT, type Ctx, type OsData, type OsNode, type OsSize } from './core/types.ts';
import { wrap } from './core/ui.ts';
import { frame } from './programs/index.ts';
import { tubeShape } from '../games/shell/tube.ts';

const measure = (t: string, f: string, s: number) => t.length * s * (f === 'head' ? 0.6 : 0.4);
const project = (n: number) => ({ id: `00000000-0000-4000-8000-0000000001${String(n).padStart(2, '0')}`, category_id: 1, venture_id: null, slug: `p-${n}`, title: `Project ${n}`, year_label: '2026', role: 'Design and code', body: 'What it is. '.repeat(40), tools: ['React'], cover_path: null, cover_alt: '', video_url: null, links: [{ kind: 'visit' as const, url: 'https://a.co' }, { kind: 'play_store' as const, url: 'https://b.co' }], permission_ok: true, sort_order: n, status: 'published' as const });
const track = { id: '00000000-0000-4000-8000-000000000201', slug: 't', title: 'গানের নাম', artist: 'Emdad Hossain', language: 'Bangla' as const, audio_path: 'a.mp3', cover_path: null, duration_s: 198, rights_ok: true, sort_order: 1, status: 'published' as const };
const content: Content = { ...fallbackContent, projects: Array.from({ length: 14 }, (_, i) => project(i)), tracks: [track], ventures: fallbackContent.ventures.map((v) => ({ ...v, url: 'https://v.co' })) };
function screen(path: string, size: OsSize, over: Partial<OsData> = {}, scroll = {}): { nodes: OsNode[]; c: Ctx } {
  const data: OsData = { content, status: 'ready', detail: null, detailError: false, player: { track, list: [track], station: 'All', stations: ['All', 'Bangla'], playing: true, time: 42, duration: 198, error: false }, muted: false, contact: 'form', imageUrl: () => null, ...over };
  const c: Ctx = { state: { route: parseRoute(path)!.os, focus: null, scroll }, data, size, measure }; return { nodes: frame(c), c };
}
const paths = ['/os', '/about', '/about/ventures', '/about/ventures/tiketo-academy', '/projects', '/projects/app-development', '/projects/app-development/p-3', '/projects/ai-automation', '/projects/nope', '/arcade', '/arcade/cube-friends', '/fm', '/contact', '/help'];

describe('addresses', () => {
  test('every screen has one, and junk does not', () => {
    for (const p of [...paths, '/', '/desk', '/arcade/blockwright/play', '/fm/song']) expect(parseRoute(p), p).not.toBeNull();
    for (const p of ['/x', '/about/x', '/projects/a/b/c', '/desk/x', '/arcade/a/b']) expect(parseRoute(p), p).toBeNull();
    expect(parseRoute('/%E0%A4%A')).toBeNull();
  });
  test('back always moves one step out and ends in the room', () => {
    for (const p of [...paths, '/arcade/blockwright/play']) { let at = p, n = 0; while (at !== '/' && n++ < 8) at = parentPath(at); expect(at).toBe('/'); }
    expect(parentPath('/projects/a/b')).toBe('/projects/a'); expect(parentPath('/arcade/a/play')).toBe('/arcade/a'); expect(parentPath('/os')).toBe('/desk');
  });
});

describe.each([['landscape', LANDSCAPE], ['phone', PORTRAIT]] as const)('%s layout', (_n, size) => {
  test.each(paths)('%s fits, has unique ids and reachable controls', (p) => {
    const { nodes } = screen(p, size), ids = nodes.flatMap((n) => (n.kind === 'scroll' ? [n.id, ...n.children.map((c) => c.id)] : [n.id]));
    expect(new Set(ids).size).toBe(ids.length);
    for (const n of nodes) { expect(n.x, n.id).toBeGreaterThanOrEqual(0); expect(n.y, n.id).toBeGreaterThanOrEqual(0); expect(n.x + n.w, n.id).toBeLessThanOrEqual(size.w + 0.5); expect(n.y + n.h, n.id).toBeLessThanOrEqual(size.h + 0.5); if (n.kind === 'text') expect(n.size).toBeGreaterThanOrEqual(16); }
    for (const b of buttons(nodes)) { if (b.scroller) continue; const h = hitTest(nodes, b.x + b.w / 2, b.y + b.h / 2); expect(h?.node.id, `click on ${b.node.id}`).toBe(b.node.id); }
  });
});

test('clicks near the curved corners land where the picture shows', () => {
  expect(curve(0.5, 0.5)).toEqual([0.5, 0.5]);
  const [u, v] = curve(0.96, 0.96); expect(u).toBeGreaterThan(0.96); expect(v).toBeGreaterThan(0.96); expect(u).toBeCloseTo(((0.92 * (1.03 + 0.04 * 0.92 ** 2)) / 2) + 0.5, 6);
});
test('arrows walk the home icons in both rows', () => {
  const { nodes } = screen('/os', LANDSCAPE); expect(firstFocus(nodes)).toBe('home-0'); expect(moveFocus(nodes, 'home-0', 'right')).toBe('home-1'); expect(moveFocus(nodes, 'home-1', 'down')).toMatch(/home-[34]/); expect(moveFocus(nodes, 'home-0', 'left')).toBeNull();
});
test('scroll stays inside its content', () => {
  const far = screen('/projects/app-development', LANDSCAPE, {}, { 'prj-list': 99999 }).nodes.find((n) => n.id === 'prj-list')!; expect(far.kind === 'scroll' && far.offset).toBe(14 * 32 - (384 - 36 - 40 - 32));
});
test('empty folder and closed station say so', () => {
  const words = (n: OsNode[]) => n.flatMap((x) => (x.kind === 'text' ? x.lines : [])).join(' ');
  expect(words(screen('/projects/ai-automation', LANDSCAPE).nodes)).toContain('Disk empty. New work is being copied.');
  expect(words(screen('/fm', PORTRAIT, { player: { track: null, list: [], station: 'All', stations: ['All'], playing: false, time: 0, duration: 0, error: false } }).nodes)).toContain('No songs on air yet.');
});
test('Bangla is never split inside a word', () => {
  const s = 'আমার সোনার বাংলা আমি তোমায় ভালোবাসি', lines = wrap(s, 60, 'body', 16, measure); expect(lines.join(' ')).toBe(s); expect(lines.flatMap((l) => l.split(' ')).every((w) => s.split(' ').includes(w))).toBe(true);
});
test.each([['landscape', LANDSCAPE], ['phone', PORTRAIT]] as const)('all songs are listed and the player fits, %s', (_n, size) => {
  const list = fallbackContent.tracks, stations = ['All', 'Bangla', 'English', 'Hindi', 'World'];
  for (const track of list) for (const path of ['/fm', `/fm/${track.slug}`]) for (const error of [false, true]) {
    const { nodes } = screen(path, size, { player: { track, list, station: 'All', stations, playing: true, time: 42, duration: 198, error } }), songs = nodes.find((n) => n.id === 'fm-list');
    if (size === LANDSCAPE || path === '/fm') expect(songs?.kind === 'scroll' && songs.children.length).toBe(16);
    const flat = nodes.filter((n) => n.id.startsWith('fm-') && n.kind === 'text').sort((a, b) => a.y - b.y); for (const a of flat) for (const b of flat) if (a !== b && a.y < b.y) expect(a.y + a.h, `${track.slug} ${a.id} ${b.id}`).toBeLessThanOrEqual(b.y + 1);
    for (const n of nodes) expect(n.y + n.h, n.id).toBeLessThanOrEqual(size.h + 0.5);
  }
});

test('the outline for games follows the curve of the glass', () => {
  const pts = [...tubeShape(4 / 3, 0.0001).matchAll(/([\d.]+)% ([\d.]+)%/g)].map((m) => [Number(m[1]) / 100, Number(m[2]) / 100] as const); expect(pts.length).toBeGreaterThan(40);
  for (const [x, y] of pts) { const [u, v] = curve(x, y); expect(Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5))).toBeCloseTo(0.5, 2); }
});
