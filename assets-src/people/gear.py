"""Hats, scarves, belts, bags and armour for the people, built around each person's own measurements.
Every maker returns pieces: (points, faces, corner places on the picture or None, bone or weights, picture or colour, size on the sheet). Decimetres, y up, the person looks along +z, their left is +x."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
rgb = lambda h: tuple(int(v) for v in hexc(h))
S0 = '#c4cad2'


def weave(kind, a, b='#ffffff', w=256, h=128):
    """Small cloth and material pictures, drawn here."""
    y, x = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1); c = np.ones((h, w, 3)) * hexc(a); n = np.random.default_rng(len(a) + w).random((h, w, 1))
    if kind == 'gamcha': k = ((x * 26) % 1 < 0.42) * 0.42 + ((y * 9) % 1 < 0.42) * 0.42; c = c * (1 - k[..., None]) + hexc(b) * k[..., None]
    if kind == 'fold': c *= (1 + 0.16 * np.sin(y * 30 + np.sin(x * 9) * 1.6) + 0.06 * np.sin(y * 71 + x * 13))[..., None]
    if kind == 'straw': c *= (0.86 + 0.2 * ((y * 15) % 1) + 0.1 * np.sin(x * 210 + (y * 15 // 1) * 2))[..., None]
    if kind == 'camo':
        for q, col in enumerate((b, '#2f3526', '#7d7a56')):
            f = sum(np.sin(x * (9 + 5 * i) * (1 + q * 0.3) + i * 2.1 + q * 4 + 2 * np.sin(y * (7 + 3 * i) + q)) * np.cos(y * (8 + 4 * i) + i + q * 2) for i in range(3)); c = np.where((f > 0.85)[..., None], hexc(col), c)
    if kind == 'knit': c *= (0.9 + 0.16 * np.abs(np.sin(x * 120)) * (0.7 + 0.3 * np.sin(y * 90)))[..., None]
    if kind == 'stripe': k = (x * 10 % 1 < 0.5)[..., None]; c = np.where(k, c, hexc(b))
    if kind == 'hair': c *= (0.86 + 0.2 * np.sin(x * 160 + np.sin(y * 9 + x * 30) * 1.4) * np.sin(x * 47 + y * 6) + 0.12 * (n[..., 0] - 0.5))[..., None]
    if kind == 'jamdani': k = (((x * 12) % 1 - 0.5) ** 2 + ((y * 5) % 1 - 0.5) ** 2 * 1.4 < 0.05) | (y > 0.9) | (y < 0.08); c = np.where(k[..., None], hexc(b), c)
    return Image.fromarray(np.clip(c * (0.95 + 0.1 * n), 0, 255).astype('uint8')).convert('RGBA')


def grid(rows, closed=False):
    """A sheet of points: rows of equal length. Returns points, faces and places on the picture."""
    P = np.array(rows, float); A, C = P.shape[:2]; f, t = [], []; n = C if closed else C - 1
    for i in range(A - 1):
        for j in range(n): k = (j + 1) % C; f.append([i * C + j, i * C + k, (i + 1) * C + k, (i + 1) * C + j]); t.append([(j / n, 1 - i / (A - 1)), ((j + 1) / n, 1 - i / (A - 1)), ((j + 1) / n, 1 - (i + 1) / (A - 1)), (j / n, 1 - (i + 1) / (A - 1))])
    return P.reshape(-1, 3), f, t


def tube(path, r, n=8, flat=1.0):
    """A soft rope along a path; `r` is one radius or one per point. `flat` squeezes it."""
    P = np.array(path, float); r = np.broadcast_to(r, len(P)); T = np.gradient(P, axis=0); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-6); u = np.array([0, 1.0, 0]) if abs(T[0, 1]) < 0.9 else np.array([1.0, 0, 0]); rows = []
    for p, t, q in zip(P, T, r): s = np.cross(t, u); s /= np.linalg.norm(s); u = np.cross(s, t); a = np.arange(n) / n * 2 * np.pi; rows.append(p + q * (np.cos(a)[:, None] * s * flat + np.sin(a)[:, None] * u))
    return grid(rows, True)


def block(c, s, rnd=0.25, r=(0, 0, 0), n=10):
    """A box with round edges."""
    rows = []; e = rnd * 2 + 0.02
    pw = lambda v: np.sign(v) * np.abs(v) ** e
    for i in range(n + 1):
        b = (i / n - 0.5) * np.pi; a = (np.arange(16) + 0.5) / 16 * 2 * np.pi; rows.append(np.c_[pw(np.cos(b)) * pw(np.cos(a)), np.full(16, pw(np.sin(b))), pw(np.cos(b)) * pw(np.sin(a))])
    P, f, t = grid([q[::-1] for q in rows], True); P = P * np.array(s) / 2; x, y, z = np.radians(r); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    R = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return P @ R.T + np.array(c), f, t


class Fitter:
    """Knows the size of one person, with clothes on."""
    def __init__(self, V, W, names, J, cloud, cw):
        self.V, self.W, self.N, self.J = V, W, names, J; g = lambda *n: [names.index(x) for x in n]; b = np.arange(13380); hd = W[b, names.index('head')] > 0.6; self.head = V[b[hd]]
        t = cw[:, g('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'neck_01')].sum(1) > 0.75; self.torso, self.tw = cloud[t], cw[t]; low = cw[:, g('pelvis', 'spine_01', 'spine_02', 'spine_03', 'thigh_l', 'thigh_r')].sum(1) > 0.75; self.hips = cloud[low]; self.eye = J('joint-l-eye'); self.top = self.head[:, 1].max(); self.brow = self.eye[1] + 0.33
        near = self.head[np.abs(self.head[:, 1] - self.brow - 0.2) < 0.18]; self.zc = (near[:, 2].max() + near[:, 2].min()) / 2; self.neck = J('joint-neck'); self.chin = self.head[np.abs(self.head[:, 0]) < 0.15][:, 1].min(); self.lip = J('joint-mouth')[1]
    def ring(self, cloud, c, y, n=28, tol=0.35, pad=0.06, y2=None):
        """How far the body reaches at a height, all the way round. `y2` is the height at the back."""
        out = []; A = np.arctan2(cloud[:, 0] - c[0], cloud[:, 2] - c[1]); D = np.hypot(cloud[:, 0] - c[0], cloud[:, 2] - c[1])
        for j in range(n):
            a = j / n * 2 * np.pi - np.pi; h = y + ((y2 if y2 is not None else y) - y) * (1 - np.cos(a)) / 2; d = np.abs((A - a + np.pi) % (2 * np.pi) - np.pi); q = np.where((d < 0.16) & (np.abs(cloud[:, 1] - h) < tol))[0]; out.append((D[q].max() if len(q) else np.nan, h, a))
        r = np.array([q[0] for q in out]); ok = ~np.isnan(r); r = np.interp(np.arange(n), np.arange(n)[ok], r[ok], period=n) if ok.any() else np.ones(n)
        for _ in range(3): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)
        r = (np.roll(r, 1) + r * 2 + np.roll(r, -1)) / 4 + pad; return np.array([[c[0] + np.sin(a) * q, h, c[1] + np.cos(a) * q] for q, (_, h, a) in zip(r, out)])
    def hold(self, P, k=6):
        """Weights for something that lies on the clothes."""
        d = ((P[:, None] - self.torso[None]) ** 2).sum(2); return self.tw[np.argsort(d, 1)[:, :k]].mean(1)
    def shell(self, prof, n=26, lift=0.0):
        """Rings around the head: (height over the brow, how wide, extra at the front, tilt back)."""
        h = self.ring(self.head, (0, self.zc), self.brow + 0.2, n, 0.3, 0.1); rx, rz = np.abs(h[:, 0]).max(), (h[:, 2].max() - h[:, 2].min()) / 2; a = np.arange(n) / n * 2 * np.pi - np.pi
        return [np.c_[np.sin(a) * rx * k, self.brow + y + t * np.cos(a), self.zc + np.cos(a) * rz * k + np.maximum(np.cos(a), 0) * f * k] for y, k, f, t in prof], rx, rz

    # ---- on the head
    def straw(self, c='#e2bf74', **o):
        r, rx, rz = self.shell([(0.05, 2.35, 0, 0), (0.1, 2.36, 0, 0), (0.42, 1.65, 0, 0), (0.78, 1.05, 0, 0), (1.12, 0.5, 0, 0), (1.32, 0.04, 0, 0)]); P, f, t = grid(r, True); P2, f2, t2 = grid([r[0] - [0, 0.0, 0], r[1] * [0.45, 1, 0.45] + [0, 0.3, self.zc * 0.55]], True); im = weave('straw', c); strap = self.brow - 1.0
        return [(P, f, t, 'head', im, (200, 100)), (P2, f2, t2, 'head', '#a5813f', None), (*tube([(np.sin(a) * rx * 1.04, self.brow + 0.1 - np.cos(a) * 0 - 1.75 * (1 - abs(np.sin(a))) ** 0.6 if np.cos(a) > 0 else self.brow + 0.1, self.zc + max(np.cos(a), 0) * 0.35) for a in np.linspace(-np.pi / 2, np.pi / 2, 14)], 0.035, 6), 'head', '#7a3b2a', None)]
    def turban(self, c='#f1e6cf', b='#d8322a', **o):
        out = []; im = weave('fold', c)
        for y, k, tilt, r in ((0.08, 1.06, 0.18, 0.26), (0.36, 1.07, -0.1, 0.27), (0.62, 0.98, 0.14, 0.27), (0.86, 0.8, -0.06, 0.26)):
            h, rx, rz = self.shell([(y, k, 0, tilt)]); a = np.arange(26) / 26 * 2 * np.pi - np.pi; path = h[0] + np.c_[0 * a, 0.05 * np.sin(a * 2 + y * 9), 0 * a]; path = np.r_[path, path[:1]]; out.append((*tube(path, r, 9, 0.8), 'head', im, (200, 60)))
        r, rx, rz = self.shell([(0.8, 0.85, 0, 0), (1.08, 0.62, 0, 0), (1.2, 0.02, 0, 0)]); out.append((*grid(r, True), 'head', c, None)); s = [(-rx * 0.5 - 0.12 * i, self.brow + 0.15 - i * 0.42, self.zc - rz * 1.12 - 0.1 - 0.05 * i) for i in range(7)]; out.append((*grid([[(x - 0.28, y, z - 0.02), (x, y - 0.03, z - 0.1), (x + 0.28, y, z)] for x, y, z in s]), 'head', im, (60, 60))); return out
    def band(self, c='#d8322a', tails=True, **o):
        r, rx, rz = self.shell([(0.12, 1.02, 0, 0.1), (0.16, 1.06, 0, 0.1), (0.4, 1.05, 0, 0.1), (0.44, 1.0, 0, 0.1)]); im = weave('fold', c, w=128, h=64); out = [(*grid(r, True), 'head', im, (120, 32))]
        if tails:
            z = self.zc - rz * 1.03; out.append((*block((0, self.brow + 0.16, z - 0.1), (0.34, 0.3, 0.24), 0.45), 'head', c, None))
            for s, l in ((-1, 7), (1, 6)): out.append((*grid([[(s * (0.08 + 0.09 * i) + d, self.brow + 0.1 - 0.3 * i, z - 0.16 - 0.1 * np.sin(i * 0.9 + s)) for d in (-0.16, 0, 0.16)] for i in range(l)]), 'head', im, (40, 60)))
        return out
    def bucket(self, c='#4f7a4a', **o): r, rx, rz = self.shell([(-0.28, 1.72, 0.1, 0), (-0.26, 1.74, 0.1, 0), (0.16, 1.1, 0, 0), (0.24, 1.08, 0, 0), (0.86, 0.98, 0, 0), (1.0, 0.86, 0, 0), (1.02, 0.02, 0, 0)]); r2 = [r[0], r[2] * [0.97, 1, 0.97] + [0, 0, self.zc * 0.03]]; return [(*grid(r, True), 'head', weave(o.get('cloth', 'fold'), c, o.get('b', '#2f3526')), (200, 100)), (*grid(r2, True), 'head', c, None)]
    def beanie(self, c='#3a3f8f', b='#ffd45e', **o): r, rx, rz = self.shell([(0.06, 1.02, 0, 0.12), (0.1, 1.09, 0, 0.12), (0.38, 1.09, 0, 0.12), (0.42, 1.03, 0, 0.1), (0.8, 0.96, 0, 0), (1.08, 0.66, 0, -0.05), (1.22, 0.25, 0, -0.1), (1.24, 0.02, 0, -0.1)]); return [(*grid(r[:4], True), 'head', weave('knit', b), (160, 32)), (*grid(r[3:], True), 'head', weave('knit', c), (160, 80))]
    def helmet(self, c='#4f6a3a', strap='#22251c', cloth='camo', b='#6f7a4a', **o):
        r, rx, rz = self.shell([(-0.35, 1.1, 0, 0.42), (-0.33, 1.22, 0, 0.42), (0.1, 1.2, 0, 0.12), (0.55, 1.12, 0, 0), (0.9, 0.86, 0, 0), (1.12, 0.45, 0, 0), (1.17, 0.02, 0, 0)]); out = [(*grid(r, True), 'head', weave(cloth, c, b), (240, 130))]; g, _, _ = self.shell([(0.2, 1.23, 0, 0.1), (0.24, 1.26, 0, 0.1), (0.4, 1.24, 0, 0.08), (0.44, 1.19, 0, 0.08)]); out.append((*grid(g, True), 'head', strap, None))
        for s in (-1, 1): out.append((*tube([(s * rx * 1.02, self.brow - 0.2, self.zc + 0.1), (s * rx * 0.98, self.brow - 0.9, self.zc + 0.25), (s * rx * 0.55, self.chin + 0.1, self.zc + 0.62), (0, self.chin - 0.06, self.zc + 0.8)], 0.06, 6, 0.4), 'head', strap, None))
        if o.get('goggles'): out += self.shades(o['goggles'], up=0.62, big=True)
        return out
    def moto(self, c='#d8322a', b='#ffffff', visor='#141824', open=False, **o):
        """A full motorcycle helmet with a painted stripe; `open` lifts the visor."""
        w, h = 512, 256; im = Image.new('RGBA', (w, h), (*rgb(c), 255)); d = ImageDraw.Draw(im); X = lambda a: ((a / 360 + 0.5) % 1) * w
        for s in (-1, 1): d.polygon([(w / 2 + s * 30, 0), (w / 2 + s * 66, 0), (w / 2 + s * 150, h), (w / 2 + s * 96, h)], fill=(*rgb(b), 255)); d.line([(w / 2 + s * 78, 0), (w / 2 + s * 168, h)], fill=(*rgb(o.get('line', '#181a22')), 255), width=6)
        if o.get('no'): d.ellipse([-34, h * 0.35, 34, h * 0.35 + 68], fill=(*rgb(b), 255))
        n = 30
        prof = [(-1.62, 0.78, 0.5, -0.1), (-1.5, 0.98, 0.52, -0.08), (-1.1, 1.13, 0.42, 0), (-0.5, 1.22, 0.24, 0), (0.1, 1.25, 0.14, 0), (0.6, 1.17, 0.08, 0), (0.95, 0.92, 0, 0), (1.18, 0.55, 0, 0), (1.25, 0.02, 0, 0)]; r, rx, rz = self.shell(prof, n); P, f, t = grid(r, True); f2, t2, C = [], [], n
        for q, uv in zip(f, t):
            i, j = q[0] // C, q[0] % C; a = (j + 0.5) / n * 360 - 180
            if i in (2, 3, 4) and abs(a) < 62: continue
            f2.append(q); t2.append(uv)
        out = [(P, f2, t2, 'head', im, (260, 150))]; rows = []
        for y, k, fr, ti in ((-1.12, 1.13, 0.44, 0), (-0.8, 1.21, 0.36, 0), (-0.4, 1.26, 0.26, 0), (0.1, 1.27, 0.18, 0), (0.62, 1.18, 0.1, 0)): a = np.linspace(-1.12, 1.12, 15); rows.append(np.c_[np.sin(a) * rx * k, np.full(15, self.brow + y), self.zc + np.cos(a) * rz * k + np.maximum(np.cos(a), 0) * fr * k])
        rows = np.array(rows)
        if open: c0 = np.array([0, self.brow - 0.1, self.zc]); q = rows - c0; ca, sa = np.cos(-0.95), np.sin(-0.95); rows = np.stack([q[..., 0] * 1.02, q[..., 1] * ca - q[..., 2] * sa, q[..., 1] * sa + q[..., 2] * ca], -1) * 1.03 + c0
        out.append((*grid(rows), 'head', visor, None)); return out
    # ---- hard helmets for motorcycles. Their pictures have an alpha of 214: the riding game draws those places shiny.
    def _egg(self, prof):
        """A smooth shell around the head. Returns point(angle, height, how far out). Rows of prof: height over the brow, how wide, extra at the front."""
        _, rx, rz = self.shell([(0, 1, 0, 0)]); Y, K, F = np.array(prof, float).T; m = np.gradient(K, Y); fine = np.linspace(Y[0], Y[-1], 90); i = np.clip(np.searchsorted(Y, fine) - 1, 0, len(Y) - 2); h = Y[i + 1] - Y[i]; t = (fine - Y[i]) / h
        kk = (1 + 2 * t) * (1 - t) ** 2 * K[i] + t * (1 - t) ** 2 * h * m[i] + t * t * (3 - 2 * t) * K[i + 1] + t * t * (t - 1) * h * m[i + 1]; kk[-1] = K[-1]; ff = np.interp(fine, Y, F); slope = np.gradient(kk, fine) * rx
        def at(a, y, out=0.0):
            k, f, d = np.interp(y, fine, kk), np.interp(y, fine, ff), np.interp(y, fine, slope); l = np.sqrt(1 + d * d); c = np.maximum(np.cos(a), 0); return np.stack(np.broadcast_arrays(np.sin(a) * (rx * k + out / l), self.brow + y - d / l * out, self.zc + np.cos(a) * (rz * k + out / l) + c ** 1.5 * f), -1)
        self.rx, self.rz = rx, rz; return at
    def _shine(self, paint, c, size=(768, 384)):
        """The picture of a shell: x is the angle (middle = front), y the height. `paint` draws on it."""
        w, h = size; im = Image.new('RGB', (w, h), rgb(c)); d = ImageDraw.Draw(im); paint(d, w, h); im = im.filter(ImageFilter.GaussianBlur(0.7)); q = np.array(im, float); y, x = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1); q *= (1.06 - 0.3 * np.clip((y - 0.55) / 0.45, 0, 1) ** 1.5)[..., None]; q += 26 * np.exp(-((y - 0.2) / 0.07) ** 2)[..., None] * (0.6 + 0.4 * np.cos((x - 0.42) * 6.28))[..., None]; q = np.clip(q, 0, 255).astype('uint8'); return Image.fromarray(np.dstack([q, np.full((h, w), 214, 'uint8')]), 'RGBA')
    def _bump(self, at, a0, a1, y0, y1, h, c, n=(9, 7)):
        """A raised piece on the shell, soft at its edges."""
        rows = [[at(a0 + (a1 - a0) * u, y0 + (y1 - y0) * v, h * min(1, 4.5 * min(u, 1 - u, v, 1 - v)) ** 0.5 - 0.01) for u in np.linspace(0, 1, n[0])] for v in np.linspace(0, 1, n[1])]; return (*grid(rows), 'head', c, None)
    def _edge(self, at, pts, r, c, out=0.0, flat=1.0): return (*tube([at(a, y, out) for a, y in pts], r, 6, flat), 'head', c, None)
    def _paint(self, art, b, line):
        """The drawings on the helmets. The myna, the star, the lines of light, the cracked egg and the belt of the law."""
        def myna(d, w, h):
            for s in (-1, 1):
                X = lambda a, y: (w / 2 + s * a * w / 360, h * (1 - y)); d.polygon([X(28, 1), X(62, 1), X(120, 0.62), X(178, 0.5), X(178, 0.3), X(118, 0.36), X(84, 0.5)], fill=rgb(b)); d.polygon([X(70, 1), X(80, 1), X(128, 0.7), X(178, 0.6), X(178, 0.56), X(124, 0.64)], fill=rgb(line)); d.polygon([X(74, 0.5), X(116, 0.36), X(136, 0.33), X(100, 0.2), X(70, 0.24)], fill=rgb('#1c1e26')); x, y = X(98, 0.36); d.ellipse([x - 17, y - 13, x + 17, y + 13], fill=rgb('#ffc531')); d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=rgb('#1c1e26'))
            d.rectangle([w / 2 - 15, 0, w / 2 + 15, h * 0.36], fill=rgb(b)); d.rectangle([w / 2 - 4, 0, w / 2 + 4, h * 0.36], fill=rgb(line))
        def star(d, w, h):
            for x, y, r in ((w * 0.5, h * 0.17, 44), (w * 0.2, h * 0.42, 30), (w * 0.8, h * 0.42, 30), (w * 0.02, h * 0.36, 50), (w * 1.02, h * 0.36, 50), (w * 0.3, h * 0.2, 16), (w * 0.7, h * 0.2, 16)): d.polygon([(x + np.sin(i * np.pi / 5) * (r if i % 2 == 0 else r * 0.45), y - np.cos(i * np.pi / 5) * (r if i % 2 == 0 else r * 0.45)) for i in range(10)], fill=rgb(b))
            for k in (0, 1): d.line([(0, h * (0.72 + k * 0.07)), (w, h * (0.72 + k * 0.07))], fill=rgb(b if k else line), width=9)
        def light(d, w, h):
            for s in (-1, 1):
                X = lambda a, y: (w / 2 + s * a * w / 360, h * (1 - y))
                for q in (0, 1, 2): d.line([X(12 + q * 13, 1), X(26 + q * 15, 0.78 - q * 0.02), X(90, 0.7 - q * 0.075), X(140, 0.52 - q * 0.075), X(180, 0.52 - q * 0.075)], fill=rgb(line), width=6 - q)
                d.line([X(70, 0.12), X(110, 0.2), X(180, 0.2)], fill=rgb(line), width=4)
        def egg(d, w, h):
            R = np.random.default_rng(4)
            for _ in range(90): x, y = R.random() * w, R.random() * h; r = 1 + R.random() * 2.4; d.ellipse([x - r, y - r, x + r, y + r], fill=rgb('#e0c49e'))
            for x0, y0, y1 in ((w * 0.56, 0.02, 0.62), (w * 0.2, 0.1, 0.5)):
                q = [(x0 + (18 if i % 2 else -14) + R.integers(-5, 6), h * (y0 + (y1 - y0) * i / 8)) for i in range(9)]; d.line(q, fill=rgb('#4a3426'), width=5)
                for i in (2, 4, 6): d.line([q[i], (q[i][0] - 26, q[i][1] + 12)], fill=rgb('#4a3426'), width=3)
        def law(d, w, h):
            d.rectangle([0, h * 0.5, w, h * 0.66], fill=rgb(b)); d.rectangle([0, h * 0.66, w, h * 0.69], fill=rgb('#f4c21e')); x, y, r = w / 2, h * 0.36, 26; d.ellipse([x - 34, y - 34, x + 34, y + 34], fill=rgb(b)); d.polygon([(x + np.sin(i * np.pi / 5) * (r if i % 2 == 0 else r * 0.45), y - np.cos(i * np.pi / 5) * (r if i % 2 == 0 else r * 0.45)) for i in range(10)], fill=rgb('#f4c21e'))
        def flame(d, w, h):
            for k, col, up in ((0, b, 0.0), (1, line, 0.13)):
                q = [(0, h)] + [(w * i / 26, h * (0.86 - (0.42 if i % 2 else 0.12) * (0.7 + 0.3 * np.sin(i * 2.1)) + up)) for i in range(27)] + [(w, h)]; d.polygon(q, fill=rgb(col))
        return {'myna': myna, 'star': star, 'light': light, 'egg': egg, 'law': law, 'flame': flame}[art]
    def helmet_full(self, c='#d8322a', b='#ffffff', line='#1c1e26', visor='#10141f', art='myna', open=False, glow=None, trim='#14161c', **o):
        """A full helmet: chin bar, visor on pivots (`open` lifts it), vents, a small wing at the back."""
        at = self._egg([(-1.72, 0.98, 0.3), (-1.5, 1.1, 0.5), (-1.0, 1.21, 0.46), (-0.4, 1.27, 0.26), (0.2, 1.275, 0.14), (0.62, 1.18, 0.07), (0.95, 0.95, 0.02), (1.17, 0.6, 0), (1.27, 0.02, 0)]); A, y0, y1 = 1.14, -0.98, 0.4; n = 46
        ang = np.unique(np.r_[np.linspace(-np.pi, np.pi, n + 1), -A, A].round(4)); ang = np.array([a for a in ang if abs(abs(a) - A) < 1e-3 or abs(abs(a) - A) > 0.07]); ys = np.r_[-1.72, -1.66, -1.45, -1.22, y0, -0.75, -0.5, -0.25, 0.0, 0.2, y1, 0.58, 0.74, 0.88, 1.0, 1.1, 1.18, 1.24, 1.27]; P = np.array([at(ang, y) for y in ys]); C = len(ang); f, t = [], []
        for i in range(len(ys) - 1):
            for j in range(C - 1):
                if ys[i] >= y0 - 1e-6 and ys[i + 1] <= y1 + 1e-6 and ang[j] >= -A - 1e-3 and ang[j + 1] <= A + 1e-3: continue
                f.append([i * C + j, i * C + j + 1, (i + 1) * C + j + 1, (i + 1) * C + j]); u = lambda a: (a / np.pi + 1) / 2; v = lambda y: (y - ys[0]) / (ys[-1] - ys[0]); t.append([(u(ang[j]), v(ys[i])), (u(ang[j + 1]), v(ys[i])), (u(ang[j + 1]), v(ys[i + 1])), (u(ang[j]), v(ys[i + 1]))])
        out = [(P.reshape(-1, 3), f, t, 'head', self._shine(self._paint(art, b, line), c), (420, 210))]; e = 4.0; port = [(np.sign(np.cos(q)) * abs(np.cos(q)) ** (2 / e) * (A + 0.02), (y0 + y1) / 2 + np.sign(np.sin(q)) * abs(np.sin(q)) ** (2 / e) * ((y1 - y0) / 2 + 0.02)) for q in np.linspace(0, 2 * np.pi, 41)]; out.append(self._edge(at, port, 0.1, trim)); out.append(self._edge(at, [(a, -1.7) for a in np.linspace(-np.pi, np.pi, 33)], 0.085, trim)); back = [[at(a, y, -0.16) for a in np.linspace(-A - 0.25, A + 0.25, 17)] for y in (y0 - 0.2, y0 + 0.12)]; out.append((*grid(back), 'head', '#22242c', None))
        # the visor, narrow at its pivots, with a picture of sky and street in it
        w, h = 256, 128; q = np.zeros((h, w, 3)); yy, xx = np.mgrid[0:h, 0:w] / np.array([h, w]).reshape(2, 1, 1); q[:] = hexc(visor); q += (np.clip(0.52 - yy, 0, 1)[..., None] * 1.5) * (hexc('#8fc4e8') * 0.55 if not glow else hexc(glow) * 0.5); band = np.clip(1 - np.abs((xx * 1.0 + yy * 0.5) % 1 - 0.42) / 0.05, 0, 1) + np.clip(1 - np.abs((xx + yy * 0.5) % 1 - 0.52) / 0.018, 0, 1); q += band[..., None] * 60; im = Image.fromarray(np.dstack([np.clip(q, 0, 255), np.full((h, w), 214)]).astype('uint8'), 'RGBA')
        W = 1.36; rows = []
        for v in np.linspace(0, 1, 9):
            r = []
            for u in np.linspace(-1, 1, 21): k = 1 - abs(u) ** 5 * 0.62; m = -0.2; lo, hi = m + (y0 - 0.06 - m) * k, m + (y1 + 0.08 - m) * k; r.append(at(u * W, lo + (hi - lo) * v, 0.1 + 0.02 * np.sin(v * np.pi)))
            rows.append(r)
        rows = np.array(rows); hinge = at(W, -0.2, 0.1)
        if open: g = np.radians(-62); ca, sa = np.cos(g), np.sin(g); o0 = np.array([0, hinge[1], hinge[2]]); r = rows - o0; rows = np.stack([r[..., 0] * 1.04, r[..., 1] * ca - r[..., 2] * sa, r[..., 1] * sa + r[..., 2] * ca], -1) + o0; rows[..., 1] += 0.05
        out.append((*grid(rows), 'head', im, (150, 80)));
        if glow: out.append((*tube(rows[0], 0.05, 5), 'head', glow, None))
        for s in (-1, 1): p = at(s * W, -0.2, 0.12); out.append((*block(p, (0.16, 0.46, 0.46), 0.42, (0, 0, 0)), 'head', trim, None)); out.append((*block(p + [s * 0.07, 0, 0], (0.1, 0.24, 0.24), 0.45), 'head', b if not glow else glow, None))
        out += [self._bump(at, -0.34, 0.34, -1.42, -1.14, 0.09, trim), *[self._bump(at, *sorted((s * 0.5, s * 0.86)), -1.4, -1.2, 0.06, trim, (7, 5)) for s in (-1, 1)], *[self._bump(at, *sorted((s * 0.24, s * 0.62)), 0.62, 0.86, 0.12, c) for s in (-1, 1)], *[self._bump(at, *sorted((s * 0.3, s * 0.56)), 0.6, 0.68, 0.15, trim, (6, 4)) for s in (-1, 1)]]
        wing = [[at(np.pi + a, 0.62 + dy, d) for a in np.linspace(-0.85, 0.85, 13)] for dy, d in ((0.14, -0.02), (0.1, 0.16), (-0.02, 0.3), (-0.08, 0.28), (-0.12, 0.1), (-0.2, -0.02))]; out.append((*grid(wing), 'head', trim, None)); return out
    def helmet_open(self, c='#ffffff', b='#1f3f7a', line='#f4c21e', art='law', peak='#1c1e26', low=-1.0, strap='#22242c', trim='#14161c', goggles=None, **o):
        """A helmet with an open face, a peak and a strap under the chin."""
        at = self._egg([(low - 0.05, 1.17, 0), (-0.5, 1.23, 0.03), (0.15, 1.245, 0.08), (0.6, 1.16, 0.06), (0.95, 0.93, 0.02), (1.18, 0.58, 0), (1.28, 0.02, 0)]); A = 1.2; y1 = 0.24; n = 46
        ang = np.unique(np.r_[np.linspace(-np.pi, np.pi, n + 1), -A, A].round(4)); ang = np.array([a for a in ang if abs(abs(a) - A) < 1e-3 or abs(abs(a) - A) > 0.07]); ys = np.unique(np.r_[low - 0.05, low, np.linspace(low, y1, 6), 0.42, 0.6, 0.76, 0.9, 1.02, 1.12, 1.2, 1.25, 1.28].round(4)); P = np.array([at(ang, y) for y in ys]); C = len(ang); f, t = [], []
        for i in range(len(ys) - 1):
            for j in range(C - 1):
                if ys[i + 1] <= y1 + 1e-6 and ang[j] >= -A - 1e-3 and ang[j + 1] <= A + 1e-3: continue
                f.append([i * C + j, i * C + j + 1, (i + 1) * C + j + 1, (i + 1) * C + j]); u = lambda a: (a / np.pi + 1) / 2; v = lambda y: (y - ys[0]) / (ys[-1] - ys[0]); t.append([(u(ang[j]), v(ys[i])), (u(ang[j + 1]), v(ys[i])), (u(ang[j + 1]), v(ys[i + 1])), (u(ang[j]), v(ys[i + 1]))])
        out = [(P.reshape(-1, 3), f, t, 'head', self._shine(self._paint(art, b, line), c), (400, 200))]; rim = [(a, low - 0.03) for a in np.linspace(A + 0.12, 2 * np.pi - A - 0.12, 19)] + [(-A - 0.02, low + 0.12), (-A, low * 0.5), (-A, y1 - 0.16), (-A + 0.1, y1 - 0.02)] + [(a, y1) for a in np.linspace(-A + 0.25, A - 0.25, 11)] + [(A - 0.1, y1 - 0.02), (A, y1 - 0.16), (A, low * 0.5), (A + 0.02, low + 0.12), (A + 0.12, low - 0.03)]; out.append(self._edge(at, rim, 0.085, trim))
        inner = [[at(a, y, -0.18) for a in np.linspace(A - 0.12, 2 * np.pi - A + 0.12, 17)] for y in (low, y1)]; out.append((*grid(inner[::-1]), 'head', '#2a2c36', None))
        if peak:
            rows = []
            for k in np.linspace(0, 1, 6): rows.append([at(a, 0.36 - 0.02 * k, 0.02) + np.array([0, -0.16 * k * k + 0.05 * k - 0.1 * k * (a / 1.05) ** 2, 0.86 * k * np.cos(a * 0.9)]) for a in np.linspace(-1.05, 1.05, 17)])
            top = np.array(rows); out.append((*grid(top[::-1]), 'head', peak, None)); out.append((*grid(top - [0, 0.07, 0]), 'head', '#14161c', None)); out.append((*tube(top[-1] - [0, 0.035, 0], 0.045, 5), 'head', peak, None))
            for s in (-1, 1): out.append((*block(at(s * 1.02, 0.36, 0.05), (0.14, 0.2, 0.2), 0.45), 'head', S0, None))
        for s in (-1, 1): p = at(s * (A + 0.15), low + 0.1, -0.05); out.append((*tube([p, (s * self.rx * 0.9, self.chin + 0.35, self.zc + 0.4), (s * self.rx * 0.5, self.chin + 0.02, self.zc + 0.66), (0, self.chin - 0.08, self.zc + 0.78)], 0.065, 6, 0.45), 'head', strap, None))
        if goggles:
            e = self.eye; w = 0.74; zf = self.head[(np.abs(self.head[:, 0]) < 0.12) & (np.abs(self.head[:, 1] - e[1]) < 0.15)][:, 2].max() + 0.1; ew = self.rx; ring = lambda m, d: [(w * m * np.sign(np.cos(q)) * abs(np.cos(q)) ** 0.62, e[1] + 0.02 + 0.31 * m * np.sign(np.sin(q)) * abs(np.sin(q)) ** 0.7 + (0.07 * max(0, 1 - abs(np.cos(q)) * 4) if np.sin(q) < 0 else 0), zf + d - (abs(w * m * np.cos(q)) / ew) ** 2 * 0.62) for q in np.linspace(0, 2 * np.pi, 33)[:-1]]
            out.append((*grid([ring(1.0, -0.2), ring(1.12, -0.12), ring(1.12, 0.03), ring(1.0, 0.09), ring(0.92, 0.05)], True), 'head', '#1c1e26', None)); q = np.zeros((64, 128, 3)); yy, xx = np.mgrid[0:64, 0:128] / np.array([64, 128]).reshape(2, 1, 1); q[:] = hexc(goggles); q += np.clip(0.5 - yy, 0, 1)[..., None] * 150; q += (np.clip(1 - np.abs(xx + yy * 0.5 - 0.42) / 0.06, 0, 1) * 90)[..., None]; im = Image.fromarray(np.dstack([np.clip(q, 0, 255), np.full((64, 128), 214)]).astype('uint8'), 'RGBA'); out.append((*grid([ring(0.93, 0.05), ring(0.6, 0.07), ring(0.05, 0.08)], True), 'head', im, (70, 40)))
            a0 = 0.95; out.append((*grid([[at(a, y, 0.06) for a in np.linspace(a0, 2 * np.pi - a0, 27)] for y in (-0.42, -0.4, -0.18, -0.16)][::1]), 'head', '#3a3d4a', None))
        return out
    def shades(self, c='#16181f', up=0.0, big=False, frame='#101218', round=False, **o):
        """Glasses on the nose, or pushed up on the head."""
        out = []; e = self.eye; z = self.head[(np.abs(self.head[:, 0]) < 0.12) & (np.abs(self.head[:, 1] - e[1] + 0.05) < 0.15)][:, 2].max() + 0.03; w, h = (0.37, 0.29) if big else (0.31, 0.24); y = e[1] + up - 0.02; z -= up * 0.35; ew = np.abs(self.head[np.abs(self.head[:, 1] - e[1]) < 0.2][:, 0]).max()
        for s in (-1, 1):
            a = np.linspace(0, 2 * np.pi, 19)[:-1]; pw = lambda v, k: np.sign(v) * np.abs(v) ** k; k = 1.0 if round else 0.7; bend = lambda x, y2, d: (x, y2, z + d - (np.abs(x) / ew) ** 2 * 0.42); cx = s * max(e[0] * 1.04, w * 1.12); rows = [[bend(cx + pw(np.cos(q), k) * w * m, y + pw(np.sin(q), k) * h * m, d) for q in a[::s]] for m, d in ((1.1, -0.05), (1.1, 0.05), (0.93, 0.06), (0.9, 0.03))]; out.append((*grid(rows, True), 'head', frame, None)); out.append((*grid([rows[3], [bend(cx, y, 0.07)] * 18], True), 'head', c, None))
            out.append((*tube([(s * ew * 0.93, y + 0.05, z - 0.36), (s * ew * 1.0, y + 0.05, z - 0.8), (s * ew * 0.97, y + 0.02, z - 1.45)], 0.035, 5), 'head', frame, None))
        out.append((*tube([(-0.14, y + 0.06, z + 0.02), (0, y + 0.09, z + 0.05), (0.14, y + 0.06, z + 0.02)], 0.035, 5), 'head', frame, None))
        if big: r, rx, rz = self.shell([(self.eye[1] + up - self.brow - 0.12, 1.07, 0, 0), (self.eye[1] + up - self.brow + 0.12, 1.07, 0, 0)]); r = [q[[j for j in range(26) if np.cos(j / 26 * 2 * np.pi - np.pi) < 0.72]] for q in r]; out.append((*grid(r), 'head', frame, None))
        return out
    def mask(self, c='#2a2440', b=None, **o):
        """Cloth over nose and mouth."""
        rows = []
        for y, k in ((self.eye[1] - 0.32, 1.0), (self.eye[1] - 0.7, 1.05), (self.chin + 0.25, 1.02), (self.chin - 0.12, 0.9), (self.chin - 0.5, 0.8)): h = self.ring(self.head if y > self.chin - 0.2 else self.V[:13380][self.W[:13380, self.N.index('neck_01')] > 0.4], (0, self.zc), max(y, self.chin + 0.02) if y > self.chin - 0.2 else y, 26, 0.25, 0.09); h[:, 1] = y; rows.append(h)
        return [(*grid(rows[::-1], True), 'head', weave('fold', c), (160, 80))]
    def mohawk(self, c='#7b5cff', b='#c8ff5a', **o):
        out = []; r, rx, rz = self.shell([(0, 1, 0, 0)]); im = weave('fold', c, w=64, h=128)
        for i in range(9): a = np.radians(8 + i * 17); base = np.array([0, self.brow + np.sin(a) * (self.top - self.brow) * 0.98, self.zc + np.cos(a) * rz * 0.95]); n = np.array([0, np.sin(a), np.cos(a)]); l = 0.62 + 0.5 * np.sin(np.pi * (i + 1.5) / 11); t = np.array([0, np.cos(a), -np.sin(a)]); out.append((*grid([[base + n * l * k + t * (l * 0.35 * k * k + d * w) + np.array([x * w, 0, 0]) for x, d in ((-0.16, 0), (-0.05, 0.2), (0.05, 0.2), (0.16, 0), (0.05, -0.2), (-0.05, -0.2))] for k, w in ((-0.05, 1), (0.4, 0.95), (0.8, 0.55), (1, 0.05))], True), 'head', im, (40, 50)))
        return out
    def bun(self, c='#1d1620', b='#ffc531', **o): r, rx, rz = self.shell([(0, 1, 0, 0)]); p = (0, self.brow + 0.78, self.zc - rz * 0.98); return [(*block(p, (0.95, 0.9, 0.85), 0.5), 'head', weave('fold', c), (60, 40)), (*tube([(p[0] + np.cos(a) * 0.42, p[1] + np.sin(a) * 0.42, p[2] + 0.26) for a in np.linspace(0, 2 * np.pi, 15)], 0.09, 6), 'head', b, None)]
    def horns(self, c='#e8dcb8', **o): r, rx, rz = self.shell([(0, 1, 0, 0)]); return [(*tube([(s * (rx * 0.9 + 0.55 * np.sin(k * 1.5)), self.brow + 0.7 + k * 1.0, self.zc + 0.2 + 0.2 * k) for k in np.linspace(0, 1, 7)], np.linspace(0.22, 0.02, 7), 8), 'head', c, None) for s in (-1, 1)]

    # ---- on the body
    def scarf(self, c='#d8322a', b='#ffffff', cloth='gamcha', tails=2, long=1.0, **o):
        n = self.neck; im = weave(cloth, c, b); a = np.linspace(0, 2 * np.pi, 27); base = self.ring(self.torso, (0, n[2]), n[1] - 0.02, 26, 0.35, 0.02, n[1] + 0.35); base = np.r_[base, base[:1]]; mid = base.copy(); d = np.hypot(mid[:, 0], mid[:, 2] - n[2]); k = np.clip(d, 0.62, 0.98) / d; mid[:, 0] *= k; mid[:, 2] = n[2] + (mid[:, 2] - n[2]) * k; P, f, t = tube(mid + [0, 0.12, 0], 0.24 + 0.04 * np.sin(a * 3), 9, 0.75); out = [(P, f, t, self.hold(P), im, (180, 48))]
        for s in ([-1, 1][:tails] if tails else []):
            rows = []
            for i in range(9): y = n[1] - 0.1 - i * 0.36 * long; x = s * (0.42 + 0.03 * i); z = max([self.torso[(np.abs(self.torso[:, 0] - x - q) < 0.28) & (np.abs(self.torso[:, 1] - y) < 0.35)][:, 2].max(initial=-9) for q in (-0.2, 0.2)]); z = z if z > -5 else rows[-1][1][2] - 0.13; ww = 0.2 + 0.16 * min(1, i / 3); sx = 0.06 * np.sin(i * 1.1 + s); rows.append([(x - ww + sx, y + 0.05, z + 0.08), (x - ww * 0.4 + sx, y, z + 0.15), (x + ww * 0.2 + sx, y, z + 0.11 + 0.05 * np.sin(i * 1.7)), (x + ww + sx, y + 0.03, z + 0.1)])
            P, f, t = grid(rows); out.append((P, f, t, self.hold(P), im, (56, 130)))
        return out
    def crest(self, art='myna', c='#f4efe2', b='#1c1e26', a='#ffc531', y=-1.75, w=2.3, h=2.3, **o):
        """A sewn badge on the back of a jacket. `y` is measured from the neck."""
        S = 256; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); C, B, A = (*rgb(c), 255), (*rgb(b), 255), (*rgb(a), 255); mid = S / 2; word = lambda t, yy, k, f: d.text((mid, yy), t, font=ImageFont.truetype('arialbd.ttf', k), fill=f, anchor='mm')
        if art != 'law': d.ellipse([6, 6, 250, 250], fill=C); d.ellipse([16, 16, 240, 240], fill=B); d.ellipse([22, 22, 234, 234], fill=C)
        if art == 'myna': d.polygon([(40, 150), (96, 112), (130, 104), (168, 118), (196, 160), (226, 196), (168, 178), (120, 184), (78, 172)], fill=B); d.ellipse([70, 70, 136, 132], fill=B); d.polygon([(74, 92), (40, 104), (76, 112)], fill=A); d.polygon([(84, 86), (124, 82), (118, 104), (90, 104)], fill=A); d.ellipse([92, 86, 108, 102], fill=B); d.polygon([(120, 140), (176, 142), (200, 172), (150, 164)], fill=C); word('47', 212, 40, B)
        if art == 'star': d.polygon([(mid + np.sin(i * np.pi / 5) * (92 if i % 2 == 0 else 41), mid + 6 - np.cos(i * np.pi / 5) * (92 if i % 2 == 0 else 41)) for i in range(10)], fill=A); d.ellipse([mid - 22, mid - 16, mid + 22, mid + 28], fill=B)
        if art == 'bull': d.polygon([(92, 98), (164, 98), (156, 160), (144, 206), (112, 206), (100, 160)], fill=B); d.line([(96, 104), (56, 96), (38, 62), (44, 42)], fill=B, width=17, joint='curve'); d.line([(160, 104), (200, 96), (218, 62), (212, 42)], fill=B, width=17, joint='curve'); d.polygon([(106, 126), (122, 134), (108, 140)], fill=A); d.polygon([(150, 126), (134, 134), (148, 140)], fill=A); d.ellipse([114, 184, 142, 212], outline=A, width=6)
        if art == 'zero': d.ellipse([70, 46, 186, 210], outline=B, width=26); d.line([(60, 214), (196, 42)], fill=A, width=14)
        if art == 'egg': d.ellipse([78, 58, 178, 194], fill=(255, 252, 244, 255), outline=B, width=7); d.line([(80, 124), (102, 140), (116, 118), (134, 142), (150, 120), (176, 134)], fill=B, width=7); word('100', 214, 30, B)
        if art == 'law': d.rounded_rectangle([4, 84, 252, 172], 14, fill=B); d.rounded_rectangle([10, 90, 246, 166], 10, outline=A, width=5); word('HIGHWAY', 114, 40, C); word('POLICE', 148, 30, A)
        T = self.torso; cy = self.neck[1] + y; rows = []
        for v in np.linspace(0.5, -0.5, 13):
            r = []
            for u in np.linspace(0.5, -0.5, 13):
                X, Y = u * w, cy + v * h; k = np.exp(-(((T[:, 0] - X) ** 2 + (T[:, 1] - Y) ** 2) / 0.05)) * (T[:, 2] < self.neck[2] + 0.2); n = np.argsort(-k)[:40]; z = np.sort(T[n, 2])[:14].mean(); r.append((X, Y, z))
            rows.append(r)
        R = np.array(rows); z = R[..., 2]
        for _ in range(3): q = np.pad(z, 1, 'edge'); z = np.minimum(z, (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4)
        R[..., 2] = z - 0.055; P, f, t = grid(R); return [(P, f, t, self.hold(P), im, (120, 120))]
    def knot(self, c='#f1e6cf', b='#c9a25a', cloth='check', **o):
        """The rolled waist of a lungi, with its knot in front."""
        y = self.waist - 0.28; r = self.ring(self.torso, (0, self.J('joint-pelvis')[2]), y, 30, 0.3, 0.05, y + 0.12); r = np.r_[r, r[:1]]; a = np.arange(31); im = weave('gamcha' if cloth == 'check' else 'fold', c, b); P, f, t = tube(r + np.c_[0 * a, 0.04 * np.sin(a * 1.3), 0 * a], 0.2 + 0.03 * np.sin(a * 2.1), 8, 0.6); z = r[15][2]
        return [(P, f, t, self.hold(P), im, (160, 36)), (*block((0.12, y - 0.02, z + 0.1), (0.62, 0.46, 0.34), 0.5, (0, 0, 18)), 'pelvis', im, (40, 30)), (*grid([[(0.05 + 0.06 * i + d * (0.16 + 0.05 * i), y - 0.2 - 0.3 * i, z + 0.12 + 0.03 * i + 0.05 * abs(d)) for d in (-1, -0.3, 0.3, 1)] for i in range(5)]), 'pelvis', im, (40, 60))]
    def belt(self, c='#3a2a22', buckle='#d8b45a', y=0.0, h=0.32, cloth=None, tail=False, **o):
        p = self.J('joint-pelvis')[1] + 0.35 + y; mid = self.hips[np.abs(self.hips[:, 1] - p) < 0.3][:, 2]; rows = [self.ring(self.hips, (0, (mid.max() + mid.min()) / 2), p + d, 30, 0.16, q, p + d + 0.1) for d, q in ((-h / 2, 0.03), (-h / 2 + 0.03, 0.1), (h / 2 - 0.03, 0.1), (h / 2, 0.03))]; P, f, t = grid(rows, True); w = self.hold(P); out = [(P, f, t, w, weave(cloth, c, buckle) if cloth else c, (180, 30) if cloth else None)]; z = rows[1][15][2]
        if buckle and not cloth: B = block((0, p, z + 0.03), (0.42, h * 1.15, 0.1), 0.2); out.append((*B, 'pelvis', buckle, None))
        if tail:
            for s in (-1, 1): P, f, t = grid([[(-1.0 + s * 0.1 * i + x, p - 0.1 - 0.36 * i, z * 0.72 + 0.12 + 0.05 * i) for x in (-0.18, 0, 0.18)] for i in range(6 + s)]); out.append((P, f, t, 'pelvis', weave(cloth or 'fold', c, buckle or '#ffffff'), (36, 90)))
        return out
    def pack(self, c='#6a4a2f', b='#4a3220', s=1.0, roll=None, **o):
        y = self.J('joint-spine-2')[1] - 0.15; z = self.torso[(np.abs(self.torso[:, 0]) < 0.6) & (np.abs(self.torso[:, 1] - y) < 0.7)][:, 2].min(); im = weave('fold', c); out = [(*block((0, y, z - 0.55 * s), (2.5 * s, 3.1 * s, 1.15 * s), 0.28), 'spine_03', im, (120, 90)), (*block((0, y - 0.55 * s, z - 1.15 * s), (1.8 * s, 1.3 * s, 0.5 * s), 0.3), 'spine_03', im, (70, 50)), (*block((0, y + 1.35 * s, z - 0.55 * s), (2.55 * s, 0.75 * s, 1.3 * s), 0.35), 'spine_03', b, None)]
        if roll: out.append((*tube([(x, y + 2.0 * s, z - 0.5 * s) for x in np.linspace(-1.45 * s, 1.45 * s, 8)], [0.05] + [0.42 * s] * 6 + [0.05], 10), 'spine_03', weave('stripe', roll, b), (90, 40)))
        return out + self.straps(b)
    def straps(self, c, x=0.78, w=0.2):
        out = []
        for s in (-1, 1):
            top, low = self.neck[1] - 0.2, self.J('joint-spine-3')[1] - 0.2; P0 = []
            for k in np.linspace(0, 1, 10): y = top - (top - low) * k; u = s * x * (1 + 0.95 * max(0, k - 0.35) ** 1.6 * 2); q = self.torso[(np.abs(self.torso[:, 0] - u) < 0.24) & (np.abs(self.torso[:, 1] - y) < 0.3)]; P0.append((u, y, (q[:, 2].max() if len(q) else P0[-1][2] - 0.3) + 0.08))
            q = self.torso[np.abs(self.torso[:, 0] - s * x) < 0.25]; hi = q[np.argmax(q[:, 1])]; path = [(s * x, hi[1] - 0.6, q[:, 2].min() * 0.55), (s * x, hi[1] + 0.05, hi[2] - 0.2), (s * x, hi[1] + 0.1, hi[2] + 0.1), *P0[1:]]; P, f, t = grid([[(a - w, b, z), (a, b + 0.02, z + 0.04), (a + w, b, z)] for a, b, z in path]); out.append((P, f, t, self.hold(P), c, None))
        return out
    def plates(self, c='#38482c', b='#22261c', cloth='fold', pouches=3, **o):
        """A soft armour vest that follows the chest, with pockets."""
        top, low = self.neck[1] - 0.75, self.J('joint-pelvis')[1] + 0.75; c0 = (0, self.J('joint-spine-2')[2]); rows = [self.ring(self.torso, c0, y, 34, 0.3, p) for y, p in ((low, 0.06), (low + 0.05, 0.22), (low + 0.8, 0.24), ((top + low) / 2, 0.26), (top - 0.5, 0.26), (top - 0.05, 0.2), (top, 0.05))]; P, f, t = grid(rows, True); im = weave(cloth, c, b); out = [(P, f, t, self.hold(P), im, (240, 120))]; z = rows[2][0][2]
        for i in range(pouches): x = (i - (pouches - 1) / 2) * 0.72; r = rows[2]; k = np.argmin(np.abs(r[:, 0] - x) + (r[:, 2] < 0) * 9); out.append((*block((x, low + 0.62, r[k, 2] + 0.14), (0.6, 0.85, 0.36), 0.25, (0, np.degrees(np.arctan2(x, 2.2)), 0)), 'spine_02', b, None))
        return out + self.straps(b, 0.82, 0.3)
    def sash(self, c='#d8322a', b='#ffd45e', cloth='jamdani', **o):
        """One band from the left shoulder to the right hip, round the back too."""
        rows = []; y1, y0 = self.neck[1] - 0.05, self.J('joint-pelvis')[1] + 0.45
        for k in np.linspace(0, 1, 33):
            a = k * 2 * np.pi; side = np.cos(a); x = 0.95 * np.cos(a) if True else 0; y = (y1 + y0) / 2 + (y1 - y0) / 2 * np.cos(a); fr = np.sin(a); q = self.torso[(np.abs(self.torso[:, 0] - x) < 0.35) & (np.abs(self.torso[:, 1] - y) < 0.35)]
            z = (q[:, 2].max() if fr > 0 else q[:, 2].min()) if len(q) else 0; z = z * min(1, abs(fr) * 2.2); x2 = x + (0.4 * (1 if side > 0 else -1) * max(0, abs(side) - 0.85) / 0.15); rows.append([(x2 - 0.2 * fr, y - 0.24, z + np.sign(fr) * 0.1), (x2, y, z + np.sign(fr) * 0.13), (x2 + 0.2 * fr, y + 0.24, z + np.sign(fr) * 0.1)])
        P, f, t = grid(rows); return [(P, f, t, self.hold(P), weave(cloth, c, b), (60, 200))]
    def chain(self, c='#e8b93a', drop=1.1, r=0.055, charm=True, **o):
        path = []
        for k in np.linspace(0, 1, 25): a = (k - 0.5) * 2 * np.pi; y = self.neck[1] + 0.3 - drop * (0.5 + 0.5 * np.cos(a)) ** 1.4; q = self.ring(self.torso, (0, self.neck[2]), y, 24, 0.25, 0.07); j = int(round(((a + np.pi) % (2 * np.pi)) / (2 * np.pi) * 24)) % 24; p = q[j]; w = np.clip(np.hypot(p[0], p[2] - self.neck[2]), 0, 0.62 + 0.75 * (0.5 + 0.5 * np.cos(a))); path.append((np.sin(a) * w, y, self.neck[2] + np.cos(a) * w if np.cos(a) < 0.55 else p[2]))
        P, f, t = tube(path, r, 6); out = [(P, f, t, self.hold(P), c, None)]
        if charm: p = path[12]; out.append((*block((p[0], p[1] - 0.18, p[2] + 0.04), (0.32, 0.36, 0.08), 0.5), 'spine_03', c, None))
        return out
    def quiver(self, c='#8a5a34', b='#f1ede4', **o):
        y = self.J('joint-spine-2')[1]; z = self.torso[np.abs(self.torso[:, 1] - y) < 0.6][:, 2].min() - 0.35; ax = np.array([-0.42, 1.0, 0.0]); ax /= np.linalg.norm(ax); C = np.array([0.1, y - 0.2, z]); out = [(*tube([C + ax * k for k in (-1.5, -1.48, 1.45, 1.5)], [0.05, 0.4, 0.46, 0.4], 12), 'spine_03', weave('fold', c), (60, 60))]
        for i in range(5): p = C + ax * 1.2 + np.array([np.cos(i * 1.3) * 0.2, 0, np.sin(i * 1.3) * 0.2]); out += [(*tube([p, p + ax * 1.15], 0.04, 5), 'spine_03', '#b98a52', None), (*block(p + ax * 1.15, (0.22, 0.42, 0.05), 0.3, (0, i * 40, 22)), 'spine_03', b if i % 2 else '#d8322a', None)]
        return out + self.sash(c, c, 'fold')
    def garland(self, c='#ff8a1f', b='#ffd23f', **o):
        out = []; path = self.chain(drop=2.3, charm=False)[0][0].reshape(25, 6, 3).mean(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
        for i, k in enumerate(np.arange(0.1, s[-1] - 0.1, 0.27)): p = np.array([np.interp(k, s, path[:, j]) for j in range(3)]); q = block(p + [0, 0, 0.08], (0.36, 0.34, 0.32), 0.5, (i * 40, i * 25, 0), 5); out.append((*q, self.hold(q[0], 3), c if i % 2 else b, None))
        return out

    # ---- hair on the face
    def _front(self, x, y): q = self.head[(np.abs(self.head[:, 0] - x) < 0.13) & (np.abs(self.head[:, 1] - y) < 0.13)]; return q[:, 2].max(initial=-9)
    def tache(self, c='#1d1716', style='handle', s=1.0, **o):
        """A real moustache: two tapered brushes from under the nose."""
        m = self.J('joint-mouth'); im = weave('hair', c); out = []; y0 = self.lip + 0.2
        for sd in (-1, 1):
            path, rad = [], []
            for k in np.linspace(0, 1, 9): x = sd * (0.02 + 0.62 * k * (1.12 if style == 'handle' else 0.92)); y = y0 - 0.2 * k ** 1.5 + (0.34 * max(0, k - 0.55) ** 1.3 * 2 if style == 'handle' else -0.28 * max(0, k - 0.6) * 2); path.append((x, y, max(self._front(x, y), self._front(x * 0.9, y) - 0.06) + 0.045)); rad.append(0.13 * s * np.sin(np.pi * (0.32 + 0.66 * k)) ** 0.8 + 0.012)
            out.append((*tube(path, rad, 8, 1.0), 'head', im, (48, 40)))
        return out
    def beard(self, c='#e9e4da', long=0.4, **o):
        """A full beard: the jaw's own surface, grown outwards, with a brushed lower edge."""
        V, W = self.V, self.W; ja = self.J('joint-jaw'); lip = self.lip; rows = []; n = 23; hi = self.eye[1] - 0.25
        for i in range(9):
            k = i / 8; row = []
            for j in range(n):
                a = (j / (n - 1) - 0.5) * 2 * 1.52; f = np.cos(a); up = lip - 0.24 + (hi - lip) * np.clip((abs(a) - 0.5) / 0.9, 0, 1) ** 1.1; y = up + (self.chin - 0.02 - up) * k; q = self.head; A = np.arctan2(q[:, 0], q[:, 2] - self.zc + 0.1); d = np.where((np.abs(A - a) < 0.14) & (np.abs(q[:, 1] - y) < 0.16))[0]; r = np.hypot(q[d, 0], q[d, 2] - self.zc + 0.1).max() if len(d) else (row[-1][3] if row else 0.9); row.append([a, y, k, r])
            rows.append(row)
        R = np.array(rows); 
        for _ in range(2): R[:, 1:-1, 3] = (R[:, :-2, 3] + R[:, 2:, 3] + R[:, 1:-1, 3] * 2) / 4
        G = []
        for i, row in enumerate(R):
            G.append([]); 
            for j, (a, y, k, r) in enumerate(row): e = np.sin(np.pi * min(1, k * 1.2) / 2) * np.cos(a * 0.92) ** 0.5; r2 = r + 0.02 + 0.16 * e; G[-1].append((np.sin(a) * r2, y - 0.05 * k, self.zc - 0.1 + np.cos(a) * r2))
        last = np.array(G[-1])
        for i, (d, w) in enumerate(((0.35, 0.93), (0.75, 0.72), (1.0, 0.4))):
            G.append([(x * w, y - long * d * (0.35 + 0.65 * np.cos((j / (n - 1) - 0.5) * 2 * 1.4)) - (0.06 * long * (j % 2) if i == 2 else 0), self.zc + 0.2 + (z - self.zc - 0.2) * (0.6 + 0.4 * w) + 0.05 * d) for j, (x, y, z) in enumerate(last)])
        return [(*grid(G), 'head', weave('hair', c, w=256, h=128), (150, 90))]

    # ---- on the feet
    def shoes(self, c='#f3efe4', sole='#f4f0e8', toe=None, high=False, **o):
        out = []; g = [self.N.index(x) for x in ('foot_l', 'foot_r', 'ball_l', 'ball_r')]; b = np.arange(13380); F = self.V[b[self.W[b][:, g].sum(1) > 0.5]]
        for sd in (-1, 1):
            q = F[F[:, 0] * sd > 0]; an = self.J('joint-l-ankle' if sd > 0 else 'joint-r-ankle'); lo = q[:, 1].min(); z0, z1 = q[:, 2].min() - 0.1, q[:, 2].max() + 0.14; q = q[q[:, 1] < an[1] + 0.15]; rows, base = [], []
            for k in np.linspace(0, 1, 11):
                z = z0 + (z1 - z0) * k; c1 = np.clip(z, z0 + 0.22, z1 - 0.25); near = q[np.abs(q[:, 2] - c1) < 0.2]; x0, x1 = near[:, 0].min(), near[:, 0].max(); cx, w = (x0 + x1) / 2, (x1 - x0) / 2 + 0.1; e = np.sqrt(max(0.0, 1 - max(0, (0.12 - k) / 0.12) ** 2)) * np.sqrt(max(0.0, 1 - max(0, (k - 0.8) / 0.2) ** 2)); w = max(w * e, 0.03); h = (near[:, 1].max() - lo if k > 0.42 else an[1] + (0.5 if high else 0.12) - lo) + 0.1; h = h if k < 0.34 else h; h = max(h * (0.45 + 0.55 * e), 0.2)
                rows.append([(cx - w * 1.0, lo + 0.14, z), (cx - w * 1.04, lo + h * 0.45, z), (cx - w * 0.72, lo + h * 0.85, z), (cx, lo + h, z), (cx + w * 0.72, lo + h * 0.85, z), (cx + w * 1.04, lo + h * 0.45, z), (cx + w * 1.0, lo + 0.14, z)]); base.append([(cx - w * 1.0, lo + 0.15, z), (cx - w * 1.1, lo + 0.13, z), (cx - w * 1.1, lo - 0.05, z), (cx + w * 1.1, lo - 0.05, z), (cx + w * 1.1, lo + 0.13, z), (cx + w * 1.0, lo + 0.15, z)])
            R = np.array(rows); R[:, :, 1:2] = R[:, :, 1:2]
            for i in range(1, 10): R[i] = (R[i - 1] + 2 * R[i] + R[i + 1]) / 4
            if toe: out.append((*grid(R[7:]), f'foot_{"l" if sd > 0 else "r"}', toe, None)); R = R[:8]
            out += [(*grid(R), f'foot_{"l" if sd > 0 else "r"}', c, None), (*grid(base), f'foot_{"l" if sd > 0 else "r"}', sole, None)]
            if o.get('lace'): out.append((*grid([[(x, y + 0.03, z) for x, y, z in r2[2:5]] for r2 in R[4:7]]), f'foot_{"l" if sd > 0 else "r"}', o['lace'], None))
        return out
    def sandals(self, c='#6a4226', sole='#3a2a22', **o):
        out = []; g = [self.N.index(x) for x in ('foot_l', 'foot_r', 'ball_l', 'ball_r')]; b = np.arange(13380); F = self.V[b[self.W[b][:, g].sum(1) > 0.5]]
        for sd in (-1, 1):
            q = F[F[:, 0] * sd > 0]; lo = q[:, 1].min(); z0, z1 = q[:, 2].min() - 0.06, q[:, 2].max() + 0.08; bn = f'foot_{"l" if sd > 0 else "r"}'; base = []; mid = []
            for k in np.linspace(0, 1, 11): z = z0 + (z1 - z0) * k; near = q[np.abs(q[:, 2] - np.clip(z, z0 + 0.2, z1 - 0.2)) < 0.2]; x0, x1 = near[:, 0].min(), near[:, 0].max(); cx, w = (x0 + x1) / 2, (x1 - x0) / 2 + 0.07; e = np.sqrt(max(0.02, 1 - max(0, (0.12 - k) / 0.12) ** 2)) * np.sqrt(max(0.02, 1 - max(0, (k - 0.82) / 0.18) ** 2)); w *= e; base.append([(cx - w, lo + 0.04, z), (cx - w, lo - 0.12, z), (cx + w, lo - 0.12, z), (cx + w, lo + 0.04, z)]); mid.append((cx, w, z))
            out.append((*grid(base, True), bn, sole, None)); cx, w, z = mid[7]; toe = (mid[9][0] - sd * 0.08, z + (z1 - z0) * 0.14); top = lambda x, z2: q[(np.abs(q[:, 0] - x) < 0.16) & (np.abs(q[:, 2] - z2) < 0.16)][:, 1].max(initial=lo) + 0.05
            for e in (-1, 1): P = [np.array([toe[0] + (cx + e * w * 1.02 - toe[0]) * k, 0, toe[1] + (z - 0.75 - toe[1]) * k]) for k in np.linspace(0, 1, 7)]; P = [(p[0], max(top(p[0], p[2]) if i < 6 else lo + 0.05, lo + 0.05), p[2]) for i, p in enumerate(P)]; out.append((*tube(P, 0.075, 6, 1.0), bn, c, None))
        return out
