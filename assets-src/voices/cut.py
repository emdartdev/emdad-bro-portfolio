"""Cuts the recordings into one file for every line, evens out the loudness, and writes voice/list.json for every game.
Usage: python cut.py takes [number …]     (needs ffmpeg and numpy)"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '../../apps/web/public/games/'); R = 44100; HOP = 220
T = json.load(open(H + '/takes.json', encoding='utf8')); src = sys.argv[1]; only = set(map(int, sys.argv[2:]))
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, stdin=subprocess.DEVNULL).stdout, np.float32).copy()
def level(a): n = len(a) // HOP; return 20 * np.log10(np.sqrt((a[:n * HOP].reshape(n, HOP) ** 2).mean(1)) + 1e-6)
def places(a, texts):
    """The best pauses to cut in: long ones, close to where the length of the words says they should be."""
    db = level(a); top = np.percentile(db, 95); quiet = db < top - 27; gaps = []; i = 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if j - i >= 12 and i > 0 and j < len(quiet): gaps.append((i, j))
            i = j
        else: i += 1
    n = len(texts) - 1
    if n == 0: return []
    w = np.array([len(t) + 5 for t in texts], float); want = np.cumsum(w)[:-1] / w.sum() * len(db); per = len(db) / w.sum()
    g = np.array([(i + j) / 2 for i, j in gaps]); long = np.array([(j - i) * HOP / R for i, j in gaps]); INF = -1e9; best = np.full((n, len(g)), INF); back = np.zeros((n, len(g)), int)
    val = lambda k, m: 6 * min(long[m], .9) - ((g[m] - want[k]) / (per * 26)) ** 2 * .35
    for k in range(n):
        for m in range(k, len(g)):
            if k == 0: best[k, m] = val(k, m); continue
            seg = [(best[k - 1, q] - (((g[m] - g[q]) / per - w[k]) / (6 + .3 * w[k])) ** 2 * .8, q) for q in range(k - 1, m)]
            s, q = max(seg); best[k, m] = s + val(k, m); back[k, m] = q
    m = int(np.argmax(best[n - 1])); cuts = [m]
    for k in range(n - 1, 0, -1): m = int(back[k, m]); cuts.append(m)
    return [int(g[m] * HOP) for m in reversed(cuts)]
def finish(a):
    db = level(a); top = np.percentile(db, 95); on = np.flatnonzero(db > top - 32); s = max(0, on[0] * HOP - 1800); e = min(len(a), (on[-1] + 1) * HOP + 5300); a = a[s:e].copy()
    n = len(a) // HOP * HOP; r = np.sqrt((a[:n].reshape(-1, HOP) ** 2).mean(1)); loud = np.sqrt((r[r > r.max() * .1] ** 2).mean()); a *= 10 ** (-19 / 20) / loud
    a = np.where(np.abs(a) > .7, np.sign(a) * (.7 + .2 * np.tanh((np.abs(a) - .7) / .2)), a); f = 260; a[:f] *= np.linspace(0, 1, f); a[-1300:] *= np.linspace(1, 0, 1300); return a.astype(np.float32)
def save(at, a):
    f = G + at + '.mp3'; os.makedirs(os.path.dirname(f), exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'highpass=f=70', '-codec:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', f], input=a.tobytes(), check=True)
def one(t):
    f = f"{src}/{t['n']:02d}.mp3"
    if not os.path.exists(f) or (only and t['n'] not in only): return []
    a = load(f); L = t['lines']; c = [0, *([int(x * R) for x in json.load(open(f[:-3] + 'json'))] if os.path.exists(f[:-3] + 'json') else places(a, [l['text'] for l in L])), len(a)]; out = []
    for l, s, e in zip(L, c, c[1:]): p = finish(a[s:e]); save(l['at'], p); out.append((t['n'], l['at'], round(len(p) / R, 2), round(len(l['text']) / (len(p) / R), 1), round(s / R, 2)))
    return out
if __name__ == '__main__':
    with ThreadPoolExecutor(6) as x: rows = [r for o in x.map(one, T) for r in o]
    for r in rows: print(*r)
    # every file in the folders counts, so a voice put there by hand is found too
    for g in sorted(os.listdir(G)):
        if os.path.isdir(f'{G}{g}/voice'): json.dump({k: sorted(f[:-4] for f in os.listdir(f'{G}{g}/voice/{k}') if f.endswith('.mp3')) if os.path.isdir(f'{G}{g}/voice/{k}') else [] for k in ('en', 'bn')}, open(f'{G}{g}/voice/list.json', 'w'), separators=(',', ':'))
