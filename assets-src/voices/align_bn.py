"""The same as align.py, for long Bangla recordings, where Whisper loses its way: the recording is split at every pause, each phrase is heard on its own,
and neighbouring phrases are given to the lines they sound like. Usage: python align_bn.py small|large-v3 <folder> [number …]"""
import difflib, json, os, sys
import numpy as np
from faster_whisper import WhisperModel, decode_audio
from listen_words import bones
sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); only = list(map(int, sys.argv[3:])); T = {t['n']: t for t in json.load(open(H + '/takes.json', encoding='utf8'))}
m = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=5, local_files_only=True)
def phrases(a, least):
    e = np.sqrt(np.convolve(a.astype(np.float32) ** 2, np.ones(480) / 480, 'same'))[::160] + 1e-5; db = 20 * np.log10(e); q = db < np.percentile(db, 95) - 27; out = []; s = None; still = 0
    for i, x in enumerate(q):
        if x: still += 1; (out.append((s, i - still + 1)), s := None) if s is not None and still >= least else None
        else: s = i if s is None else s; still = 0
    return out + ([(s, len(q))] if s is not None else [])
for n in only:
    t = T[n]; f = f'{sys.argv[2]}/{n:02d}.mp3'; a = decode_audio(f, sampling_rate=16000); P = [p for p in phrases(a, 24) if p[1] - p[0] > 8]; heard = []
    for s, e in P:
        x = np.concatenate([np.zeros(3200, np.float32), a[max(0, s * 160 - 800):e * 160 + 1600], np.zeros(3200, np.float32)]); g, _ = m.transcribe(x, language='bn', beam_size=3, temperature=0, condition_on_previous_text=False, without_timestamps=True, max_new_tokens=90); heard.append(bones(' '.join(q.text for q in g)))
    said = [bones(l['text']) for l in t['lines']]; N, K = len(said), len(P); total = sum(p[1] - p[0] for p in P); letters = sum(map(len, said))
    def like(k, i, j):  # line k is phrases i to j: how much it sounds like it, and how well the length fits
        r = difflib.SequenceMatcher(None, said[k], ''.join(heard[i:j]), autojunk=False).ratio(); d = sum(p[1] - p[0] for p in P[i:j]) / total * letters; return len(said[k]) ** .5 * (r - .25 * abs(np.log(d / max(1, len(said[k])))))
    best = np.full((N + 1, K + 1), -1e9); back = np.zeros((N + 1, K + 1), int); best[0, 0] = 0
    for k in range(N):
        for j in range(k + 1, K - (N - k - 1) + 1):
            for i in range(max(k, j - 9), j):
                if best[k, i] > -1e8 and (v := best[k, i] + like(k, i, j)) > best[k + 1, j]: best[k + 1, j] = v; back[k + 1, j] = i
    j = K; ends = []
    for k in range(N, 0, -1): i = back[k, j]; ends.append((i, j)); j = i
    ends.reverse(); json.dump([round((P[j - 1][1] + P[j][0]) / 200, 3) for _, j in ends[:-1]], open(f[:-3] + 'json', 'w')); R = [round(difflib.SequenceMatcher(None, said[k], ''.join(heard[i:j]), autojunk=False).ratio(), 2) for k, (i, j) in enumerate(ends)]
    print(n, 'phrases', K, 'lines', N, 'alike', round(sum(R) / N, 2), 'check', [(l['at'].split('/')[-1], r) for l, r in zip(t['lines'], R) if r < .6], flush=True)
