"""Listens to the finished files with Whisper and compares what it hears with the script. Reports the odd ones.
Usage: python listen.py small|large-v3 [number …]     (Python 3.12 with faster_whisper; nothing leaves the computer)"""
import json, os, sys, difflib
from concurrent.futures import ThreadPoolExecutor
from faster_whisper import WhisperModel
from listen_words import bare, bones
sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(H, '../../apps/web/public/games/'); only = set(map(int, sys.argv[2:]))
T = [t for t in json.load(open(H + '/takes.json', encoding='utf8')) if not only or t['n'] in only]; m = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=4, num_workers=2, local_files_only=True)
def one(x):
    t, l = x; f = G + l['at'] + '.mp3'
    if not os.path.exists(f): return None
    s, _ = m.transcribe(f, language=t['lang'], beam_size=3, condition_on_previous_text=False, vad_filter=False); h = ' '.join(q.text.strip() for q in s); return t['n'], l['at'], alike(l['text'], h, t['lang']), l['text'], h
def alike(a, b, lang): f = bones if lang == 'bn' else bare; return round(difflib.SequenceMatcher(None, f(a), f(b), autojunk=False).ratio(), 2)
with ThreadPoolExecutor(2) as x: rows = [r for r in x.map(one, [(t, l) for t in T for l in t['lines']]) if r]
print(len(rows), 'heard, mean', round(sum(r[2] for r in rows) / max(1, len(rows)), 3))
for r in rows:
    if r[2] < (.6 if '/bn/' in r[1] else .8): print(r[0], r[1], r[2], '|', r[3], '|', r[4])
