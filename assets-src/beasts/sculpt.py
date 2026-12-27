"""Animals shaped like clay: soft shapes melt into each other, then the skin is cut into triangles.
Everything is in metres, looking along +z, y up, feet on 0."""
import gzip, json, math, struct
import bpy, bmesh
import numpy as np

SKIN, HORN, EYE, FEATHER = 0, 1, 2, 3


def rgb(h):
    return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])


def noise(p, f, seed=0):
    """Soft noise from 0 to 1 at points p."""
    q = p * f + seed * 17.3
    i = np.floor(q).astype(np.int64)
    t = q - i
    t = t * t * (3 - 2 * t)
    def h(d):
        a = (i + d)
        v = (a[:, 0] * 73856093) ^ (a[:, 1] * 19349663) ^ (a[:, 2] * 83492791) ^ (seed * 1013)
        v = (v ^ (v >> 13)) * 1274126177
        return ((v ^ (v >> 16)) & 1023) / 1023
    out = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                w = (t[:, 0] if x else 1 - t[:, 0]) * (t[:, 1] if y else 1 - t[:, 1]) * (t[:, 2] if z else 1 - t[:, 2])
                out = out + w * h(np.array([x, y, z]))
    return out


def turn(r):
    x, y, z = (math.radians(v) for v in r)
    X = np.array([[1, 0, 0], [0, math.cos(x), -math.sin(x)], [0, math.sin(x), math.cos(x)]])
    Y = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]])
    Z = np.array([[math.cos(z), -math.sin(z), 0], [math.sin(z), math.cos(z), 0], [0, 0, 1]])
    return Y @ X @ Z


class Clay:
    """One lump of clay. Lumps never melt into other lumps, so a jaw stays apart from its skull."""
    def __init__(self):
        self.p = []

    def cap(self, bone, a, b, ra, rb, k=.05, flat=1.0, both=False):
        """A limb from a to b. `flat` is how wide it is next to how high."""
        self.p.append((bone, 'cap', np.array(a, float), np.array(b, float), ra, rb, k, flat))
        if both:
            self.cap(bone + 'R', (-a[0], *a[1:]), (-b[0], *b[1:]), ra, rb, k, flat)
        return self

    def ell(self, bone, c, r, rot=(0, 0, 0), k=.06, both=False):
        self.p.append((bone, 'ell', np.array(c, float), np.array(r, float), turn(rot), None, k, 1))
        if both:
            self.ell(bone + 'R', (-c[0], *c[1:]), r, (rot[0], -rot[1], -rot[2]), k)
        return self

    def each(self, P):
        for bone, kind, a, b, c, d, k, flat in self.p:
            if kind == 'cap':
                q, A, B = P - a, 0, b - a
                w = np.array([1 / flat, 1, 1])
                q, B = q * w, B * w
                t = np.clip(q @ B / max(B @ B, 1e-9), 0, 1)
                dist = (np.linalg.norm(q - t[:, None] * B, axis=1) - (c + (d - c) * t)) * min(1, flat)
            else:
                q = (P - a) @ c
                k0 = np.linalg.norm(q / b, axis=1)
                k1 = np.linalg.norm(q / (b * b), axis=1)
                dist = np.where(k0 < 1e-4, -b.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
            yield bone, dist, k

    def dist(self, P):
        out = None
        for _, d, k in self.each(P):
            if out is None:
                out = d
            else:
                h = np.maximum(k - np.abs(out - d), 0) / k
                out = np.minimum(out, d) - h * h * k * .25
        return out

    def slope(self, P, e=.004):
        g = np.stack([self.dist(P + np.eye(3)[i] * e) - self.dist(P - np.eye(3)[i] * e) for i in range(3)], 1)
        return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

    def weights(self, P, bones, sharp=.05):
        W = np.zeros((len(P), len(bones)))
        for b, d, _ in self.each(P):
            i = bones.index(b)
            W[:, i] = np.maximum(W[:, i], np.exp(-np.maximum(d, -.03) / sharp))
        return W

    def mesh(self, step):
        """Surface nets: one point per cell that the skin runs through."""
        lo = np.min([np.minimum(a, b) - max(c, d) * max(f, 1) if k == 'cap' else a - np.max(b) for _, k, a, b, c, d, _, f in self.p], 0) - step * 3
        hi = np.max([np.maximum(a, b) + max(c, d) * max(f, 1) if k == 'cap' else a + np.max(b) for _, k, a, b, c, d, _, f in self.p], 0) + step * 3
        n = np.ceil((hi - lo) / step).astype(int) + 1
        ax = [lo[i] + np.arange(n[i]) * step for i in range(3)]
        G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
        D = np.concatenate([self.dist(G[i:i + 400000]) for i in range(0, len(G), 400000)]).reshape(n)
        S = D < 0
        C = np.zeros(n - 1, int)
        for x in (0, 1):
            for y in (0, 1):
                for z in (0, 1):
                    C += S[x:n[0] - 1 + x, y:n[1] - 1 + y, z:n[2] - 1 + z]
        on = (C > 0) & (C < 8)
        idx = -np.ones(n - 1, int)
        idx[on] = np.arange(on.sum())
        cell = np.argwhere(on)
        P = lo + (cell + .5) * step
        for _ in range(4):
            P = P - self.slope(P) * self.dist(P)[:, None] * .9
        F = []
        for a in range(3):
            b, c = (a + 1) % 3, (a + 2) % 3
            s0 = [slice(None)] * 3
            s1 = [slice(None)] * 3
            s0[a], s1[a] = slice(0, -1), slice(1, None)
            e = np.argwhere(S[tuple(s0)] != S[tuple(s1)])
            e = e[(e[:, b] > 0) & (e[:, c] > 0) & (e[:, b] < n[b] - 1) & (e[:, c] < n[c] - 1)]
            q = []
            for db, dc in ((1, 1), (0, 1), (0, 0), (1, 0)):
                o = e.copy()
                o[:, b] -= db
                o[:, c] -= dc
                q.append(idx[o[:, 0], o[:, 1], o[:, 2]])
            q = np.stack(q, 1)
            flip = ~S[tuple(e.T)]
            q[flip] = q[flip][:, ::-1]
            F.append(q)
        return P, np.concatenate(F)


def fewer(P, F, tris):
    me = bpy.data.meshes.new('m')
    me.from_pydata(P.tolist(), [], F.tolist())
    o = bpy.data.objects.new('o', me)
    bpy.context.scene.collection.objects.link(o)
    n = sum(len(f.vertices) - 2 for f in me.polygons)
    m = o.modifiers.new('less', 'DECIMATE')
    m.ratio = min(1, tris / n)
    m.use_symmetry = True
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm = bmesh.new()
    bm.from_mesh(e)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(e)
    bm.free()
    P = np.array([v.co[:] for v in e.vertices])
    F = np.array([f.vertices[:] for f in e.polygons])
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(e)
    return P, F


class Animal:
    def __init__(self, bones):
        """`bones`: name -> (parent, place). A place with x > 0 whose name has no R gets a twin on the other side."""
        self.names, self.up, self.at = [], [], []
        for n, (u, p) in bones.items():
            self.names.append(n); self.up.append(u); self.at.append(p)
        for n, (u, p) in bones.items():
            if p[0] > 0:
                self.names.append(n + 'R'); self.up.append(u + 'R' if bones[u][1][0] > 0 else u); self.at.append((-p[0], *p[1:]))
        self.V, self.N, self.C, self.W, self.K, self.F, self.n = [], [], [], [], [], [], 0
        self.lumps = []

    def lump(self, clay, step, tris, paint):
        P, F = clay.mesh(step)
        P, F = fewer(P, F, tris)
        for _ in range(3):
            P = P - clay.slope(P) * clay.dist(P)[:, None] * .9
        N = clay.slope(P)
        e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]
        bad = np.einsum('ij,ij->i', np.cross(e1, e2), N[F].mean(1)) < 0
        F[bad] = F[bad][:, ::-1]
        self.lumps.append(clay)
        self.add(P, N, F, paint(P, N), clay.weights(P, self.names), SKIN)

    def add(self, P, N, F, C, W, kind):
        self.V.append(P); self.N.append(N); self.F.append(F + self.n); self.C.append(np.broadcast_to(C, P.shape)); self.K.append(np.full(len(P), kind)); self.W.append(W)
        self.n += len(P)

    def on(self, bone, n):
        W = np.zeros((n, len(self.names)))
        W[:, self.names.index(bone)] = 1
        return W

    def cone(self, bone, base, tip, r, c, kind=HORN, seg=7, bend=(0, 0, 0), rows=3, tip_c=None, both=False, flat=1.0):
        """Teeth, claws, horns and spikes."""
        a, b, m = np.array(base, float), np.array(tip, float), np.array(bend, float)
        P, C = [], []
        c0, c1 = rgb(c), rgb(tip_c or c)
        ax = (b - a) / np.linalg.norm(b - a)
        u = np.cross(ax, (0, 1, 0) if abs(ax[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u)
        v = np.cross(ax, u)
        for i in range(rows):
            t = i / rows
            o = a + (b - a) * t + m * math.sin(t * math.pi)
            for j in range(seg):
                w = j / seg * math.tau
                P.append(o + (u * math.cos(w) * flat + v * math.sin(w)) * r * (1 - t) ** .8); C.append(c0 + (c1 - c0) * t)
        P.append(b); C.append(c1)
        P, C = np.array(P), np.array(C)
        F = [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg] for i in range(rows - 1) for j in range(seg)] + [[i * seg + j, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j] for i in range(rows - 1) for j in range(seg)] + [[(rows - 1) * seg + j, (rows - 1) * seg + (j + 1) % seg, rows * seg] for j in range(seg)]
        F = np.array(F)
        o = a + ax * np.clip((P - a) @ ax, 0, None)[:, None] * .7
        N = P - o; N[-1] = ax; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        nn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
        bad = np.einsum('ij,ij->i', nn, N[F].mean(1)) < 0
        F[bad] = F[bad][:, ::-1]
        self.add(P, N, F, C, self.on(bone, len(P)), kind)
        if both:
            q = np.array([-1, 1, 1])
            self.add(P * q, N * q, F[:, ::-1], C, self.on(bone + 'R' if bone + 'R' in self.names else bone, len(P)), kind)
        return self

    def ball(self, bone, at, r, c, kind=EYE, seg=10, both=True, look=None):
        """An eye. `look` paints a slit pupil that faces that way."""
        P, F = [], []
        for i in range(seg // 2 + 1):
            t = i / (seg // 2) * math.pi
            for j in range(seg):
                w = j / seg * math.tau
                P.append((math.sin(t) * math.cos(w), math.cos(t), math.sin(t) * math.sin(w)))
        N = np.array(P)
        for i in range(seg // 2):
            for j in range(seg):
                a, b, d, e = i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg
                F += [[a, b, e], [a, e, d]]
        F = np.array(F)
        for s in ((1, -1) if both else (1,)):
            q = np.array([s, 1, 1])
            C = np.tile(rgb(c), (len(N), 1))
            if look is not None:
                l = np.array(look, float); l /= np.linalg.norm(l)
                C[(N @ l) > .86] = rgb('#120a10')
            self.add(N * r * q + np.array(at) * q, N * q, F if s < 0 else F[:, ::-1], C, self.on(bone, len(N)), kind)
        return self

    def leaf(self, bone, base, tip, w, c, tip_c=None, up=(0, 1, 0), both=False):
        """A feather: a thin bent leaf seen from both sides."""
        a, b = np.array(base, float), np.array(tip, float)
        ax = b - a
        s = np.cross(ax, up); s /= np.linalg.norm(s); nn = np.cross(s, ax); nn /= np.linalg.norm(nn)
        P, C = [], []
        c0, c1 = rgb(c), rgb(tip_c or c)
        for t, k in ((0, .35), (.35, 1), (.75, .8), (1, .1)):
            o = a + ax * t + nn * math.sin(t * math.pi) * np.linalg.norm(ax) * .08
            for q in (-1, 0, 1):
                P.append(o + s * q * w * k + nn * (0 if q else w * .25)); C.append(c0 + (c1 - c0) * t)
        P, C = np.array(P), np.array(C)
        F = np.array([f for i in range(3) for j in range(2) for f in ([i * 3 + j, i * 3 + j + 1, i * 3 + j + 4], [i * 3 + j, i * 3 + j + 4, i * 3 + j + 3])])
        for m in ((1, -1) if both else (1,)):
            q = np.array([m, 1, 1])
            nm = bone + 'R' if m < 0 and bone + 'R' in self.names else bone
            for side in (1, -1):
                f = F if side * m > 0 else F[:, ::-1]
                self.add(P * q + nn * q * side * .0015, np.tile(nn * q * side, (len(P), 1)), f, C, self.on(nm, len(P)), FEATHER)
        return self

    def save(self, path, scale=1.0):
        V, N, C, W, K, F = np.concatenate(self.V), np.concatenate(self.N), np.concatenate(self.C).copy(), np.concatenate(self.W), np.concatenate(self.K), np.concatenate(self.F)
        # shade in the folds, felt out with the clay itself
        ao = np.ones(len(V))
        for h in (.03, .07, .14, .24):
            d = np.min([c.dist(V + N * h) for c in self.lumps], 0)
            ao -= np.clip(h - d, 0, h) / h * .2
        ao = np.clip(ao * np.clip(.62 + V[:, 1] / V[:, 1].max() * 1.1, .6, 1), .25, 1)
        ao[K == EYE] = 1
        i4 = np.argsort(-W, 1)[:, :4]
        w4 = np.take_along_axis(W, i4, 1); w4[w4 < w4[:, :1] * .06] = 0; w4 /= w4.sum(1, keepdims=True)
        q4 = np.round(w4 * 255).astype(int); q4[:, 0] += 255 - q4.sum(1)
        V = V * scale
        size = float(np.abs(V).max()) * 1.001
        h = {'n': len(V), 't': len(F), 'size': size, 'names': self.names, 'up': [self.names.index(u) if u else -1 for u in self.up], 'at': [[round(x * scale, 4) for x in p] for p in self.at]}
        b = json.dumps(h, separators=(',', ':')).encode(); b += b' ' * (-(4 + len(b)) % 4)
        pad = lambda x: x + b'\0' * (-len(x) % 4)
        col = np.column_stack([np.clip(np.round(C * 255), 0, 255), np.round(ao * 255)])
        data = struct.pack('<I', len(b)) + b + pad(np.round(V / size * 32767).astype('<i2').tobytes()) + pad(np.round(N * 127).astype('i1').tobytes()) + pad(col.astype('u1').tobytes()) + pad(K.astype('u1').tobytes()) + pad(i4.astype('u1').tobytes()) + pad(q4.astype('u1').tobytes()) + pad(F.astype('<u2').tobytes())
        assert len(V) < 65536
        open(path, 'wb').write(gzip.compress(data, 9))
        print(path.replace('\\', '/').split('/')[-1], 'triangles', len(F), 'points', len(V), 'bones', len(self.names), 'high', round(float(V[:, 1].max()), 2), 'long', round(float(V[:, 2].max() - V[:, 2].min()), 2), flush=True)
