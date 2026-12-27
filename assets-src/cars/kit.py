"""Tools for building vehicles in Blender from code: smooth skins over cross-sections, parts laid onto a surface, clean wheel arches and baked soft shadows.
x is right, y is up, z is forward. Metres."""
import bpy, bmesh, gzip, json, math, struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

TRIM, PAINT, GLASS, CHROME, HEAD, TAIL, RUBBER, SIREN = range(8)


def srgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def curve(keys):
    """Smooth curve through (place, value) pairs that never swings past them."""
    k = np.array(sorted(keys), float)
    x, y = k[:, 0], k[:, 1]
    d = np.diff(y) / np.diff(x)
    m = np.zeros(len(x))
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])

    def f(t):
        t = np.clip(np.asarray(t, float), x[0], x[-1])
        i = np.clip(np.searchsorted(x, t, 'right') - 1, 0, len(x) - 2)
        h = x[i + 1] - x[i]
        s = (t - x[i]) / h
        return (2 * s ** 3 - 3 * s ** 2 + 1) * y[i] + (s ** 3 - 2 * s ** 2 + s) * h * m[i] + (-2 * s ** 3 + 3 * s ** 2) * y[i + 1] + (s ** 3 - s ** 2) * h * m[i + 1]
    return f


def smooth_row(p, n):
    """Catmull-Rom through a list of 2D points, n pieces between each pair."""
    p = np.asarray(p, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        for k in range(n):
            t = k / n
            a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(p[-1])
    return np.array(out)


class Shape:
    """Collects vertices and coloured faces."""

    def __init__(self):
        self.v, self.f, self.k, self.c = [], [], [], []

    def verts(self, pts):
        n = len(self.v)
        self.v += [tuple(map(float, p)) for p in pts]
        return n

    def face(self, idx, kind=TRIM, colour='#20242c'):
        idx = list(dict.fromkeys(idx))
        if len(idx) < 3:
            return
        self.f.append(tuple(idx))
        self.k.append(kind)
        self.c.append(srgb(colour))

    def grid(self, pts, kind=TRIM, colour='#20242c', flip=False, wrap=False, pick=None):
        """pts[i][j] as a sheet of squares. `pick(i, j)` may give each square its own kind and colour."""
        a, b = len(pts), len(pts[0])
        o = self.verts([p for r in pts for p in r])
        for i in range(a - 1):
            for j in range(b if wrap else b - 1):
                q = [o + i * b + j, o + i * b + (j + 1) % b, o + (i + 1) * b + (j + 1) % b, o + (i + 1) * b + j]
                k, c = pick(i, j) if pick else (kind, colour)
                if k is None:
                    continue
                self.face(q[::-1] if flip else q, k, c)
        return o

    def join(self, s, move=(0, 0, 0), mirror=False):
        o = len(self.v)
        self.v += [((-p[0] if mirror else p[0]) + move[0], p[1] + move[1], p[2] + move[2]) for p in s.v]
        self.f += [tuple(i + o for i in (f[::-1] if mirror else f)) for f in s.f]
        self.k += s.k
        self.c += s.c
        return self

    def both(self, s):
        self.join(s)
        return self.join(s, mirror=True)

    # ---- simple parts
    def _bm(self, bm, at, rot, kind, colour):
        rx, ry, rz = (math.radians(a) for a in rot)
        cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
        m = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        bm.verts.index_update()
        o = self.verts([m @ np.array(v.co) + np.array(at) for v in bm.verts])
        for f in bm.faces:
            self.face([o + v.index for v in f.verts], kind, colour)
        bm.free()
        return self

    def box(self, w, h, d, at=(0, 0, 0), kind=TRIM, colour='#20242c', rot=(0, 0, 0), bevel=0.0, seg=2, taper=(1, 1)):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = v.co.y > 0
            v.co.x *= w * (taper[0] if t else 1)
            v.co.y *= h
            v.co.z *= d * (taper[1] if t else 1)
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(w, h, d) * 0.48), segments=seg, profile=0.5, affect='EDGES')
        return self._bm(bm, at, rot, kind, colour)

    def cyl(self, r, l, at=(0, 0, 0), kind=TRIM, colour='#20242c', rot=(0, 0, 0), r2=None, seg=20, bevel=0.0):
        """Along y before turning."""
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=l)
        for v in bm.verts:
            v.co = Vector((v.co.x, v.co.z, -v.co.y))
        if bevel:
            e = [x for x in bm.edges if abs(abs(x.verts[0].co.y) - l / 2) < 1e-5 and abs(x.verts[0].co.y - x.verts[1].co.y) < 1e-5]
            bmesh.ops.bevel(bm, geom=e, offset=bevel, segments=2, profile=0.5, affect='EDGES')
        return self._bm(bm, at, rot, kind, colour)

    def ball(self, r, at=(0, 0, 0), kind=TRIM, colour='#20242c', scale=(1, 1, 1), seg=14, rot=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2 + 1), radius=r)
        for v in bm.verts:
            v.co = Vector((v.co.x * scale[0], v.co.z * scale[1], -v.co.y * scale[2]))
        return self._bm(bm, at, rot, kind, colour)

    def tube(self, path, r, kind=TRIM, colour='#20242c', seg=8, close=True, n=4):
        """A pipe along points; r is one number or one for each point."""
        p = smooth_row(path, n) if n > 1 else np.asarray(path, float)
        w = [r, r] if np.isscalar(r) else r
        rr = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(w)), w)
        up = None
        rows = []
        for i in range(len(p)):
            t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
            t /= np.linalg.norm(t) + 1e-9
            if up is None:
                up = np.array([1.0, 0, 0]) if abs(t[0]) < 0.9 else np.array([0, 1.0, 0])
            a = np.cross(t, up)
            a /= np.linalg.norm(a) + 1e-9
            up = np.cross(a, t)
            rows.append([p[i] + (a * math.cos(q) + up * math.sin(q)) * rr[i] for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)])
        o = self.grid(rows, kind, colour, wrap=True, flip=True)
        if close:
            self.face([o + j for j in range(seg)], kind, colour)
            self.face([o + (len(rows) - 1) * seg + j for j in range(seg)][::-1], kind, colour)
        return self

    def ring(self, r, t, at=(0, 0, 0), kind=RUBBER, colour='#14161b', axis='x', seg=28, tube=8, squash=1.0, arc=(0, 360)):
        a0, a1 = map(math.radians, arc)
        full = abs(arc[1] - arc[0]) >= 360
        rows = []
        for q in np.linspace(a0, a1, seg, endpoint=not full):
            row = []
            for w in np.linspace(0, 2 * math.pi, tube, endpoint=False):
                d, s = r + math.cos(w) * t, math.sin(w) * t * squash
                y, z = math.sin(q) * d, math.cos(q) * d
                row.append({'x': (s, y, z), 'y': (y, s, z), 'z': (z, y, s)}[axis])
            rows.append([(p[0] + at[0], p[1] + at[1], p[2] + at[2]) for p in row])
        if full:
            rows.append(rows[0])
        self.grid(rows, kind, colour, wrap=True, flip=axis != 'x')
        return self

    # ---- into and out of Blender
    def object(self, name='part'):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        k = me.attributes.new('kind', 'INT', 'FACE')
        k.data.foreach_set('value', self.k)
        c = me.attributes.new('tone', 'FLOAT_VECTOR', 'FACE')
        c.data.foreach_set('vector', np.array(self.c, np.float32).ravel())
        o = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(o)
        return o

    @staticmethod
    def of(o):
        s, me = Shape(), o.data
        s.v = [tuple(v.co) for v in me.vertices]
        s.f = [tuple(p.vertices) for p in me.polygons]
        k = np.zeros(len(me.polygons), np.int32)
        me.attributes['kind'].data.foreach_get('value', k)
        c = np.zeros(len(me.polygons) * 3, np.float32)
        me.attributes['tone'].data.foreach_get('vector', c)
        s.k, s.c = list(map(int, k)), [tuple(map(float, x)) for x in c.reshape(-1, 3)]
        return s

    def weld(self, d=0.0004):
        o = self.object()
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=d)
        bmesh.ops.dissolve_degenerate(bm, dist=d * 0.5, edges=bm.edges[:])
        bm.to_mesh(o.data)
        bm.free()
        s = Shape.of(o)
        wipe(o)
        return s

    def cut(self, tools, colour='#0b0c10'):
        """Takes the tools away from this closed shape. The new inner walls become dark."""
        o, ts = self.object('body'), []
        for t in tools:
            t.k, t.c = [TRIM] * len(t.f), [srgb(colour)] * len(t.f)
            q = t.object('tool')
            ts.append(q)
            m = o.modifiers.new('cut', 'BOOLEAN')
            m.operation, m.object, m.solver = 'DIFFERENCE', q, 'EXACT'
        bpy.context.view_layer.update()
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = bpy.data.meshes.new_from_object(e)
        n = bpy.data.objects.new('cut', me)
        s = Shape.of(n)
        bpy.data.objects.remove(n)
        bpy.data.meshes.remove(me)
        for q in [o, *ts]:
            wipe(q)
        return s


def wipe(o):
    me = o.data
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)


class Skin:
    """A finished surface on which lights, lines and panels are laid."""

    def __init__(self, shape):
        self.tree = BVHTree.FromPolygons(shape.v, shape.f)

    def hit(self, a, b, way):
        d, far = {'z+': ((0, 0, -1), lambda: (a, b, 9)), 'z-': ((0, 0, 1), lambda: (a, b, -9)), 'x+': ((-1, 0, 0), lambda: (9, b, a)), 'y+': ((0, -1, 0), lambda: (a, 9, b))}[way]
        p, n, _, _ = self.tree.ray_cast(Vector(far()), Vector(d))
        if p is None:
            return None
        return np.array(p), np.array(n) * (1 if n.dot(Vector(d)) < 0 else -1)

    def patch(self, out, quad, way, kind=TRIM, colour='#16181e', lift=0.006, n=(8, 6), round=0.0, limit=0.35):
        """quad: four corners in the plane seen from `way`, in order around it. round 0 to 1 softens the corners."""
        q = np.array(quad, float)
        rows = []
        for i in range(n[0] + 1):
            r = []
            for j in range(n[1] + 1):
                u, v = i / n[0] * 2 - 1, j / n[1] * 2 - 1
                if round:
                    a, b = u * math.sqrt(1 - v * v / 2), v * math.sqrt(1 - u * u / 2)
                    u, v = u + (a - u) * round, v + (b - v) * round
                u, v = (u + 1) / 2, (v + 1) / 2
                p = (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[3] * (1 - u) + q[2] * u) * v
                h = self.hit(p[0], p[1], way)
                r.append(None if h is None else h[0] + h[1] * lift)
            rows.append(r)
        flat = {}
        pts = []
        for i, r in enumerate(rows):
            for j, p in enumerate(r):
                if p is not None:
                    flat[i, j] = len(pts)
                    pts.append(p)
        o = out.verts(pts)
        toward = np.array({'z+': (0, 0, 1), 'z-': (0, 0, -1), 'x+': (1, 0, 0), 'y+': (0, 1, 0)}[way], float)
        for i in range(n[0]):
            for j in range(n[1]):
                c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                if not all(x in flat for x in c):
                    continue
                p = [pts[flat[x]] for x in c]
                if max(np.linalg.norm(p[a] - p[(a + 1) % 4]) for a in range(4)) > limit:
                    continue
                f = [o + flat[x] for x in c]
                out.face(f if np.cross(p[1] - p[0], p[3] - p[0]) @ toward > 0 else f[::-1], kind, colour)
        return out

    def line(self, out, pts, way, w=0.012, kind=TRIM, colour='#0d0e12', lift=0.004, step=0.06):
        """A thin line, such as the gap around a door."""
        p = [np.array(pts[0], float)]
        for b in pts[1:]:
            a = p[-1]
            b = np.array(b, float)
            m = max(1, int(np.linalg.norm(b - a) / step))
            p += [a + (b - a) * k / m for k in range(1, m + 1)]
        L = []
        for i, q in enumerate(p):
            t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
            t = t / (np.linalg.norm(t) + 1e-9)
            s = np.array([-t[1], t[0]]) * w / 2
            L.append([self.hit(*(q + s), way), self.hit(*(q - s), way)])
        toward = np.array({'z+': (0, 0, 1), 'z-': (0, 0, -1), 'x+': (1, 0, 0), 'y+': (0, 1, 0)}[way], float)
        for a, b in zip(L, L[1:]):
            if any(x is None for x in a + b):
                continue
            q = [x[0] + x[1] * lift for x in (a[0], a[1], b[1], b[0])]
            if np.linalg.norm(q[0] - q[3]) > 0.3:
                continue
            o = out.verts(q)
            f = [o, o + 1, o + 2, o + 3]
            out.face(f if np.cross(q[1] - q[0], q[3] - q[0]) @ toward > 0 else f[::-1], kind, colour)
        return out


# ---------- soft shadows and the file for the website
def bake(o, ground=True, samples=48, dist=0.9):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.device = samples, 'CPU'
    if sc.world is None:
        sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    extra = None
    if ground:
        g = Shape()
        a = g.verts([(-9, 0, -9), (-9, 0, 9), (9, 0, 9), (9, 0, -9)])
        g.face([a, a + 1, a + 2, a + 3])
        extra = g.object('ground')
    me = o.data
    if not me.materials:
        m = bpy.data.materials.new('m')
        me.materials.append(m)
    ao = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER')
    me.color_attributes.active_color = ao
    for x in bpy.context.scene.objects:
        x.select_set(x is o)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    a = np.zeros(len(me.loops) * 4, np.float32)
    ao.data.foreach_get('color', a)
    if extra:
        wipe(extra)
    return a.reshape(-1, 4)[:, 0]


def save(shape, path, angle=36, ground=True, tris=9000, seat=None, more=None, soft=0.0, reach=0.9):
    s = shape.weld()
    o = s.object('out')
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    if len(me.polygons) > tris:
        m = o.modifiers.new('less', 'DECIMATE')
        m.ratio = tris / len(me.polygons)
        m.delimit = {'NORMAL'}
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        new = bpy.data.meshes.new_from_object(e)
        o.modifiers.clear()
        old = o.data
        o.data = new
        bpy.data.meshes.remove(old)
        me = new
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.to_mesh(me)
        bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(angle))
    for x in bpy.data.objects:
        if x is not o:
            x.hide_render = True  # nothing else may shade it
    ao = np.clip(bake(o, ground, dist=reach), 0, 1)
    for x in bpy.data.objects:
        x.hide_render = False
    n = len(me.loops)
    P = np.array([v.co[:] for v in me.vertices], np.float32)
    N = np.zeros(n * 3, np.float32)
    me.corner_normals.foreach_get('vector', N)
    N = N.reshape(-1, 3)
    lv = np.zeros(n, np.int32)
    me.loops.foreach_get('vertex_index', lv)
    k = np.zeros(len(me.polygons), np.int32)
    me.attributes['kind'].data.foreach_get('value', k)
    c = np.zeros(len(me.polygons) * 3, np.float32)
    me.attributes['tone'].data.foreach_get('vector', c)
    K, C = np.repeat(k, 3), np.repeat(c.reshape(-1, 3), 3, 0)
    # one shade for the corners that meet in a point on the same side
    key0 = np.column_stack([lv, np.round(N * 2).astype(int)])
    _, g = np.unique(key0, axis=0, return_inverse=True)
    g = g.ravel()
    sh = np.bincount(g, ao) / np.bincount(g)
    ao = np.clip((sh[g] * (1 - soft) + soft), 0, 1)
    size = float(np.abs(P).max()) * 1.001
    rows = np.column_stack([np.round(P[lv] / size * 32767).astype(np.int32), np.round(N * 127).astype(np.int32), np.round(C * 255).astype(np.int32), np.round(ao * 63).astype(np.int32) * 4, K])
    u, inv = np.unique(rows, axis=0, return_inverse=True)
    idx = inv.ravel().reshape(-1, 3)
    h = {'n': len(u), 't': len(idx), 'size': size, **({'seat': seat} if seat else {}), **(more or {})}
    b = json.dumps(h).encode()
    b += b' ' * (-(4 + len(b)) % 4)
    pad = lambda x: x + b'\0' * (-len(x) % 4)
    data = struct.pack('<I', len(b)) + b + pad(u[:, 0:3].astype('<i2').tobytes()) + pad(u[:, 3:6].astype('i1').tobytes()) + pad(np.column_stack([u[:, 6:10]]).astype('u1').tobytes()) + pad(u[:, 10].astype('u1').tobytes()) + pad(idx.astype('<u2').tobytes())
    assert len(u) < 65536
    open(path, 'wb').write(gzip.compress(data, 9))
    print(path.split('/')[-1], 'triangles', len(idx), 'points', len(u), 'KB', round(len(gzip.compress(data, 9)) / 1024), flush=True)
    return o


def picture(objs, path, paint='#c8372f', eye=(-4.6, 2.0, 6.2), look=(0, 0.55, 0), size=(900, 520), lens=52, clear=False, tint=False):
    """A quick look at the finished shape. `tint` keeps the shades below the paint, as the website does."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = True
    mats = []
    look_ = {TRIM: (None, 0.6, 0), PAINT: (paint, 0.28, 0.3), GLASS: ('#0a0e14', 0.05, 0.6), CHROME: ('#d8dde2', 0.15, 1), HEAD: (None if clear else '#fff4d8', 0.1, 0), TAIL: ('#ff2a20', 0.2, 0), RUBBER: ('#121317', 0.8, 0), SIREN: ('#3a80ff', 0.2, 0)}
    for o in objs:
        m = bpy.data.materials.new('look')
        m.use_nodes = True
        nt = m.node_tree
        b = nt.nodes['Principled BSDF']
        tone = nt.nodes.new('ShaderNodeAttribute')
        tone.attribute_name = 'tone'
        k = nt.nodes.new('ShaderNodeAttribute')
        k.attribute_name = 'kind'
        ramp = [nt.nodes.new('ShaderNodeMapRange') for _ in range(2)]
        gam = nt.nodes.new('ShaderNodeGamma')
        gam.inputs[1].default_value = 2.2
        nt.links.new(tone.outputs['Vector'], gam.inputs[0])
        last = gam.outputs[0]
        rough, metal = None, None
        for kind, (col, r, me_) in look_.items():
            cmp_ = nt.nodes.new('ShaderNodeMath')
            cmp_.operation = 'COMPARE'
            cmp_.inputs[1].default_value = kind
            cmp_.inputs[2].default_value = 0.1
            nt.links.new(k.outputs['Fac'], cmp_.inputs[0])
            if col:
                mix = nt.nodes.new('ShaderNodeMix')
                mix.data_type = 'RGBA'
                nt.links.new(cmp_.outputs[0], mix.inputs[0])
                nt.links.new(last, mix.inputs[6])
                rgb = [x ** 2.2 for x in srgb(col)]
                mix.inputs[7].default_value = (*rgb, 1)
                if tint and kind == PAINT:
                    mul = nt.nodes.new('ShaderNodeMix')
                    mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
                    mul.inputs[0].default_value = 1
                    mul.inputs[7].default_value = (*rgb, 1)
                    nt.links.new(gam.outputs[0], mul.inputs[6])
                    nt.links.new(mul.outputs[2], mix.inputs[7])
                last = mix.outputs[2]
            for which, val in (('r', r), ('m', me_)):
                mm = nt.nodes.new('ShaderNodeMath')
                mm.operation = 'MULTIPLY_ADD'
                mm.inputs[1].default_value = val
                nt.links.new(cmp_.outputs[0], mm.inputs[0])
                prev = rough if which == 'r' else metal
                if prev is None:
                    mm.inputs[2].default_value = 0
                else:
                    nt.links.new(prev, mm.inputs[2])
                if which == 'r':
                    rough = mm.outputs[0]
                else:
                    metal = mm.outputs[0]
        for r in ramp:
            nt.nodes.remove(r)
        nt.links.new(last, b.inputs['Base Color'])
        nt.links.new(rough, b.inputs['Roughness'])
        nt.links.new(metal, b.inputs['Metallic'])
        o.data.materials.clear()
        o.data.materials.append(m)
        mats.append(m)
    g = Shape()
    a = g.verts([(-60, 0, -60), (-60, 0, 60), (60, 0, 60), (60, 0, -60)])
    g.face([a, a + 1, a + 2, a + 3], TRIM, '#8a8f98')
    go = g.object('floor')
    go.hide_render = clear
    gm = bpy.data.materials.new('floor')
    gm.use_nodes = True
    gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.25, 0.27, 0.31, 1)
    go.data.materials.append(gm)
    w = sc.world or bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.85, 1, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    l = bpy.data.lights.new('sun', 'SUN')
    l.energy, l.angle = 3.2, 0.1
    lo = bpy.data.objects.new('sun', l)
    lo.rotation_mode = 'QUATERNION'
    lo.rotation_quaternion = Vector((0.4, -1, -0.5)).to_track_quat('-Z', 'Y')
    c = bpy.data.cameras.new('cam')
    c.lens = lens
    co = bpy.data.objects.new('cam', c)
    co.location = eye
    d = (Vector(look) - Vector(eye)).normalized()
    right = d.cross(Vector((0, 1, 0))).normalized()
    up = right.cross(d)
    from mathutils import Matrix
    co.rotation_mode = 'QUATERNION'
    co.rotation_quaternion = Matrix((right, up, -d)).transposed().to_quaternion()
    for x in (lo, co):
        sc.collection.objects.link(x)
    sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.film_transparent = clear
    sc.render.image_settings.file_format = 'PNG' if clear else 'JPEG'
    sc.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'
    sc.render.filepath = path
    sc.view_settings.view_transform = 'AgX'
    bpy.ops.render.render(write_still=True)
    for x in (lo, co, go):
        bpy.data.objects.remove(x)
