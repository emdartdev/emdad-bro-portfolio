import type { Said } from './shell/talk.ts';

/** Every line of every game that a voice speaks. Only the tests and `assets-src/voices` use this, never the site. */
export type Line = { game: string; id: string; who: string; en: string; bn: string };
/** All the games together may use this many ElevenLabs credits. Emdad's limit: never go over it. */
export const BUDGET = 10_000;
/** The only game spoken in both languages. The others are spoken in English under Bangla words, until recordings are added in `voice/bn`. */
export const BOTH = 'emd-theft-auto';
const files = { 'emd-theft-auto': () => import('./emd-theft-auto/story.ts'), 'highway-hungama': () => import('./highway-hungama/story.ts'), 'potka-panic': () => import('./potka-panic/story.ts'), 'goli-runner': () => import('./goli-runner/story.ts'), blockwright: () => import('./blockwright/story.ts'), 'cube-friends': () => import('./cube-friends/story.ts'), 'checkpoint-city': () => import('./checkpoint-city/missions.ts'), 'monsoon-nitro': () => import('./monsoon-nitro/story.ts'), 'rooftop-kings': () => import('./rooftop-kings/story.ts'), 'rickshaw-raptors': () => import('./rickshaw-raptors/story.ts'), 'steel-delta': () => import('./steel-delta/story.ts'), 'last-island': () => import('./last-island/story.ts'), 'bamboo-fort': () => import('./bamboo-fort/story.ts'), 'golden-paddy': () => import('./golden-paddy/story.ts') } satisfies Record<string, () => Promise<unknown>>;
const spoken = (o: unknown): o is Said => typeof o === 'object' && o !== null && 'voiced' in o && 'id' in o && 'text' in o && o.voiced === true;
/** Finds the spoken lines anywhere inside the story of a game. The big game keeps its script by scenes and names the spoken ones. */
export async function allLines(): Promise<Line[]> {
  const out: Line[] = []; for (const [game, load] of Object.entries(files)) { if (game === BOTH) { const big = await import('./emd-theft-auto/story.ts'); for (const k of big.spokenScenes) for (const l of big.lines[k] ?? []) out.push({ game, id: l.id, who: l.who, en: l.text[0], bn: l.text[1] }); continue; } const seen = new Set<unknown>(), ids = new Set<string>(), walk = (o: unknown) => { if (typeof o !== 'object' || o === null || seen.has(o)) return; seen.add(o); if (spoken(o)) { if (!ids.has(o.id)) { ids.add(o.id); out.push({ game, id: o.id, who: o.who, en: o.text[0], bn: o.text[1] }); } return; } for (const v of Object.values(o)) walk(v); }; walk({ ...(await load() as object) }); } return out;
}
/** What a line costs in credits. English is spoken by the flash model at half a credit for a character, Bangla by the v4 model at one. The 2 is the empty line between two lines of one recording. */
export const cost = (l: Line) => (l.en.length + 2) / 2 + (l.game === BOTH ? l.bn.length + 2 : 0);
