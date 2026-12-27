"""Guns and gloved hands for the shooters, modelled by hand in Blender. Every gun is our own shape; none copies a real make.
python guns.py <out folder> [names] [--look]   then   python pack.py <out folder> <guns.dat>
One unit is ten centimetres, so that small bevels survive. The grip is at the origin, the barrel runs along +z, the right side is -x."""
import sys, os
from kit import *

CLOTH = 8
K, S, L, B = '#1d2026', '#4b515c', '#8d95a2', '#c79a3c'  # black, steel, light steel, brass


def slab(s, pts, w, x=0.0, kind=TRIM, colour=K, bevel=0.03, seg=2):
    """A side view (z, y) cut out of a plate that is w thick."""
    bm = bmesh.new()
    a = [bm.verts.new((x - w / 2, y, z)) for z, y in pts]
    f = bm.faces.new(a)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in r['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x += w
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel:
        e = [q for q in bm.edges if len(q.link_faces) == 2 and q.calc_face_angle(0) > 0.6]
        bmesh.ops.bevel(bm, geom=e, offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    return s._bm(bm, (0, 0, 0), (0, 0, 0), kind, colour)


def pipe(s, r, z0, z1, y=0.0, x=0.0, kind=CHROME, colour=S, seg=20, bevel=0.012, r2=None):
    s.cyl(r, z1 - z0, (x, y, (z0 + z1) / 2), kind, colour, (90, 0, 0), r2=r2, seg=seg, bevel=bevel)
    return s


def bore(s, r, z, y, seg=16):
    s.cyl(r, 0.02, (0, y, z), TRIM, '#050608', (90, 0, 0), seg=seg)


def rail(s, z0, z1, y, w=0.2, colour=K):
    s.box(w, 0.05, z1 - z0, (0, y, (z0 + z1) / 2), TRIM, colour, bevel=0.012, seg=1)
    n = int((z1 - z0) / 0.12)
    for i in range(n):
        s.box(w * 1.12, 0.045, 0.065, (0, y + 0.045, z0 + (i + 0.5) * (z1 - z0) / n), TRIM, colour, bevel=0.012, seg=1)


def pins(s, w, at, r=0.022, colour=L):
    for z, y in at:
        s.cyl(r, w + 0.02, (0, y, z), CHROME, colour, (0, 0, 90), seg=12, bevel=0.006)


def grip(s, colour=K, w=0.3, ribs=True, lean=0.28, l=1.0):
    slab(s, [(-0.18, 0.02), (0.18, 0.02), (0.17, -0.18), (0.15 - lean * 0.45, -l * 0.55), (0.12 - lean, -l), (-0.24 - lean, -l * 0.98), (-0.2 - lean * 0.5, -l * 0.5), (-0.26, -0.12)], w, colour=colour, bevel=0.075, seg=3)
    if ribs:
        for i in range(7):
            y = -0.25 - i * 0.09
            z = -0.05 + y * lean / l * 0.95
            for x in (-1, 1):
                s.box(0.014, 0.05, 0.2, (x * (w / 2 + 0.002), y, z - 0.01), TRIM, '#2b2f37', (16, 0, 0), 0.006, 1)


def guard(s, z0=0.18, z1=0.72, y=-0.05, d=0.34):
    s.tube([(0, y, z0), (0, y - d * 0.75, z0 + 0.03), (0, y - d, z0 + 0.14), (0, y - d, z1 - 0.12), (0, y - d * 0.7, z1), (0, y, z1)], 0.03, TRIM, K, 8, n=4)
    s.tube([(0, y, z0 + 0.24), (0, y - 0.12, z0 + 0.27), (0, y - 0.24, z0 + 0.21)], [0.032, 0.03, 0.02], CHROME, L, 8, n=3)


def mag(s, z, y, w, d, h, bend=0.0, lean=-12, colour=S, kind=TRIM, ribs=4):
    """A magazine that hangs down from (z, y) and can curve forwards."""
    rows = []
    for t in np.linspace(0, 1, 7):
        a = math.radians(lean) - bend * t
        cz, cy = z - math.sin(a) * h * t - bend * 0.2 * h * t * t * 0, y - math.cos(a) * h * t
        row = []
        for u, v in ((-1, -0.82), (-0.8, -1), (0.8, -1), (1, -0.82), (1, 0.82), (0.8, 1), (-0.8, 1), (-1, 0.82)):
            row.append((u * w / 2, cy + math.sin(a) * v * d / 2 * -1, cz + math.cos(a) * v * d / 2))
        rows.append(row)
    p = Shape()
    o = p.grid(rows, kind, colour, wrap=True)
    p.face([o + j for j in range(8)], kind, colour)
    p.face([o + 6 * 8 + j for j in range(8)][::-1], kind, colour)
    o_ = p.object('mag')
    bm = bmesh.new()
    bm.from_mesh(o_.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o_.data)
    bm.free()
    s.join(Shape.of(o_))
    wipe(o_)
    for i in range(ribs):
        t = 0.3 + i * 0.6 / max(1, ribs - 1) if ribs > 1 else 0.5
        a = math.radians(lean) - bend * t
        s.box(w + 0.03, 0.035, d * 0.72, (0, y - math.cos(a) * h * t, z - math.sin(a) * h * t), TRIM, K, (math.degrees(a) * -1, 0, 0), 0.01, 1)
    a = math.radians(lean) - bend
    s.box(w + 0.06, 0.08, d + 0.06, (0, y - math.cos(a) * h, z - math.sin(a) * h), TRIM, K, (math.degrees(a) * -1, 0, 0), 0.025, 2)


def irons(s, z, y, top):
    s.box(0.1, top - y, 0.07, (0, (y + top) / 2 - 0.03, z), CHROME, S, bevel=0.015, seg=1)
    s.box(0.025, 0.1, 0.03, (0, top - 0.04, z), CHROME, L, bevel=0.006, seg=1)
    for x in (-1, 1):
        s.box(0.02, 0.15, 0.06, (x * 0.065, top - 0.05, z), CHROME, S, (0, 0, x * -12), 0.006, 1)


def dot(s, z, y, top):
    """A small sight with a red dot, open in the middle."""
    s.box(0.36, 0.1, 0.62, (0, y + 0.05, z), TRIM, K, bevel=0.03)
    h = top - y
    s.tube([(-0.17, y + 0.08, z + 0.1), (-0.18, y + h * 0.9, z + 0.1), (-0.11, y + h * 1.45, z + 0.1), (0.11, y + h * 1.45, z + 0.1), (0.18, y + h * 0.9, z + 0.1), (0.17, y + 0.08, z + 0.1)], 0.028, TRIM, K, 8, n=4)
    s.box(0.42, 0.2, 0.12, (0, y + 0.13, z + 0.1), TRIM, K, bevel=0.03)
    s.cyl(0.06, 0.1, (-0.23, y + 0.13, z), CHROME, S, (0, 0, 90), seg=14, bevel=0.012)
    s.ball(0.0105, (0, top, z + 0.1), TAIL, '#ff3a2a', seg=8)


def pistol():
    s = Shape()
    grip(s, '#4a3428', 0.3)
    slab(s, [(-0.42, -0.02), (-0.36, 0.14), (1.42, 0.14), (1.46, 0.02), (1.36, -0.06), (0.72, -0.08), (0.2, -0.02), (-0.2, -0.06)], 0.3, colour=K, bevel=0.03)
    slab(s, [(-0.44, 0.15), (-0.4, 0.52), (-0.32, 0.56), (1.5, 0.56), (1.58, 0.48), (1.58, 0.15)], 0.32, kind=CHROME, colour='#767d8a', bevel=0.045, seg=3)
    for i in range(7):
        for x in (-1, 1):
            s.box(0.012, 0.3, 0.03, (x * 0.162, 0.35, -0.3 + i * 0.065), TRIM, '#2b2f37', (14, 0, 0), 0.004, 1)
    s.box(0.012, 0.13, 0.42, (-0.16, 0.45, 0.52), TRIM, '#0c0d10')
    s.box(0.2, 0.012, 0.42, (-0.06, 0.561, 0.52), TRIM, '#0c0d10')
    pipe(s, 0.085, 1.5, 1.66, 0.38, colour=S)
    bore(s, 0.05, 1.665, 0.38)
    s.box(0.05, 0.1, 0.12, (0, 0.61, 1.44), TRIM, K, bevel=0.012)
    s.ball(0.018, (0, 0.645, 1.375), HEAD, '#ffd23a', seg=8)
    for x in (-0.055, 0.055):
        s.box(0.05, 0.11, 0.1, (x, 0.61, -0.32), TRIM, K, bevel=0.012)
    s.box(0.05, 0.05, 0.5, (0.17, 0.09, 0.2), CHROME, S, bevel=0.012)
    pins(s, 0.3, [(0.72, 0.05), (0.0, -0.04)])
    guard(s, 0.17, 0.78, -0.03, 0.36)
    s.box(0.25, 0.08, 0.42, (0, -1.0, -0.33), TRIM, K, (0, 0, 0), 0.025)
    for x in (-1, 1):
        s.cyl(0.06, 0.02, (x * 0.152, -0.45, -0.13), CHROME, B, (0, 0, 90), seg=14)
    return s


def smg():
    s = Shape()
    grip(s, K, 0.3)
    slab(s, [(-0.5, 0.02), (-0.5, 0.3), (0.95, 0.3), (0.95, -0.12), (0.72, -0.16), (0.2, -0.02)], 0.36, colour='#2f5f78', bevel=0.05)
    slab(s, [(-0.62, 0.28), (-0.58, 0.66), (2.3, 0.66), (2.42, 0.56), (2.42, 0.28)], 0.4, kind=TRIM, colour=K, bevel=0.07, seg=3)
    slab(s, [(1.28, 0.3), (1.28, 0.02), (1.42, -0.1), (2.2, -0.04), (2.38, 0.1), (2.38, 0.3)], 0.44, colour='#2f5f78', bevel=0.07, seg=3)
    for i in range(5):
        for x in (-1, 1):
            s.box(0.02, 0.09, 0.14, (x * 0.2, 0.47, 1.35 + i * 0.2), TRIM, '#090a0c', bevel=0.008, seg=1)
            s.box(0.014, 0.18, 0.04, (x * 0.222, 0.1, 1.5 + i * 0.16), TRIM, '#24485a', bevel=0.004, seg=1)
    mag(s, 1.1, -0.06, 0.24, 0.36, 1.7, 0.18, -8, S)
    slab(s, [(0.86, 0.02), (1.34, 0.02), (1.3, -0.34), (0.9, -0.3)], 0.32, colour=K, bevel=0.03)
    pipe(s, 0.1, 2.4, 2.75, 0.45, colour=S)
    pipe(s, 0.16, 2.72, 3.6, 0.45, kind=TRIM, colour='#2b2f37', seg=24)
    for i in range(6):
        s.ring(0.162, 0.012, (0, 0.45, 2.86 + i * 0.12), TRIM, K, 'z', 24, 6)
    bore(s, 0.06, 3.61, 0.45)
    s.box(0.012, 0.18, 0.4, (-0.2, 0.5, 0.42), TRIM, '#08090b')
    s.box(0.1, 0.07, 0.07, (0.25, 0.56, 0.9), CHROME, L, bevel=0.015)
    for y in (0.5, 0.08):
        s.tube([(0, y, -0.55), (0, y - 0.03, -2.1)], 0.045, CHROME, S, 10, n=1)
    slab(s, [(-2.05, 0.62), (-2.24, 0.6), (-2.28, -0.32), (-2.1, -0.42), (-2.02, 0.0)], 0.26, colour=K, bevel=0.06, seg=3)
    rail(s, -0.45, 1.0, 0.69)
    dot(s, 0.2, 0.74, 1.12)
    irons(s, 2.2, 0.64, 1.04)
    pins(s, 0.36, [(0.6, 0.12), (-0.3, 0.16)])
    guard(s, 0.17, 0.82, -0.05, 0.34)
    return s


def rifle():
    s = Shape()
    G, G2 = '#4f6440', '#3e5033'
    grip(s, K, 0.3)
    slab(s, [(-0.62, -0.02), (-0.62, 0.32), (1.24, 0.32), (1.24, -0.28), (0.86, -0.3), (0.8, -0.1), (0.2, -0.02)], 0.38, colour=G, bevel=0.05)
    slab(s, [(-0.7, 0.3), (-0.62, 0.66), (1.52, 0.68), (1.62, 0.56), (1.62, 0.3)], 0.4, colour=G2, bevel=0.06, seg=3)
    s.box(0.012, 0.17, 0.5, (-0.2, 0.47, 0.62), TRIM, '#08090b')
    s.box(0.05, 0.1, 0.14, (-0.21, 0.4, 0.3), CHROME, S, (0, -16, 0), 0.02)
    # the long hand guard with its slots
    slab(s, [(1.6, 0.06), (1.62, 0.62), (4.35, 0.6), (4.44, 0.5), (4.42, 0.14), (4.3, 0.06)], 0.46, colour=G, bevel=0.1, seg=3)
    for i in range(7):
        for x in (-1, 1):
            s.box(0.024, 0.1, 0.24, (x * 0.226, 0.35, 1.92 + i * 0.35), TRIM, '#0c0e0b', bevel=0.04, seg=2)
            s.box(0.24 if x > 0 else 0.0001, 0.024, 0.22, (0, 0.062, 1.92 + i * 0.35), TRIM, '#0c0e0b', bevel=0.01, seg=1)
    rail(s, -0.5, 4.3, 0.7)
    pipe(s, 0.09, 4.4, 5.9, 0.4, colour=S)
    s.box(0.2, 0.3, 0.2, (0, 0.46, 4.75), CHROME, S, bevel=0.04)
    pipe(s, 0.13, 5.85, 6.55, 0.4, colour='#33373f', seg=22)
    for i in range(3):
        for a in range(0, 180, 60):
            s.box(0.28, 0.05, 0.1, (0, 0.4, 6.02 + i * 0.18), TRIM, '#08090b', (0, 0, a))
    bore(s, 0.06, 6.555, 0.4)
    mag(s, 1.06, -0.12, 0.24, 0.58, 1.55, 0.34, -10, '#30343b')
    # stock
    s.tube([(0, 0.34, -0.55), (0, 0.32, -1.9)], 0.12, CHROME, S, 16, n=1)
    slab(s, [(-1.05, 0.52), (-1.05, 0.14), (-1.5, 0.02), (-2.36, -0.7), (-2.62, -0.7), (-2.66, 0.5), (-2.5, 0.6)], 0.3, colour=G, bevel=0.07, seg=3)
    slab(s, [(-1.55, 0.02), (-2.2, -0.42), (-2.3, -0.1), (-2.1, 0.1)], 0.32, colour='#14160f', bevel=0.03)
    slab(s, [(-2.62, 0.56), (-2.8, 0.52), (-2.82, -0.7), (-2.62, -0.74)], 0.32, colour=K, bevel=0.05, seg=3)
    dot(s, 0.55, 0.77, 1.14)
    irons(s, 4.62, 0.62, 1.05)
    pins(s, 0.38, [(1.1, 0.16), (-0.4, 0.14), (0.12, 0.1)])
    s.cyl(0.05, 0.05, (0.21, 0.12, 0.04), CHROME, L, (0, 0, 90), seg=14)
    s.box(0.03, 0.05, 0.18, (0.23, 0.12, 0.1), CHROME, L, (24, 0, 0), 0.01)
    guard(s, 0.17, 0.82, -0.05, 0.36)
    for z in (-2.3, 4.2):
        s.ring(0.07, 0.016, (0, -0.02 if z > 0 else -0.78, z), CHROME, S, 'x', 16, 6)
    return s


def shotgun():
    s = Shape()
    W, W2 = '#8a4f28', '#6d3b1c'
    slab(s, [(0.0, 0.3), (-0.3, 0.38), (-0.95, 0.28), (-2.75, 0.16), (-2.86, 0.06), (-2.82, -0.98), (-2.62, -1.02), (-1.6, -0.5), (-0.95, -0.36), (-0.5, -0.5), (-0.16, -0.42), (0.02, -0.02)], 0.36, colour=W, bevel=0.12, seg=4)
    slab(s, [(-2.8, 0.14), (-2.95, 0.12), (-2.92, -1.0), (-2.78, -1.02)], 0.36, colour='#17181b', bevel=0.06, seg=3)
    slab(s, [(-0.1, -0.06), (-0.16, 0.4), (0.0, 0.62), (1.66, 0.66), (1.74, 0.58), (1.74, -0.02), (1.6, -0.1)], 0.42, kind=CHROME, colour='#6d747f', bevel=0.07, seg=3)
    s.box(0.012, 0.22, 0.62, (-0.212, 0.42, 0.8), TRIM, '#08090b')
    for x in (-1, 1):
        s.tube([(x * 0.215, 0.12, 0.2), (x * 0.215, 0.26, 0.4), (x * 0.215, 0.12, 0.62), (x * 0.215, 0.02, 0.4), (x * 0.215, 0.12, 0.2)], 0.012, CHROME, B, 6, n=3)
    pipe(s, 0.15, 1.7, 6.6, 0.52, colour='#565d69', seg=24)
    pipe(s, 0.17, 6.4, 6.62, 0.52, colour=S, seg=24)
    bore(s, 0.115, 6.625, 0.52)
    pipe(s, 0.13, 1.7, 5.6, 0.2, colour='#6d747f', seg=22)
    pipe(s, 0.15, 5.52, 5.76, 0.2, colour=S, seg=22, bevel=0.03)
    s.box(0.3, 0.5, 0.12, (0, 0.36, 5.3), CHROME, S, bevel=0.04)
    s.box(0.1, 0.05, 4.8, (0, 0.69, 4.1), CHROME, S, bevel=0.012)
    s.ball(0.04, (0, 0.775, 6.5), CHROME, B, seg=12)
    s.box(0.03, 0.06, 0.06, (0, 0.73, 6.5), CHROME, S)
    # the pump, a turned piece of wood with grooves
    rows = []
    for z in np.linspace(3.1, 4.75, 34):
        g = 0.026 * (0.5 + 0.5 * math.cos(z * 42)) if 3.3 < z < 4.55 else 0
        e = 1 - max(0, (abs(z - 3.925) - 0.7) / 0.125) * 0.25
        rows.append([(math.cos(a) * (0.27 - g) * e, 0.2 + math.sin(a) * (0.24 - g) * e, z) for a in np.linspace(0, 2 * math.pi, 22, endpoint=False)])
    p = Shape()
    o = p.grid(rows, TRIM, W2, wrap=True)
    p.face([o + j for j in range(22)], TRIM, W2)
    p.face([o + 33 * 22 + j for j in range(22)][::-1], TRIM, W2)
    from_ = p.object('pump')
    bm = bmesh.new()
    bm.from_mesh(from_.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(from_.data)
    bm.free()
    s.join(Shape.of(from_))
    wipe(from_)
    for i in range(4):
        s.cyl(0.085, 0.5, (0.27, 0.32, 0.25 + i * 0.22), TRIM, '#b8322a', (0, 0, 0), seg=14, bevel=0.012)
        s.cyl(0.088, 0.13, (0.27, 0.1, 0.25 + i * 0.22), CHROME, B, (0, 0, 0), seg=14, bevel=0.01)
    s.box(0.04, 0.12, 0.95, (0.23, 0.3, 0.58), TRIM, K, bevel=0.012)
    pins(s, 0.42, [(0.1, 0.1), (1.5, 0.12)])
    guard(s, 0.1, 0.8, -0.05, 0.36)
    return s


def sniper():
    s = Shape()
    W = '#6d5a34'
    slab(s, [(0.18, 0.1), (-0.2, 0.26), (-0.8, 0.3), (-2.7, 0.44), (-2.9, 0.36), (-2.9, -0.66), (-2.7, -0.72), (-1.9, -0.42), (-1.2, -0.3), (-0.72, -0.3), (-0.62, -0.94), (-0.28, -1.0), (-0.08, -0.5), (0.1, -0.14), (0.9, -0.18), (1.0, -0.12), (3.3, -0.04), (3.5, 0.08), (3.5, 0.32), (0.4, 0.34)], 0.4, colour=W, bevel=0.09, seg=3)
    slab(s, [(-1.1, 0.34), (-2.3, 0.46), (-2.36, 0.62), (-1.2, 0.56)], 0.3, colour=K, bevel=0.06, seg=3)
    slab(s, [(-2.86, 0.42), (-3.04, 0.38), (-3.04, -0.68), (-2.86, -0.72)], 0.4, colour=K, bevel=0.06, seg=3)
    pipe(s, 0.17, -0.35, 1.75, 0.44, colour='#5a616d', seg=26)
    s.box(0.012, 0.16, 0.6, (-0.168, 0.48, 0.65), TRIM, '#08090b')
    rows = [(1.7, 0.16), (2.4, 0.135), (8.4, 0.1)]
    for (a, ra), (b, rb) in zip(rows, rows[1:]):
        pipe(s, rb, a, b, 0.44, colour='#4b515c', seg=24, r2=ra, bevel=0)
    for i in range(6):
        a = i * math.pi / 3
        s.box(0.03, 0.03, 4.6, (math.cos(a) * 0.116, 0.44 + math.sin(a) * 0.116, 5.0), TRIM, '#23262d')
    pipe(s, 0.17, 8.3, 9.2, 0.44, colour='#33373f', seg=22, bevel=0.03)
    for i in range(3):
        s.box(0.36, 0.16, 0.1, (0, 0.44, 8.5 + i * 0.22), TRIM, '#08090b', bevel=0.02)
    bore(s, 0.07, 9.21, 0.44)
    # the big scope
    y = 1.18
    for r0, r1, a, b in ((0.21, 0.21, -1.25, -0.6), (0.21, 0.14, -0.6, -0.42), (0.14, 0.14, -0.42, 1.5), (0.14, 0.27, 1.5, 1.86), (0.27, 0.27, 1.86, 2.75)):
        pipe(s, r1, a, b, y, kind=TRIM, colour='#22252c', seg=28, r2=r0, bevel=0)
    s.cyl(0.24, 0.03, (0, y, 2.75), GLASS, '#2f7f9a', (90, 0, 0), seg=26)
    s.cyl(0.17, 0.03, (0, y, -1.26), GLASS, '#1f4f68', (90, 0, 0), seg=26)
    s.ring(0.275, 0.02, (0, y, 2.72), CHROME, S, 'z', 28, 8)
    s.ring(0.215, 0.018, (0, y, -1.22), CHROME, S, 'z', 28, 8)
    for at, rot in (((0, y + 0.2, 0.5), (0, 0, 0)), ((-0.2, y, 0.5), (0, 0, 90))):
        s.cyl(0.11, 0.16, at, TRIM, K, rot, seg=18, bevel=0.02)
    for z in (-0.1, 1.15):
        s.box(0.2, 0.42, 0.18, (0, 0.8, z), CHROME, S, bevel=0.03)
        s.ring(0.15, 0.03, (0, y, z), CHROME, S, 'z', 24, 8)
        s.cyl(0.035, 0.28, (0, y - 0.18, z), CHROME, L, (0, 0, 90), seg=10)
    # bolt
    s.tube([(-0.14, 0.42, 0.15), (-0.42, 0.34, 0.12), (-0.62, 0.12, 0.1)], 0.045, CHROME, L, 10, n=3)
    s.ball(0.1, (-0.66, 0.06, 0.1), TRIM, K, seg=16)
    slab(s, [(1.0, -0.1), (1.75, -0.08), (1.72, -0.5), (1.04, -0.55)], 0.26, colour=K, bevel=0.04)
    for x in (-1, 1):
        s.tube([(x * 0.12, 0.02, 3.3), (x * 0.17, 0.06, 5.4)], 0.045, TRIM, K, 10, n=1)
        s.ball(0.06, (x * 0.17, 0.06, 5.42), RUBBER, '#111216', seg=10)
    guard(s, 0.18, 0.9, -0.14, 0.32)
    return s


def lmg():
    s = Shape()
    T, T2 = '#7a6a45', '#645637'
    grip(s, K, 0.32)
    slab(s, [(-0.7, -0.04), (-0.74, 0.56), (-0.6, 0.7), (2.0, 0.7), (2.1, 0.6), (2.1, -0.14), (0.9, -0.16), (0.2, -0.04)], 0.5, colour=T, bevel=0.07, seg=3)
    slab(s, [(0.2, 0.68), (0.26, 0.9), (1.7, 0.9), (1.84, 0.68)], 0.46, colour=T2, bevel=0.06, seg=3)
    rail(s, 0.35, 1.6, 0.92)
    dot(s, 0.8, 0.98, 1.4)
    slab(s, [(2.05, -0.02), (2.05, 0.4), (4.1, 0.36), (4.2, 0.1), (4.0, -0.06)], 0.5, colour=T, bevel=0.1, seg=3)
    pipe(s, 0.16, 2.0, 6.3, 0.5, colour='#4b515c', seg=24)
    # cooling jacket with holes
    pipe(s, 0.235, 2.1, 5.1, 0.5, kind=CHROME, colour='#33373f', seg=26)
    for i in range(9):
        for a in range(-60, 241, 60):
            q = math.radians(a)
            s.cyl(0.05, 0.02, (math.cos(q) * 0.236, 0.5 + math.sin(q) * 0.236, 2.4 + i * 0.29), TRIM, '#08090b', (0, 0, a - 90), seg=10)
    pipe(s, 0.2, 6.25, 6.9, 0.5, colour='#33373f', r2=0.16, seg=22)
    bore(s, 0.12, 6.905, 0.5)
    s.box(0.12, 0.5, 0.12, (0, 0.85, 5.6), CHROME, S, bevel=0.03)
    s.box(0.03, 0.2, 0.04, (0, 1.2, 5.6), CHROME, L, bevel=0.008)
    # drum of ammunition and the belt that runs from it
    s.box(0.95, 1.05, 1.05, (0.1, -0.68, 1.35), TRIM, '#4c5238', bevel=0.12, seg=3)
    for z in (1.0, 1.7):
        s.box(0.97, 1.07, 0.06, (0.1, -0.68, z), TRIM, '#3a3f2a', bevel=0.02)
    s.box(0.4, 0.2, 0.02, (0.1, -0.6, 1.885), TRIM, '#d8b23a', bevel=0.004)
    for i in range(9):
        t = i / 8
        x, y = 0.52 - 0.25 * t * t, -0.18 + 0.78 * t
        s.cyl(0.05, 0.62, (x, y, 1.35), CHROME, B, (90, 0, 0), seg=12, bevel=0.01)
        s.cyl(0.05, 0.14, (x, y, 1.72), CHROME, '#a86a3a', (90, 0, 0), r2=0.012, seg=12)
    # stock and handle
    s.tube([(0, 0.4, -0.7), (0, 0.38, -1.2)], 0.14, CHROME, S, 14, n=1)
    slab(s, [(-1.0, 0.66), (-1.05, 0.12), (-1.6, 0.0), (-2.5, -0.62), (-2.78, -0.6), (-2.78, 0.6), (-2.6, 0.72)], 0.36, colour=T, bevel=0.09, seg=3)
    slab(s, [(-2.74, 0.68), (-2.92, 0.64), (-2.92, -0.6), (-2.74, -0.66)], 0.38, colour=K, bevel=0.06, seg=3)
    s.tube([(0.02, 0.7, 2.3), (0.02, 1.02, 2.32), (0.02, 1.08, 2.6), (0.02, 1.04, 3.3)], 0.055, TRIM, K, 10, n=4)
    for x in (-1, 1):
        s.tube([(x * 0.1, 0.24, 4.6), (x * 0.18, 0.16, 2.9)], 0.04, CHROME, S, 8, n=1)
        s.box(0.1, 0.06, 0.22, (x * 0.18, 0.15, 2.86), RUBBER, '#111216', bevel=0.02)
    pins(s, 0.5, [(0.3, 0.12), (1.8, 0.12), (-0.5, 0.2)], 0.03)
    guard(s, 0.18, 0.82, -0.05, 0.34)
    return s


def fuse(parts, voxel, smooth=6, out=None):
    """Melts parts into one skin, as a glove is one piece. Every new face keeps the colour of the part under it."""
    o = parts.object('melt')
    me = o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    n = len(me.polygons)
    k = np.zeros(n, np.int32)
    me.attributes['kind'].data.foreach_get('value', k)
    c = np.zeros(n * 3, np.float32)
    me.attributes['tone'].data.foreach_get('vector', c)
    c = c.reshape(-1, 3)
    tree = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons])
    m = o.modifiers.new('r', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    q = o.modifiers.new('s', 'SMOOTH')
    q.factor, q.iterations = 0.5, smooth
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    new = bpy.data.meshes.new_from_object(e)
    r = out or Shape()
    base = r.verts([v.co[:] for v in new.vertices])
    for p in new.polygons:
        i = tree.find_nearest(p.center)[2]
        r.face([base + v for v in p.vertices], int(k[i]), '#%02x%02x%02x' % tuple(int(round(float(x) * 255)) for x in c[i]))
    wipe(o)
    return r


GLOVE, PAD = '#3a3f45', '#33373d'


def forearm(p, wrist, elbow, s):
    """Cuff, strap and sleeve with folds."""
    w, e = np.array(wrist, float), np.array(elbow, float)
    d = e - w
    L_ = np.linalg.norm(d)
    d /= L_
    a = np.cross(d, (0, 1, 0))
    a /= np.linalg.norm(a)
    u = np.cross(a, d)

    def tube(t0, t1, f, kind, colour, n=26, seg=22):
        rows = []
        for t in np.linspace(t0, t1, n):
            row = []
            for q in np.linspace(0, 2 * math.pi, seg, endpoint=False):
                r = f(t, q)
                row.append(w + d * t * L_ + (a * math.cos(q) * 1.08 + u * math.sin(q) * 0.92) * r)
            rows.append(row)
        o = p.grid(rows, kind, colour, wrap=True)
        p.face([o + j for j in range(seg)][::-1], kind, colour)
        p.face([o + (n - 1) * seg + j for j in range(seg)], kind, colour)
    tube(-0.06, 0.13, lambda t, q: 0.3 + max(0, t) * 0.4, TRIM, GLOVE, 8)
    tube(0.05, 0.1, lambda t, q: 0.365, TRIM, '#1f2227', 6)
    tube(0.11, 1.0, lambda t, q: 0.4 + t * 0.26 + 0.035 * math.sin(t * 34 + math.sin(q + s) * 1.6) * (1 - t * 0.6) + 0.02 * math.sin(q * 3 + t * 9), CLOTH, '#ffffff', 60, 26)


def hand_r():
    """The hand that holds the grip, with a finger on the trigger."""
    p = Shape()
    p.box(0.3, 0.86, 0.8, (-0.27, -0.42, -0.24), TRIM, GLOVE, (12, 6, 0), 0.15, 3)
    p.ball(0.3, (-0.08, -0.42, -0.44), TRIM, GLOVE, (0.95, 1.4, 0.75), 18, (12, 0, 0))
    for y, r, l in ((-0.3, 0.115, 1.0), (-0.52, 0.112, 0.97), (-0.72, 0.1, 0.9)):
        z = y * 0.24
        p.tube([(-0.34, y, z - 0.05), (-0.33, y, z + 0.2), (-0.2, y - 0.01, z + 0.36 * l), (0.06, y - 0.02, z + 0.36 * l), (0.23, y - 0.02, z + 0.22), (0.25, y - 0.02, z + 0.02)], [r * 1.06, r * 1.08, r * 1.02, r * 0.98, r * 0.92, r * 0.8], TRIM, GLOVE, 12, n=4)
    p.tube([(-0.32, -0.1, 0.0), (-0.32, -0.08, 0.28), (-0.27, -0.1, 0.5), (-0.13, -0.16, 0.52), (0.02, -0.18, 0.47)], [0.115, 0.115, 0.105, 0.098, 0.085], TRIM, GLOVE, 12, n=4)
    p.tube([(-0.2, -0.2, -0.46), (0.06, -0.08, -0.44), (0.24, -0.03, -0.2), (0.27, -0.04, 0.12), (0.25, -0.05, 0.3)], [0.16, 0.15, 0.125, 0.11, 0.09], TRIM, GLOVE, 12, n=4)
    for y in (-0.12, -0.32, -0.53, -0.72):
        p.ball(0.095, (-0.415, y, 0.03 + y * 0.24), TRIM, PAD, (0.6, 0.9, 1.25), 12)
    s = fuse(p, 0.036, 4)
    forearm(s, (-0.2, -0.52, -0.62), (-1.25, -1.7, -4.6), 0.4)
    return s


def hand_l():
    """The hand under the front of the gun. Its palm is at the origin and faces up."""
    p = Shape()
    p.box(0.78, 0.26, 0.86, (0.08, -0.22, -0.06), TRIM, GLOVE, (0, 0, 8), 0.12, 3)
    p.ball(0.26, (0.26, -0.24, -0.24), TRIM, GLOVE, (1.1, 0.75, 1.3), 16)
    for i, z in enumerate((-0.34, -0.12, 0.1, 0.31)):
        r = (0.095, 0.11, 0.115, 0.108)[i]
        l = (0.86, 0.98, 1.0, 0.96)[i]
        p.tube([(0.02, -0.24, z), (-0.24, -0.23, z * 1.02), (-0.4 * (0.94 + l * 0.06), -0.08, z * 1.03), (-0.42, 0.14 * l, z * 1.03), (-0.34, 0.3 * l, z * 1.0)], [r * 1.08, r * 1.08, r * 1.04, r * 0.98, r * 0.82], TRIM, GLOVE, 12, n=4)
        p.ball(0.09, (-0.36, -0.24, z), TRIM, PAD, (1.0, 0.65, 0.95), 12)
    p.tube([(0.3, -0.2, -0.28), (0.45, -0.06, -0.08), (0.44, 0.12, 0.14), (0.36, 0.22, 0.32)], [0.155, 0.13, 0.112, 0.09], TRIM, GLOVE, 12, n=4)
    s = fuse(p, 0.036, 4)
    forearm(s, (0.32, -0.36, -0.46), (2.0, -2.0, -4.2), 1.7)
    return s


ALL = dict(pistol=(pistol, 3600), smg=(smg, 5600), rifle=(rifle, 7000), shotgun=(shotgun, 6000), sniper=(sniper, 6600), lmg=(lmg, 8000), handr=(hand_r, 4200), handl=(hand_l, 4200))

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    out, names = a[0], a[1:] or list(ALL)
    os.makedirs(out, exist_ok=True)
    for x in list(bpy.data.objects):
        bpy.data.objects.remove(x)
    for n in names:
        f, tris = ALL[n]
        o = save(f(), f'{out}/{n}.bin', ground=False, tris=tris, angle=38 if not n.startswith('hand') else 80, soft=0.1)
        if '--look' in sys.argv:
            h = n.startswith('hand')
            c = (0, 0.1, 2.0) if not h else (-0.2, -0.6, -1.4)
            k = {'pistol': 0.5, 'smg': 0.8, 'handr': 0.75, 'handl': 0.75, 'sniper': 1.35}.get(n, 1.05)
            if n == 'pistol':
                c = (0, -0.1, 0.5)
            q = Shape.of(o)
            q.v = [(x, y + 3, z) for x, y, z in q.v]
            q.k = [TRIM if v == CLOTH else v for v in q.k]
            wipe(o)
            o = q.object('look')
            o.data.shade_smooth()
            o.data.set_sharp_from_angle(angle=0.66)
            picture([o], f'{out}/{n}.jpg', eye=(c[0] - 9 * k, c[1] + 3 + 3.4 * k, c[2] + (3.6 if not h else 6) * k), look=(c[0], c[1] + 3, c[2]), size=(900, 480), lens=44)
        for x in list(bpy.data.objects):
            bpy.data.objects.remove(x)
