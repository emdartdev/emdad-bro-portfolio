"""Records what takes.py planned, with your own ElevenLabs key (ELEVENLABS_API_KEY in apps/api/.env). It costs credits.
Usage: python record.py [number …]          shows what is missing and what it costs, records nothing
       python record.py [number …] --go     records it into takes/NN.mp3
A recording that is there is never made again. After it: align.py (align_bn.py for Bangla), cut.py, listen.py."""
import json, os, re, sys, urllib.request
sys.stdout.reconfigure(encoding='utf8'); H = os.path.dirname(os.path.abspath(__file__)); API = 'https://api.elevenlabs.io/v1/'
def ask(path, key, body=None): return urllib.request.urlopen(urllib.request.Request(API + path, None if body is None else json.dumps(body).encode(), {'xi-api-key': key, 'content-type': 'application/json'}), timeout=120).read()
def key():
    try: m = re.search(r'^ELEVENLABS_API_KEY=[ \t"\']*([^\s"\']+)', open(H + '/../../apps/api/.env', encoding='utf8').read(), re.M)
    except FileNotFoundError: m = None
    return m[1] if m else ''
def main(args):
    only = {int(a) for a in args if a.isdigit()}; T = json.load(open(H + '/takes.json', encoding='utf8')); todo = [t for t in T if (not only or t['n'] in only) and not os.path.exists(f"{H}/takes/{t['n']:02d}.mp3")]; price = sum(t['credits'] for t in todo)
    for t in todo: print(t['n'], t['lang'], t['voice'], len(t['lines']), 'lines', t['credits'], 'credits')
    print(len(todo), 'recordings to make,', price, 'credits')
    if not todo or '--go' not in args: return
    k = key()
    if not k: sys.exit('Write your key after ELEVENLABS_API_KEY= in apps/api/.env first.')
    u = json.loads(ask('user/subscription', k)); left = u['character_limit'] - u['character_count']; print('credits left:', left)
    if left < price: sys.exit('Not enough credits left. Name fewer recordings.')
    os.makedirs(H + '/takes', exist_ok=True)
    for t in todo:
        a = ask(f"text-to-speech/{t['voice_id']}?output_format=mp3_44100_128", k, {'text': '\n\n'.join(l['text'] for l in t['lines']), 'model_id': t['model']})
        with open(f"{H}/takes/{t['n']:02d}.mp3", 'wb') as f: f.write(a)
        print(t['n'], 'done', flush=True)
if __name__ == '__main__': main(sys.argv[1:])
