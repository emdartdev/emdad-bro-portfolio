import { afterAll, beforeAll, expect, test } from 'vitest';
import { buildApp } from '../src/app.ts';

// A tiny stand-in for Supabase, so these tests need no network.
const env = { SUPABASE_URL: 'http://db.test', SUPABASE_PUBLISHABLE_KEY: 'pub', SUPABASE_SECRET_KEY: 'sec', RATE_LIMIT_SALT: 's' };
const real = globalThis.fetch;
let hits = 0; let saved: unknown[] = []; let admin = true;
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });

beforeAll(() => {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('/rpc/take_rate_limit')) return json(++hits <= 5);
    if (url.includes('/rpc/is_admin')) return json(admin);
    if (url.includes('/auth/v1/user')) return json({ id: 'u1', aud: 'authenticated' });
    if (url.includes('/contact_messages')) { saved.push(JSON.parse(String(init?.body))); return new Response(null, { status: 201 }); }
    return json({ message: 'nope', code: 'XX' }, 500);
  }) as typeof fetch;
});
afterAll(() => { globalThis.fetch = real; });

const good = { name: 'Visitor', reply_to: 'v@example.com', topic: 'Software', message: 'I need some software please.' };
const app = buildApp(env, false);

test('contact: rejects bad input with a readable message', async () => {
  const r = await app.inject({ method: 'POST', url: '/api/contact', payload: { ...good, message: 'hi' } });
  expect(r.statusCode).toBe(400);
  expect(r.json().error).toMatchObject({ code: 'invalid', field: 'message' });
});
test('contact: a filled trap field stores nothing', async () => {
  const r = await app.inject({ method: 'POST', url: '/api/contact', payload: { ...good, website: 'x' } });
  expect(r.statusCode).toBe(201);
  expect(saved).toHaveLength(0);
});
test('contact: saves, then limits to 5 an hour', async () => {
  hits = 0; saved = [];
  for (let i = 0; i < 5; i++) expect((await app.inject({ method: 'POST', url: '/api/contact', payload: good })).statusCode).toBe(201);
  expect((await app.inject({ method: 'POST', url: '/api/contact', payload: good })).statusCode).toBe(429);
  expect(saved).toHaveLength(5);
  expect(saved[0]).toEqual(good);
});
test('contact: says so when the secret key is missing', async () => {
  const bare = buildApp({ SUPABASE_URL: env.SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY: 'pub' }, false);
  expect((await bare.inject({ method: 'POST', url: '/api/contact', payload: good })).statusCode).toBe(503);
});
test('admin: needs a token, and an admin with the code step', async () => {
  expect((await app.inject({ url: '/api/admin/projects' })).statusCode).toBe(401);
  admin = false;
  expect((await app.inject({ url: '/api/admin/projects', headers: { authorization: 'Bearer t' } })).statusCode).toBe(403);
  admin = true;
});
test('admin: only listed resources and safe uploads', async () => {
  const h = { authorization: 'Bearer t' };
  expect((await app.inject({ url: '/api/admin/admin_users', headers: h })).statusCode).toBe(404);
  expect((await app.inject({ url: '/api/admin/constructor', headers: h })).statusCode).toBe(404);
  expect((await app.inject({ method: 'POST', url: '/api/admin/uploads', headers: h, payload: { bucket: 'images', ext: 'svg' } })).statusCode).toBe(400);
  expect((await app.inject({ method: 'POST', url: '/api/admin/messages', headers: h, payload: {} })).statusCode).toBe(405);
});
