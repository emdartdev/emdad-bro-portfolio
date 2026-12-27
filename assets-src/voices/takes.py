"""Plans the recordings: puts the spoken lines of one voice together, so a voice stays the same everywhere and nothing is paid twice.
Lines that are in takes.json already are never planned again. New recordings are added at the end, and nothing is recorded here.
Usage: python takes.py lines.json [bn <game> …]     lines.json: OUT=<file> npx vitest run src/games/spoken.test.ts   (in apps/web)
Without `bn` it plans what EMD Theft Auto VI needs in both languages and the other games in English; with it, the Bangla voices of the named games."""
import json, os, sys
LIMIT = 760
def plan(L, C, old, bn=()):
    have = {l['at'] for t in old for l in t['lines']}; groups = {}
    for l in L:
        c = C['cast'][l['game']]; v = c.get(l['id']) if l['who'] == 'voice' and l['id'] in c else c[l['who']]; big = l['game'] == 'emd-theft-auto'
        for lang in ('bn',) if l['game'] in bn else () if bn else ('en', 'bn') if big else ('en',):
            at = f"{l['game']}/voice/{lang}/{l['id']}"
            if at not in have: groups.setdefault((lang, v, big), []).append(dict(at=at, text=l[lang]))
    out = []
    for (lang, v, _), ls in groups.items():
        part = []; n = 0
        for l in ls:
            if part and n + len(l['text']) + 2 > LIMIT: out.append((lang, v, part)); part = []; n = 0
            part.append(l); n += len(l['text']) + 2
        if n < 130 and out and out[-1][:2] == (lang, v): out[-1][2].extend(part)
        else: out.append((lang, v, part))
    first = max([t['n'] for t in old], default=0) + 1
    return [dict(n=first + i, lang=lang, voice=v, voice_id=C['voices'][v], model='eleven_flash_v2_5' if lang == 'en' else 'eleven_v4', credits=(sum(len(l['text']) for l in p) + 2 * (len(p) - 1)) * (.5 if lang == 'en' else 1), lines=p) for i, (lang, v, p) in enumerate(out)]
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); f = H + '/takes.json'; rd = lambda p: json.load(open(p, encoding='utf8')); old = rd(f) if os.path.exists(f) else []
    new = plan(rd(sys.argv[1]), rd(H + '/cast.json'), old, set(sys.argv[3:]) if sys.argv[2:3] == ['bn'] else ())
    for t in new: print(t['n'], t['lang'], t['voice'], len(t['lines']), 'lines', t['credits'], 'credits')
    print(len(new), 'new recordings,', sum(t['credits'] for t in new), 'credits')
    if new: json.dump(old + new, open(f, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
