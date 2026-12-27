"""Finds where every line starts inside a recording: Whisper gives the time of each word, the script says which words belong to which line.
Writes 01.json beside 01.mp3, which cut.py uses. Usage: python align.py small|large-v3 <folder> [number …]     (Python 3.12 with faster_whisper)"""
import difflib, json, os, sys
import numpy as np
from faster_whisper import WhisperModel, decode_audio
from listen_words import bones, bare
sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); only = list(map(int, sys.argv[3:])); T = {t['n']: t for t in json.load(open(H + '/takes.json', encoding='utf8'))}
m = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=5, local_files_only=True)
for n in only:
    t = T[n]; f = f'{sys.argv[2]}/{n:02d}.mp3'; a = decode_audio(f, sampling_rate=16000); norm = bones if t['lang'] == 'bn' else (lambda s: bare(s).replace(' ', ''))
    s, _ = m.transcribe(a, language=t['lang'], beam_size=3, word_timestamps=True, condition_on_previous_text=False); hear = [(norm(w.word), w.start, w.end) for q in s for w in q.words]; hear = [w for w in hear if w[0]]
    # every heard letter with its time, against every written letter with its line
    hl = ''.join(w[0] for w in hear); ht = [(w[1] + (w[2] - w[1]) * i / len(w[0]), w[1] + (w[2] - w[1]) * (i + 1) / len(w[0])) for w in hear for i in range(len(w[0]))]
    said = [norm(l['text']) for l in t['lines']]; wl = ''.join(said); line = [k for k, x in enumerate(said) for _ in x]; first = {}; last = {}
    for i, j, z in difflib.SequenceMatcher(None, wl, hl, autojunk=False).get_matching_blocks():
        for q in range(z):
            k = line[i + q]; first.setdefault(k, (ht[j + q][0], i + q - line.index(k))); last[k] = (ht[j + q][1], len(said[k]) - 1 - (i + q - line.index(k)))
    N = len(said); hop = 160; e = np.sqrt(np.convolve(a.astype(np.float32) ** 2, np.ones(480) / 480, 'same'))[::hop] + 1e-5; db = 20 * np.log10(e); cuts = []; odd = []
    for k in range(N - 1):
        lo, hi = last.get(k), first.get(k + 1)
        if lo is None or hi is None: odd.append(k); lo = lo or (hi[0] - .4 if hi else cuts[-1] + .5 if cuts else .5, 0); hi = hi or (lo[0] + .4, 0)
        if lo[1] > 2 or hi[1] > 2: odd.append(k)
        x, y = lo[0] - .12, max(hi[0] + .1, lo[0] + .2); x = max(x, cuts[-1] + .2 if cuts else .1); i, j = int(x * 100), max(int(x * 100) + 5, int(y * 100)); w = db[i:j]
        if not len(w): cuts.append(round(x, 3)); odd.append(k); continue
        q = w < w.min() + 5; best = (0, int(np.argmin(w))); c = 0
        for z in range(len(q)):
            c = c + 1 if q[z] else 0
            if c > best[0]: best = (c, z - c // 2)
        cuts.append(round((i + best[1]) / 100, 3))
    json.dump(cuts, open(f[:-3] + 'json', 'w'))
    print(n, t['voice'], t['lang'], 'lines', N, 'match', round(difflib.SequenceMatcher(None, wl, hl, autojunk=False).ratio(), 2), 'check', [t['lines'][k]['at'].split('/')[-1] for k in sorted(set(odd))], flush=True)
