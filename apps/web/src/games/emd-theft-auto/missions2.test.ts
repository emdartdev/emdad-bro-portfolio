import { describe, test } from 'vitest';
import { missions } from './missions.ts';
import { finish } from './play.ts';
describe('a simple player can finish the second half of the story', () => { for (const m of missions.slice(5)) test(`${m.n}. ${m.title[0]}`, () => finish(m, 5 + m.n), 60000); });
