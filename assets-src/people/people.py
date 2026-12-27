"""Real-looking people for EMD Theft Auto VI, made from MakeHuman's free models (all CC0).

python people.py <mpfb data folder> <unpacked system assets> <out folder> [name ...]
  mpfb data        https://github.com/makehumancommunity/mpfb2, folder src/mpfb/data (75 MB)
  system assets    https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip (281 MB)

Each person becomes <name>.dat (not .bin: download managers take those away from the page) (one mesh on the games' own 13 bones, arms hanging, with a few face shapes) and <name>.webp (one picture for everything they wear).
"""
import gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from cast import CAST
from cast_games import CAST as MORE
from gear import Fitter, weave

MP, MH, OUT = map(Path, sys.argv[1:4]); ONLY = sys.argv[4:]; OUT.mkdir(parents=True, exist_ok=True)
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def obj(path):
    v, t, f, g = [], [], [], ''
    for l in open(path, encoding='utf8', errors='ignore'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': t.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f': c = [q.split('/') for q in p[1:]]; f.append((g, [int(q[0]) - 1 for q in c], [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c]))
    return np.array(v), np.array(t or [[0, 0]]), f

BASE, BUV, BF = obj(MP / '3dobjs/base.obj'); GROUPS = json.load(open(MP / 'mesh_metadata/basemesh_vertex_groups.json')); NV = len(BASE)
NAMES = list(json.load(open(MP / 'rigs/standard/weights.game_engine.json'))['weights']); W53 = np.zeros((NV, len(NAMES)))
_w = json.load(open(MP / 'rigs/standard/weights.game_engine.json'))['weights']
for k, n in enumerate(NAMES):
    for i, w in _w[n]: W53[int(i), k] = w
W53 /= np.maximum(W53.sum(1, keepdims=True), 1e-6)
_t = {}
def target(name):
    if name not in _t:
        d = np.zeros((NV, 3))
        with gzip.open(MP / 'targets' / f'{name}.target.gz', 'rt') as f:
            for l in f:
                p = l.split()
                if len(p) == 4 and p[0][0] != '#': d[int(p[0])] = [float(x) for x in p[1:]]
        _t[name] = d
    return _t[name]
def ends(v, lo, mid, hi): return [(lo, 1 - v * 2), (mid, v * 2)] if v < 0.5 else [(mid, 2 - v * 2), (hi, v * 2 - 1)]
def shape(o):
    """The naked body of one person: age, weight, muscle, height, a mix of faces, and small changes to nose, chin and so on."""
    v = BASE.copy(); s = o['sex']; age = [('young', (1 - o['age']) * (1 - o.get('kid', 0))), ('old', o['age'])] + ([('child', (1 - o['age']) * o['kid'])] if o.get('kid') else [])
    for r, rw in o['face'].items():
        for a, aw in age: v += target(f'macrodetails/{r}-{s}-{a}') * rw * aw
    for a, aw in age:
        for m, mw in ends(o.get('muscle', 0.5), 'minmuscle', 'averagemuscle', 'maxmuscle'):
            for w, ww in ends(o.get('weight', 0.5), 'minweight', 'averageweight', 'maxweight'):
                k = aw * mw * ww
                if k < 1e-4: continue
                v += target(f'macrodetails/universal-{s}-{a}-{m}-{w}') * k; h = o.get('height', 0.5) * 2 - 1
                if h: v += target(f"macrodetails/height/{s}-{a}-{m}-{w}-{'max' if h > 0 else 'min'}height") * k * abs(h)
                v += target(f'macrodetails/proportions/{s}-{a}-{m}-{w}-idealproportions') * k * o.get('ideal', 0.5)
    for n, k in o.get('more', {}).items(): v += target(n) * k
    return v
FACE = {'open': {'mouth-open': 0.75, 'mouth-depression': 0.25}, 'smile': {'mouth-corner-puller': 0.95, 'mouth-part-later': 0.25}, 'blink': {'eye-left-closure': 1, 'eye-right-closure': 1}, 'angry': {'eyebrows-left-down': 1, 'eyebrows-right-down': 1, 'mouth-compression': 0.6}, 'worry': {'eyebrows-left-inner-up': 1, 'eyebrows-right-inner-up': 1, 'mouth-depression': 0.35}}

class Fit:
    """A piece of clothing that follows the body: every point hangs on up to three points of the body."""
    def __init__(self, path):
        self.v, self.t, self.f = obj(next(path.parent.glob('*.obj')) if len(list(path.parent.glob('*.obj'))) == 1 else path.with_suffix('.obj')); r, w, d, self.scale, self.hide, mode = [], [], [], {}, set(), ''
        for l in open(path, encoding='utf8', errors='ignore'):
            p = l.split()
            if not p or p[0][0] == '#': continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): self.scale['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3])); continue
            if p[0] in ('verts', 'delete_verts'): mode = p[0]; continue
            if mode == 'verts' and p[0].isdigit():
                if len(p) == 1: r.append([int(p[0])] * 3); w.append([1, 0, 0]); d.append([0, 0, 0])
                else: r.append([int(x) for x in p[:3]]); w.append([float(x) for x in p[3:6]]); d.append([float(x) for x in p[6:9]])
            elif mode == 'delete_verts' and p[0].isdigit():
                i = 0
                while i < len(p):
                    if i + 2 < len(p) and p[i + 1] == '-': self.hide |= set(range(int(p[i]), int(p[i + 2]) + 1)); i += 3
                    else: self.hide.add(int(p[i])); i += 1
        self.r, self.w, self.d = np.array(r), np.array(w), np.array(d)
    def on(self, V):
        s = np.array([abs(V[self.scale[i][0], i] - V[self.scale[i][1], i]) / self.scale[i][2] if i in self.scale else 1 for i in range(3)])
        return (V[self.r] * self.w[:, :, None]).sum(1) + self.d * s
    def weights(self): return (W53[self.r] * self.w[:, :, None]).sum(1)

def rot(axis, a):
    axis = axis / np.linalg.norm(axis); x, y, z = axis; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def turn(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); return np.eye(3) if np.linalg.norm(c) < 1e-6 else rot(c, np.arccos(np.clip(a @ b, -1, 1)))
def about(R, p): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p - R @ p; return M

def hang(V, toon=None):
    """Arms from the open pose to hanging straight down, with softly closed hands. Returns one matrix per bone and the places of the game's 13 joints."""
    big = toon or {}; grow = lambda k, p: about(np.diag(k if isinstance(k, (tuple, list)) else (k,) * 3), p)
    J = lambda n: V[GROUPS[n][0][0]:GROUPS[n][0][1] + 1].mean(0); M = {n: np.eye(4) for n in NAMES}; at = {}; down = np.array([0, -1.0, 0]); go = lambda m, p: m[:3, :3] @ p + m[:3, 3]
    for s in 'lr':
        S, E, H = J(f'joint-{s}-shoulder'), J(f'joint-{s}-elbow'), J(f'joint-{s}-hand'); up = about(turn(E - S, down), S); low = up @ about(turn(H - E, E - S), E); I, P, F = J(f'joint-{s}-finger-2-1'), J(f'joint-{s}-finger-5-1'), J(f'joint-{s}-finger-3-1')
        n = np.cross(I - H, P - H); n = n if n[1] < 0 else -n; n /= np.linalg.norm(n); hand = low @ about(turn(F - H, (H - E) * 0.7 + (F - H) / np.linalg.norm(F - H) * np.linalg.norm(H - E) * 0.3), H) @ grow(big.get('hand', 1), H)
        M[f'upperarm_{s}'], M[f'lowerarm_{s}'], M[f'hand_{s}'] = up, low, hand
        for k, f in enumerate(('index', 'middle', 'ring', 'pinky')):
            m = hand
            for j, a in ((1, 34), (2, 42), (3, 26)):
                p = J(f'joint-{s}-finger-{k + 2}-{j}'); d = J(f'joint-{s}-finger-{k + 2}-{j + 1}') - p; m = m @ about(rot(np.cross(d, n), np.radians(a))[:3, :3], p); M[f'{f}_0{j}_{s}'] = m
        for j in (1, 2, 3): M[f'thumb_0{j}_{s}'] = hand
        U, K, A = J(f'joint-{s}-upper-leg'), J(f'joint-{s}-knee'), J(f'joint-{s}-ankle'); leg = about(turn(A - U, np.array([(A - U)[0] * 0.12, -np.hypot(*(A - U)[:2]), (A - U)[2]])), U); leg = grow((big.get('thick', 1), big.get('leg', 1), big.get('thick', 1)), U) @ leg; M[f'thigh_{s}'] = M[f'calf_{s}'] = leg; AA = go(leg, A); f = np.eye(4); f[:3, 3] = AA - A; f = f @ grow(big.get('foot', 1), A); M[f'foot_{s}'] = M[f'ball_{s}'] = f
        L = s == 'l'; at[3 if L else 5] = S; at[4 if L else 6] = go(up, E); at[7 if L else 9] = J(f'joint-{s}-upper-leg'); at[8 if L else 10] = go(leg, K); at[11 if L else 12] = AA
    at[0] = J('joint-pelvis'); at[1] = J('joint-spine-3') * 0.5 + J('joint-spine-4') * 0.5; at[2] = J('joint-neck') * 0.45 + J('joint-head') * 0.55; M['head'] = grow(big.get('head', 1), at[2] - np.array([0, 0.1, 0])); return M, np.array([at[i] for i in range(13)])

TO13 = np.zeros((len(NAMES), 13))
for k, n in enumerate(NAMES):
    b, s = (n[:-2], n[-1]) if n[-2:] in ('_l', '_r') else (n, ''); L = s == 'l'
    TO13[k] = 0
    for i, w in {'Root': [(0, 1)], 'pelvis': [(0, 1)], 'spine_01': [(0, 0.35), (1, 0.65)], 'spine_02': [(1, 1)], 'spine_03': [(1, 1)], 'neck_01': [(1, 0.5), (2, 0.5)], 'head': [(2, 1)], 'clavicle': [(1, 1)], 'upperarm': [(3 if L else 5, 1)], 'thigh': [(7 if L else 9, 1)], 'calf': [(8 if L else 10, 1)], 'foot': [(11 if L else 12, 1)], 'ball': [(11 if L else 12, 1)]}.get(b, [(4 if L else 6, 1)]): TO13[k, i] = w

def comps(n, faces):
    p = list(range(n))
    def find(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for q in faces:
        a = find(q[0])
        for b in q[1:]: p[find(b)] = a
    return [find(i) for i in range(n)]
def lum(a): return a[..., :3] @ np.array([0.3, 0.59, 0.11])
def cover(size, t, tris, grow=3):
    """Where on a picture the given faces lie."""
    m = Image.new('L', size); d = ImageDraw.Draw(m)
    for q in tris: d.polygon([(t[i][0] * size[0], (1 - t[i][1]) * size[1]) for i in q], fill=255)
    return np.array(m.filter(ImageFilter.MaxFilter(grow * 2 + 1))) > 0
def dye(im, where, colour, flat=1.0, bright=1.7, wipe=(), accent=None, tie=None, smooth=0):
    """New colour, same folds. `wipe` are places (x, y, radius) whose print is removed first."""
    a = np.array(im.convert('RGBA'), float); H, W = a.shape[:2]; L = lum(a); ref = np.median(L[where])
    if smooth: k = where.astype(float); g = lambda z: np.array(Image.fromarray(np.clip(z, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(smooth)), float); L = g(L * k) / np.maximum(g(k * 255) / 255, 0.02)
    ref = np.median(L[where]); trim = (a[..., 0] > a[..., 2] + 30) & where
    for x, y, r in wipe: yy, xx = np.mgrid[0:H, 0:W]; k = (np.abs(xx / W - x) < r) & (np.abs(yy / H - y) < r); L = np.where(k, ref, L); trim &= ~k
    k = np.clip((L / max(ref, 1)) ** flat, 0.25, bright)[..., None]; out = hexc(colour) * k
    if tie: q = where & (a[..., 2] > a[..., 0] + 5) & (lum(a) > 45); q &= np.arange(H)[:, None] < H * 0.24; out = np.where(q[..., None], hexc(tie) * np.clip(lum(a) / 95, 0.6, 1.4)[..., None], out)
    if accent: out = np.where(trim[..., None], hexc(accent), out)
    a[..., :3] = np.where(where[..., None], np.clip(out, 0, 255), a[..., :3]); return Image.fromarray(a.astype('uint8'), 'RGBA')

WIPE = {'male_casualsuit02': [(0.56, 0.165, 0.075)], 'female_casualsuit01': [(0.79, 0.232, 0.09)], 'male_casualsuit04': [(0.558, 0.165, 0.075)], 'male_casualsuit06': [(0.53, 0.165, 0.13), (0.25, 0.14, 0.08), (0.74, 0.165, 0.03)], 'female_casualsuit02': [(0.79, 0.232, 0.09)]}
def art(kind, colour):
    """Small prints for shirts, drawn here."""
    S = 256; i = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(i); c = tuple(int(x) for x in hexc(colour)); C = S / 2
    if kind == 'star':
        d.ellipse([18, 18, S - 18, S - 18], outline=c, width=9); d.polygon([(C + np.sin(k * np.pi / 5) * (92 if k % 2 == 0 else 38), C - np.cos(k * np.pi / 5) * (92 if k % 2 == 0 else 38)) for k in range(10)], fill=c)
    if kind == 'wave':
        for r in (112, 84, 56, 28): d.arc([C - r, C - r + 24, C + r, C + r + 24], 200, 340, fill=c, width=13)
        d.ellipse([C - 13, C + 12, C + 13, C + 38], fill=c)
    return i

def curve(V, idx, x, y, side): k = idx[(np.abs(V[idx, 0] - x) < 0.35) & (np.abs(V[idx, 1] - y) < 0.35)]; return (V[k, 2].max() if side > 0 else V[k, 2].min()) if len(k) else 0
def drape(V, W, waist, colour):
    """The free end of a sari: from the right side of the waist over the chest and the left shoulder, then down the back."""
    body = np.where(W[:, [NAMES.index(n) for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'neck_01')]].sum(1) > 0.6)[0]; body = body[body < 13380]; J = lambda n: V[GROUPS[n][0][0]:GROUPS[n][0][1] + 1].mean(0); sh = J('joint-l-shoulder'); nk = J('joint-neck'); sx = sh[0] * 0.6 + nk[0] * 0.4; near = body[np.abs(V[body, 0] - sx) < 0.3]; top = V[near, 1].max() + 0.12; zc = V[near[np.argmax(V[near, 1])], 2]
    rows, C, A = [], 9, 26
    for i in range(A):
        k = i / (A - 1)
        if k < 0.5: s = k / 0.5; c = np.array([-1.25 + (sx + 1.25) * s ** 0.9, waist - 0.35 + (top - 0.3 - waist + 0.35) * s]); w = 1.45 - 0.5 * s; tilt = 0.8 - 0.35 * s; row = [(c[0] + (j / (C - 1) - 0.5) * 2 * w * 0.8, c[1] - (j / (C - 1) - 0.5) * 2 * w * tilt * -1, 1) for j in range(C)]
        elif k < 0.6: a = (k - 0.5) / 0.1; row = [(sx + (j / (C - 1) - 0.5) * 1.15, None, a) for j in range(C)]
        else: s = (k - 0.6) / 0.4; row = [(sx * (1 - s * 0.55) + (j / (C - 1) - 0.5) * (1.15 + 1.5 * s), top - 0.3 - s * (top - waist + 1.6), -1) for j in range(C)]
        q = []
        for x, y, sd in row:
            if y is None: th = np.pi * (0.12 + 0.76 * sd); q.append([x, top - 0.3 + 0.32 * np.sin(th), zc + 0.62 * np.cos(th)])
            else: q.append([x, y, curve(V, body, np.clip(x, -1.15, 1.15), y, sd) + sd * (0.14 + 0.05 * np.sin(x * 9))])
        rows.append(q)
    P = np.array(rows)
    for _ in range(5): P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25; P[:, 1:-1] = P[:, 1:-1] * 0.6 + (P[:, :-2] + P[:, 2:]) * 0.2
    P = P.reshape(-1, 3); near = np.argsort(((P[:, None] - V[body][None]) ** 2).sum(2), 1)[:, :5]; w = W[body][near].mean(1); f = []
    for i in range(A - 1):
        for j in range(C - 1): f.append([i * C + j, i * C + j + 1, (i + 1) * C + j + 1, (i + 1) * C + j])
    t = np.array([[j / (C - 1), i / (A - 1)] for i in range(A) for j in range(C)]); return P, w, f, t
def cloth(kind, a, b, w=256, h=256):
    """Sari, lungi and long shirt cloth: pleats, a border, small woven dots or checks."""
    y, x = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1); c = np.ones((h, w, 3)) * hexc(a)
    if kind == 'check': k = ((x * 18) % 1 < 0.3).astype(float) * 0.45 + ((y * 14) % 1 < 0.3) * 0.45; c = c * (1 - k[..., None]) + hexc(b) * k[..., None]
    if kind in ('sari', 'end'): dot = ((x * (34 if kind == 'sari' else 7)) % 1 - 0.5) ** 2 + ((y * 16) % 1 - 0.5) ** 2 < 0.022; c[dot] = hexc(b)
    edge = (y > 0.9) if kind == 'sari' else ((x < 0.1) | (x > 0.9) | (y > 0.88)) if kind == 'end' else (y > 0.955) if kind == 'shirt' else np.zeros_like(x, bool); c[edge] = hexc(b); c[edge & ((x * 40 % 1 < 0.35) if kind != 'end' else (y * 40 % 1 < 0.35))] *= 0.72
    fold = 1 + 0.13 * np.sin(x * (75 if kind == 'sari' else 38) * (1 if kind != 'end' else 0.5)) + 0.05 * np.sin(x * 190 + y * 5); return Image.fromarray(np.clip(c * fold[..., None], 0, 255).astype('uint8')).convert('RGBA')

def thin(pos, uv, bone, wei, idx, goal):
    """A lighter copy for crowds, made by Blender. Faces and hands keep more detail than cloth."""
    import bpy
    key = np.round(pos * 4000).astype(int); part = np.arange(len(pos)); u, first, inv = np.unique(np.c_[key], axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); T = inv[idx]; ok = (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2]); s = np.sort(T, 1); _, one = np.unique(s, axis=0, return_index=True); k = np.zeros(len(T), bool); k[one] = True; ok &= k; T, C = T[ok], idx[ok]
    me = bpy.data.meshes.new('p'); me.from_pydata(pos[first].tolist(), [], T.tolist()); lay = me.uv_layers.new(name='u'); lay.data.foreach_set('uv', uv[C.reshape(-1)].astype('float32').reshape(-1)); ob = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(ob); W = np.zeros((len(first), 13))
    for j in range(4): np.add.at(W, (np.arange(len(first)), bone[first, j]), wei[first, j])
    for b in range(13):
        g = ob.vertex_groups.new(name=str(b))
        for i in np.where(W[:, b] > 0.01)[0]: g.add([int(i)], float(W[i, b]), 'REPLACE')
    soft = ob.vertex_groups.new(name='soft')
    for i in range(len(first)): soft.add([i], float(0.35 if W[i, 2] > 0.5 else 1.0), 'REPLACE')
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1.0, goal / len(T)); m.vertex_group = 'soft'; m.vertex_group_factor = 1.0; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg); q = e.to_mesh(); n = len(q.vertices); P = np.empty(n * 3, 'float32'); q.vertices.foreach_get('co', P); P = P.reshape(-1, 3); L = np.empty(len(q.loops), 'int32'); q.loops.foreach_get('vertex_index', L); U = np.empty(len(q.loops) * 2, 'float32'); q.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); W2 = np.zeros((n, 14))
    for v in q.vertices:
        for g in v.groups: W2[v.index, g.group] = g.weight
    W2 = W2[:, :13]; F = L.reshape(-1, 3); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P)
    for j in range(3): np.add.at(N, F[:, j], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); c, at, back = np.unique(np.c_[L, np.round(U * 4096).astype(int)], axis=0, return_index=True, return_inverse=True); vi = L[at]; o4 = np.argsort(-W2[vi], 1)[:, :4]; w4 = np.take_along_axis(W2[vi], o4, 1); w4 /= np.maximum(w4.sum(1, keepdims=True), 1e-6); bpy.data.objects.remove(ob); return P[vi].astype(float), N[vi].astype(float), U[at].astype(float), o4, w4, back.reshape(-1, 3)

def trim(v, w, t, fs, field, limit):
    """Keeps the side of the cloth where `field` is below `limit`, with a clean edge. `fs` are (points, picture places)."""
    v, w, t, F = [list(q) for q in (v, w, t)] + [list(field)]; new = {}; out = []
    def mid(a, b):
        k = (limit - F[a[0]]) / (F[b[0]] - F[a[0]]); key = (min(a, b), max(a, b))
        if key not in new: A, B = np.array(v[a[0]]), np.array(v[b[0]]); v.append(A + (B - A) * k); w.append(np.array(w[a[0]]) * (1 - k) + np.array(w[b[0]]) * k); F.append(limit); t.append(np.array(t[a[1]]) * (1 - k) + np.array(t[b[1]]) * k); new[key] = (len(v) - 1, len(t) - 1)
        return new[key]
    for f, ft in fs:
        q = []; n = len(f); c = list(zip(f, ft))
        for i in range(n):
            a, b = c[i], c[(i + 1) % n]; ia, ib = F[a[0]] <= limit, F[b[0]] <= limit
            if ia: q.append(a)
            if ia != ib: q.append(mid(a, b))
        if len(q) >= 3: out.append(([x[0] for x in q], [x[1] for x in q]))
    return np.array(v), np.array(w), np.array(t), out

def build(name, o):
    lite = o.get('lite', False); V = shape(o); parts = []; hide = set(); solid = {}
    def swatch(c): solid.setdefault(c, len(solid)); return c
    if name in MORE: swatch('#ffffff') # things people hold point at this corner
    def add(kind, v, w, f, t, im, size): parts.append({'kind': kind, 'v': v, 'w': w, 'f': f, 't': np.asarray(t, float), 'im': im, 'size': size, 're': None}); return parts[-1]
    # what they wear
    for c in o['wear']:
        fit = Fit(MH / 'clothes' / c['cut'] / f"{c['cut']}.mhclo"); im = Image.open(next((MH / 'clothes' / c['cut']).glob('*diffuse.png'))).convert('RGBA').resize((1024, 1024)); v = fit.on(V); faces = [(q[1], q[2]) for q in fit.f]; co = comps(len(v), [f for f, _ in faces]); my = {k: np.mean([v[i, 1] for i in range(len(v)) if co[i] == k]) for k in set(co)}
        # shirts and trousers are separate pieces; everything above the belt belongs to the shirt
        belt = V[GROUPS['joint-pelvis'][0][0], 1] + 0.1; up = {k: my[k] > belt for k in my}; high = (lambda q: v[q[0], 1].mean() > belt + 0.55) if c.get('split') else (lambda q: up[co[q[0][0]]]); sets = [('top', [q for q in faces if high(q)]), ('bottom', [q for q in faces if not high(q)])]
        if c['cut'] == 'male_worksuit01': px = np.array(im.convert('RGB'), int); blue = lambda q: (lambda p: p.min() < 200)(px[min(1023, int((1 - fit.t[q[1]][:, 1].mean()) * 1024)), min(1023, int(fit.t[q[1]][:, 0].mean() * 1024))]); sets = [('top', [q for q in faces if not blue(q)]), ('bottom', [q for q in faces if blue(q)])]
        if c.get('only'): sets = [s for s in sets if s[0] == c['only']]
        sl, lg = c.get('sleeve'), c.get('leg'); aw = W53[:, [NAMES.index(x + '_' + z) for x in ('upperarm', 'lowerarm', 'hand') for z in 'lr']].sum(1); J2 = lambda n: V[GROUPS[n][0][0]:GROUPS[n][0][1] + 1].mean(0); sh, el = J2('joint-l-shoulder'), J2('joint-l-elbow'); kn, up1 = J2('joint-l-knee'), J2('joint-l-upper-leg'); ax = lambda X: X * [np.sign(X[:, :1]), np.ones((len(X), 1)), np.ones((len(X), 1))] if False else np.c_[np.abs(X[:, 0]), X[:, 1:]]
        cuts = {}; w0 = fit.weights(); wa = lambda W: W[:, [NAMES.index(x + '_' + z) for x in ('upperarm', 'lowerarm', 'hand') for z in 'lr']].sum(1)
        if sl == 'none': cuts['top'] = (lambda X, W: np.where(X[:, 1] > sh[1] - 1.6, np.abs(X[:, 0]) + (X[:, 1] - sh[1]) * 0.18, np.where(wa(W) > 0.3, 99, 0)), sh[0] - 0.02)
        if sl == 'short': cuts['top'] = (lambda X, W: np.where(wa(W) > 0.3, (ax(X) - sh) @ (el - sh) / ((el - sh) @ (el - sh)), -1), 0.6)
        if lg == 'shorts': cuts['bottom'] = (lambda X, W: -X[:, 1], -(up1[1] * 0.42 + kn[1] * 0.58))
        for k, (fn, lim) in cuts.items(): fit.hide -= set(np.where(fn(V, W53) > lim - 0.12)[0].tolist())
        tuck = V[GROUPS['helper-skirt'][0][0]:GROUPS['helper-skirt'][0][1] + 1, 1].max() if o.get('skirt') and not o['skirt'].get('kind') == 'shirt' else None
        fit.hide -= set() if not c.get('only') else {i for i in fit.hide if (V[i, 1] > belt) != (c['only'] == 'top')}; hide |= fit.hide
        for part, fs in sets:
            if 'shoes' in c['cut']: an = V[GROUPS['joint-l-ankle'][0][0], 1] + 0.3; fs = [q for q in fs if v[q[0], 1].mean() < an]
            if not fs: continue
            col = c.get('c') if 'shoes' in c['cut'] else c.get(part); m = cover(im.size, fit.t, [t for _, t in fs]); pic = im
            if col: pic = dye(im, m, col, c.get('flat', 1.0), c.get('bright', 1.7), WIPE.get(c['cut'], ()) if part == 'top' else (), c.get('accent'), c.get('tie'), c.get('smooth', 9 if part == 'top' and c['cut'] in ('female_elegantsuit01', 'male_casualsuit03') and name in MORE else 0))
            if part == 'top' and c.get('print'):
                x, y, r = WIPE[c['cut']][0]; k = art(c['print'], c.get('ink', '#ffffff')).resize((int(r * 1024 * 1.7),) * 2, Image.LANCZOS); k = k.rotate(-90) if c['cut'].startswith('female') else k; pic = pic.copy(); pic.alpha_composite(k, (int(x * 1024 - k.width / 2), int(y * 1024 - k.height / 2)))
            pic.putalpha(255); used = sorted({i for f, _ in fs for i in f}); v1, w1, t1 = v, w0, fit.t
            if part in cuts: fn, lim = cuts[part]; v1, w1, t1, fs = trim(v1, w1, t1, fs, fn(v1, w1), lim)
            if part == 'top' and tuck is not None: v1, w1, t1, fs = trim(v1, w1, t1, fs, -v1[:, 1], -(tuck - 0.4))
            p = add(part, v1, w1, [f for f, _ in fs], None, pic, (420, 420) if part == 'top' else (300, 360)); p['t'] = t1; p['ft'] = [t for _, t in fs]; p['re'] = fit.on; p['puff'] = c.get('puff', 0)
    # skirts, saris, lungis and long shirts grow out of the hidden helper skirt
    sk = o.get('skirt'); waist = V[GROUPS['joint-spine-4'][0][0]:GROUPS['joint-spine-4'][0][1] + 1, 1].mean()
    if sk:
        a, b = GROUPS['helper-skirt'][0]; f = [q[1] for q in BF if q[0] == 'helper-skirt']; low, high = V[a:b + 1, 1].min(), V[a:b + 1, 1].max(); cut = sk.get('to', 0); f = [q for q in f if (np.mean(V[q, 1]) - low) / (high - low) >= cut]; w = W53.copy(); ft, tt = [], []
        for q in f:
            u = [np.arctan2(V[i, 0], V[i, 2] - 0.1) / (2 * np.pi) + 0.5 for i in q]; u = [x + 1 if max(u) - x > 0.5 else x for x in u]; ft.append(list(range(len(tt), len(tt) + len(q)))); tt += [[x / 1.12, max(0.0, ((V[i, 1] - low) / (high - low) - cut) / (1 - cut))] for x, i in zip(u, q)]
        for i in range(a, b + 1): # both legs carry the cloth, more to the side they are on
            x = np.clip(V[i, 0] / 1.6, -1, 1) * 0.5 + 0.5; k = np.clip((high - V[i, 1]) / 2.2, 0, 1); kn = np.clip((V[GROUPS['joint-l-knee'][0][0], 1] + 0.8 - V[i, 1]) / 2.0, 0, 0.8); w[i] = 0
            for s, q in (('l', x), ('r', 1 - x)): w[i, NAMES.index(f'thigh_{s}')] = q * k * (1 - kn); w[i, NAMES.index(f'calf_{s}')] = q * k * kn
            w[i, NAMES.index('pelvis')] = 1 - k
        p = add('skirt', V, w, f, tt, cloth(sk['kind'], sk['a'], sk['b'], 384, 256), (384, 256)); p['ft'] = ft; p['re'] = lambda X: X; p['puff'] = sk.get('puff', 0.12)
        if not cut: hide |= {i for i in range(13380) if W53[i, [NAMES.index(n) for n in ('thigh_l', 'thigh_r', 'pelvis')]].sum() > 0.6}
    if o.get('sari'):
        v, w, f, t = drape(V, W53, waist, sk['a']); p = add('drape', v, w, f, t, cloth('end', sk['a'], sk['b'], 128, 384), (128, 384)); p['ft'] = f; p['thin'] = True
    # tight cloth, gloves, wraps and boots: parts of the free close-fitting helper suit
    for tg in o.get('tight', []):
        X, WX, cutp = list(V), list(W53), {}
        def clipq(q, U, lo, hi):
            c = list(zip(q, U))
            for sgn, lim2 in ((1, hi), (-1, -lo)):
                r2 = []
                for i in range(len(c)):
                    (a, ua), (b, ub) = c[i], c[(i + 1) % len(c)]; ia, ib = ua * sgn <= lim2, ub * sgn <= lim2
                    if ia: r2.append((a, ua))
                    if ia != ib:
                        k = (lim2 * sgn - ua) / (ub - ua); key = (min(a, b), max(a, b), sgn)
                        if key not in cutp: X.append(X[a] * (1 - k) + X[b] * k); WX.append(WX[a] * (1 - k) + WX[b] * k); cutp[key] = len(X) - 1
                        r2.append((cutp[key], lim2 * sgn))
                c = r2
                if len(c) < 3: return None
            return [i for i, _ in c]
        lim = tg['on']; bones = {'body': ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'neck_01'), 'arm': ('upperarm_l', 'upperarm_r'), 'fore': ('lowerarm_l', 'lowerarm_r'), 'thigh': ('thigh_l', 'thigh_r'), 'shin': ('calf_l', 'calf_r'), 'foot': ('foot_l', 'foot_r', 'ball_l', 'ball_r')}; f = []
        for q in BF:
            if q[0] != 'helper-tights': continue
            b = NAMES[int(np.argmax(W53[q[1]].sum(0)))]; k = next((a for a, l in bones.items() if b in l), None); lohi = lim.get(k)
            if lohi is None: continue
            if k == 'body': a, z = V[GROUPS['joint-pelvis'][0][0], 1] - 0.9, V[GROUPS['joint-neck'][0][0], 1]
            c = V[q[1]].mean(0)
            if k == 'body': u = (c[1] - a) / (z - a)
            else: s = 'l' if c[0] > 0 else 'r'; pa, pb = {'arm': ('shoulder', 'elbow'), 'fore': ('elbow', 'hand'), 'thigh': ('upper-leg', 'knee'), 'shin': ('knee', 'ankle'), 'foot': ('ankle', 'foot-1')}[k]; g2 = lambda n: V[GROUPS[f'joint-{s}-{n}'][0][0]:GROUPS[f'joint-{s}-{n}'][0][1] + 1].mean(0); pa, pb = g2(pa), g2(pb); u = (c - pa) @ (pb - pa) / ((pb - pa) @ (pb - pa))
            U = (V[q[1]][:, 1] - a) / (z - a) if k == 'body' else (V[q[1]] - pa) @ (pb - pa) / ((pb - pa) @ (pb - pa)); k3 = clipq(q[1], U, *lohi); f += [k3] if k3 else []
        if not f: print(name, 'nothing to wear at', lim); continue
        im = weave(tg.get('cloth', 'fold'), tg['c'], tg.get('b', '#ffffff')); tt, ft = [], []
        X, WX = np.array(X), np.array(WX)
        for q in f: ft.append(list(range(len(tt), len(tt) + len(q)))); tt += [((X[i, 0] * 0.23 + X[i, 2] * 0.11) % 1 * 0.9 + 0.05, X[i, 1] * 0.21 % 1 * 0.9 + 0.05) for i in q]
        for q in ft:
            for a in (0, 1):
                v0 = [tt[i][a] for i in q]
                if max(v0) - min(v0) > 0.5: 
                    for i in q: tt[i] = tuple((tt[i][b] - 0.9 if b == a and tt[i][b] > 0.5 else tt[i][b]) for b in (0, 1))
        p = add('tight', X, WX, f, tt, im, (90, 90)); p['ft'] = ft; p['puff'] = tg.get('puff', 0.05)
    if o.get('into'): # trousers end inside the boots
        kn, an = (V[GROUPS[f'joint-l-{q}'][0][0]:GROUPS[f'joint-l-{q}'][0][1] + 1].mean(0)[1] for q in ('knee', 'ankle')); y = kn + (an - kn) * (o['into'] + 0.12)
        for p in parts:
            if p['kind'] == 'bottom': v1, w1, t1, fs = trim(p['v'], p['w'], p['t'], list(zip(p['f'], p['ft'])), -np.asarray(p['v'])[:, 1], -y); p.update(v=np.array(v1), w=np.array(w1), t=np.array(t1), f=[q[0] for q in fs], ft=[q[1] for q in fs])
    # skin, taken from two pictures and mixed to the right tone
    one = lambda n: Image.open(next((MH / 'skins' / n).glob('*.png'))).convert('RGB').resize((2048, 2048)); s = o['skin']; A, B = np.array(one(s['a']), float), np.array(one(s['b']), float); sk1 = (A * (1 - s['mix']) + B * s['mix']) * hexc(s.get('tone', '#ffffff')) / 255; g = lum(sk1)[..., None]; r = sk1 / np.maximum(g, 1); md = np.median(r[900:1500, 1500:2000].reshape(-1, 3), 0); sk1 = np.clip(g * (md + (r - md) * 0.4 - (md - 1) * (1 - s.get('sat', 1.0))), 0, 255)
    BUVf = [(q[1], q[2]) for q in BF if q[0] == 'body']
    if o.get('beard') or o.get('tache') or o.get('lips'):
        J = lambda n: V[GROUPS[n][0][0]:GROUPS[n][0][1] + 1].mean(0); mo, ja, ey = J('joint-mouth'), J('joint-jaw'), J('joint-l-eye'); m = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(m); ml = Image.new('L', (1024, 1024)); dl = ImageDraw.Draw(ml); ly = V[[i for i in range(13380) if abs(V[i, 0]) < 0.12 and abs(V[i, 1] - mo[1]) < 0.5 and V[i, 2] > mo[2] - 0.3]]; lip = mo[1]
        for f, t in BUVf:
            c = V[f].mean(0); pts = [(BUV[i][0] * 1024, (1 - BUV[i][1]) * 1024) for i in t]
            if c[2] < ja[2] - 1.6 or c[1] > ey[1]: continue
            k = 0; ax = abs(c[0])
            if o.get('beard'): k = np.clip((lip + 0.45 - c[1]) / 0.3, 0, 1) * np.clip((c[1] - ja[1] + 0.75) / 0.4, 0, 1) if ax < 0.55 else np.clip((lip - 0.02 + (ax - 0.5) * 0.9 - c[1]) / 0.3, 0, 1) * np.clip((c[1] - ja[1] + 0.7) / 0.4, 0, 1)
            mou = np.exp(-((c[1] - lip) / 0.13) ** 2 - (ax / 0.27) ** 2)
            if o.get('tache') and ax < 0.42 and 0.12 < c[1] - lip < 0.36 and c[2] > ja[2]: k = max(k, 1.0)
            d.polygon(pts, fill=int(255 * k * (1 - min(1, mou * 1.6)))); 
            if c[2] > mo[2] - 0.2: dl.polygon(pts, fill=int(255 * min(1, mou * 1.3)))
        soft = lambda i, r: np.array(i.filter(ImageFilter.GaussianBlur(r)).resize((2048, 2048)), float)[..., None] / 255; k = soft(m, 5) * o.get('beard', o.get('tache', 0)) * (0.8 + 0.4 * np.random.default_rng(3).random((2048, 2048, 1))); sk1 = sk1 * (1 - k) + hexc(o.get('beardC', '#241d1c')) * k
        if o.get('lips'): k = soft(ml, 4) * 0.45; sk1 = sk1 * (1 - k) + hexc(o['lips']) * k
    skin = Image.fromarray(np.clip(sk1, 0, 255).astype('uint8')).convert('RGBA'); hd, hn = NAMES.index('head'), [i for i, n in enumerate(NAMES) if n[:-5] in ('index', 'middle', 'ring', 'pinky', 'thumb') or n[:4] == 'hand' or n[:-2] in ('hand',) or any(n.startswith(x) for x in ('index', 'middle', 'ring', 'pinky', 'thumb'))]; ft = [NAMES.index(n) for n in ('foot_l', 'foot_r', 'ball_l', 'ball_r')]
    if lite: # crowds use the light body
        fit = Fit(MH / 'proxymeshes' / o['lite'] / f"{o['lite']}.proxy"); v, w, bf, buv, re = fit.on(V), fit.weights(), [(q[1], q[2]) for q in fit.f], fit.t, fit.on; near = [set(r) for r in fit.r]; gone = [bool(r & hide) for r in near]
        keep = [q for q in bf if not all(gone[i] for i in q[0])]
    else: v, w, buv, re = V, W53, BUV, (lambda X: X); keep = [q for q in BUVf if not all(i in hide for i in q[0])]
    foot = lambda f: w[f][:, ft].sum(1).mean() > 0.6; shoe = o.get('shoe')
    for kind, test, size in (('head', lambda f: w[f, hd].mean() > 0.45, (400, 720)), ('hand', lambda f: w[f][:, hn].sum(1).mean() > 0.5, (256, 160)), ('skin', lambda f: True, (200, 260))):
        fs = [q for q in keep if test(q[0])]; keep = [q for q in keep if not test(q[0])]
        if (shoe or o.get('high')) and name in MORE and kind == 'skin': fs = [q for q in fs if not foot(q[0])]
        elif shoe and kind == 'skin': sh = [q for q in fs if foot(q[0])]; fs = [q for q in fs if not foot(q[0])]; q = add('shoe', v, w, [f for f, _ in sh], None, swatch(shoe), None); q['re'] = re
        if kind == 'head': # the inside of the mouth lies elsewhere on the picture and is hardly seen
            mid = lambda q: np.mean([buv[i] for i in q[1]], 0); isl = lambda q: (lambda u, y: 'head' if u >= 0.62 and y > 0.15 else 'skin' if y > 0.7 else 'mouth')(*mid(q)); box = [q for q in fs if isl(q) == 'mouth']; keep += [q for q in fs if isl(q) == 'skin']; fs = [q for q in fs if isl(q) == 'head']; q = add('mouth', v, w, [f for f, _ in box], None, swatch('#5a1f22'), None); q['re'] = re
        if kind == 'hand' and o.get('glove') and fs: p = add('glove', v, w, [f for f, _ in fs], None, swatch(o['glove']), None); p['re'] = re; p['puff'] = 0.035; continue
        if fs: p = add(kind, v, w, [f for f, _ in fs], buv, skin, size); p['ft'] = [t for _, t in fs]; p['re'] = re
    if not lite:
        for g, c in (('helper-upper-teeth', '#e9e2d3'), ('helper-lower-teeth', '#ddd5c5'), ('helper-tongue', '#a9484a')): p = add('mouth', V, W53, [q[1] for q in BF if q[0] == g], None, swatch(c), None); p['re'] = lambda X: X
    # hair, brows, lashes, eyes
    def attach(folder, n, kind, size, colour=None, bright=2.2, flat=0.9):
        d = MH / folder / n; fit = Fit(next(d.glob('*.mhclo'))); im = Image.open(next(iter(sorted(d.glob('*.png'))))).convert('RGBA'); im = im.resize((1024, 1024)) if im.width > 1024 else im
        if colour: a = np.array(im); m = a[..., 3] > 40; im = dye(im, m, colour, flat, bright)
        p = add(kind, fit.on(V), fit.weights(), [q[1] for q in fit.f], fit.t, im, size); p['ft'] = [q[2] for q in fit.f]; p['re'] = fit.on; p['alpha'] = True; return p
    hr = o.get('hair')
    if hr: p = attach('hair', hr['cut'], 'hair', (400, 400), hr['colour'], hr.get('bright', 2.0), hr.get('flat', 0.9)); p['w'] = np.where(np.arange(len(NAMES)) == hd, 1.0, 0.0)[None].repeat(len(p['v']), 0) if not hr.get('loose') else p['w']
    attach('eyebrows', o.get('brow', 'eyebrow001'), 'brow', (128, 64), o.get('browC', hr['colour'] if hr else '#1d1715'), 1.4)
    if not lite: attach('eyelashes', 'eyelashes02', 'lash', (96, 48), '#17110f', 1.2)
    fit = Fit(MH / 'eyes/low-poly/low-poly.mhclo'); p = add('eye', fit.on(V), fit.weights(), [q[1] for q in fit.f], fit.t, Image.open(MH / 'eyes/materials/brown_eye.png').convert('RGBA').resize((512, 512)), (96, 96)); p['ft'] = [q[2] for q in fit.f]; p['re'] = fit.on; p['im'].putalpha(255)
    if o.get('gear') or name in MORE:
        J = lambda n: V[GROUPS[n][0][0]:GROUPS[n][0][1] + 1].mean(0); vis = [i for i in range(13380) if i not in hide]; dressed = [p for p in parts if p['kind'] in ('top', 'bottom', 'tight', 'skirt')]; pick = lambda p: sorted({i for f in p['f'] for i in f}); cl = np.concatenate([V[vis]] + [p['v'][pick(p)] for p in dressed]); cw = np.concatenate([W53[vis]] + [p['w'][pick(p)] for p in dressed]); more = [np.concatenate(z) for z in zip(*[(sum(c * q[E[:, i]] for i, c in enumerate(k)), sum(c * w[E[:, i]] for i, c in enumerate(k))) for q, w, E in ((p['v'], p['w'], np.array([f[:3] for f in p['f']] + [[f[0], *f[2:4]] for f in p['f'] if len(f) > 3])) for p in dressed) for k in ((.5, .5, 0), (0, .5, .5), (.5, 0, .5), (1 / 3, 1 / 3, 1 / 3))])] if dressed else [cl[:0], cw[:0]] # points between the corners too, for things that lie on the cloth
        G = Fitter(V, W53, NAMES, J, np.concatenate([cl, more[0]]), np.concatenate([cw, more[1]])); G.lip = (V[GROUPS['helper-upper-teeth'][0][0]:GROUPS['helper-upper-teeth'][0][1] + 1, 1].min() + V[GROUPS['helper-lower-teeth'][0][0]:GROUPS['helper-lower-teeth'][0][1] + 1, 1].max()) / 2; G.waist = V[GROUPS['helper-skirt'][0][0]:GROUPS['helper-skirt'][0][1] + 1, 1].max()
        for g in [*o.get('gear', []), *([{'kind': 'knot', 'c': sk['a'], 'b': sk['b'], 'cloth': sk['kind']}] if sk and sk['kind'] != 'shirt' and not o.get('sari') else []), *([{'kind': 'shoes', 'c': shoe, 'sole': o.get('sole', '#f4f0e8')}] if shoe else []), *([{'kind': 'sandals', 'c': o['sandal']}] if o.get('sandal') else [])]:
            g = dict(g)
            for P, f, t, w, im, size in getattr(G, g.pop('kind'))(**g):
                if isinstance(w, str): k = NAMES.index(w); w = np.zeros((len(P), len(NAMES))); w[:, k] = 1
                p = add('gear', P, w, f, None, swatch(im) if isinstance(im, str) else im, size if not isinstance(im, str) else None)
                if p['size'] and im.mode == 'RGBA': low = np.array(im)[..., 3].min(); p['shine' if low > 150 else 'alpha'] = low < 250
                if p['size']: p['t'] = np.array([c for q in t for c in q], float); p['ft'] = [list(range(k * 4, k * 4 + 4)) for k in range(len(t))]
    # caps are built from rings around the head
    if o.get('cap'):
        c = o['cap']; hv = V[:13380][W53[:13380, hd] > 0.6]; top, ey = hv[:, 1].max(), V[GROUPS['joint-l-eye'][0][0]:GROUPS['joint-l-eye'][0][1] + 1].mean(0); y0 = ey[1] + 0.52; r = hv[np.abs(hv[:, 1] - y0) < 0.15]; zc, rz, rx = (r[:, 2].max() + r[:, 2].min()) / 2, (r[:, 2].max() - r[:, 2].min()) / 2 + (0.12 if name in CAST else 0.2), r[:, 0].max() + (0.13 if name in CAST else 0.21); P, f, col = [], {}, {}; N = 20
        prof = [(0, 1, 0), (0.28, 1.02, 0), (0.62, 1.24, 0.12), (0.8, 1.16, 0.2), (0.9, 0, 0.12)] if c['kind'] == 'peak' else [(-0.14, 1.03, 0), (0.22, 1.05, 0), (0.48, 0.93, 0), (0.66, 0.68, 0), (0.77, 0.34, 0), (0.8, 0, 0)]
        for h, k, tip in prof:
            for j in range(N): a = j / N * 2 * np.pi; P.append([np.sin(a) * rx * k, y0 + h + tip * np.cos(a), zc + np.cos(a) * rz * k])
        for i in range(len(prof) - 1): f.setdefault(c['band'] if c['kind'] == 'peak' and i == 0 else c['colour'], []).extend([[i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j] for j in range(N)])
        a0 = len(P); K = 10; back = -1 if c.get('back') else 1
        for q, (e, dy) in enumerate(((0, 0.02), (0.55, -0.2), (0.62, -0.26))):
            for j in range(K + 1): a = (j / K - 0.5) * 2.1; e2 = e * np.cos(a) ** 0.6; P.append([np.sin(a) * (rx + e2 * 0.3), y0 + dy * np.cos(a), zc + back * (np.cos(a) * rz + e2)])
        for q in range(2): f.setdefault(c['visor'], []).extend([[a0 + q * (K + 1) + j, a0 + q * (K + 1) + j + 1, a0 + (q + 1) * (K + 1) + j + 1, a0 + (q + 1) * (K + 1) + j] for j in range(K)])
        w1 = np.zeros((len(P), len(NAMES))); w1[:, hd] = 1
        for col1, fs in f.items(): add('cap', np.array(P), w1, fs, None, swatch(col1), None)
    # the picture: every piece cut to what is used and packed together
    S = 512 if lite else 1024; chunks = [p for p in parts if p['size'] and p['f']]
    for p in chunks: u = np.array([p['t'][i] for t in p['ft'] for i in t]); lo, hi = u.min(0), u.max(0); p['box'] = (lo[0], lo[1], max(hi[0] - lo[0], 1e-3), max(hi[1] - lo[1], 1e-3))
    k = 0.5 if lite else 1.0
    while True:
        x = y = rh = 0; ok = True; order = sorted(chunks, key=lambda p: -p['size'][1]); free = [(0, 24, S, S - 24)]
        for p in order:
            w1, h1 = max(16, int(p['size'][0] * k)), max(12, int(p['size'][1] * k)); fit = [q for q in free if q[2] >= w1 and q[3] >= h1]
            if not fit: ok = False; break
            q = min(fit, key=lambda q: min(q[2] - w1, q[3] - h1)); free.remove(q); p['at'] = (q[0], q[1], w1, h1); a, b = (q[0] + w1, q[1], q[2] - w1, h1), (q[0], q[1] + h1, q[2], q[3] - h1); c, d = (q[0] + w1, q[1], q[2] - w1, q[3]), (q[0], q[1] + h1, w1, q[3] - h1); free += [r for r in ((a, b) if max(a[2] * a[3], b[2] * b[3]) > max(c[2] * c[3], d[2] * d[3]) else (c, d)) if r[2] > 8 and r[3] > 8]
        if ok: break
        k *= 0.97
    sheet = Image.new('RGBA', (S, S), (128, 110, 100, 255)); G = 3
    for p in chunks:
        X, Y, w1, h1 = p['at']; W, H = p['im'].size; lo = p['box']; gx, gy = lo[2] / (w1 - 2 * G) * G, lo[3] / (h1 - 2 * G) * G; b = ((lo[0] - gx) * W, (1 - lo[1] - lo[3] - gy) * H, (lo[0] + lo[2] + gx) * W, (1 - lo[1] + gy) * H); im = p['im']
        if p.get('alpha'): # colour under the see-through parts, so edges do not turn dark
            r = np.array(im, float); al = r[..., 3:] / 255; bl = lambda z: np.array(Image.fromarray(np.clip(z, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(9)), float); q = bl(r[..., :3] * al) / np.maximum(bl(np.repeat(al * 255, 3, 2)) / 255, 0.02); r[..., :3] = np.where(al > 0.4, r[..., :3], np.clip(q, 0, 255)); im = Image.fromarray(r.astype('uint8'), 'RGBA')
        c = im.transform((w1, h1), Image.EXTENT, b, Image.BICUBIC) if (b[2] - b[0]) < w1 * 1.6 else im.transform((w1 * 3, h1 * 3), Image.EXTENT, b, Image.BILINEAR).resize((w1, h1), Image.LANCZOS)
        if not p.get('alpha') and not p.get('shine'): c.putalpha(255)
        sheet.paste(c, (X, Y)); p['uv'] = lambda t, X=X, Y=Y, w1=w1, h1=h1, lo=lo: ((X + G + (t[0] - lo[0]) / lo[2] * (w1 - 2 * G)) / S, (Y + G + (1 - (t[1] - lo[1]) / lo[3]) * (h1 - 2 * G)) / S)
    d = ImageDraw.Draw(sheet)
    for c, i in solid.items(): d.rectangle([i * 20, 0, i * 20 + 19, 23], fill=c)
    # one mesh
    M, at = hang(V, o.get('toon')); ground = 0; off = np.array([0, 0, -at[0][2]]); mats = np.array([M[n] for n in NAMES]); fk = {n: V + sum(target(f'expression/units/{o.get("mouth", "asian")}/{t}') * k for t, k in q.items()) for n, q in FACE.items()} if not lite else {}
    def place(v, w): h = np.c_[v, np.ones(len(v))]; T = np.einsum('ij,jkl->ikl', w / np.maximum(w.sum(1, keepdims=True), 1e-6), mats); return (np.einsum('ikl,il->ik', T, h)[:, :3] + off) / 10
    pos, nor, uv, bone, wei, idx, seen, morph = [], [], [], [], [], [], 0, {n: [] for n in fk}
    for p in parts:
        if not p['f']: continue
        w = p['w']; v = p['v']; used = np.array(sorted({i for f in p['f'] for i in f})); re = {i: k for k, i in enumerate(used)}; vv, ww = v[used], w[used]; tr = [];
        for q, f in enumerate(p['f']):
            t = p['ft'][q] if p.get('ft') else [0] * len(f)
            for j in range(1, len(f) - 1): tr.append(((re[f[0]], t[0]), (re[f[j]], t[j]), (re[f[j + 1]], t[j + 1])))
        P = place(vv, ww); T = np.array([[c[0] for c in t] for t in tr]); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); n = np.zeros_like(P)
        for j in range(3): np.add.at(n, T[:, j], fn)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        if p.get('puff'): P = P + n * p['puff'] / 10
        w13 = ww / np.maximum(ww.sum(1, keepdims=True), 1e-6) @ TO13; key = {}; ks = []
        for t in tr:
            for c in t:
                if c not in key: key[c] = seen + len(ks); ks.append(c)
            idx.append([key[c] for c in t])
        vi = np.array([c[0] for c in ks]); pos.append(P[vi]); nor.append(n[vi]); o4 = np.argsort(-w13[vi], 1)[:, :4]; w4 = np.take_along_axis(w13[vi], o4, 1); bone.append(o4); wei.append(w4 / w4.sum(1, keepdims=True))
        uv.append([p['uv'](p['t'][c[1]]) for c in ks] if p['size'] else [((solid[p['im']] * 20 + 10) / S, 12 / S)] * len(ks))
        for m, X in fk.items():
            if p['re'] and p['kind'] not in ('top', 'bottom', 'skirt', 'hand', 'skin', 'hair', 'shoe'): dlt = (place(p['re'](X)[used], ww) - place(vv, ww))[vi]; k = np.where(np.abs(dlt).max(1) > 1e-4)[0]; morph[m] += [(seen + i, dlt[i]) for i in k]
        seen += len(ks)
    pos, nor, uv, bone, wei, idx = np.concatenate(pos), np.concatenate(nor), np.concatenate([np.array(u) for u in uv]), np.concatenate(bone), np.concatenate(wei), np.array(idx)
    if o.get('crowd') and len(idx) > o['crowd']: pos, nor, uv, bone, wei, idx = thin(pos, uv, bone, wei, idx, o['crowd']); seen = len(pos); morph = {} if o.get('as') else morph; name = o.get('as', name)
    low = pos[:, 1].min(); pos[:, 1] -= low; off = off - np.array([0, low * 10, 0])
    wq = np.round(wei * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); at = (at + off) / 10; hy = pos[bone[:, 0] == 2][:, 1].max(); assert seen < 65536, seen
    head = {'n': seen, 't': len(idx), 'at': at.round(4).tolist(), 'tall': round(float(hy), 3), 'faces': {m: len(q) for m, q in morph.items()}}; pad = lambda b: b + b'\0' * (-len(b) % 4); hj = pad(json.dumps(head, separators=(',', ':')).encode() + b' ' * 0); hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4)
    blob = struct.pack('<I', len(hj)) + hj + pad((pos / 2.5 * 32767).round().astype('<i2').tobytes()) + pad((nor * 127).round().astype('i1').tobytes()) + pad((uv * 65535).round().clip(0, 65535).astype('<u2').tobytes()) + bone.astype('u1').tobytes() + wq.astype('u1').tobytes() + pad(idx.astype('<u2').tobytes())
    for m, q in morph.items(): blob += pad(np.array([i for i, _ in q], '<u2').tobytes()) + pad((np.array([x for _, x in q]).reshape(-1, 3) / 0.1 * 32767).round().clip(-32767, 32767).astype('<i2').tobytes())
    (OUT / f'{name}.dat').write_bytes(gzip.compress(blob, 9, mtime=0)); sheet.save(OUT / f'{name}.webp', quality=80, method=4); print(name, seen, 'points', len(idx), 'faces', (OUT / f'{name}.dat').stat().st_size // 1024, '+', (OUT / f'{name}.webp').stat().st_size // 1024, 'KB', 'tall', head['tall'], flush=True)

for n, o in {**CAST, **MORE}.items():
    if (n in ONLY) if ONLY else n in CAST: build(n, o)
