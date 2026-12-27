import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stillStyle } from './rig.ts';

const code = readFileSync('public/boot.js', 'utf8');
function boot(path: string, w: number, h: number, o: { search?: string; lite?: boolean; memory?: number; admin?: boolean } = {}) {
  const el = { style: {} as Record<string, string>, src: '', getAttribute: () => '/assets/a.js /assets/b.js' }, links: { rel: string; href: string }[] = [], root = { className: '' };
  const document = { getElementById: () => el, documentElement: root, createElement: () => ({}), head: { appendChild: (k: { rel: string; href: string }) => links.push(k) } };
  new Function('window', 'document', 'location', 'navigator', 'localStorage', 'matchMedia', 'innerWidth', 'innerHeight', code)({ WebGL2RenderingContext: 1 }, document, { pathname: path, search: o.search ?? '' }, { deviceMemory: o.memory ?? 8, hardwareConcurrency: 8 }, { getItem: () => (o.lite ? '1' : null) }, () => ({ matches: false }), w, h);
  return { el, root, asked: links.map((l) => l.href) };
}
describe('the first picture', () => {
  it('stands exactly where the 3D room will stand, on every screen', () => {
    for (const [path, level] of [['/', 'room'], ['/desk', 'desk'], ['/os', 'screen'], ['/projects/web/x', 'screen']] as const) for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 768], [768, 1024], [412, 915], [360, 640], [844, 390], [3440, 1440]] as const) {
      const { el } = boot(path, w, h), s = stillStyle(level, w, h); expect(el.src).toBe(`/room/${level}_on_low.webp`);
      for (const k of ['width', 'height', 'left', 'top'] as const) expect(Math.abs(parseFloat(el.style[k]!) - s[k]), `${path} ${w}x${h} ${k}`).toBeLessThan(0.6);
    }
  });
  it('asks at once for the code, the shapes and the sharp picture', () => { expect(boot('/', 1366, 768).asked).toEqual(['/assets/a.js', '/assets/b.js', '/room/room.dat', '/room/room_on_high.webp']); });
  it('leaves weak devices with the small picture', () => { expect(boot('/', 412, 915, { memory: 2 }).asked).not.toContain('/room/room_on_high.webp'); });
  it('stays out of the way of the plain page and admin', () => {
    for (const b of [boot('/', 1366, 768, { search: '?view=lite' }), boot('/', 1366, 768, { lite: true }), boot('/admin', 1366, 768)]) { expect(b.root.className).toBe(''); expect(b.asked).toEqual([]); expect(b.el.src).toBe(''); }
    expect(boot('/', 1366, 768, { lite: true, search: '?view=room' }).root.className).toBe('room'); const flat = boot('/', 1366, 768, { search: '?view=flat' }); expect(flat.root.className).toBe('room'); expect(flat.asked).toEqual([]);
  });
});
