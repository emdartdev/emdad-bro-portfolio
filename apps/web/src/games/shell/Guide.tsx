import { useEffect, useState } from 'react';
import { guides, type Two } from '../guides.ts';
import { setLang, useWords } from './lang.ts';

/** English and Bangla, side by side. */
export function LangSwitch() { const { lang } = useWords(); return <div className="g-lang" role="group" aria-label="Language / ভাষা"><button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button><button type="button" lang="bn" aria-pressed={lang === 'bn'} onClick={() => setLang('bn')}>বাংলা</button></div>; }
/** What each key does. Bangla has its own lines beside the same keys. */
export function Controls({ slug, touch, list }: { slug: string; touch: boolean; list: readonly (readonly [string, string])[] }) { const { lang } = useWords(), bn = guides[slug]?.[touch ? 'touch' : 'keys']; return <dl className="g-controls">{list.map(([k, d], i) => <div key={k}><dt>{k}</dt><dd>{lang === 'bn' ? bn?.[i] ?? d : d}</dd></div>)}</dl>; }

/** The storyboard of a game: the story, how it is played, the keys and a few good ideas. One card at a time, each with a picture from the game. */
export function Guide({ slug, touch, list, about }: { slug: string; touch: boolean; list: readonly (readonly [string, string])[]; about: string }) {
  const { w, pick, lang } = useWords(), g = guides[slug], [at, setAt] = useState(0); useEffect(() => setAt(0), [slug]);
  if (!g) return <><p>{about}</p><Controls slug={slug} touch={touch} list={list} /></>;
  const steps = (l: readonly Two[], n = false) => { const T = n ? 'ol' : 'ul'; return <T className="g-steps">{l.map((s) => <li key={s[0]}>{pick(s)}</li>)}</T>; };
  const pages = [['story', <><p>{pick(g.story)}</p><p className="g-goal"><b>{w('goal')}</b> {pick(g.goal)}</p></>], ['play', steps(g.steps, true)], ['controls', <Controls slug={slug} touch={touch} list={list} />], ['tips', steps(g.tips)]] as const, [name, body] = pages[at]!;
  return (
    <div className="g-guide" lang={lang}>
      <div className="g-tabs" role="tablist" aria-label={w('guide')} onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = (at + d + pages.length) % pages.length; setAt(n); (e.currentTarget.children[n] as HTMLElement).focus(); } }}>{pages.map(([k], i) => <button key={k} type="button" role="tab" id={`g-tab-${k}`} aria-selected={i === at} aria-controls="g-page" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}><i>{(i + 1).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en')}</i>{w(k)}</button>)}</div>
      <div className={`g-page g-page-${name}`} role="tabpanel" id="g-page" aria-labelledby={`g-tab-${name}`} key={name}>{name !== 'controls' && <img src={`/games/guide/${slug}-${name}.webp`} alt="" width={480} height={270} onError={(e) => { const i = e.currentTarget, f = `/games/${slug}.webp`; if (!i.src.endsWith(f)) i.src = f; else i.hidden = true; }} />}<div>{body}</div></div>
    </div>
  );
}
