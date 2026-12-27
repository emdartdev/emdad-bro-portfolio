"""The vehicles of EMD Theft Auto VI, modelled by hand in Blender. Every shape is our own; none copies a real make.
python cars.py <out folder> [names] [--look]   then   python pack.py <out folder> <file for the website>"""
import sys, os
from kit import *

W, K, G2, S2 = '#ffffff', '#15171d', '#3a3f49', '#c4cad2'


def lerp(a, b, t):
    return a + (b - a) * t


def hull(Z, half, low, belt, top, bow, side=0.985, crown=0.62, tuck=0.93, crease=0.72, kind=PAINT, colour=W, sill=None, slope=0.0):
    """A closed car body. Every value is a curve along the length. `bow` curves the bumpers seen from above."""
    rows = []
    for z in Z:
        w, b, s, t, q = (float(f(z)) for f in (half, low, belt, top, bow))
        h = s - b
        prof = [(0, b), (0.5, b), (0.84, b), (tuck, b + 0.035), (tuck + (side - tuck) * 0.8, b + h * 0.2), (0.998, b + h * 0.42), (1.0, b + h * 0.56), (side, b + h * crease), (side - 0.004, b + h * (crease + 0.05)), (0.965, b + h * 0.9), (0.93, s - h * 0.015), (0.88, s + (t - s) * 0.16), (0.78, s + (t - s) * 0.42), (crown, s + (t - s) * 0.74), (0.4, s + (t - s) * 0.92), (0.2, s + (t - s) * 0.985), (0, t)]
        rows.append([(x * w, y, z - q * abs(x) ** 2.2 + slope * (y - b)) for x, y in prof])
    n = len(rows[0])
    s = Shape()

    def pick(i, j):
        return (TRIM, K) if j < 3 else (kind, colour)
    s.grid(rows, pick=pick, flip=False)
    for r, back in ((rows[0], True), (rows[-1], False)):
        o = s.verts(r)
        m = n // 2
        # the end is closed by strips between bottom and top, so its shading stays flat
        for j in range(m - 1 + (n % 2)):
            a, b2, c, d = o + j, o + j + 1, o + n - 2 - j, o + n - 1 - j
            f = [a, b2, c, d]
            s.face(f[::-1] if not back else f, kind, colour)
    out = Shape().both(s).weld(0.0006)
    return fix(out)


def fix(s):
    """All faces look outwards."""
    o = s.object()
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    r = Shape.of(o)
    wipe(o)
    return r


def cabin(z4, z3, z2, z1, base, roof, wb, wr, posts=(), bend=0.1, back=True, roofkind=(PAINT, W), n=(6, 8, 7), rake=1.0, sidefrom=None, sideto=None, pillar=0.055, drop=0.04):
    """Windows and roof. z1 windscreen foot, z2 its top, z3 top of the rear window, z4 its foot. `posts`: (from, to) along z where the side is painted."""
    Zs = sorted({*np.linspace(z4, z3, n[0]), *np.linspace(z3, z2, n[1]), *np.linspace(z2, z1, n[2]), *[p for a in posts for p in a]})
    H = curve([(z4, 0), (lerp(z4, z3, 0.5), 0.55), (z3, 0.955), (lerp(z3, z2, 0.45), 1), (z2, 0.95), (lerp(z2, z1, 0.5), 0.55 * rake), (z1, 0)])
    rows = []
    for z in Zs:
        h = max(0.012, float(H(z))) * (roof - base(z))
        b, w0 = float(base(z)), float(wb(z))
        w1 = lerp(w0, wr, min(1, h / (roof - b)))
        c = pillar
        prof = [(w0, -0.05), (w0, 0.0), (lerp(w0, w1, 0.5) + 0.012, h * 0.5), (lerp(w0, w1, 0.9) + 0.004, h * 0.88 - 0.01), (w1 - 0.012, h * 0.955), (w1 - c * 0.9, h * 0.99), (w1 * 0.62, h + 0.012), (w1 * 0.3, h + 0.022), (0, h + 0.026)]
        q = bend if z > (z2 + z3) / 2 else -bend
        k = 1 if z >= z2 else (1 if z <= z3 else 0)
        k = max(0, (z - lerp(z3, z2, 0.6)) / (z1 - lerp(z3, z2, 0.6))) if z > (z2 + z3) / 2 else max(0, (lerp(z3, z2, 0.4) - z) / (lerp(z3, z2, 0.4) - z4))
        rows.append([(x, b + y, z - q * k * (x / w0) ** 2) for x, y in prof])
    s = Shape()
    lo, hi = sidefrom if sidefrom is not None else z4, sideto if sideto is not None else z1

    def pick(i, j):
        z = (Zs[i] + Zs[i + 1]) / 2
        if j == 0:
            return PAINT, W
        if j in (1, 2):
            if any(a < z < b for a, b in posts):
                return TRIM, '#0e1015'
            return (GLASS, '#0a0e14') if lo < z < hi else (PAINT, W)
        if j in (3, 4):
            return PAINT, W
        if z > z2 + 0.02 or (z < z3 - 0.02 and back):
            return GLASS, '#0a0e14'
        return roofkind
    s.grid(rows, pick=pick)
    return Shape().both(s).weld(0.0006)


def wells(body, wheels, gap=0.055, deep=0.34, top=1.0):
    t = []
    for x, y, z, r in wheels:
        for sgn in (-1, 1):
            c = Shape()
            c.cyl(r + gap, deep, (sgn * (x + deep / 2 - 0.2), y + 0.012, z), rot=(0, 0, 90), seg=36)
            t.append(fix(c.weld()))
    return body.cut(t)


def lips(out, skin, wheels, gap=0.055, w=0.04, kind=PAINT, colour=W, lift=0.012, lo=-8):
    for x, y, z, r in wheels:
        R = r + gap + w * 0.32
        p = [(z + math.cos(a) * R, y + 0.012 + math.sin(a) * R) for a in np.radians(np.linspace(lo, 180 - lo, 26))]
        half = Shape()
        skin.line(half, p, 'x+', w, kind, colour, lift)
        out.both(half)


def both_patch(out, skin, quad, way, **k):
    h = Shape()
    skin.patch(h, quad, way, **k)
    out.both(h)


def both_line(out, skin, pts, way, **k):
    h = Shape()
    skin.line(h, pts, way, **k)
    out.both(h)


def mirrors(out, x, y, z, s=1.0, kind=PAINT, colour=W):
    h = Shape()
    h.box(0.15 * s, 0.03, 0.05, (x + 0.05, y - 0.03, z), TRIM, K, bevel=0.01)
    h.box(0.17 * s, 0.125 * s, 0.1 * s, (x + 0.17 * s, y + 0.03, z), kind, colour, (0, -8, 0), 0.036, 3)
    h.box(0.14 * s, 0.095 * s, 0.012, (x + 0.17 * s, y + 0.03, z - 0.05 * s), CHROME, '#aeb6c0', (0, -8, 0), 0.01, 1)
    out.both(h)


def plate(out, y, z, back=False, w=0.44):
    out.box(w, 0.115, 0.016, (0, y, z), TRIM, '#e9ecee', bevel=0.012, seg=1)
    out.box(w * 0.82, 0.036, 0.004, (0, y - 0.012, z + (-0.0095 if back else 0.0095)), TRIM, '#23262e')
    out.box(w * 0.4, 0.018, 0.004, (0, y + 0.03, z + (-0.0095 if back else 0.0095)), TRIM, '#23262e')


def handles(out, skin, pts, colour=(PAINT, W)):
    for z, y in pts:
        both_patch(out, skin, [(z - 0.09, y - 0.02), (z + 0.09, y - 0.02), (z + 0.09, y + 0.02), (z - 0.09, y + 0.02)], 'x+', kind=TRIM, colour='#101217', lift=0.002, n=(3, 2), round=0.4)
        p = skin.hit(z, y, 'x+')
        if p:
            out.both(Shape().box(0.022, 0.026, 0.15, (p[0][0] + 0.016, y + 0.006, z), *colour, bevel=0.009))


# ---------------------------------------------------------------- the family car, and the police car made from it
def sedan(police=False):
    l, w = 2.2, 0.95
    r, zf, zb = 0.335, 1.36, -1.3
    Z = [-2.2, -2.185, -2.14, -2.05, -1.9, -1.7, -1.45, -1.2, -0.9, -0.5, 0, 0.45, 0.8, 1.05, 1.3, 1.55, 1.8, 1.95, 2.06, 2.13, 2.175, 2.2]
    half = curve([(-2.2, 0.8), (-2.17, 0.85), (-2.05, 0.9), (-1.6, 0.94), (-0.5, 0.945), (0.8, 0.945), (1.5, 0.94), (1.95, 0.9), (2.12, 0.86), (2.2, 0.78)])
    low = curve([(-2.2, 0.42), (-2.17, 0.33), (-2.0, 0.27), (-1.5, 0.22), (1.6, 0.2), (2.0, 0.21), (2.16, 0.27), (2.2, 0.36)])
    belt = curve([(-2.2, 0.8), (-2.16, 0.9), (-2.0, 0.955), (-1.4, 0.97), (0, 0.935), (0.9, 0.915), (1.6, 0.86), (1.95, 0.79), (2.13, 0.72), (2.2, 0.6)])
    top = curve([(-2.2, 0.84), (-2.16, 0.95), (-2.05, 1.0), (-1.5, 1.015), (0, 0.98), (0.95, 0.985), (1.5, 0.935), (1.9, 0.855), (2.1, 0.77), (2.2, 0.62)])
    bow = curve([(-2.2, 0.17), (-1.8, 0.1), (-1.0, 0), (1.0, 0), (1.7, 0.09), (2.2, 0.3)])
    body = hull(Z, half, low, belt, top, bow)
    skin = Skin(body)
    wh = [(0.945, r, zf, r), (0.945, r, zb, r)]
    s = wells(body, wh)
    lips(s, skin, wh)
    base = curve([(-2.2, 0.985), (-1.2, 0.965), (0, 0.935), (1.2, 0.935)])
    s.join(cabin(-1.72, -0.98, 0.32, 1.12, base, 1.455, curve([(-1.72, 0.74), (-1.2, 0.845), (0, 0.865), (0.8, 0.85), (1.12, 0.78)]), 0.6, posts=((-0.27, -0.19), (-1.02, -0.97)), sidefrom=-1.4, sideto=0.86))
    # lines of the doors, bonnet and boot
    for p in ([(0.92, 0.26), (0.95, 0.6), (0.86, 0.925)], [(-0.23, 0.24), (-0.23, 0.94)], [(-1.0, 0.95), (-1.02, 0.72), (-0.9, 0.5), (-0.88, 0.25)], [(0.92, 0.27), (-0.88, 0.26)]):
        both_line(s, skin, p, 'x+', w=0.011)
    for p in ([(0.93, 0.455), (-0.87, 0.468)], [(1.8, 0.49), (1.96, 0.5)], [(-1.73, 0.49), (-1.98, 0.5)]):
        both_line(s, skin, p, 'x+', w=0.05, kind=TRIM, colour='#1b1e25', lift=0.009)
    both_line(s, skin, [(0.74, 1.1), (0.7, 1.5), (0.62, 1.98)], 'y+', w=0.011)
    s_line = Shape()
    skin.line(s_line, [(-0.62, 1.985), (0.62, 1.985)], 'y+', 0.011)
    skin.line(s_line, [(-0.74, -1.76), (-0.72, -2.12)], 'y+', 0.011)
    skin.line(s_line, [(0.74, -1.76), (0.72, -2.12)], 'y+', 0.011)
    s.join(s_line)
    handles(s, skin, [(-0.05, 0.79), (-0.8, 0.8)])
    # face
    both_patch(s, skin, [(0.4, 0.64), (0.8, 0.655), (0.8, 0.775), (0.44, 0.735)], 'z+', kind=TRIM, colour='#0e1116', lift=0.004, n=(10, 5), round=0.25)
    both_patch(s, skin, [(0.44, 0.655), (0.77, 0.67), (0.775, 0.755), (0.47, 0.72)], 'z+', kind=HEAD, colour='#fff2d0', lift=0.011, n=(9, 4), round=0.3)
    skin.patch(s, [(-0.36, 0.6), (0.36, 0.6), (0.34, 0.725), (-0.34, 0.725)], 'z+', TRIM, '#0c0e12', 0.012, (20, 5), 0.08)
    for i in range(4):
        skin.line(s, [(-0.345, 0.62 + i * 0.028), (0.345, 0.62 + i * 0.028)], 'z+', 0.01, CHROME, '#9aa2ac', 0.022)
    skin.patch(s, [(-0.6, 0.335), (0.6, 0.335), (0.55, 0.43), (-0.55, 0.43)], 'z+', TRIM, '#0c0e12', 0.009, (20, 4), 0.06)
    both_patch(s, skin, [(0.64, 0.35), (0.76, 0.355), (0.76, 0.44), (0.64, 0.435)], 'z+', kind=HEAD, colour='#c9b98c', lift=0.008, n=(4, 4), round=0.8)
    both_line(s, skin, [(0.0, 0.505), (0.82, 0.515)], 'z+', w=0.05, kind=TRIM, colour='#1b1e25', lift=0.013)
    # tail
    both_patch(s, skin, [(0.42, 0.74), (0.83, 0.74), (0.83, 0.88), (0.46, 0.87)], 'z-', kind=TRIM, colour='#16080a', lift=0.004, n=(10, 5), round=0.15)
    both_patch(s, skin, [(0.45, 0.76), (0.8, 0.76), (0.8, 0.865), (0.485, 0.855)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.01, n=(8, 4), round=0.2)
    both_line(s, skin, [(0.0, 0.515), (0.84, 0.52)], 'z-', w=0.05, kind=TRIM, colour='#1b1e25', lift=0.013)
    skin.patch(s, [(-0.5, 0.33), (0.5, 0.33), (0.56, 0.42), (-0.56, 0.42)], 'z-', TRIM, '#101217', 0.006, (12, 3), 0.1)
    plate(s, 0.8, -2.208, True)
    plate(s, 0.5, 2.212)
    s.both(Shape().cyl(0.038, 0.16, (0.5, 0.29, -2.14), CHROME, S2, (90, 0, 0), seg=14))
    mirrors(s, 0.84, 1.0, 0.74)
    s.both(Shape().tube([(0.5, 0.965, 1.13), (0.3, 1.0, 1.14), (0.05, 1.005, 1.13)], 0.009, TRIM, K, 5))
    s.box(1.3, 0.1, 2.9, (0, 0.26, 0), TRIM, K)
    if police:
        for q, c in (([(1.05, 0.5), (-1.02, 0.5), (-1.02, 0.7), (1.05, 0.7)], '#1c4fa6'),):
            both_patch(s, skin, q, 'x+', kind=TRIM, colour=c, lift=0.0035, n=(16, 3))
        both_line(s, skin, [(1.05, 0.72), (-1.02, 0.725)], 'x+', w=0.018, kind=TRIM, colour='#f0b429', lift=0.004)
        both_patch(s, skin, [(0.12, 0.55), (0.62, 0.55), (0.62, 0.65), (0.12, 0.65)], 'x+', kind=TRIM, colour='#f4f6f7', lift=0.007, n=(4, 2))
        s.box(1.16, 0.035, 0.26, (0, 1.5, -0.3), TRIM, K, bevel=0.012)
        for x, c in ((0.31, '#ff3434'), (-0.31, '#3a80ff')):
            s.box(0.5, 0.1, 0.23, (x, 1.565, -0.3), SIREN, c, bevel=0.03, seg=3)
        s.box(0.1, 0.105, 0.2, (0, 1.565, -0.3), TRIM, '#d7dce1', bevel=0.02)
        s.tube([(-0.5, 0.36, 2.28), (-0.5, 0.72, 2.24), (0.5, 0.72, 2.24), (0.5, 0.36, 2.28)], 0.03, TRIM, K, 8, n=5)
        s.both(Shape().box(0.06, 0.4, 0.05, (0.26, 0.54, 2.27), TRIM, K, bevel=0.015))
        s.tube([(0.5, 1.0, -1.8), (0.5, 1.7, -2.0)], 0.008, TRIM, K, 5, n=2)
        s.cyl(0.05, 0.16, (0.88, 1.09, 0.92), CHROME, S2, (90, 0, 0), seg=12)
    return s, dict(wheels=[(0.84, r, zf, r, 0.235, 0), (0.84, r, zb, r, 0.235, 0)], seat=(0.36, 0.02, 0.02))


# ---------------------------------------------------------------- the low fast one
def sport():
    r, zf, zb = 0.335, 1.34, -1.24
    Z = [-2.15, -2.13, -2.08, -1.98, -1.8, -1.55, -1.25, -0.95, -0.6, -0.2, 0.2, 0.6, 0.95, 1.25, 1.5, 1.72, 1.88, 2.0, 2.08, 2.13, 2.15]
    half = curve([(-2.15, 0.84), (-2.08, 0.91), (-1.8, 0.965), (-1.24, 0.98), (-0.4, 0.94), (0.4, 0.935), (1.3, 0.965), (1.75, 0.93), (2.02, 0.87), (2.15, 0.76)])
    low = curve([(-2.15, 0.46), (-2.1, 0.34), (-1.9, 0.24), (-1.3, 0.17), (1.6, 0.15), (2.0, 0.17), (2.12, 0.22), (2.15, 0.27)])
    belt = curve([(-2.15, 0.78), (-2.1, 0.87), (-1.8, 0.93), (-1.25, 0.93), (-0.4, 0.84), (0.4, 0.795), (1.3, 0.775), (1.75, 0.66), (2.02, 0.53), (2.15, 0.4)])
    top = curve([(-2.15, 0.81), (-2.1, 0.905), (-1.85, 0.945), (-1.2, 0.95), (-0.3, 0.84), (0.6, 0.81), (1.1, 0.76), (1.6, 0.66), (1.95, 0.54), (2.15, 0.41)])
    bow = curve([(-2.15, 0.14), (-1.8, 0.08), (-1.0, 0), (1.0, 0), (1.6, 0.12), (2.15, 0.42)])
    body = hull(Z, half, low, belt, top, bow, side=0.965, crown=0.6, tuck=0.95, crease=0.66)
    skin = Skin(body)
    wh = [(0.965, r, zf, r), (0.98, r, zb, r)]
    # the big scoop in front of the rear wheels
    s = wells(body, wh, gap=0.045)
    lips(s, skin, wh, gap=0.045, w=0.032)
    base = curve([(-2.1, 0.92), (-1.2, 0.93), (-0.3, 0.835), (1.0, 0.775)])
    cab = cabin(-1.75, -0.5, 0.06, 1.0, base, 1.17, curve([(-1.75, 0.56), (-1.0, 0.72), (-0.2, 0.8), (0.6, 0.77), (1.0, 0.68)]), 0.5, posts=((-0.62, -0.5),), sidefrom=-0.98, sideto=0.72, bend=0.14, n=(7, 5, 8), pillar=0.05)
    cs = Skin(cab)
    s.join(cab)
    # slats over the engine
    for i in range(6):
        cs.line(s, [(-0.42 + i * 0.012, -0.72 - i * 0.15), (0.42 - i * 0.012, -0.72 - i * 0.15)], 'y+', 0.085, TRIM, '#1b1e25', 0.016 + i * 0.002, 0.08)
    both_patch(s, skin, [(-0.66, 0.42), (-0.4, 0.38), (-0.34, 0.72), (-0.78, 0.8)], 'x+', kind=TRIM, colour='#090a0d', lift=0.004, n=(6, 6), round=0.12)
    for i in range(3):
        both_line(s, skin, [(-0.68 - i * 0.02, 0.5 + i * 0.09), (-0.38 + i * 0.01, 0.47 + i * 0.09)], 'x+', w=0.016, kind=TRIM, colour='#2a2e37', lift=0.012)
    for p in ([(0.86, 0.22), (0.9, 0.5), (0.72, 0.785)], [(-0.36, 0.83), (-0.36, 0.42), (-0.28, 0.22)], [(0.86, 0.22), (-0.28, 0.21)]):
        both_line(s, skin, p, 'x+', w=0.01)
    both_line(s, skin, [(0.88, 0.53), (0.6, 0.55), (-0.33, 0.62)], 'x+', w=0.012, kind=TRIM, colour='#3a3f49', lift=0.006)
    both_line(s, skin, [(0.95, 0.19), (-0.85, 0.2)], 'x+', w=0.075, kind=TRIM, colour=K, lift=0.02)
    both_line(s, skin, [(0.62, 1.0), (0.5, 1.45), (0.3, 1.86)], 'y+', w=0.011)
    # stripes over the nose
    both_line(s, skin, [(0.13, 1.0), (0.11, 1.45), (0.07, 1.95)], 'y+', w=0.1, kind=TRIM, colour='#14161c', lift=0.004)
    both_patch(s, skin, [(0.34, 1.32), (0.5, 1.28), (0.46, 1.52), (0.32, 1.54)], 'y+', kind=TRIM, colour='#0a0b0e', lift=0.004, n=(4, 5), round=0.3)
    both_patch(s, skin, [(0.3, 0.44), (0.78, 0.46), (0.8, 0.545), (0.44, 0.5)], 'z+', kind=TRIM, colour='#0b0d11', lift=0.004, n=(12, 4), round=0.12)
    both_patch(s, skin, [(0.36, 0.45), (0.76, 0.475), (0.77, 0.515), (0.46, 0.485)], 'z+', kind=HEAD, colour='#eaf4ff', lift=0.011, n=(10, 3), round=0.15)
    skin.patch(s, [(-0.48, 0.265), (0.48, 0.265), (0.4, 0.36), (-0.4, 0.36)], 'z+', TRIM, '#090a0d', 0.01, (20, 4), 0.05)
    both_patch(s, skin, [(0.55, 0.275), (0.78, 0.29), (0.76, 0.4), (0.5, 0.37)], 'z+', kind=TRIM, colour='#090a0d', lift=0.005, n=(7, 4), round=0.15)
    s.tube([(x, 0.2, 2.2 - 0.42 * (abs(x) / 0.76) ** 2.2) for x in np.linspace(-0.8, 0.8, 11)], 0.022, TRIM, K, 6, n=1)
    skin.patch(s, [(-0.8, 0.66), (0.8, 0.66), (0.84, 0.81), (-0.84, 0.81)], 'z-', TRIM, '#0b0c10', 0.004, (18, 4), 0.06)
    both_line(s, skin, [(0.0, 0.742), (0.79, 0.742)], 'z-', w=0.035, kind=TAIL, colour='#ff2a20', lift=0.02)
    both_line(s, skin, [(0.5, 0.782), (0.79, 0.782)], 'z-', w=0.02, kind=TAIL, colour='#ff2a20', lift=0.02)
    skin.patch(s, [(-0.7, 0.33), (0.7, 0.33), (0.62, 0.5), (-0.62, 0.5)], 'z-', TRIM, '#0b0c10', 0.006, (14, 3), 0.08)
    for x in (-0.42, -0.14, 0.14, 0.42):
        s.box(0.016, 0.16, 0.22, (x, 0.29, -2.06), TRIM, K)
    s.both(Shape().cyl(0.055, 0.2, (0.27, 0.42, -2.08), CHROME, S2, (90, 0, 0), seg=16).cyl(0.04, 0.21, (0.27, 0.42, -2.085), TRIM, '#050608', (90, 0, 0), seg=12))
    plate(s, 0.57, -2.165, True)
    wing = Shape()
    pts = []
    for x in np.linspace(0, 0.86, 8):
        u = x / 0.86
        pts.append([(x, 1.155 - 0.03 * u ** 2 + y, -1.98 + z - 0.02 * u ** 2) for y, z in ((0, 0.17), (0.016, 0.08), (0.03, -0.08), (0.012, -0.09), (-0.012, 0.02))])
    wing.grid(pts, PAINT, W, wrap=True)
    wing.box(0.02, 0.15, 0.3, (0.87, 1.13, -2.0), TRIM, K, bevel=0.008)
    wing.box(0.03, 0.24, 0.12, (0.52, 1.03, -1.95), TRIM, K, (12, 0, 0), 0.01)
    s.both(fix(wing))
    mirrors(s, 0.76, 0.89, 0.62, 0.92)
    s.box(1.3, 0.08, 2.9, (0, 0.2, 0), TRIM, K)
    return s, dict(wheels=[(0.86, r, zf, r, 0.25, 1), (0.855, r, zb, r, 0.29, 1)], seat=(0.36, -0.12, -0.1))


# ---------------------------------------------------------------- the open pink one, painted like a rickshaw
def flower(s, skin, z, y, r, way, c, heart='#ffd23a', turn=0.0):
    """One painted flower, lying on the skin."""
    for i in range(6):
        a = turn + i * math.pi / 3
        u, v = z + math.cos(a) * r * 0.62, y + math.sin(a) * r * 0.62
        e, f = math.cos(a) * r * 0.44, math.sin(a) * r * 0.44
        both_patch(s, skin, [(u - e * 0.9 + f * 0.7, v - f * 0.9 - e * 0.7), (u + e + f * 0.75, v + f - e * 0.75), (u + e - f * 0.75, v + f + e * 0.75), (u - e * 0.9 - f * 0.7, v - f * 0.9 + e * 0.7)], way, kind=TRIM, colour=c, lift=0.004 + 0.0004 * (i % 2), n=(3, 3), round=0.42)
    q = r * 0.3
    both_patch(s, skin, [(z - q, y - q), (z + q, y - q), (z + q, y + q), (z - q, y + q)], way, kind=TRIM, colour=heart, lift=0.008, n=(4, 4), round=0.5)


def cabrio():
    r, zf, zb = 0.36, 1.52, -1.42
    Z = [-2.52, -2.5, -2.44, -2.3, -2.05, -1.75, -1.4, -1.05, -0.7, -0.3, 0.1, 0.5, 0.85, 1.2, 1.55, 1.85, 2.1, 2.26, 2.35, 2.38]
    half = curve([(-2.52, 0.8), (-2.44, 0.88), (-2.0, 0.935), (-1.4, 0.95), (0, 0.94), (1.5, 0.935), (2.1, 0.9), (2.32, 0.84), (2.38, 0.76)])
    low = curve([(-2.52, 0.44), (-2.4, 0.33), (-2.0, 0.25), (1.9, 0.23), (2.3, 0.3), (2.38, 0.4)])
    belt = curve([(-2.52, 0.86), (-2.44, 0.95), (-2.0, 1.0), (-1.4, 0.98), (-0.7, 0.92), (0.4, 0.9), (1.4, 0.92), (2.1, 0.9), (2.33, 0.82), (2.38, 0.74)])
    top = curve([(-2.52, 0.88), (-2.42, 0.98), (-1.9, 1.05), (-1.3, 1.045), (-0.5, 0.98), (0.6, 0.985), (1.4, 1.02), (2.0, 0.985), (2.3, 0.88), (2.38, 0.77)])
    bow = curve([(-2.52, 0.1), (-1.8, 0.03), (1.5, 0.02), (2.38, 0.16)])
    body = hull(Z, half, low, belt, top, bow, side=0.975, crown=0.66, crease=0.6)
    skin = Skin(body)
    wh = [(0.94, r, zf, r), (0.95, r, zb, r)]
    hole = Shape().box(1.42, 0.9, 2.02, (0, 0.98, -0.42), rot=(0, 0, 0), bevel=0.13, seg=4)
    s = wells(body.cut([fix(hole.weld())], '#8a2a4e'), wh)
    lips(s, skin, wh, w=0.05, kind=CHROME, colour='#dfe4ea')
    # inside: two rows of seats with stitched backs, a dashboard and a wheel
    s.box(1.4, 0.05, 2.0, (0, 0.54, -0.42), TRIM, '#5a1f3a')
    for z, tall in ((-0.36, 0.44), (-1.2, 0.4)):
        for x in ((-0.35, 0.35) if z > -1 else (0,)):
            w = 0.6 if x else 1.32
            s.box(w, 0.2, 0.5, (x, 0.7, z + 0.1), TRIM, '#fff0dc', bevel=0.07, seg=3)
            s.box(w, tall, 0.17, (x, 0.98, z - 0.2), TRIM, '#fff0dc', (-12, 0, 0), 0.07, 3)
            for i in range(5 if x else 11):
                n = 5 if x else 11
                s.box(0.014, tall * 0.8, 0.02, (x + (i - (n - 1) / 2) * w / (n + 0.6), 0.985, z - 0.112), TRIM, '#e8447e', (-12, 0, 0))
    s.box(1.4, 0.2, 0.16, (0, 0.92, 0.55), TRIM, '#fff0dc', bevel=0.05, seg=3)
    for x in (-0.46, -0.3, 0.3):
        s.cyl(0.055, 0.02, (x, 0.95, 0.465), CHROME, '#dfe4ea', (90, 0, 0), seg=16)
        s.cyl(0.045, 0.024, (x, 0.95, 0.463), TRIM, '#15171d', (90, 0, 0), seg=14)
    for x in (0.36,):
        s.tube([(x, 0.93, 0.5), (x, 1.02, 0.24)], 0.022, CHROME, '#c4cad2', 8, n=1)
        ringed = Shape().ring(0.17, 0.016, (0, 0, 0), TRIM, '#fff0dc', 'z', 28, 8).tube([(-0.16, 0, 0), (0.16, 0, 0)], 0.011, CHROME, '#c4cad2', 6, n=1).tube([(0, -0.16, 0), (0, 0, 0)], 0.011, CHROME, '#c4cad2', 6, n=1)
        c0, s0 = math.cos(math.radians(24)), math.sin(math.radians(24))
        ringed.v = [(p[0] + x, p[1] * c0 + p[2] * s0 + 1.03, -p[1] * s0 + p[2] * c0 + 0.23) for p in ringed.v]
        s.join(ringed)
    # windscreen with a chrome frame
    foot, head = [], []
    for x in np.linspace(-0.74, 0.74, 13):
        q = 0.1 * (x / 0.74) ** 2
        foot.append((x, 0.97, 0.74 - q))
        head.append((x * 0.93, 1.38 - 0.02 * (x / 0.74) ** 2, 0.47 - q))
    s.grid([foot, head], GLASS, '#a8c8d8')
    s.grid([head, foot], GLASS, '#a8c8d8')
    s.tube([foot[0], *head, foot[-1]], 0.02, CHROME, '#dfe4ea', 8, n=1)
    s.box(0.2, 0.055, 0.02, (0, 1.32, 0.46), TRIM, K, bevel=0.01)
    # the lid of the folded roof, tail fins, a spare wheel cover at the back
    s.box(1.36, 0.12, 0.4, (0, 1.08, -1.62), TRIM, '#fff0dc', (3, 0, 0), 0.055, 3)
    fin = Shape()
    rows = []
    for z in np.linspace(-2.56, -1.0, 12):
        u = (z + 2.56) / 1.56
        h = 0.2 * (1 - u) ** 1.25
        w = 0.055 * (1 - 0.4 * u)
        b0 = float(belt(max(-2.5, z))) - 0.03
        rows.append([(0.83 - w, b0, z), (0.845 - w * 0.6, b0 + h * 0.8, z - 0.03 * (1 - u)), (0.85, b0 + h, z - 0.05 * (1 - u)), (0.86 + w * 0.5, b0 + h * 0.75, z - 0.03 * (1 - u)), (0.86 + w * 0.7, b0 - 0.02, z)])
    fin.grid(rows, PAINT, W)
    for q, back in ((rows[0], True), (rows[-1], False)):
        o = fin.verts(q)
        fin.face([o + 4, o + 3, o + 2, o + 1, o] if back else [o, o + 1, o + 2, o + 3, o + 4], PAINT, W)
    s.both(fix(fin))
    for y in (0.98, 0.86):
        s.both(Shape().ball(0.052, (0.85, y, -2.55), TAIL, '#ff2a20', (1, 1, 1.5), 14).ring(0.056, 0.01, (0.85, y, -2.55), CHROME, '#dfe4ea', 'z', 18, 6))
    # chrome: bumpers, grille, headlamps, a line along the side
    for z, y, d in ((2.44, 0.46, 1), (-2.58, 0.5, -1)):
        s.tube([(x, y, z - d * 0.2 * abs(x / 0.92) ** 2.4) for x in np.linspace(-0.92, 0.92, 13)], 0.06, CHROME, '#dfe4ea', 10, n=1)
        s.both(Shape().ball(0.085, (0.42, y + 0.02, z + d * 0.02), CHROME, '#dfe4ea', (0.8, 1.3, 1), 14))
    skin.patch(s, [(-0.46, 0.52), (0.46, 0.52), (0.5, 0.74), (-0.5, 0.74)], 'z+', TRIM, '#0b0d11', 0.006, (16, 5), 0.2)
    for i in range(5):
        skin.line(s, [(-0.47, 0.545 + i * 0.043), (0.47, 0.545 + i * 0.043)], 'z+', 0.014, CHROME, '#dfe4ea', 0.016, 0.08)
    h = Shape().cyl(0.135, 0.12, (0.68, 0.71, 2.27), CHROME, '#dfe4ea', (90, 0, 0), seg=26, bevel=0.02).ball(0.112, (0.68, 0.71, 2.325), HEAD, '#f4f8ff', (1, 1, 0.3), 18)
    s.both(h)
    s.both(Shape().ball(0.05, (0.7, 0.55, 2.27), TRIM, '#ff9a2e', (1, 1, 0.5), 12))
    for p in ([(0.62, 0.3), (0.64, 0.62), (0.52, 0.9)], [(-0.42, 0.9), (-0.44, 0.55), (-0.4, 0.3)], [(0.62, 0.3), (-0.4, 0.3)]):
        both_line(s, skin, p, 'x+', w=0.01)
    both_line(s, skin, [(2.2, 0.79), (1.2, 0.78), (0, 0.76), (-1.2, 0.82), (-2.36, 0.88)], 'x+', w=0.024, kind=CHROME, colour='#dfe4ea', lift=0.01)
    both_line(s, skin, [(1.08, 0.33), (-0.98, 0.33)], 'x+', w=0.05, kind=CHROME, colour='#dfe4ea', lift=0.012)
    # rickshaw painting: a teal panel with a yellow edge, flowers and leaves
    both_patch(s, skin, [(-0.92, 0.42), (1.02, 0.42), (1.02, 0.7), (-0.92, 0.7)], 'x+', kind=TRIM, colour='#ffd23a', lift=0.002, n=(26, 6), round=0.12)
    both_patch(s, skin, [(-0.9, 0.44), (1.0, 0.44), (1.0, 0.68), (-0.9, 0.68)], 'x+', kind=TRIM, colour='#157a78', lift=0.0035, n=(26, 6), round=0.12)
    for z, c, k in ((-0.68, '#ff6a9a', 0.1), (-0.22, '#ffffff', 0.085), (0.24, '#ff8a3a', 0.1), (0.72, '#ff6a9a', 0.09)):
        flower(s, skin, z, 0.56, k, 'x+', c, turn=z)
    for z, d in ((-0.45, 1), (0.0, -1), (0.48, 1), (0.9, -1), (-0.84, -1)):
        for e in (-1, 1):
            both_patch(s, skin, [(z - 0.07, 0.56 - 0.012), (z + 0.01, 0.56 + e * 0.02 - 0.012), (z + 0.08, 0.56 + e * 0.07 * d), (z - 0.01, 0.56 + e * 0.055 * d + 0.012)], 'x+', kind=TRIM, colour='#9ad84a', lift=0.006, n=(3, 3), round=0.4)
    for x, z, c, k in ((0.0, 1.5, '#ffffff', 0.17), (0.36, 1.78, '#ffd23a', 0.12), (0.36, 1.2, '#157a78', 0.12)):
        for i in range(6):
            a = i * math.pi / 3
            u, v, e, f = x + math.cos(a) * k * 0.62, z + math.sin(a) * k * 0.62, math.cos(a) * k * 0.44, math.sin(a) * k * 0.44
            q = [(u - e * 0.9 + f * 0.7, v - f * 0.9 - e * 0.7), (u + e + f * 0.75, v + f - e * 0.75), (u + e - f * 0.75, v + f + e * 0.75), (u - e * 0.9 - f * 0.7, v - f * 0.9 + e * 0.7)]
            (both_patch(s, skin, q, 'y+', kind=TRIM, colour=c, lift=0.004, n=(3, 3), round=0.42) if x else skin.patch(s, q, 'y+', TRIM, c, 0.004, (3, 3), 0.42))
        q = [(x - k * 0.3, z - k * 0.3), (x + k * 0.3, z - k * 0.3), (x + k * 0.3, z + k * 0.3), (x - k * 0.3, z + k * 0.3)]
        (both_patch(s, skin, q, 'y+', kind=TRIM, colour='#ff8a3a', lift=0.008, n=(4, 4), round=0.5) if x else skin.patch(s, q, 'y+', TRIM, '#ff8a3a', 0.008, (4, 4), 0.5))
    s.ball(0.05, (0, 1.06, 2.02), CHROME, '#dfe4ea', (0.6, 0.7, 2.2), 14)
    mirrors(s, 0.82, 1.02, 0.6, 0.8, CHROME, '#dfe4ea')
    handles(s, skin, [(-0.26, 0.85)], (CHROME, '#dfe4ea'))
    plate(s, 0.66, -2.6, True)
    s.box(1.3, 0.08, 3.2, (0, 0.27, 0), TRIM, K)
    return s, dict(wheels=[(0.84, r, zf, r, 0.22, 5), (0.85, r, zb, r, 0.22, 5)], seat=(0.36, 0.0, -0.26))


# ---------------------------------------------------------------- the big square one
def suv():
    r, zf, zb = 0.41, 1.5, -1.42
    Z = [-2.4, -2.385, -2.33, -2.2, -1.95, -1.6, -1.2, -0.7, -0.2, 0.4, 0.8, 1.15, 1.5, 1.8, 2.05, 2.22, 2.33, 2.385, 2.4]
    half = curve([(-2.4, 0.92), (-2.35, 0.97), (-2.0, 0.995), (0, 1.0), (1.7, 0.995), (2.15, 0.97), (2.33, 0.93), (2.4, 0.86)])
    low = curve([(-2.4, 0.6), (-2.36, 0.5), (-2.1, 0.44), (-1.4, 0.38), (1.7, 0.38), (2.1, 0.42), (2.36, 0.5), (2.4, 0.58)])
    belt = curve([(-2.4, 1.1), (-2.35, 1.2), (-2.0, 1.235), (0, 1.225), (1.2, 1.21), (2.0, 1.15), (2.3, 1.08), (2.4, 0.96)])
    top = curve([(-2.4, 1.12), (-2.35, 1.23), (-2.0, 1.26), (0, 1.25), (1.1, 1.29), (1.8, 1.25), (2.2, 1.18), (2.34, 1.1), (2.4, 0.98)])
    bow = curve([(-2.4, 0.08), (-2.0, 0.04), (-1.0, 0), (1.4, 0), (2.0, 0.05), (2.4, 0.15)])
    body = hull(Z, half, low, belt, top, bow, side=0.988, crown=0.7, tuck=0.95, crease=0.76)
    skin = Skin(body)
    wh = [(1.0, r, zf, r), (1.0, r, zb, r)]
    s = wells(body, wh, gap=0.075)
    lips(s, skin, wh, gap=0.075, w=0.11, kind=TRIM, colour='#1c1f26', lift=0.028, lo=-14)
    base = curve([(-2.4, 1.225), (0, 1.215), (1.3, 1.22)])
    s.join(cabin(-2.34, -2.14, 0.42, 1.12, base, 1.87, curve([(-2.34, 0.9), (-2.0, 0.93), (0, 0.935), (0.8, 0.92), (1.12, 0.84)]), 0.76, posts=((-0.36, -0.26), (-1.3, -1.2)), sidefrom=-2.1, sideto=0.9, bend=0.06, n=(5, 10, 6)))
    for p in ([(0.88, 0.44), (0.92, 1.0), (0.86, 1.2)], [(-0.31, 0.43), (-0.31, 1.21)], [(-1.24, 1.21), (-1.24, 0.92), (-0.98, 0.7), (-0.93, 0.43)], [(0.88, 0.45), (-0.93, 0.44)]):
        both_line(s, skin, p, 'x+', w=0.012)
    both_line(s, skin, [(0.98, 0.42), (-0.9, 0.42)], 'x+', w=0.13, kind=TRIM, colour='#1c1f26', lift=0.02)
    s.both(Shape().box(0.13, 0.05, 1.7, (0.99, 0.4, 0.04), TRIM, '#23272f', bevel=0.016))
    handles(s, skin, [(-0.1, 1.04), (-1.08, 1.05)], (TRIM, '#1c1f26'))
    both_line(s, skin, [(0.78, 1.16), (0.76, 1.7), (0.74, 2.26)], 'y+', w=0.012)
    skin.patch(s, [(-0.34, 1.35), (0.34, 1.35), (0.28, 1.85), (-0.28, 1.85)], 'y+', PAINT, W, 0.03, (6, 5), 0.1)
    skin.patch(s, [(-0.6, 0.78), (0.6, 0.78), (0.56, 1.03), (-0.56, 1.03)], 'z+', TRIM, '#0c0e12', 0.016, (24, 6), 0.05)
    for i in range(7):
        x = -0.48 + i * 0.16
        skin.line(s, [(x, 0.8), (x, 1.01)], 'z+', 0.045, CHROME, '#a9b0b9', 0.03)
    both_patch(s, skin, [(0.64, 0.82), (0.88, 0.82), (0.88, 1.02), (0.64, 1.02)], 'z+', kind=TRIM, colour='#0e1116', lift=0.005, n=(7, 5), round=0.2)
    both_patch(s, skin, [(0.665, 0.845), (0.835, 0.845), (0.835, 1.0), (0.665, 1.0)], 'z+', kind=HEAD, colour='#fff2d0', lift=0.013, n=(7, 7), round=1)
    s.box(1.86, 0.2, 0.2, (0, 0.6, 2.38), TRIM, '#1c1f26', bevel=0.05, seg=3)
    s.box(0.8, 0.06, 0.05, (0, 0.5, 2.46), CHROME, S2, bevel=0.02)
    s.both(Shape().cyl(0.055, 0.04, (0.62, 0.6, 2.485), HEAD, '#c9b98c', (90, 0, 0), seg=14))
    plate(s, 0.64, 2.492)
    s.box(1.84, 0.18, 0.18, (0, 0.58, -2.38), TRIM, '#1c1f26', bevel=0.05, seg=3)
    both_patch(s, skin, [(0.78, 0.8), (0.92, 0.8), (0.92, 1.14), (0.78, 1.14)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.01, n=(4, 7), round=0.15)
    s_ = Shape()
    skin.line(s_, [(-0.72, 0.72), (-0.72, 1.2)], 'z-', 0.012)
    skin.line(s_, [(0.72, 0.72), (0.72, 1.2)], 'z-', 0.012)
    s.join(s_)
    s.join(tyre(0.36, 0.22), (0, 1.1, -2.52)) if False else s.ring(0.27, 0.095, (-0.12, 1.08, -2.5), RUBBER, '#14161b', 'z', 26, 10, 0.95)
    s.cyl(0.2, 0.1, (-0.12, 1.08, -2.5), TRIM, '#4a515c', (90, 0, 0), seg=22, bevel=0.02)
    s.cyl(0.07, 0.13, (-0.12, 1.08, -2.51), CHROME, S2, (90, 0, 0), seg=12)
    plate(s, 0.76, -2.418, True, 0.4)
    rail = Shape().tube([(0.66, 1.86, 0.2), (0.66, 1.94, 0.1), (0.68, 1.95, -0.9), (0.68, 1.94, -1.9), (0.68, 1.85, -2.0)], 0.02, TRIM, K, 7, n=4)
    s.both(rail)
    for z in (-0.2, -1.0, -1.7):
        s.box(1.34, 0.03, 0.05, (0, 1.95, z), TRIM, K, bevel=0.01)
    s.box(0.66, 0.05, 0.1, (0, 1.93, 0.28), TRIM, K, bevel=0.02)
    for x in (-0.24, -0.08, 0.08, 0.24):
        s.box(0.12, 0.075, 0.06, (x, 1.97, 0.32), HEAD, '#c9b98c', bevel=0.02)
    mirrors(s, 0.9, 1.32, 0.86, 1.15, TRIM, K)
    s.box(1.4, 0.16, 3.4, (0, 0.44, 0), TRIM, K)
    return s, dict(wheels=[(0.88, r, zf, r, 0.29, 2), (0.88, r, zb, r, 0.29, 2)], seat=(0.38, 0.2, 0.02))


def tyre(r, w):
    return Shape().ring(r - w * 0.45, w * 0.45, (0, 0, 0), RUBBER, '#14161b')


# ---------------------------------------------------------------- the delivery van
def van():
    r, zf, zb = 0.36, 1.72, -1.62
    Z = [-2.6, -2.585, -2.54, -2.4, -2.1, -1.6, -1.0, -0.4, 0.2, 0.7, 1.05, 1.35, 1.65, 1.95, 2.2, 2.38, 2.5, 2.57, 2.6]
    half = curve([(-2.6, 0.94), (-2.55, 0.99), (-2.2, 1.02), (0, 1.03), (1.5, 1.02), (2.1, 0.98), (2.45, 0.92), (2.6, 0.8)])
    low = curve([(-2.6, 0.5), (-2.55, 0.38), (-2.2, 0.31), (1.8, 0.28), (2.3, 0.3), (2.55, 0.37), (2.6, 0.46)])
    belt = curve([(-2.6, 1.12), (-2.5, 1.2), (0, 1.2), (1.2, 1.17), (1.9, 1.05), (2.35, 0.94), (2.55, 0.86), (2.6, 0.74)])
    top = curve([(-2.6, 1.15), (-2.5, 1.22), (0, 1.22), (1.3, 1.24), (1.9, 1.13), (2.3, 1.0), (2.53, 0.89), (2.6, 0.76)])
    bow = curve([(-2.6, 0.05), (-2.0, 0.02), (0, 0), (1.5, 0.02), (2.1, 0.12), (2.6, 0.27)])
    body = hull(Z, half, low, belt, top, bow, side=0.99, crown=0.66, tuck=0.95, crease=0.74)
    skin = Skin(body)
    wh = [(1.0, r, zf, r), (1.02, r, zb, r)]
    s = wells(body, wh, gap=0.06)
    lips(s, skin, wh, gap=0.06, w=0.055, kind=TRIM, colour='#23272f', lift=0.014)
    base = curve([(-2.6, 1.2), (0.4, 1.19), (1.3, 1.16), (2.0, 1.08)])
    s.join(cabin(-2.58, -2.48, 0.72, 1.86, base, 2.12, curve([(-2.58, 0.95), (-2.0, 1.0), (0.4, 1.0), (1.2, 0.98), (1.86, 0.84)]), 0.86, posts=(), sidefrom=0.24, sideto=1.52, bend=0.16, n=(4, 11, 8), back=False, rake=1.05))
    top_skin = Skin(s)
    for p in ([(1.3, 0.32), (1.36, 0.8), (1.28, 1.15)], [(0.16, 0.32), (0.16, 2.0)], [(-1.06, 0.36), (-1.06, 2.0)], [(1.3, 0.33), (-0.98, 0.33)]):
        both_line(s, top_skin, p, 'x+', w=0.012)
    both_line(s, top_skin, [(1.32, 0.62), (0.9, 0.61), (-1.1, 0.61)], 'x+', w=0.07, kind=TRIM, colour='#23272f', lift=0.012)
    handles(s, top_skin, [(0.34, 1.02), (-0.02, 1.02)], (TRIM, '#23272f'))
    skin.patch(s, [(-0.42, 0.64), (0.42, 0.64), (0.36, 0.82), (-0.36, 0.82)], 'z+', TRIM, '#0c0e12', 0.016, (24, 6), 0.08)
    for i in range(3):
        skin.line(s, [(-0.38, 0.68 + i * 0.045), (0.38, 0.68 + i * 0.045)], 'z+', 0.014, CHROME, '#9aa2ac', 0.03)
    both_patch(s, skin, [(0.46, 0.68), (0.84, 0.7), (0.87, 0.9), (0.5, 0.82)], 'z+', kind=TRIM, colour='#0e1116', lift=0.004, n=(9, 6), round=0.25)
    both_patch(s, skin, [(0.5, 0.7), (0.81, 0.72), (0.835, 0.88), (0.53, 0.805)], 'z+', kind=HEAD, colour='#fff2d0', lift=0.012, n=(8, 5), round=0.3)
    both_line(s, skin, [(0, 0.47), (0.86, 0.5)], 'z+', w=0.17, kind=TRIM, colour='#23272f', lift=0.02)
    plate(s, 0.46, 2.63)
    rear = Skin(s)
    r_ = Shape()
    rear.line(r_, [(0, 0.5), (0, 2.02)], 'z-', 0.014)
    rear.patch(r_, [(-0.74, 1.3), (-0.1, 1.3), (-0.1, 1.86), (-0.7, 1.86)], 'z-', GLASS, '#0a0e14', 0.006, (5, 5), 0.12)
    rear.patch(r_, [(0.1, 1.3), (0.74, 1.3), (0.7, 1.86), (0.1, 1.86)], 'z-', GLASS, '#0a0e14', 0.006, (5, 5), 0.12)
    s.join(r_)
    both_patch(s, rear, [(0.82, 0.86), (0.93, 0.86), (0.92, 1.36), (0.81, 1.36)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.012, n=(3, 8), round=0.15)
    s.box(1.94, 0.16, 0.16, (0, 0.46, -2.58), TRIM, '#23272f', bevel=0.045, seg=3)
    s.box(0.03, 0.2, 0.04, (0.09, 1.08, -2.63), TRIM, K, bevel=0.01)
    plate(s, 0.74, -2.625, True)
    mirrors(s, 0.98, 1.36, 1.44, 1.35, TRIM, K)
    for z in (-0.4, -1.3, -2.1):
        s.box(1.5, 0.03, 0.05, (0, 2.19, z), TRIM, '#8d949e', bevel=0.01)
    s.both(Shape().tube([(0.72, 2.1, 0.0), (0.72, 2.2, -0.1), (0.72, 2.2, -2.2), (0.72, 2.1, -2.3)], 0.018, TRIM, '#8d949e', 7, n=3))
    s.box(1.4, 0.12, 3.6, (0, 0.34, 0), TRIM, K)
    return s, dict(wheels=[(0.9, r, zf, r, 0.25, 3), (0.91, r, zb, r, 0.25, 3)], seat=(0.42, 0.18, 0.7))


# ---------------------------------------------------------------- the painted truck of the highways
def truck():
    s = Shape()
    r, zf, zb = 0.5, 2.15, -2.0
    Z = [1.0, 1.02, 1.1, 1.4, 1.8, 2.2, 2.55, 2.85, 3.05, 3.17, 3.25, 3.28]
    half = curve([(1.0, 1.06), (1.1, 1.12), (2.2, 1.13), (2.9, 1.1), (3.17, 1.05), (3.28, 0.95)])
    low = curve([(1.0, 0.72), (1.1, 0.66), (2.8, 0.64), (3.2, 0.68), (3.28, 0.78)])
    belt = curve([(1.0, 1.5), (2.2, 1.5), (2.8, 1.46), (3.15, 1.4), (3.28, 1.26)])
    top = curve([(1.0, 1.52), (2.2, 1.55), (2.8, 1.54), (3.15, 1.46), (3.28, 1.3)])
    bow = curve([(1.0, 0), (2.4, 0), (3.28, 0.17)])
    body = hull(Z, half, low, belt, top, bow, side=0.99, crown=0.7, tuck=0.96, crease=0.7)
    skin = Skin(body)
    wh = [(1.13, r, zf, r)]
    s.join(wells(body, wh, gap=0.09, deep=0.5))
    lips(s, skin, wh, gap=0.09, w=0.07, kind=TRIM, colour='#23272f', lift=0.02)
    base = curve([(1.0, 1.5), (3.2, 1.49)])
    s.join(cabin(1.0, 1.1, 2.6, 3.06, base, 2.56, curve([(1.0, 1.04), (1.6, 1.09), (2.6, 1.08), (3.06, 0.98)]), 0.98, posts=(), sidefrom=1.45, sideto=2.9, bend=0.12, n=(3, 8, 6), back=False, rake=1.12))
    # visor and the painted crown over the cab
    s.box(2.1, 0.05, 0.36, (0, 2.42, 2.9), TRIM, '#d8a024', (16, 0, 0), 0.015)
    crown = Shape()
    for i in range(9):
        x = -0.92 + i * 0.23
        h = 0.34 + 0.16 * math.cos((i - 4) / 4 * 1.3)
        crown.box(0.225, h, 0.06, (x, 2.58 + h / 2, 2.35), TRIM, ['#c8372f', '#f0c23a', '#2f8f7a'][i % 3], bevel=0.02)
        crown.ball(0.065, (x, 2.58 + h * 0.62, 2.385), TRIM, ['#f4efe2', '#c8372f', '#f0c23a'][i % 3], (1, 1, 0.4), 10)
    s.join(crown)
    # face: grille, lights, bumper
    skin.patch(s, [(-0.62, 0.92), (0.62, 0.92), (0.56, 1.3), (-0.56, 1.3)], 'z+', TRIM, '#0c0e12', 0.016, (24, 8), 0.05)
    for i in range(5):
        skin.line(s, [(-0.57, 0.97 + i * 0.07), (0.57, 0.97 + i * 0.07)], 'z+', 0.026, CHROME, '#c4cad2', 0.03)
    s.box(0.2, 0.2, 0.03, (0, 1.11, 3.315), TRIM, '#d8a024', (0, 0, 45), 0.02)
    both_patch(s, skin, [(0.66, 0.95), (0.95, 0.95), (0.95, 1.22), (0.66, 1.22)], 'z+', kind=CHROME, colour='#c4cad2', lift=0.006, n=(7, 6), round=0.4)
    both_patch(s, skin, [(0.7, 0.98), (0.92, 0.98), (0.92, 1.19), (0.7, 1.19)], 'z+', kind=HEAD, colour='#fff2d0', lift=0.016, n=(7, 7), round=1)
    s.box(2.34, 0.26, 0.24, (0, 0.64, 3.26), CHROME, '#aeb6c0', bevel=0.06, seg=3)
    for i in range(8):
        s.box(0.14, 0.2, 0.01, (-0.98 + i * 0.28, 0.64, 3.386), TRIM, ['#c8372f', '#f0c23a'][i % 2], (0, 0, 18))
    plate(s, 0.4, 3.3, w=0.5)
    for p in ([(2.72, 0.72), (2.76, 1.1), (2.7, 1.48)], [(1.36, 0.7), (1.36, 1.5)], [(2.72, 0.73), (1.36, 0.71)]):
        both_line(s, skin, p, 'x+', w=0.014)
    both_patch(s, skin, [(1.45, 1.17), (2.62, 1.17), (2.62, 1.4), (1.45, 1.4)], 'x+', kind=TRIM, colour='#f0c23a', lift=0.005, n=(8, 4), round=0.2)
    both_patch(s, skin, [(1.52, 1.195), (2.55, 1.195), (2.55, 1.375), (1.52, 1.375)], 'x+', kind=TRIM, colour='#1f6f8a', lift=0.01, n=(8, 4), round=0.3)
    for z, c in ((1.78, '#f4efe2'), (2.05, '#e8743c'), (2.32, '#f4efe2')):
        both_patch(s, skin, [(z - 0.07, 1.215), (z + 0.07, 1.215), (z + 0.07, 1.355), (z - 0.07, 1.355)], 'x+', kind=TRIM, colour=c, lift=0.015, n=(4, 4), round=1)
    s.both(Shape().box(0.12, 0.05, 0.5, (1.1, 0.5, 2.98), TRIM, K, bevel=0.015))
    mir = Shape().tube([(1.05, 2.1, 2.84), (1.3, 2.12, 2.92), (1.3, 1.6, 2.92), (1.08, 1.56, 2.86)], 0.014, CHROME, S2, 6, n=3)
    mir.box(0.2, 0.36, 0.05, (1.31, 1.86, 2.92), TRIM, K, (0, -6, 0), 0.02)
    s.both(mir)
    # chassis and the load bed with planks
    s.both(Shape().box(0.12, 0.2, 6.2, (0.42, 0.72, -0.15), TRIM, '#23272f', bevel=0.02))
    for z in (-3.1, -2.0, -0.9, 0.3, 1.2):
        s.box(0.9, 0.12, 0.1, (0, 0.72, z), TRIM, '#23272f')
    s.box(2.4, 0.09, 4.2, (0, 0.98, -1.2), TRIM, '#6d4a2f', bevel=0.01)
    for i in range(9):
        s.box(0.255, 0.03, 4.16, (-1.06 + i * 0.265, 1.04, -1.2), TRIM, ['#8d6540', '#7d5836', '#96704a'][i % 3], bevel=0.008, seg=1)
    side = Shape()
    for k in range(4):
        side.box(0.05, 0.2, 4.14, (1.18, 1.16 + k * 0.225, -1.2), PAINT if k in (1, 3) else TRIM, W if k in (1, 3) else ['#f0c23a', 0, '#1f6f8a', 0][k], bevel=0.012, seg=1)
    for i in range(6):
        side.box(0.07, 0.96, 0.09, (1.225, 1.46, -3.18 + i * 0.79), TRIM, '#7a2a22', bevel=0.015, seg=1)
    for i in range(5):
        z = -2.78 + i * 0.79
        side.cyl(0.2, 0.012, (1.212, 1.5, z), TRIM, '#f4efe2', (0, 0, 90), seg=20)
        side.cyl(0.14, 0.02, (1.214, 1.5, z), TRIM, ['#c8372f', '#2f8f7a', '#e8743c'][i % 3], (0, 0, 90), seg=18)
        side.cyl(0.06, 0.028, (1.216, 1.5, z), TRIM, '#f0c23a', (0, 0, 90), seg=12)
    side.box(0.1, 0.05, 4.24, (1.2, 1.99, -1.2), TRIM, '#7a2a22', bevel=0.015, seg=1)
    s.both(side)
    for z, y in ((0.87, 0.3), (-3.3, 0)):
        for k in range(4):
            s.box(2.36, 0.2, 0.05, (0, 1.16 + k * 0.225, z), TRIM, ['#c8372f', '#f0c23a', '#2f8f7a', '#c8372f'][k], bevel=0.012, seg=1)
    s.both(Shape().tube([(1.1, 2.0, 0.86), (1.1, 2.5, 0.9), (0.5, 2.62, 0.92), (0, 2.64, 0.92)], 0.025, TRIM, '#7a2a22', 7, n=3))
    # rear: lamps, plate, mud flaps with fringe
    s.both(Shape().box(0.3, 0.16, 0.06, (0.88, 0.82, -3.3), TRIM, K, bevel=0.02).box(0.13, 0.11, 0.03, (0.95, 0.82, -3.335), TAIL, '#ff2a20', bevel=0.015).box(0.1, 0.11, 0.03, (0.81, 0.82, -3.335), TAIL, '#ff9a30', bevel=0.015).box(0.5, 0.5, 0.02, (0.88, 0.52, -2.72), TRIM, '#101217'))
    plate(s, 0.84, -3.33, True, 0.5)
    s.both(Shape().cyl(0.27, 0.95, (1.0, 0.66, 0.2), TRIM, '#8d949e', (90, 0, 0), seg=22, bevel=0.03).box(0.02, 0.56, 0.05, (0.85, 0.66, 0.48), TRIM, K).box(0.5, 0.05, 0.9, (0.92, 0.94, -2.0), TRIM, '#23272f'))
    s.tube([(-0.7, 0.55, 0.9), (-0.7, 0.5, -1.0), (-0.9, 0.5, -3.2)], 0.045, TRIM, '#5d646f', 8, n=3)
    s.cyl(0.1, 2.0, (0, r, zb), TRIM, '#23272f', (0, 0, 90), seg=12)
    s.ball(0.24, (0, r, zb), TRIM, '#2f343e', (1, 1, 0.9), 14)
    return s, dict(wheels=[(0.99, r, zf, r, 0.27, 4), (1.0, r, zb, r, 0.27, 4), (0.71, r, zb, r, 0.25, 4)], seat=(0.45, 0.62, 1.7))


# ---------------------------------------------------------------- the green three-wheeler
def cng():
    s = Shape()
    GR, MESH = '#2d6b48', '#3b4450'
    Z = [-1.34, -1.325, -1.28, -1.1, -0.8, -0.45, -0.1, 0.2, 0.45, 0.7, 0.92, 1.1, 1.22, 1.3, 1.34, 1.355]
    half = curve([(-1.34, 0.58), (-1.28, 0.64), (-0.8, 0.67), (0.1, 0.665), (0.5, 0.64), (0.85, 0.52), (1.15, 0.36), (1.355, 0.2)])
    low = curve([(-1.34, 0.44), (-1.28, 0.32), (-0.8, 0.27), (0.4, 0.27), (0.85, 0.36), (1.2, 0.5), (1.355, 0.62)])
    belt = curve([(-1.34, 0.9), (-1.28, 0.99), (-0.55, 1.0), (-0.3, 0.7), (0.0, 0.56), (0.35, 0.58), (0.62, 0.92), (1.0, 0.98), (1.25, 0.92), (1.355, 0.8)])
    top = curve([(-1.34, 0.92), (-1.28, 1.02), (-0.55, 1.03), (-0.3, 0.7), (0.0, 0.52), (0.35, 0.54), (0.62, 1.0), (0.95, 1.07), (1.22, 0.99), (1.355, 0.84)])
    bow = curve([(-1.34, 0.03), (0.4, 0), (1.0, 0.12), (1.355, 0.16)])
    body = hull(Z, half, low, belt, top, bow, side=0.985, crown=0.62, tuck=0.94)
    skin = Skin(body)
    wh = [(0.66, 0.27, -0.82, 0.27)]
    s.join(wells(body, wh, gap=0.05, deep=0.3))
    lips(s, skin, wh, gap=0.05, w=0.035)
    # the front wheel sits in its own mudguard
    s.ring(0.315, 0.03, (0, 0.27, 1.02), PAINT, W, 'x', 14, 8, 2.6, (20, 165))
    s.both(Shape().tube([(0.1, 0.27, 1.02), (0.11, 0.5, 0.98), (0.05, 0.72, 0.95)], 0.022, CHROME, S2, 7, n=3))
    # hood of black canvas on bent pipes
    H = curve([(-1.31, 0.62), (-1.24, 0.9), (-1.0, 0.985), (-0.4, 1.0), (0.3, 0.985), (0.62, 0.95), (0.74, 0.9)])
    rows = []
    Zr = np.linspace(-1.31, 0.74, 22)
    for i, z in enumerate(Zr):
        h = 1.76 * float(H(z)) + (0.012 if i % 5 == 0 else 0) + 0.03
        wd = float(np.interp(z, [-1.31, -1.1, 0.4, 0.74], [0.57, 0.625, 0.62, 0.56]))
        rows.append([(wd, h - 0.24, z), (wd * 1.005, h - 0.14, z), (wd * 0.96, h - 0.055, z), (wd * 0.8, h - 0.012, z), (wd * 0.4, h + 0.014, z), (0, h + 0.02, z)])
    hood = Shape()
    hood.grid(rows, TRIM, '#17191f')
    hood.grid([[(x * 0.985, y - 0.02, z) for x, y, z in q] for q in rows], TRIM, '#2b2f38', flip=True)
    s.both(hood)
    s.box(1.14, 0.62, 0.02, (0, 1.32, -1.29), TRIM, '#17191f', bevel=0.01)
    s.box(0.46, 0.2, 0.012, (0, 1.42, -1.305), GLASS, '#0a0e14', bevel=0.02)
    rail = Shape().tube([(0.57, 0.98, 0.6), (0.565, 1.35, 0.66), (0.555, 1.62, 0.7)], 0.02, TRIM, GR, 7, n=3)
    rail.tube([(0.63, 0.6, -0.02), (0.63, 1.1, -0.06), (0.61, 1.6, -0.08)], 0.018, TRIM, GR, 7, n=3)
    rail.tube([(0.65, 1.0, -0.5), (0.65, 1.0, -0.9), (0.64, 1.0, -1.26)], 0.018, TRIM, GR, 7, n=2)
    # wire doors, the way they are here
    for i in range(7):
        rail.tube([(0.655, 0.66 + i * 0.125, -0.1), (0.655, 0.66 + i * 0.125, -1.22 if i > 2 else -0.3)], 0.006, TRIM, MESH, 4, n=1, close=False)
    for i in range(9):
        z = -0.14 - i * 0.133
        rail.tube([(0.656, 1.0 if z < -0.42 else 0.74 if z < -0.3 else 0.66, z), (0.65, 1.52, z)], 0.006, TRIM, MESH, 4, n=1, close=False)
    s.both(rail)
    # windscreen in a frame
    s.tube([(-0.52, 1.0, 0.72), (-0.53, 1.5, 0.735), (-0.44, 1.62, 0.73), (0.44, 1.62, 0.73), (0.53, 1.5, 0.735), (0.52, 1.0, 0.72)], 0.024, PAINT, W, 7, n=4)
    s.box(0.03, 0.03, 0.03, (0, 1.6, 0.76), TRIM, K)
    s.tube([(0.12, 1.05, 0.79), (-0.05, 1.3, 0.78), (-0.12, 1.42, 0.77)], 0.007, TRIM, K, 5, n=2)
    # inside
    s.box(1.16, 0.12, 0.46, (0, 0.74, -0.78), TRIM, '#7a2f28', bevel=0.045, seg=3)
    s.box(1.16, 0.44, 0.11, (0, 1.04, -1.12), TRIM, '#7a2f28', (-8, 0, 0), 0.045, 3)
    s.box(0.52, 0.1, 0.36, (0, 0.74, 0.12), TRIM, '#7a2f28', bevel=0.04, seg=3)
    s.box(0.5, 0.36, 0.3, (0, 0.52, 0.12), TRIM, '#23272f', bevel=0.02)
    s.tube([(0, 0.8, 0.78), (0, 1.06, 0.62)], 0.022, TRIM, K, 7, n=1)
    s.tube([(-0.3, 1.09, 0.52), (-0.14, 1.09, 0.6), (0.14, 1.09, 0.6), (0.3, 1.09, 0.52)], 0.015, CHROME, S2, 7, n=3)
    s.both(Shape().tube([(0.24, 1.09, 0.555), (0.34, 1.085, 0.5)], 0.022, TRIM, K, 8, n=1))
    s.box(0.2, 0.13, 0.05, (0, 1.12, 0.66), TRIM, K, (-20, 0, 0), 0.02)
    # face
    s.cyl(0.115, 0.07, (0, 0.84, 1.345), CHROME, S2, (90, 0, 0), seg=22, bevel=0.015)
    s.cyl(0.095, 0.03, (0, 0.84, 1.378), HEAD, '#fff2d0', (90, 0, 0), seg=20)
    s.both(Shape().ball(0.036, (0.27, 0.86, 1.16), TAIL, '#ff9a30', (1, 1, 1), 10))
    both_line(s, skin, [(0, 0.66), (0.17, 0.655), (0.3, 0.63)], 'z+', w=0.05, kind=TRIM, colour='#f0c23a', lift=0.006)
    for i in range(5):
        skin.line(s, [(-0.1 + i * 0.05, 0.72), (-0.1 + i * 0.05, 0.74)], 'z+', 0.016, TRIM, K)
    mirrors(s, 0.53, 1.26, 0.76, 0.75, TRIM, K)
    # tail
    s.box(1.24, 0.07, 0.06, (0, 0.47, -1.35), TRIM, K, bevel=0.02)
    both_patch(s, skin, [(0.4, 0.72), (0.56, 0.72), (0.56, 0.86), (0.4, 0.86)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.012, n=(4, 4), round=0.4)
    skin.patch(s, [(-0.3, 0.68), (0.3, 0.68), (0.3, 0.9), (-0.3, 0.9)], 'z-', TRIM, '#f0c23a', 0.006, (5, 3), 0.1)
    plate(s, 0.58, -1.36, True, 0.36)
    s.tube([(0.3, 0.3, -1.0), (0.3, 0.3, -1.42)], 0.025, CHROME, '#7d838c', 8, n=1)
    s.box(1.0, 0.06, 1.2, (0, 0.33, -0.2), TRIM, K)
    return s, dict(wheels=[(0, 0.27, 1.02, 0.27, 0.13, 5), (0.585, 0.27, -0.82, 0.27, 0.14, 5)], seat=(0, 0.28, 0.12))


# ---------------------------------------------------------------- the motorbike
def bike():
    s = Shape()
    r, zf, zb = 0.33, 0.74, -0.66

    def blob(rows, kind=PAINT, colour=W, n=3):
        """Rows of (z, y, half width, half height, squareness)."""
        R = np.array(rows, float)
        F = [curve([(R[i, 0], R[i, c]) for i in range(len(R))]) for c in range(1, 5)] if len(R) > 1 else None
        zs = smooth_row(R[:, :2], n)[:, 0]
        g = []
        for z in zs:
            y, w, h, e = (float(f(z)) for f in F)
            row = []
            for a in np.linspace(0, 2 * math.pi, 18, endpoint=False):
                c, d = math.cos(a), math.sin(a)
                row.append((math.copysign(abs(c) ** e, c) * w, y + math.copysign(abs(d) ** e, d) * h, z))
            g.append(row)
        o = Shape()
        q = o.grid(g, kind, colour, wrap=True)
        o.face([q + j for j in range(18)][::-1], kind, colour)
        o.face([q + (len(g) - 1) * 18 + j for j in range(18)], kind, colour)
        return fix(o)
    # tank, seat, tail
    tank = blob([(-0.1, 0.8, 0.09, 0.05, 0.7), (-0.05, 0.83, 0.125, 0.09, 0.75), (0.1, 0.88, 0.165, 0.125, 0.75), (0.26, 0.885, 0.17, 0.13, 0.75), (0.38, 0.86, 0.12, 0.1, 0.8), (0.43, 0.84, 0.07, 0.05, 0.8)])
    ts = Skin(tank)
    s.join(tank)
    both_patch(s, ts, [(0.0, 0.84), (0.3, 0.86), (0.33, 0.92), (0.03, 0.9)], 'x+', kind=TRIM, colour='#14161c', lift=0.004, n=(8, 3), round=0.15)
    s.cyl(0.035, 0.02, (0, 1.012, 0.2), CHROME, S2, (6, 0, 0), seg=14)
    s.join(blob([(-0.82, 0.93, 0.06, 0.03, 0.7), (-0.78, 0.92, 0.1, 0.045, 0.65), (-0.6, 0.885, 0.125, 0.055, 0.6), (-0.46, 0.85, 0.125, 0.055, 0.6), (-0.36, 0.82, 0.135, 0.05, 0.6), (-0.18, 0.81, 0.13, 0.05, 0.6), (-0.02, 0.83, 0.08, 0.04, 0.7)], TRIM, '#1a1d24'))
    s.join(blob([(-0.98, 0.925, 0.03, 0.02, 0.8), (-0.92, 0.905, 0.075, 0.045, 0.75), (-0.7, 0.84, 0.115, 0.06, 0.7), (-0.4, 0.76, 0.115, 0.06, 0.7), (-0.2, 0.73, 0.09, 0.05, 0.8)]))
    s.box(0.15, 0.045, 0.03, (0, 0.885, -0.985), TAIL, '#ff2a20', (-14, 0, 0), 0.012)
    s.tube([(0, 0.86, -0.92), (0, 0.74, -1.04), (0, 0.6, -1.06)], [0.03, 0.022, 0.02], TRIM, K, 7, n=3)
    s.box(0.2, 0.13, 0.012, (0, 0.63, -1.075), TRIM, '#e9ecee', (-10, 0, 0), 0.01, 1)
    s.both(Shape().tube([(0.08, 0.83, -0.95), (0.17, 0.83, -0.97)], 0.009, TRIM, K, 5, n=1).ball(0.026, (0.185, 0.83, -0.97), TAIL, '#ff9a30', (1.2, 0.8, 0.8), 8))
    # frame of pipes, engine, exhaust
    F = '#2a2e37'
    s.both(Shape().tube([(0.04, 0.88, 0.46), (0.13, 0.74, 0.2), (0.12, 0.62, -0.08), (0.1, 0.42, -0.24)], 0.02, TRIM, F, 8, n=4).tube([(0.03, 0.8, 0.5), (0.1, 0.56, 0.42), (0.11, 0.3, 0.26), (0.1, 0.26, -0.1), (0.1, 0.42, -0.24)], 0.018, TRIM, F, 8, n=4).tube([(0.11, 0.62, -0.1), (0.1, 0.78, -0.6), (0.06, 0.86, -0.86)], 0.014, TRIM, F, 7, n=3))
    s.box(0.24, 0.24, 0.36, (0, 0.4, 0.05), TRIM, '#4a505b', (0, 0, 0), 0.06, 3)
    s.both(Shape().cyl(0.105, 0.05, (0.13, 0.4, -0.02), TRIM, '#6b727e', (0, 0, 90), seg=22, bevel=0.014).cyl(0.075, 0.05, (0.13, 0.42, 0.16), TRIM, '#59606b', (0, 0, 90), seg=18, bevel=0.012).cyl(0.035, 0.07, (0.135, 0.4, -0.02), CHROME, S2, (0, 0, 90), seg=12))
    for i in range(6):
        s.box(0.24, 0.018, 0.22, (0, 0.53 + i * 0.032, 0.17 + i * 0.012), TRIM, '#767d88', (18, 0, 0), 0.006, 1)
    s.box(0.18, 0.2, 0.17, (0, 0.6, 0.19), TRIM, '#4a505b', (18, 0, 0), 0.02)
    s.box(0.2, 0.08, 0.24, (0, 0.74, 0.2), TRIM, '#5d646f', (18, 0, 0), 0.03)
    s.tube([(0.05, 0.62, 0.3), (0.09, 0.5, 0.42), (0.1, 0.3, 0.36), (0.12, 0.24, 0.1), (0.15, 0.27, -0.22), (0.17, 0.36, -0.42)], 0.024, CHROME, '#a58f7a', 9, n=5)
    s.tube([(0.17, 0.35, -0.4), (0.19, 0.44, -0.66), (0.205, 0.52, -0.92)], [0.04, 0.052, 0.045], CHROME, S2, 12, n=4)
    s.tube([(0.204, 0.515, -0.9), (0.207, 0.528, -0.945)], 0.03, TRIM, '#08090b', 10, n=1)
    s.box(0.012, 0.09, 0.24, (0.245, 0.46, -0.64), TRIM, K, (-17, 0, 0), 0.004)
    # side panels
    s.both(Shape().box(0.03, 0.16, 0.24, (0.125, 0.66, -0.22), PAINT, W, (-14, 8, 0), 0.014, 2))
    # rear arm, chain, shocks
    s.both(Shape().tube([(0.1, 0.42, -0.2), (0.105, 0.37, -0.45), (0.1, r, zb)], 0.024, TRIM, '#8d949e', 8, n=3).cyl(0.018, 0.34, (0.115, 0.56, -0.5), CHROME, S2, (-24, 0, 0), seg=10).box(0.02, 0.03, 0.12, (0.17, 0.33, -0.02), TRIM, K, bevel=0.008))
    for i in range(7):
        s.both(Shape().ring(0.034, 0.008, (0.115, 0.46 + i * 0.03, -0.455 - i * 0.0135), TRIM, '#c8372f', 'y', 12, 5))
    s.both(Shape().tube([(0.14, 0.33, 0.0), (0.24, 0.32, 0.02)], 0.014, TRIM, K, 7, n=1).tube([(0.13, 0.4, -0.36), (0.22, 0.42, -0.38)], 0.012, TRIM, K, 7, n=1))
    s.ring(0.075, 0.008, (-0.1, r, zb), TRIM, '#3a3f49', 'x', 18, 5)
    s.box(0.012, 0.022, 0.6, (-0.1, 0.44, -0.36), TRIM, '#3a3f49', (-6, 0, 0))
    s.box(0.012, 0.022, 0.6, (-0.1, 0.29, -0.36), TRIM, '#3a3f49', (3, 0, 0))
    # fork, lamp, bars, dials
    s.both(Shape().tube([(0.095, r, zf), (0.095, 0.6, 0.645)], 0.03, TRIM, '#8d949e', 10, n=1).tube([(0.095, 0.55, 0.665), (0.095, 0.98, 0.51)], 0.02, CHROME, S2, 9, n=1))
    s.box(0.24, 0.035, 0.07, (0, 0.97, 0.515), TRIM, F, (20, 0, 0), 0.012)
    s.box(0.24, 0.035, 0.07, (0, 0.8, 0.575), TRIM, F, (20, 0, 0), 0.012)
    s.ring(0.375, 0.022, (0, r, zf), PAINT, W, 'x', 16, 8, 3.2, (18, 135))
    s.ball(0.105, (0, 0.87, 0.67), PAINT, W, (1, 1, 1.0), 18)
    s.cyl(0.092, 0.03, (0, 0.87, 0.745), CHROME, S2, (90, 0, 0), seg=22, bevel=0.008)
    s.cyl(0.078, 0.02, (0, 0.87, 0.762), HEAD, '#fff2d0', (90, 0, 0), seg=20)
    s.join(blob([(0.5, 1.03, 0.1, 0.02, 0.8), (0.58, 1.05, 0.13, 0.075, 0.8), (0.66, 1.0, 0.115, 0.06, 0.8), (0.72, 0.97, 0.05, 0.02, 0.9)], GLASS, '#10161e'))
    s.both(Shape().cyl(0.04, 0.045, (0.055, 1.05, 0.52), TRIM, K, (-50, 0, 0), seg=16, bevel=0.006).cyl(0.033, 0.047, (0.055, 1.051, 0.519), TRIM, '#dfe4e8', (-50, 0, 0), seg=14))
    s.tube([(-0.38, 1.05, 0.38), (-0.22, 1.055, 0.46), (-0.1, 1.0, 0.51), (0.1, 1.0, 0.51), (0.22, 1.055, 0.46), (0.38, 1.05, 0.38)], 0.013, CHROME, S2, 8, n=4)
    s.both(Shape().tube([(0.27, 1.053, 0.437), (0.385, 1.05, 0.377)], 0.021, TRIM, K, 9, n=1).tube([(0.25, 1.05, 0.49), (0.36, 1.045, 0.45)], 0.007, CHROME, S2, 5, n=1).tube([(0.24, 1.06, 0.45), (0.27, 1.16, 0.44), (0.29, 1.2, 0.44)], 0.007, TRIM, K, 5, n=2).box(0.1, 0.06, 0.015, (0.305, 1.215, 0.44), CHROME, '#aeb6c0', (0, 0, 8), 0.012).ball(0.024, (0.15, 0.86, 0.6), TAIL, '#ff9a30', (1.2, 0.8, 0.8), 8))
    return s, dict(wheels=[(0, r, zf, r, 0.1, 6), (0, r, zb, r, 0.14, 6)], seat=(0, 0.06, -0.3))


# ---------------------------------------------------------------- boats
def boat(patrol=False):
    l, w = (3.8, 1.4) if patrol else (3.1, 1.15)
    k = l / 3.1
    s = Shape()
    Zs = [-l, -l + 0.02, -l * 0.9, -l * 0.7, -l * 0.45, -l * 0.2, 0, l * 0.18, l * 0.34, l * 0.48, l * 0.6, l * 0.7, l * 0.79, l * 0.87, l * 0.93, l * 0.98]
    half = curve([(-l, 0.88), (-l * 0.6, 0.97), (0, 1), (l * 0.34, 0.93), (l * 0.6, 0.72), (l * 0.8, 0.42), (l * 0.93, 0.16), (l * 0.98, 0.03)])
    sheer = curve([(-l, 0.72), (0, 0.8), (l * 0.5, 0.95), (l * 0.98, 1.2)])
    keel = curve([(-l, -0.3), (0, -0.36), (l * 0.4, -0.3), (l * 0.7, -0.02), (l * 0.9, 0.5), (l * 0.98, 0.98)])
    chine = curve([(-l, -0.02), (0, 0.0), (l * 0.4, 0.12), (l * 0.7, 0.42), (l * 0.9, 0.82), (l * 0.98, 1.08)])
    rows, inner = [], []
    for z in Zs:
        h, a, b, c = float(half(z)) * w, float(sheer(z)), float(keel(z)), float(chine(z))
        rows.append([(0, b, z), (h * 0.42, lerp(b, c, 0.52), z), (h * 0.8, c, z), (h * 0.86, c + 0.02, z), (h * 0.94, lerp(c, a, 0.45), z), (h * 0.985, lerp(c, a, 0.72), z), (h, lerp(c, a, 0.8), z), (h, a - 0.03, z), (h * 0.985, a, z), (h * 0.93, a + 0.008, z)])
        inner.append([(h * 0.93, a + 0.008, z), (h * 0.9, a - 0.03, z), (h * 0.86, max(0.36, c + 0.06), z), (0, max(0.34, c + 0.04), z)])
    base = '#e8ecef' if patrol else W

    def pick(i, j):
        if j < 3:
            return TRIM, '#7a2a22' if not patrol else '#20304e'
        if j in (5, 6):
            return TRIM, '#1d222b' if not patrol else '#1f3f7a'
        return (TRIM, base) if patrol else (PAINT, W)
    s.grid(rows, pick=pick)
    deck_from = next(i for i, z in enumerate(Zs) if z > l * (0.3 if not patrol else 0.28))
    s.grid(inner[:deck_from + 1], pick=lambda i, j: (TRIM, '#8d6540') if j == 2 else (TRIM, '#d9d4c8'))
    # foredeck with a soft crown, planked
    fore = []
    for i in range(deck_from, len(Zs)):
        h, a, z = float(half(Zs[i])) * w * 0.93, float(sheer(Zs[i])) + 0.008, Zs[i]
        fore.append([(h * q, a + 0.07 * (1 - q * q) * min(1, h / 0.5), z) for q in (1, 0.8, 0.55, 0.3, 0)])
    s.grid(fore, pick=lambda i, j: (TRIM, ['#f3efe4', '#efe9dc'][j % 2]) if patrol or j == 0 else (TRIM, ['#a87a4c', '#95693f', '#a87a4c', '#95693f'][j]))
    z = Zs[deck_from]
    h, a = float(half(z)) * w * 0.93, float(sheer(z))
    s.grid([[(h, a, z), (h * 0.5, a + 0.05, z), (0, a + 0.07, z)], [(h * 0.92, 0.4, z), (h * 0.5, 0.38, z), (0, 0.36, z)]], TRIM, '#d9d4c8')
    # stern
    r0 = rows[0]
    o = s.verts(r0)
    s.face([o + i for i in range(len(r0))] + [s.verts([(0, r0[-1][1], -l)])], TRIM if patrol else PAINT, base)
    s = Shape().both(s).weld()
    s = Shape().join(s)
    rail = Shape()
    path = [(float(half(q)) * w * 1.01, float(sheer(q)) - 0.05, q) for q in np.linspace(-l, l * 0.97, 14)]
    rail.tube(path, 0.03, TRIM, '#1d222b' if not patrol else '#23272f', 8, n=2)
    s.both(rail)
    # engine at the back
    eng = 1.0 if not patrol else 1.1
    for x in ((0,) if not patrol else (-0.42, 0.42)):
        s.box(0.36 * eng, 0.34, 0.5, (x, 1.0, -l - 0.18), TRIM, '#1b1f27', (6, 0, 0), 0.1, 4)
        s.box(0.37 * eng, 0.05, 0.51, (x, 0.9, -l - 0.18), TRIM, '#c8372f', (6, 0, 0), 0.02)
        s.box(0.2, 0.7, 0.24, (x, 0.5, -l - 0.18), TRIM, '#2b303a', bevel=0.05, seg=3)
        s.box(0.06, 0.4, 0.3, (x, -0.02, -l - 0.2), TRIM, '#2b303a', bevel=0.02)
        s.cyl(0.07, 0.3, (x, -0.08, -l - 0.24), TRIM, '#2b303a', (90, 0, 0), r2=0.04, seg=12)
    if not patrol:
        s.box(1.36, 0.42, 0.34, (0, 0.78, 0.62), PAINT, W, bevel=0.08, seg=3)
        s.box(1.2, 0.2, 0.18, (0, 1.02, 0.5), TRIM, '#23272f', (-24, 0, 0), 0.05, 3)
        for x in (0.2, 0.34, 0.5):
            s.cyl(0.05, 0.02, (x, 1.045, 0.405), TRIM, '#dfe4e8', (66, 0, 0), seg=14)
        s.ring(0.17, 0.018, (0.33, 1.0, 0.3), TRIM, K, 'z', 22, 7)
        for q in range(3):
            a = q * 2.094 + 0.5
            s.tube([(0.33, 1.0, 0.31), (0.33 + math.sin(a) * 0.17, 1.0 + math.cos(a) * 0.17, 0.3)], 0.012, CHROME, S2, 6, n=1)
        s.tube([(0.33, 1.0, 0.3), (0.33, 0.98, 0.46)], 0.02, TRIM, K, 7, n=1)
        g = []
        for x in np.linspace(-0.74, 0.74, 13):
            u = abs(x) / 0.74
            g.append([(x * (1 - 0.1 * t), 1.0 + t * 0.42 * (1 - 0.25 * u ** 3), 0.86 - u ** 2 * 0.32 - t * 0.24) for t in (0, 0.33, 0.66, 1)])
        s.grid(g, GLASS, '#10181f')
        s.grid([[(p[0], p[1], p[2] - 0.012) for p in q] for q in g], GLASS, '#10181f', flip=True)
        s.tube([q[-1] for q in g], 0.012, CHROME, S2, 6, n=2)
        for z in (-0.55, -1.7):
            for x in (-0.42, 0.42):
                s.box(0.68, 0.16, 0.46, (x, 0.56, z), TRIM, '#efe6d6', bevel=0.06, seg=3)
                s.box(0.68, 0.46, 0.13, (x, 0.82, z - 0.26), TRIM, '#b03a2e', (-10, 0, 0), 0.05, 3)
                s.box(0.66, 0.05, 0.42, (x, 0.65, z), TRIM, '#b03a2e', bevel=0.02)
        s.both(Shape().tube([(0.62, 0.98, l * 0.42), (0.6, 1.2, l * 0.5), (0.36, 1.32, l * 0.74), (0.06, 1.4, l * 0.93)], 0.016, CHROME, S2, 7, n=3))
        s.ball(0.05, (0.3, 1.16, l * 0.74), HEAD, '#6dff9e', (1, 0.8, 1), 8).ball(0.05, (-0.3, 1.16, l * 0.74), TAIL, '#ff4040', (1, 0.8, 1), 8)
        s.both(Shape().box(0.05, 0.05, 0.2, (w * 0.93, 0.85, -l * 0.6), CHROME, S2, bevel=0.015))
    else:
        cab = cabin(-1.5, -1.36, 0.62, 1.2, curve([(-1.5, 1.05), (1.2, 1.05)]), 2.3, curve([(-1.5, 0.84), (0, 0.9), (1.2, 0.74)]), 0.8, posts=((-0.5, -0.4), (0.3, 0.38)), sidefrom=-1.25, sideto=1.0, bend=0.14, n=(3, 9, 6), roofkind=(TRIM, '#f4f6f7'))
        cab.k = [TRIM if q == PAINT else q for q in cab.k]
        cab.c = [srgb('#f4f6f7') if q == srgb(W) else q for q in cab.c]
        s.join(cab)
        s.box(1.76, 0.74, 2.3, (0, 0.72, -0.3), TRIM, '#f4f6f7', bevel=0.06, seg=3)
        s.both(Shape().box(0.012, 0.2, 2.1, (0.888, 0.86, -0.3), TRIM, '#1f3f7a'))
        s.box(1.72, 0.05, 2.3, (0, 2.32, -0.4), TRIM, '#dfe4e8', bevel=0.02)
        s.tube([(-0.6, 2.32, -1.1), (-0.5, 3.0, -1.0), (0, 3.16, -0.98), (0.5, 3.0, -1.0), (0.6, 2.32, -1.1)], 0.03, TRIM, '#c4cad2', 8, n=3)
        s.box(0.9, 0.07, 0.14, (0, 3.24, -0.98), TRIM, '#f4f6f7', bevel=0.025)
        s.cyl(0.018, 1.2, (0.42, 3.6, -1.0), TRIM, '#c4cad2', seg=6)
        s.cyl(0.21, 0.32, (0, 2.6, 0.36), TRIM, '#23272f', (84, 0, 0), seg=20, bevel=0.03)
        s.cyl(0.185, 0.03, (0, 2.583, 0.53), HEAD, '#fffbe6', (84, 0, 0), seg=20)
        s.box(0.08, 0.2, 0.08, (0, 2.42, 0.34), TRIM, '#23272f')
        for x, c in ((0.36, '#ff3838'), (-0.36, '#3a80ff')):
            s.box(0.42, 0.13, 0.2, (x, 2.42, -0.35), SIREN, c, bevel=0.035, seg=3)
        fence = Shape()
        for q in np.linspace(l * 0.3, l * 0.92, 5):
            fence.tube([(float(half(q)) * w * 0.9, float(sheer(q)), q), (float(half(q)) * w * 0.9, float(sheer(q)) + 0.5, q)], 0.014, TRIM, '#dfe4e8', 6, n=1)
        for dy in (0.27, 0.5):
            fence.tube([(float(half(q)) * w * 0.9, float(sheer(q)) + dy, q) for q in np.linspace(l * 0.3, l * 0.92, 7)], 0.014, TRIM, '#dfe4e8', 6, n=2)
        s.both(fence)
        s.both(Shape().ring(0.24, 0.05, (0.9, 1.3, -1.0), TRIM, '#e8743c', 'x', 20, 8))
    return s, dict(wheels=[], seat=(0, 0.78, -0.2) if patrol else (0.33, 0.42, -0.12))


# ---------------------------------------------------------------- wheels: outer radius 1, half width 1 along x
def wheel(style):
    s = Shape()
    lip = {0: 0.7, 1: 0.76, 2: 0.6, 3: 0.64, 4: 0.6, 5: 0.6, 6: 0.8}[style]
    prof = [(-0.6, lip), (-0.86, lip + 0.03), (-1.0, (lip + 1) / 2), (-0.94, 0.955), (-0.7, 1.0), (-0.24, 1.0), (-0.2, 0.975), (0.2, 0.975), (0.24, 1.0), (0.7, 1.0), (0.94, 0.955), (1.0, (lip + 1) / 2), (0.86, lip + 0.03), (0.6, lip)]
    n = 32
    rows = [[(x, math.sin(a) * r, math.cos(a) * r) for x, r in prof] for a in np.linspace(0, 2 * math.pi, n + 1)]
    s.grid(rows, RUBBER, '#15171c', flip=True)
    alloy = {0: '#b9c0c9', 1: '#2a2e37', 2: '#8d949e', 3: '#cfd5dc', 4: '#c8372f', 5: '#dfe4e8', 6: '#9aa2ac'}[style]
    k = CHROME if style in (0, 1, 2, 6) else TRIM
    if style == 6:
        rim = [(-0.6, 0.8), (-0.5, 0.74), (0.5, 0.74), (0.6, 0.8)]
        s.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in rim] for a in np.linspace(0, 2 * math.pi, n + 1)], k, alloy, flip=True)
        s.cyl(0.16, 1.5, (0, 0, 0), CHROME, '#c4cad2', (0, 0, 90), seg=14, bevel=0.03)
        for i in range(5):
            a = i * 2 * math.pi / 5
            for d in (-0.14, 0.14):
                s.tube([(0, math.sin(a) * 0.12, math.cos(a) * 0.12), (0, math.sin(a + d) * 0.77, math.cos(a + d) * 0.77)], [0.075, 0.05], k, alloy, 6, n=1)
        s.ring(0.46, 0.022, (0.62, 0, 0), CHROME, '#aeb6c0', 'x', 26, 5)
        s.cyl(0.4, 0.04, (0.62, 0, 0), TRIM, '#4a505b', (0, 0, 90), seg=22)
        return s, {}
    # dish on both sides, so one shape serves left and right
    for side in (-1, 1):
        d = Shape()
        rim = [(0.86, lip + 0.03), (0.78, lip), (0.5, lip - 0.04), (0.2, lip - 0.05)]
        d.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in rim] for a in np.linspace(0, 2 * math.pi, n + 1)], k, alloy)
        d.cyl(lip - 0.04, 0.02, (0.2, 0, 0), TRIM, '#0d0f13', (0, 0, 90), seg=24)
        if style in (0, 1):
            d.cyl(0.42, 0.05, (0.28, 0, 0), TRIM, '#5d646f', (0, 0, 90), seg=22)
            m = 5 if style == 0 else 10
            for i in range(m):
                a = i * 2 * math.pi / m
                for t in ((-0.13, 0.13) if style == 0 else (0,)):
                    d.tube([(0.7, math.sin(a) * 0.1, math.cos(a) * 0.1), (0.66, math.sin(a + t * 0.8) * 0.4, math.cos(a + t * 0.8) * 0.4), (0.62, math.sin(a + t) * (lip - 0.02), math.cos(a + t) * (lip - 0.02))], [0.075, 0.055, 0.05], k, alloy, 5, n=1, close=False)
            d.cyl(0.13, 0.12, (0.72, 0, 0), k, alloy, (0, 0, 90), seg=12, bevel=0.02)
        elif style == 2:
            d.cyl(lip - 0.05, 0.06, (0.5, 0, 0), k, alloy, (0, 0, 90), seg=24, bevel=0.02)
            for i in range(8):
                a = i * math.pi / 4
                d.cyl(0.09, 0.02, (0.535, math.sin(a) * 0.38, math.cos(a) * 0.38), TRIM, '#101217', (0, 0, 90), seg=10)
            d.cyl(0.17, 0.24, (0.6, 0, 0), TRIM, '#3a3f49', (0, 0, 90), seg=14, bevel=0.03)
        else:
            d.cyl(lip - 0.05, 0.05, (0.42, 0, 0), TRIM, alloy, (0, 0, 90), seg=24, bevel=0.02)
            for i in range(6 if style != 5 else 4):
                a = i * 2 * math.pi / (6 if style != 5 else 4)
                d.cyl(0.075, 0.02, (0.45, math.sin(a) * 0.4, math.cos(a) * 0.4), TRIM, '#23272f', (0, 0, 90), seg=9)
            d.cyl(0.2, 0.22, (0.5, 0, 0), CHROME if style != 4 else TRIM, '#c4cad2' if style != 4 else '#f0c23a', (0, 0, 90), seg=16, bevel=0.04)
        s.join(d, mirror=side < 0)
    return s, {}


ALL = dict(sedan=(sedan, 6400), police=(lambda: sedan(True), 6800), sport=(sport, 6600), cabrio=(cabrio, 9400), suv=(suv, 6600), van=(van, 5400), truck=(truck, 7600), cng=(cng, 5600), bike=(bike, 5200), boat=(boat, 5200), patrol=(lambda: boat(True), 5600), **{f'wheel{i}': ((lambda i=i: wheel(i)), 760) for i in range(7)})

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    out, names = a[0], a[1:] or list(ALL)
    os.makedirs(out, exist_ok=True)
    for x in list(bpy.data.objects):
        bpy.data.objects.remove(x)
    for n in names:
        f, tris = ALL[n]
        s, more = f()
        w = n.startswith('wheel')
        o = save(s, f'{out}/{n}.bin', ground=not w, tris=tris, more=more, angle=40 if not w else 34, soft=0.12)
        if '--look' in sys.argv:
            objs = [o]
            for x, y, z, r, wd, st in more.get('wheels', []):
                ws, _ = wheel(st)
                for sg in ((1, -1) if x else (1,)):
                    q = Shape().join(ws)
                    q.v = [(p[0] * wd / 2 + sg * x, p[1] * r + y, p[2] * r + z) for p in q.v]
                    q = q.object('w')
                    q.data.shade_smooth()
                    q.data.set_sharp_from_angle(angle=0.6)
                    objs.append(q)
            k = 1.35 if n in ('truck', 'patrol') else 0.62 if n in ('bike', 'cng') else 1
            if w:
                picture(objs, f'{out}/{n}.jpg', eye=(4, 1.2, 2.4), look=(0, 0, 0), size=(420, 420))
            else:
                picture(objs, f'{out}/{n}-a.jpg', eye=(-4.7 * k, 2.1 * k, 6.0 * k), look=(0, 0.6, 0))
                picture(objs, f'{out}/{n}-b.jpg', eye=(5.6 * k, 2.5 * k, -5.2 * k), look=(0, 0.6, 0))
            for q in objs[1:]:
                wipe(q)
        for x in list(bpy.data.objects):
            bpy.data.objects.remove(x)
