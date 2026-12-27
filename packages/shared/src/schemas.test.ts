import { expect, test } from 'vitest';
import { contactSchema, contentSchema, fallbackContent, linkSchema, settingsSchema } from './index.ts';

test('starting content matches the schema', () => {
  expect(contentSchema.safeParse(fallbackContent).error).toBeUndefined();
});
test('links must be https', () => {
  expect(linkSchema.safeParse({ kind: 'visit', url: 'http://a.com' }).success).toBe(false);
  expect(linkSchema.safeParse({ kind: 'visit', url: 'javascript:alert(1)' }).success).toBe(false);
  expect(linkSchema.safeParse({ kind: 'visit', url: 'https://a.com' }).success).toBe(true);
});
test('contact accepts email or phone and rejects junk', () => {
  const ok = { name: 'A', reply_to: 'a@b.co', topic: 'Software', message: 'Hello there friend' };
  expect(contactSchema.safeParse(ok).success).toBe(true);
  expect(contactSchema.safeParse({ ...ok, reply_to: '+880 1700 000000' }).success).toBe(true);
  expect(contactSchema.safeParse({ ...ok, reply_to: 'nope' }).success).toBe(false);
  expect(contactSchema.safeParse({ ...ok, message: 'short' }).success).toBe(false);
});
test('partial settings do not inject defaults', () => {
  expect(settingsSchema.partial().parse({ place: 'X' })).toEqual({ place: 'X' });
});
