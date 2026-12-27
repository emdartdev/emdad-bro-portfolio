import { fallbackContent, type Content } from '@room/shared';
import type { Page, Route } from '@playwright/test';
import { readFileSync } from 'node:fs';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const project = { id: id(1), category_id: 2, venture_id: null, slug: 'test-shop', title: 'Test Shop', year_label: '2026', role: 'Designer', body: 'A shop used only by the tests.', tools: ['React'], cover_path: 'shop-1080.webp', cover_alt: 'Shop front page', video_url: null, links: [{ kind: 'visit' as const, url: 'https://example.com' }], permission_ok: true, sort_order: 1, status: 'published' as const };
export const media = [1, 2].map((n) => ({ id: id(20 + n), project_id: id(1), path: `shot${n}-1080.webp`, alt: `Shop picture ${n}`, width: 1600, height: 1200, sort_order: n }));
export const track = { id: id(30), slug: 'test-song', title: 'Test Song', artist: 'Emdad Hossain', language: 'Bangla' as const, audio_path: 'test.mp3', cover_path: null, duration_s: 120, rights_ok: true, sort_order: 1, status: 'published' as const };
export const content: Content = { ...fallbackContent, settings: { ...fallbackContent.settings, email: 'hello@example.com', whatsapp: '+8801700000000' }, projects: [project], tracks: [track] };
const picture = readFileSync('public/games/cube-friends.webp');
/** Fixed content, so tests never touch the real database. */
export async function mock(page: Page, contact: (r: Route) => Promise<void> = (r) => r.fulfill({ status: 201, json: { ok: true } })) {
  await page.route('**/storage/v1/**', (r) => { const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }; return r.request().method() === 'GET' ? r.fulfill({ contentType: 'image/webp', body: picture, headers }) : r.fulfill({ json: { Key: 'images/x', Id: 'x' }, headers }); });
  await page.route('**/api/content', (r) => r.fulfill({ json: content })); await page.route('**/api/projects/**', (r) => r.fulfill({ json: { project, media } })); await page.route('**/api/contact', contact);
}
export const errors = (page: Page) => { const l: string[] = []; page.on('pageerror', (e) => l.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) l.push(m.text()); }); return l; };
/** The test browser lets pages play sound at once. This gives it the rule real visitors have: silence until a click or key. */
export const quietUntilClick = (page: Page) => page.addInitScript(() => {
  let ok = false; for (const e of ['click', 'keydown']) addEventListener(e, () => { ok = true; }, true);
  window.AudioContext = class extends window.AudioContext { constructor() { super(); if (!ok) void super.suspend(); } override get state() { return ok ? super.state : 'suspended'; } override resume() { return ok ? super.resume() : new Promise<void>(() => {}); } };
});
