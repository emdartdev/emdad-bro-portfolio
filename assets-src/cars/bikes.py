"""The motorcycles and the traffic of Highway Hungama, shaped by hand in Blender with the tools of kit.py. No real make is copied.
python bikes.py <out folder> [names] [--look]   then   python pack.py <out folder> ../../apps/web/public/games/bikes.dat
Every bike has two parts: `name` is the frame, `namef` is what turns with the handlebar. `rig` tells the game where hands, feet and seat are."""
import sys, os
import cars as base_cars
from cars import *

STEEL, DARK, GOLD, AMBER, IVORY = '#8d949e', '#2a2e37', '#c9a24a', '#ff9a30', '#f4efe2'


def blob(rows, kind=PAINT, colour=W, n=3, seg=20, pick=None):
    """A smooth body along z. Rows of (z, y, half width, half height, squareness)."""
    R = np.array(rows, float)
    F = [curve([(R[i, 0], R[i, c]) for i in range(len(R))]) for c in range(1, 5)]
    g = []
    for z in smooth_row(R[:, :2], n)[:, 0]:
        y, w, h, e = (float(f(z)) for f in F)
        g.append([(math.copysign(abs(math.cos(a)) ** e, math.cos(a)) * w, y + math.copysign(abs(math.sin(a)) ** e, math.sin(a)) * h, z) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)])
    o = Shape()
    q = o.grid(g, kind, colour, wrap=True, pick=pick)
    o.face([q + j for j in range(seg)][::-1], kind, colour)
    o.face([q + (len(g) - 1) * seg + j for j in range(seg)], kind, colour)
    return fix(o)


def panel(s, ctrl, kind=PAINT, colour=W, n=4, back=K, thick=0.012, both=True, pick=None):
    """A bent plate through a net of points, with a dark inside. Points of the right side; the left side is its mirror."""
    P = np.array(ctrl, float)
    P = np.array([smooth_row(r, n) for r in P])
    P = np.array([smooth_row(P[:, j], n) for j in range(P.shape[1])]).transpose(1, 0, 2)
    du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1)
    N = np.cross(du, dv)
    N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    if (N[:, :, 0].mean() < 0) if both else (N[:, :, 1].mean() + N[:, :, 2].mean() < 0):
        N = -N
    I = P - N * thick
    o = Shape()
    o.grid(P, kind, colour, pick=pick)
    o.grid(I[::-1], TRIM, back)
    for e in (np.stack([P[0], I[0]]), np.stack([I[-1], P[-1]]), np.stack([I[:, 0], P[:, 0]]), np.stack([P[:, -1], I[:, -1]])):
        o.grid(e, kind, colour)
    o = fix(o.weld(0.0002))
    return s.both(o) if both else s.join(o)


def arc(r, w, a0, a1, z, y, kind, colour, thick=0.008, drop=0.35, m=18, edge=None):
    """A mudguard over a wheel, with rolled sides."""
    rows = []
    for a in np.linspace(math.radians(a0), math.radians(a1), m):
        row = []
        for u in np.linspace(-1, 1, 9):
            d = r - drop * w * abs(u) ** 3
            row.append((u * w, y + math.sin(a) * d, z + math.cos(a) * d))
        rows.append(row)
    o = Shape()
    P = np.array(rows)
    c = np.array([0, y, z])
    I = P + (c - P) * np.array([0, 1, 1]) * (thick / r)
    o.grid(P, kind, colour, pick=(lambda i, j: (edge if j in (0, 7) else (kind, colour))) if edge else None)
    o.grid(I[::-1], TRIM, K)
    for e in (np.stack([P[0], I[0]]), np.stack([I[-1], P[-1]]), np.stack([I[:, 0], P[:, 0]]), np.stack([P[:, -1], I[:, -1]])):
        o.grid(e, kind, colour)
    return fix(o.weld(0.0002))


def spring(s, a, b, r=0.034, colour='#c8372f', turns=7, rod=True):
    """A shock absorber between two points, on both sides."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    l = np.linalg.norm(d)
    d /= l
    u = np.cross(d, (1, 0, 0))
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    q = Shape()
    if rod:
        q.tube([a, a + d * l * 0.55], 0.024, TRIM, DARK, 10, n=1)
        q.tube([a + d * l * 0.5, b], 0.011, CHROME, S2, 8, n=1)
    pts = [a + d * l * (0.12 + 0.76 * t) + (u * math.cos(t * turns * 2 * math.pi) + v * math.sin(t * turns * 2 * math.pi)) * r for t in np.linspace(0, 1, turns * 9)]
    q.tube(pts, 0.0062, TRIM, colour, 5, n=1)
    for t in (0.1, 0.9):
        q.tube([a + d * l * (t - 0.02), a + d * l * (t + 0.02)], r * 1.08, TRIM, STEEL, 12, n=1)
    s.both(q)


def fins(s, at, size, n, step, tilt=0.0, colour='#767d88', core='#4a505b', head='#5d646f'):
    """An air-cooled cylinder. `tilt` leans it forward, in degrees."""
    x, y, z = at
    w, d = size
    t = math.radians(tilt)
    up = lambda k: (x, y + math.cos(t) * k, z + math.sin(t) * k)
    s.box(w * 0.7, n * step + 0.03, d * 0.7, up(n * step / 2), TRIM, core, (tilt, 0, 0), 0.02)
    for i in range(n):
        s.box(w * (1 - 0.06 * abs(i - n / 2) / n), step * 0.42, d, up(step * (i + 0.6)), TRIM, colour, (tilt, 0, 0), 0.006, 1)
    s.box(w * 0.92, 0.07, d * 0.95, up(n * step + 0.045), TRIM, head, (tilt, 0, 0), 0.026, 3)
    for e in (-1, 1):
        q = up(n * step + 0.045)
        s.cyl(0.016, 0.02, (x + e * w * 0.47, q[1], q[2]), CHROME, S2, (0, 0, 90), seg=6)
    return up(n * step + 0.09)


def cover(s, r, at, colour=STEEL, kind=TRIM, side=1, bolts=6, deep=0.05):
    """A round engine cover with bolts."""
    x, y, z = at
    q = Shape().cyl(r, deep, (x, y, z), kind, colour, (0, 0, 90), seg=26, bevel=0.012).cyl(r * 0.62, deep * 0.5, (x + deep * 0.6, y, z), kind, colour, (0, 0, 90), seg=22, bevel=0.008)
    for i in range(bolts):
        a = i * 2 * math.pi / bolts + 0.3
        q.cyl(0.008, 0.012, (x + deep * 0.52, y + math.sin(a) * r * 0.84, z + math.cos(a) * r * 0.84), CHROME, S2, (0, 0, 90), seg=6)
    s.join(q, mirror=side < 0)


def chain(s, r, zb, z0, y0, x=-0.098, a=0.036, b=0.078, colour='#3f444e'):
    """Two sprockets and the chain between them."""
    for y, z, q in ((y0, z0, a), (r, zb, b)):
        s.cyl(q, 0.008, (x, y, z), TRIM, STEEL, (0, 0, 90), seg=22)
        s.cyl(q * 0.45, 0.02, (x, y, z), TRIM, DARK, (0, 0, 90), seg=12)
    for e in (1, -1):
        s.tube([(x, y0 + e * a, z0), (x, r + e * b, zb)], 0.0075, TRIM, colour, 4, n=1)


def levers(f, grip, turn=0.0, colour=K, bar=0.013, mirror='round', kind=CHROME):
    """Rubber grips, brake levers and mirrors at the end of a handlebar. `grip` is the middle of the right grip."""
    x, y, z = grip
    q = Shape()
    d = np.array([math.cos(turn), -0.06, -math.sin(turn)])
    g = np.array(grip)
    q.tube([g - d * 0.065, g + d * 0.065], 0.0195, TRIM, colour, 12, n=1)
    for k in (-0.05, -0.025, 0, 0.025, 0.05):
        q.tube([g + d * (k - 0.004), g + d * (k + 0.004)], 0.0212, TRIM, colour, 12, n=1)
    q.tube([g + d * 0.064, g + d * 0.08], 0.0225, CHROME, S2, 10, n=1)
    q.tube([g - d * 0.09, g - d * 0.066], 0.026, TRIM, DARK, 10, n=1)
    q.tube([g - d * 0.085 + (0, 0, 0.02), g - d * 0.04 + (0, -0.004, 0.055), g + d * 0.055 + (0, -0.012, 0.045)], [0.008, 0.007, 0.006], CHROME, S2, 6, n=3)
    m = g - d * 0.09
    if mirror == 'round':
        q.tube([m, m + (0.03, 0.09, 0.01), m + (0.075, 0.15, 0.0)], 0.0065, CHROME, S2, 6, n=3)
        q.cyl(0.05, 0.02, tuple(m + (0.09, 0.185, 0)), CHROME, '#aeb6c0', (90, 0, 0), seg=20, bevel=0.007)
        q.cyl(0.043, 0.004, tuple(m + (0.09, 0.185, -0.011)), GLASS, '#8fb0c8', (90, 0, 0), seg=18)
    elif mirror == 'edge':
        q.tube([m, m + (0.05, 0.08, 0.02), m + (0.1, 0.11, 0.02)], 0.008, TRIM, K, 6, n=3)
        q.box(0.115, 0.052, 0.03, tuple(m + (0.15, 0.125, 0.01)), TRIM, K, (0, -8, 10), 0.014, 3)
        q.box(0.1, 0.04, 0.004, tuple(m + (0.15, 0.125, -0.008)), GLASS, '#8fb0c8', (0, -8, 10), 0.002, 1)
    f.both(q)


def tubes(f, r, zf, top, x=0.088, w=0.03, kind=CHROME, colour=S2, low=TRIM, lowc=STEEL, usd=False, split=0.5):
    """A telescopic fork from the wheel up to `top` (y, z)."""
    a, b = np.array([x, r, zf]), np.array([x, top[0], top[1]])
    m = a + (b - a) * split
    q = Shape()
    q.tube([a, m], w if not usd else w * 0.68, low if not usd else kind, lowc if not usd else colour, 14, n=1)
    q.tube([m, b], w * 0.68 if not usd else w, kind if not usd else low, colour if not usd else lowc, 14, n=1)
    q.tube([m - (b - a) * 0.012, m + (b - a) * 0.02], w * 1.16, TRIM, K, 14, n=1)
    q.tube([(x * 0.7, r, zf), (x + 0.03, r, zf)], 0.02, CHROME, S2, 8, n=1)
    f.both(q)
    for t in (0.72, 0.97):
        p = a + (b - a) * t
        f.box(x * 2 + 0.07, 0.034, 0.07, (0, p[1], p[2]), TRIM, DARK, (22, 0, 0), 0.012)


def disc(f, r, x=0.062, z=0.0, y=0.315, caliper='#c9a24a', back=False):
    """A brake disc with holes, and its caliper."""
    f.ring(r * 0.86, r * 0.13, (x, y, z), CHROME, '#aeb6c0', 'x', 34, 6, 0.09)
    f.cyl(r * 0.4, 0.006, (x, y, z), TRIM, DARK, (0, 0, 90), seg=20)
    for i in range(10):
        a = i * math.pi / 5
        f.cyl(r * 0.05, 0.009, (x, y + math.sin(a) * r * 0.86, z + math.cos(a) * r * 0.86), TRIM, '#23272f', (0, 0, 90), seg=6)
    f.box(0.036, 0.1, 0.055, (x + 0.004, y + (0.02 if back else 0.05), z + (0.09 if back else -r * 0.83)), TRIM, caliper, (0 if back else 14, 0, 0), 0.014, 2)


def blinkers(s, y, z, x=0.11, long=0.07, square=False, back=False):
    q = Shape().tube([(x * 0.6, y, z), (x + long * 0.6, y, z)], 0.009, TRIM, K, 6, n=1)
    if square:
        q.box(0.06, 0.024, 0.03, (x + long, y, z), TRIM, K, (0, 0, 0), 0.008)
        q.box(0.052, 0.017, 0.01, (x + long, y, z + (-0.016 if back else 0.016)), TAIL if back else TRIM, AMBER, bevel=0.004)
    else:
        q.cyl(0.03, 0.045, (x + long, y, z), CHROME, S2, (90, 0, 0), r2=0.02 if back else 0.03, seg=14, bevel=0.006)
        q.ball(0.027, (x + long, y, z + (-0.02 if back else 0.02)), TAIL if back else TRIM, AMBER, (1, 1, 0.7), 12)
    s.both(q)


def pegs(s, at, w=0.09, colour=K):
    x, y, z = at
    s.both(Shape().tube([(x - w, y, z), (x + 0.045, y, z)], 0.0135, TRIM, colour, 9, n=1).tube([(x - w * 0.4, y, z), (x + 0.04, y, z)], 0.018, TRIM, colour, 9, n=1))


def pedals(s, at):
    """Gear pedal on the left, brake on the right."""
    x, y, z = at
    s.both(Shape().tube([(x - 0.045, y + 0.0, z + 0.03), (x - 0.04, y - 0.01, z + 0.12), (x - 0.04, y + 0.022, z + 0.175)], 0.007, CHROME, S2, 6, n=3).tube([(x - 0.045, y + 0.022, z + 0.175), (x + 0.015, y + 0.022, z + 0.175)], 0.011, TRIM, K, 7, n=1))


def pipe(s, pts, r=0.021, kind=CHROME, colour='#b59a84', seg=11, side=1):
    s.join(Shape().tube(pts, r, kind, colour, seg, n=5), mirror=side < 0)


def dial(f, x, y, z, r=0.042, tilt=-52):
    f.cyl(r, 0.045, (x, y, z), CHROME, S2, (tilt, 0, 0), seg=20, bevel=0.006)
    a = math.radians(tilt)
    n = np.array([0, math.cos(a), math.sin(a)])
    q = np.array([x, y, z]) + n * 0.0235
    f.cyl(r * 0.86, 0.002, tuple(q), TRIM, '#f2f0e6', (tilt, 0, 0), seg=20)
    f.box(0.004, 0.003, r * 1.1, tuple(q + n * 0.002), TRIM, '#d8322a', (tilt, 0, 34), 0.0)


def number(s, y, z, tilt=-12, w=0.2, h=0.13, back='#1f7a3c'):
    s.box(w, h, 0.01, (0, y, z), TRIM, back, (tilt, 0, 0), 0.01, 1)
    t = math.radians(tilt)
    for k, (ww, hh) in ((0.24, (0.62, 0.16)), (-0.16, (0.74, 0.34))):
        s.box(w * ww, h * hh, 0.004, (0, y + k * h * math.cos(t), z + k * h * math.sin(t) - 0.007), TRIM, IVORY, (tilt, 0, 0), 0.002, 1)


def rig(f_axis, grip, peg, seat, tall=1.0, lean=0.0, turn=0.0):
    """Everything the rider needs. f_axis: a point and a direction (y, z) of the steering line."""
    return dict(axis=f_axis, grip=grip, peg=peg, seat=seat, lean=lean, turn=turn, tall=tall)


# ---------------------------------------------------------------- 1. Shalik, the old commuter with a flask of tea
def shalik():
    s, f = Shape(), Shape()
    r, zf, zb = 0.315, 0.655, -0.62
    # tank: painted, with chrome cheeks and rubber knee pads
    tank = blob([(-0.12, 0.8, 0.075, 0.05, 0.85), (-0.06, 0.825, 0.115, 0.085, 0.8), (0.08, 0.868, 0.15, 0.118, 0.78), (0.24, 0.875, 0.158, 0.122, 0.8), (0.37, 0.855, 0.125, 0.1, 0.85), (0.435, 0.835, 0.06, 0.05, 0.95)], n=4, seg=26)
    k = Skin(tank)
    s.join(tank)
    both_patch(s, k, [(-0.03, 0.79), (0.33, 0.8), (0.36, 0.875), (0.02, 0.87)], 'x+', kind=CHROME, colour='#d0d5da', lift=0.003, n=(16, 6), round=0.35)
    both_patch(s, k, [(-0.05, 0.815), (0.09, 0.82), (0.11, 0.895), (-0.02, 0.88)], 'x+', kind=TRIM, colour='#14161c', lift=0.009, n=(8, 5), round=0.3)
    both_line(s, k, [(-0.02, 0.9), (0.12, 0.928), (0.28, 0.93), (0.4, 0.895)], 'x+', w=0.009, kind=TRIM, colour=IVORY)
    both_patch(s, k, [(0.17, 0.835), (0.31, 0.838), (0.31, 0.862), (0.17, 0.86)], 'x+', kind=TRIM, colour='#d8a024', lift=0.008, n=(8, 3), round=0.5)
    s.cyl(0.034, 0.018, (0, 1.0, 0.2), CHROME, S2, (8, 0, 0), seg=18, bevel=0.004)
    # the long seat with ridges and white piping, a strap across
    seat = blob([(-0.84, 0.83, 0.085, 0.03, 0.55), (-0.8, 0.835, 0.115, 0.05, 0.5), (-0.55, 0.825, 0.125, 0.058, 0.5), (-0.3, 0.805, 0.125, 0.055, 0.5), (-0.13, 0.81, 0.105, 0.05, 0.55), (-0.08, 0.82, 0.07, 0.03, 0.6)], TRIM, '#1b1d23', n=4, seg=24)
    q = Skin(seat)
    s.join(seat)
    for i in range(9):
        z = -0.74 + i * 0.062
        q.line(s, [(-0.1, z), (0.1, z)], 'y+', 0.007, TRIM, '#0d0e12', 0.002, 0.03)
    both_line(s, q, [(-0.8, 0.8), (-0.5, 0.79), (-0.15, 0.785)], 'x+', w=0.008, kind=TRIM, colour=IVORY)
    q.line(s, [(-0.125, -0.42), (0.125, -0.42)], 'y+', 0.03, TRIM, '#2a2320', 0.006, 0.03)
    # frame
    F = '#1b1d23'
    s.both(Shape().tube([(0.02, 0.9, 0.44), (0.05, 0.78, 0.2), (0.09, 0.74, -0.12), (0.1, 0.75, -0.5), (0.095, 0.78, -0.85)], 0.016, TRIM, F, 9, n=4).tube([(0.09, 0.74, -0.14), (0.1, 0.52, -0.26), (0.09, 0.36, -0.2)], 0.016, TRIM, F, 8, n=4).tube([(0.1, 0.72, -0.5), (0.1, 0.45, -0.27)], 0.011, TRIM, F, 7, n=1))
    s.tube([(0, 0.86, 0.46), (0, 0.6, 0.38), (0, 0.33, 0.27)], 0.021, TRIM, F, 10, n=4)
    # engine, chrome covers, the exhaust with its shield
    s.box(0.2, 0.2, 0.36, (0, 0.38, 0.03), TRIM, '#7b828c', (0, 0, 0), 0.07, 4)
    cover(s, 0.088, (0.105, 0.38, -0.04), '#b9c0c9', CHROME)
    cover(s, 0.07, (0.1, 0.385, 0.12), '#a4abb5', CHROME)
    cover(s, 0.1, (0.105, 0.38, 0.0), '#b9c0c9', CHROME, -1)
    t = fins(s, (0, 0.46, 0.13), (0.2, 0.19), 7, 0.026, 12)
    s.box(0.07, 0.07, 0.1, (0.0, 0.66, 0.02), TRIM, '#5d646f', bevel=0.02)
    s.cyl(0.045, 0.1, (0, 0.67, -0.08), TRIM, '#23262e', (90, 0, 0), seg=14, bevel=0.01)
    pipe(s, [(0.03, 0.62, 0.26), (0.06, 0.55, 0.35), (0.09, 0.4, 0.35), (0.11, 0.27, 0.22), (0.13, 0.25, -0.05), (0.15, 0.28, -0.3)], 0.019)
    pipe(s, [(0.148, 0.28, -0.28), (0.165, 0.3, -0.42), (0.175, 0.32, -0.62), (0.18, 0.345, -0.92)], [0.02, 0.042, 0.044, 0.036], CHROME, S2, 14)
    s.cyl(0.022, 0.012, (0.181, 0.347, -0.93), TRIM, '#08090b', (90, 0, 0), seg=12)
    pipe(s, [(0.2, 0.33, -0.4), (0.218, 0.345, -0.6), (0.218, 0.36, -0.75)], [0.012, 0.02, 0.012], TRIM, '#4a505b', 8)
    # side covers with a badge
    panel(s, [[(0.108, 0.72, -0.1), (0.116, 0.725, -0.25), (0.108, 0.735, -0.42)], [(0.126, 0.64, -0.12), (0.136, 0.64, -0.27), (0.12, 0.65, -0.44)], [(0.116, 0.55, -0.16), (0.124, 0.55, -0.28), (0.112, 0.57, -0.4)]])
    s.both(Shape().box(0.012, 0.03, 0.11, (0.138, 0.645, -0.27), TRIM, '#d8a024', (4, 0, 0), 0.006))
    # rear: arm, shocks, guard, carrier with the flask, lamp, plate
    s.both(Shape().tube([(0.09, 0.37, -0.18), (0.098, 0.35, -0.4), (0.098, r, zb - 0.03)], 0.018, TRIM, F, 9, n=3).cyl(0.016, 0.04, (0.11, r, zb), CHROME, S2, (0, 0, 90), seg=8))
    spring(s, (0.125, r + 0.02, zb + 0.02), (0.112, 0.73, -0.5), 0.032, '#dfe4e8', 8)
    chain(s, r, zb, -0.1, 0.37)
    s.box(0.012, 0.055, 0.5, (-0.115, 0.425, -0.36), CHROME, '#b9c0c9', (-9, 0, 0), 0.02)
    s.join(arc(0.375, 0.072, 20, 168, zb, r, CHROME, '#c8ced5'))
    s.both(Shape().tube([(0.075, 0.6, -0.78), (0.09, 0.44, -0.86)], 0.007, CHROME, S2, 6, n=1))
    rack = Shape().tube([(0.1, 0.8, -0.72), (0.125, 0.885, -0.83), (0.12, 0.89, -1.05), (0.0, 0.89, -1.12)], 0.0085, CHROME, S2, 7, n=5)
    s.both(rack)
    for z in (-0.86, -0.93, -1.0, -1.06):
        s.tube([(-0.12, 0.89, z), (0.12, 0.89, z)], 0.006, CHROME, S2, 6, n=1)
    s.cyl(0.062, 0.2, (0.02, 1.0, -0.95), TRIM, '#c8372f', seg=24, bevel=0.012)
    s.cyl(0.063, 0.03, (0.02, 1.07, -0.95), TRIM, '#f4c21e', seg=24)
    s.cyl(0.063, 0.014, (0.02, 0.945, -0.95), TRIM, IVORY, seg=24)
    s.cyl(0.05, 0.05, (0.02, 1.12, -0.95), CHROME, S2, seg=20, bevel=0.012)
    s.ring(0.045, 0.007, (0.085, 1.0, -0.95), CHROME, S2, 'z', 14, 6)
    for x in (-0.055, 0.095):
        s.tube([(x, 0.895, -0.9), (x - 0.0, 1.0, -0.875), (0.02, 1.03, -0.88), (0.02, 1.03, -1.01), (x, 1.0, -1.02), (x, 0.895, -1.0)], 0.005, TRIM, '#2f8f5a', 5, n=2)
    s.box(0.1, 0.06, 0.05, (0, 0.66, -1.0), TRIM, K, (-14, 0, 0), 0.015)
    s.both(Shape().tube([(0.05, 0.79, -0.8), (0.055, 0.72, -0.92), (0.045, 0.66, -0.985), (0.04, 0.5, -0.995)], 0.009, TRIM, F, 7, n=4).tube([(0.0, 0.7, -0.95), (0.1, 0.7, -0.95)], 0.009, TRIM, K, 6, n=1))
    s.box(0.13, 0.015, 0.2, (0, 0.71, -0.9), TRIM, K, (-22, 0, 0), 0.004)
    s.box(0.088, 0.05, 0.02, (0, 0.655, -1.028), TAIL, '#ff2a20', (-14, 0, 0), 0.012)
    number(s, 0.545, -1.005)
    blinkers(s, 0.7, -0.95, 0.09, 0.07, back=True)
    # the guard that keeps a sari out of the wheel, on the left
    guard = [(-0.13, 0.74, -0.42), (-0.17, 0.72, -0.8), (-0.17, 0.5, -0.92), (-0.17, 0.3, -0.8), (-0.165, 0.27, -0.52), (-0.14, 0.42, -0.4), (-0.13, 0.74, -0.42)]
    s.tube(guard, 0.0075, CHROME, S2, 7, n=4)
    for i in range(6):
        z = -0.5 - i * 0.062
        s.tube([(-0.168, 0.7 - i * 0.004, z), (-0.17, 0.3 + abs(i - 2) * 0.012, z)], 0.0045, CHROME, S2, 5, n=1)
    s.box(0.012, 0.012, 0.12, (-0.18, 0.27, -0.6), TRIM, K, bevel=0.004)
    # leg guard, pegs, stand
    s.both(Shape().tube([(0.03, 0.62, 0.4), (0.2, 0.6, 0.34), (0.27, 0.46, 0.27), (0.22, 0.3, 0.22), (0.05, 0.29, 0.24)], 0.0105, CHROME, S2, 8, n=5))
    pegs(s, (0.17, 0.305, -0.06))
    pedals(s, (0.17, 0.305, -0.06))
    s.tube([(-0.09, 0.28, -0.12), (-0.16, 0.18, -0.2), (-0.185, 0.14, -0.3)], 0.009, TRIM, F, 6, n=3)
    # front: fork, chrome guard, big round lamp, dials, high bars, a horn
    top = (0.955, 0.47)
    tubes(f, r, zf, top, 0.085, 0.029)
    f.join(arc(0.368, 0.058, 28, 172, zf, r, CHROME, '#c8ced5'))
    f.both(Shape().tube([(0.055, 0.46, zf + 0.29), (0.085, r + 0.02, zf + 0.02)], 0.006, CHROME, S2, 6, n=1).tube([(0.055, 0.5, zf - 0.27), (0.085, r + 0.02, zf - 0.02)], 0.006, CHROME, S2, 6, n=1))
    f.join(blob([(0.5, 0.85, 0.05, 0.05, 1), (0.54, 0.85, 0.085, 0.085, 1), (0.62, 0.85, 0.1, 0.1, 1), (0.665, 0.85, 0.103, 0.103, 1)], seg=24))
    f.ring(0.1, 0.011, (0, 0.85, 0.668), CHROME, S2, 'z', 30, 8)
    f.cyl(0.095, 0.014, (0, 0.85, 0.666), HEAD, '#fff2d0', (90, 0, 0), seg=26, bevel=0.005)
    dial(f, -0.05, 0.99, 0.55)
    dial(f, 0.05, 0.99, 0.55)
    blinkers(f, 0.83, 0.6, 0.1, 0.075)
    f.cyl(0.035, 0.03, (0.06, 0.72, 0.6), CHROME, S2, (78, 0, 0), seg=16, bevel=0.006)
    grip = (0.33, 1.05, 0.35)
    f.tube([(-0.4, 1.045, 0.32), (-0.27, 1.055, 0.38), (-0.17, 1.05, 0.44), (-0.09, 0.985, 0.48), (0.09, 0.985, 0.48), (0.17, 1.05, 0.44), (0.27, 1.055, 0.38), (0.4, 1.045, 0.32)], 0.0115, CHROME, S2, 9, n=5)
    levers(f, grip, 0.42)
    # a small garland on the lamp: his mother put it there
    for i in range(17):
        a = math.pi * (0.06 + 0.88 * i / 16)
        f.ball(0.015, (math.cos(a) * 0.12, 0.85 - math.sin(a) * 0.12, 0.66), TRIM, ['#ff9a1e', '#ffc531', '#ff7a1e'][i % 3], (1, 1, 0.8), 7)
    return s, f, dict(wheels=[(0, r, zf, r, 0.084, 10), (0, r, zb, r, 0.1, 10)], rig=rig([0.955, 0.47, 0.9, -0.42], grip, [0.17, 0.32, -0.06], [0.86, -0.3], lean=0.12, turn=0.42)), 14000, 6000


# ---------------------------------------------------------------- 2. Pankhiraj, a moped that carries eggs
def pankhiraj():
    s, f = Shape(), Shape()
    r, zf, zb = 0.285, 0.6, -0.56
    # one bent pressed frame from the neck to the tail, with a cream leg shield
    body = blob([(-0.86, 0.6, 0.05, 0.04, 0.8), (-0.8, 0.605, 0.1, 0.08, 0.75), (-0.55, 0.6, 0.135, 0.12, 0.7), (-0.3, 0.565, 0.135, 0.13, 0.7), (-0.15, 0.5, 0.11, 0.1, 0.75), (-0.04, 0.43, 0.075, 0.06, 0.8), (0.12, 0.4, 0.06, 0.05, 0.8)], n=4, seg=24)
    k = Skin(body)
    s.join(body)
    both_line(s, k, [(-0.8, 0.63), (-0.5, 0.645), (-0.28, 0.6), (-0.16, 0.52)], 'x+', w=0.02, kind=TRIM, colour=IVORY)
    both_patch(s, k, [(-0.62, 0.52), (-0.42, 0.5), (-0.42, 0.57), (-0.62, 0.585)], 'x+', kind=TRIM, colour='#2f8f7a', lift=0.006, n=(9, 5), round=0.9)
    for i in range(6):
        a = i * math.pi / 3
        both_patch(s, k, [(-0.52 + math.cos(a) * 0.03 + dz, 0.545 + math.sin(a) * 0.022 + dy) for dz, dy in ((-0.013, -0.011), (0.013, -0.011), (0.013, 0.011), (-0.013, 0.011))], 'x+', kind=TRIM, colour='#ffd45e', lift=0.011, n=(4, 4), round=1)
    s.tube([(0, 0.42, 0.06), (0, 0.5, 0.22), (0, 0.72, 0.38), (0, 0.9, 0.43)], [0.05, 0.048, 0.042, 0.034], PAINT, W, 14, n=5)
    panel(s, [[(0.03, 0.86, 0.445), (0.14, 0.85, 0.4), (0.2, 0.83, 0.33)], [(0.035, 0.68, 0.42), (0.17, 0.67, 0.37), (0.235, 0.65, 0.28)], [(0.04, 0.48, 0.36), (0.17, 0.46, 0.31), (0.235, 0.45, 0.2)], [(0.045, 0.36, 0.26), (0.15, 0.33, 0.2), (0.21, 0.32, 0.09)]], TRIM, IVORY, 5, '#d9d2c0')
    # sprung saddle and a flat board for the feet
    s.join(blob([(-0.55, 0.77, 0.08, 0.03, 0.7), (-0.5, 0.785, 0.13, 0.05, 0.65), (-0.38, 0.785, 0.14, 0.052, 0.65), (-0.26, 0.775, 0.1, 0.045, 0.7), (-0.17, 0.77, 0.045, 0.03, 0.8)], TRIM, '#7a3b2a', n=4, seg=22))
    for x in (-0.08, 0.08):
        for i in range(5):
            s.ring(0.022, 0.0048, (x, 0.69 + i * 0.013, -0.46), CHROME, S2, 'y', 12, 5)
    s.box(0.36, 0.022, 0.34, (0, 0.315, 0.02), TRIM, '#3a3f49', bevel=0.012)
    for i in range(6):
        s.box(0.33, 0.006, 0.016, (0, 0.329, -0.11 + i * 0.052), TRIM, '#1b1d23', bevel=0.003, seg=1)
    # flat engine and thin exhaust
    s.box(0.17, 0.13, 0.26, (0, 0.3, -0.2), TRIM, '#8d949e', bevel=0.05, seg=3)
    cover(s, 0.072, (0.09, 0.3, -0.24), '#b9c0c9', CHROME)
    cover(s, 0.08, (0.09, 0.3, -0.22), '#b9c0c9', CHROME, -1)
    fins(s, (0, 0.31, -0.05), (0.13, 0.13), 4, 0.022, 82)
    pipe(s, [(0.02, 0.26, 0.02), (0.08, 0.2, -0.02), (0.13, 0.2, -0.2), (0.14, 0.24, -0.4)], 0.014)
    pipe(s, [(0.14, 0.24, -0.38), (0.15, 0.255, -0.5), (0.155, 0.28, -0.84)], [0.016, 0.034, 0.028], CHROME, S2, 12)
    s.both(Shape().tube([(0.08, 0.32, -0.28), (0.09, r, zb - 0.02)], 0.017, TRIM, '#1b1d23', 8, n=1))
    spring(s, (0.11, r + 0.02, zb), (0.12, 0.6, -0.5), 0.028, '#dfe4e8', 7)
    chain(s, r, zb, -0.26, 0.3, -0.085, 0.03, 0.062)
    s.join(arc(0.335, 0.075, 15, 172, zb, r, PAINT, W))
    s.box(0.09, 0.05, 0.03, (0, 0.52, -0.9), TAIL, '#ff2a20', (-10, 0, 0), 0.012)
    # the painted tin board at the back, like a rickshaw
    s.box(0.34, 0.2, 0.012, (0, 0.4, -0.93), TRIM, '#1f6f8a', (-8, 0, 0), 0.012, 2)
    s.box(0.3, 0.165, 0.006, (0, 0.4, -0.939), TRIM, '#f0c23a', (-8, 0, 0), 0.01, 1)
    s.box(0.275, 0.14, 0.006, (0, 0.4, -0.943), TRIM, '#c8372f', (-8, 0, 0), 0.01, 1)
    for x, c in ((-0.085, '#f4efe2'), (0, '#ffd45e'), (0.085, '#f4efe2')):
        for i in range(6):
            a = i * math.pi / 3
            s.ball(0.013, (x + math.cos(a) * 0.022, 0.4 + math.sin(a) * 0.022, -0.948), TRIM, c, (1, 1, 0.3), 7)
        s.ball(0.011, (x, 0.4, -0.95), TRIM, '#2f8f5a', (1, 1, 0.4), 7)
    # the rack with three trays of eggs under a net
    s.both(Shape().tube([(0.13, 0.62, -0.62), (0.2, 0.75, -0.66), (0.2, 0.755, -1.06), (0, 0.755, -1.09)], 0.009, TRIM, '#3a3f49', 7, n=4).tube([(0.2, 0.755, -1.0), (0.12, 0.5, -0.86)], 0.007, TRIM, '#3a3f49', 6, n=1))
    for t in range(3):
        y = 0.785 + t * 0.085
        s.box(0.44, 0.04, 0.42, (0, y, -0.86), TRIM, ['#b8a68c', '#a8957c', '#b8a68c'][t], bevel=0.012, seg=1, taper=(1.04, 1.04))
        for i in range(6):
            for j in range(6):
                if t < 2 and 0 < i < 5 and 0 < j < 5:
                    continue
                s.ball(0.029, (-0.18 + i * 0.072, y + 0.034, -1.04 + j * 0.072), TRIM, ['#f3e4d2', '#e8cdb0', '#f8efe4'][(i * 5 + j * 3 + t) % 3], (0.92, 1.25, 0.92), 8)
    for x in (-0.14, 0.14):
        s.tube([(x, 0.76, -0.63), (x, 0.95, -0.64), (x, 1.045, -0.72), (x, 1.05, -1.0), (x, 0.95, -1.09), (x, 0.76, -1.09)], 0.0065, TRIM, '#e2432f', 5, n=3)
    s.tube([(-0.23, 0.77, -0.86), (-0.235, 0.96, -0.86), (-0.15, 1.05, -0.86), (0.15, 1.05, -0.86), (0.235, 0.96, -0.86), (0.23, 0.77, -0.86)], 0.0065, TRIM, '#e2432f', 5, n=3)
    pegs(s, (0.15, 0.325, 0.08), 0.03)
    # front: thin fork, basket with a gourd, lamp, wide bars with ribbons
    top = (0.95, 0.43)
    tubes(f, r, zf, top, 0.07, 0.024, low=PAINT, lowc=W)
    f.join(arc(0.335, 0.065, 5, 175, zf, r, PAINT, W))
    f.join(blob([(0.43, 0.93, 0.07, 0.05, 0.9), (0.47, 0.94, 0.09, 0.075, 0.9), (0.54, 0.935, 0.09, 0.078, 0.95), (0.57, 0.93, 0.07, 0.06, 1)], seg=22))
    f.cyl(0.062, 0.014, (0, 0.93, 0.575), HEAD, '#fff2d0', (88, 0, 0), seg=22, bevel=0.005)
    f.ring(0.064, 0.008, (0, 0.93, 0.574), CHROME, S2, 'z', 24, 7)
    B = '#c9a24a'
    for y, w in ((0.62, 0.12), (0.7, 0.135), (0.78, 0.15)):
        f.tube([(-w, y, 0.58), (w, y, 0.58), (w, y, 0.8 + (y - 0.62) * 0.25), (-w, y, 0.8 + (y - 0.62) * 0.25), (-w, y, 0.58)], 0.0065, TRIM, B, 6, n=1)
    for i in range(7):
        x = -0.12 + i * 0.04
        f.tube([(x * 1.2, 0.78, 0.84), (x, 0.62, 0.8), (x, 0.62, 0.58), (x * 1.2, 0.78, 0.58)], 0.004, TRIM, B, 5, n=1)
    for i in range(4):
        z = 0.62 + i * 0.06
        for e in (-1, 1):
            f.tube([(e * 0.12, 0.62, z), (e * 0.15, 0.78, z + 0.01)], 0.004, TRIM, B, 5, n=1)
    f.join(blob([(0.6, 0.7, 0.03, 0.03, 1), (0.64, 0.7, 0.065, 0.065, 1), (0.72, 0.71, 0.05, 0.05, 1), (0.8, 0.73, 0.06, 0.055, 1), (0.84, 0.735, 0.02, 0.02, 1)], TRIM, '#7fb04a', seg=14))
    for i in range(3):
        f.ball(0.032, (-0.07 + i * 0.02, 0.665, 0.64 + i * 0.05), TRIM, ['#e2432f', '#e85a3a', '#d8322a'][i], seg=10)
    grip = (0.32, 1.03, 0.28)
    f.tube([(-0.39, 1.02, 0.25), (-0.26, 1.035, 0.32), (-0.13, 1.03, 0.4), (0, 0.985, 0.42), (0.13, 1.03, 0.4), (0.26, 1.035, 0.32), (0.39, 1.02, 0.25)], 0.0115, CHROME, S2, 9, n=5)
    levers(f, grip, 0.45, '#2f8f7a')
    for e, c in ((1, '#e8327e'), (1, '#ffd45e'), (1, '#2fb8c8')):
        i = ['#e8327e', '#ffd45e', '#2fb8c8'].index(c)
        f.both(Shape().tube([(0.395, 1.018, 0.25), (0.415 + i * 0.008, 0.96, 0.225 - i * 0.02), (0.41 + i * 0.012, 0.87, 0.2 - i * 0.012)], [0.004, 0.008, 0.005], TRIM, c, 5, n=3))
    dial(f, 0, 1.015, 0.47, 0.04)
    return s, f, dict(wheels=[(0, r, zf, r, 0.075, 10), (0, r, zb, r, 0.082, 10)], rig=rig([0.95, 0.43, 0.92, -0.39], grip, [0.14, 0.335, 0.05], [0.835, -0.36], lean=0.02, turn=0.45)), 13500, 5600


# ---------------------------------------------------------------- 3. Finge, a sharp street bike
def finge():
    s, f = Shape(), Shape()
    r, zf, zb = 0.31, 0.68, -0.66
    tank = blob([(-0.1, 0.82, 0.07, 0.045, 0.8), (-0.05, 0.845, 0.1, 0.085, 0.72), (0.08, 0.885, 0.15, 0.125, 0.66), (0.22, 0.9, 0.17, 0.13, 0.64), (0.34, 0.885, 0.14, 0.105, 0.7), (0.42, 0.865, 0.07, 0.05, 0.8)], n=4, seg=28)
    k = Skin(tank)
    s.join(tank)
    k.patch(s, [(-0.05, -0.04), (0.05, -0.04), (0.055, 0.4), (-0.055, 0.4)], 'y+', TRIM, '#14161c', 0.004, (6, 18), 0.1)
    s.cyl(0.036, 0.012, (0, 1.034, 0.2), CHROME, '#9aa2ac', (0, 0, 0), seg=20, bevel=0.003)
    # shrouds: blades that run from the tank to the front, with a second blade under them
    panel(s, [[(0.1, 0.93, 0.02), (0.165, 0.945, 0.2), (0.17, 0.925, 0.38), (0.155, 0.885, 0.56)], [(0.13, 0.86, -0.02), (0.195, 0.86, 0.2), (0.2, 0.845, 0.4), (0.165, 0.84, 0.6)], [(0.12, 0.8, 0.04), (0.18, 0.78, 0.22), (0.185, 0.76, 0.4), (0.155, 0.8, 0.58)]], n=5)
    panel(s, [[(0.15, 0.775, 0.16), (0.18, 0.755, 0.3), (0.165, 0.755, 0.46)], [(0.155, 0.7, 0.12), (0.185, 0.66, 0.28), (0.165, 0.68, 0.42)], [(0.13, 0.62, 0.14), (0.15, 0.58, 0.28), (0.135, 0.62, 0.38)]], TRIM, '#1b1d26', 5)
    s.both(Shape().box(0.006, 0.02, 0.17, (0.193, 0.865, 0.32), TRIM, '#ffe14a', (-4, 4, 0), 0.003).box(0.006, 0.02, 0.1, (0.187, 0.868, 0.17), TRIM, IVORY, (-4, -6, 0), 0.003))
    # seat and the raised tail
    s.join(blob([(-0.46, 0.86, 0.09, 0.03, 0.6), (-0.42, 0.85, 0.12, 0.05, 0.55), (-0.25, 0.815, 0.135, 0.05, 0.55), (-0.1, 0.82, 0.1, 0.05, 0.6), (-0.05, 0.835, 0.065, 0.03, 0.7)], TRIM, '#1b1d23', n=4, seg=22))
    s.join(blob([(-0.76, 0.955, 0.05, 0.022, 0.6), (-0.72, 0.95, 0.09, 0.035, 0.55), (-0.55, 0.905, 0.11, 0.04, 0.55), (-0.44, 0.88, 0.09, 0.03, 0.6)], TRIM, '#23262e', n=4, seg=20))
    panel(s, [[(0.09, 0.93, -0.8), (0.12, 0.9, -0.6), (0.135, 0.85, -0.4), (0.14, 0.81, -0.2)], [(0.075, 0.9, -0.83), (0.135, 0.85, -0.62), (0.155, 0.78, -0.4), (0.15, 0.75, -0.18)], [(0.05, 0.885, -0.78), (0.1, 0.8, -0.58), (0.125, 0.7, -0.36), (0.12, 0.69, -0.2)]], n=5)
    s.box(0.15, 0.02, 0.022, (0, 0.922, -0.832), TAIL, '#ff2a20', (-20, 0, 0), 0.008)
    s.both(Shape().box(0.05, 0.016, 0.02, (0.075, 0.935, -0.82), TAIL, '#ff2a20', (-20, 24, 18), 0.006))
    s.tube([(0, 0.86, -0.76), (0, 0.72, -0.9), (0, 0.6, -0.93)], [0.022, 0.016, 0.012], TRIM, K, 7, n=3)
    number(s, 0.6, -0.945, -16, 0.18, 0.12)
    blinkers(s, 0.71, -0.9, 0.04, 0.08, True, True)
    # beam frame, engine, belly, short exhaust
    s.both(Shape().tube([(0.045, 0.88, 0.46), (0.13, 0.78, 0.24), (0.145, 0.62, -0.02), (0.12, 0.42, -0.2)], [0.028, 0.034, 0.034, 0.026], PAINT, '#ffffff', 8, n=5))
    s.box(0.25, 0.25, 0.36, (0, 0.42, 0.06), TRIM, '#3a3f49', bevel=0.07, seg=4)
    cover(s, 0.092, (0.132, 0.42, -0.02), '#5d646f')
    cover(s, 0.07, (0.13, 0.43, 0.14), '#6b727e')
    cover(s, 0.095, (0.132, 0.42, 0.03), '#5d646f', TRIM, -1)
    s.box(0.24, 0.16, 0.2, (0, 0.6, 0.16), TRIM, '#4a505b', (16, 0, 0), 0.03)
    s.box(0.22, 0.24, 0.05, (0, 0.6, 0.37), TRIM, '#0d0f13', (12, 0, 0), 0.012)
    for i in range(7):
        s.box(0.2, 0.006, 0.01, (0, 0.5 + i * 0.032, 0.376 + i * 0.007), TRIM, '#3a3f49', (12, 0, 0))
    for x in (-0.05, 0.05):
        s.tube([(x, 0.58, 0.29), (x * 1.3, 0.5, 0.4), (x * 1.4, 0.34, 0.36), (x, 0.24, 0.2), (0.08, 0.23, -0.02)], 0.019, CHROME, '#b08a70', 10, n=5)
    panel(s, [[(0.12, 0.34, 0.4), (0.15, 0.33, 0.2), (0.14, 0.31, -0.04)], [(0.11, 0.26, 0.42), (0.14, 0.24, 0.2), (0.13, 0.24, -0.08)], [(0.015, 0.2, 0.38), (0.02, 0.185, 0.18), (0.02, 0.2, -0.08)]], n=5)
    pipe(s, [(0.08, 0.23, -0.02), (0.13, 0.25, -0.16), (0.16, 0.32, -0.28)], 0.026, CHROME, '#8d949e')
    pipe(s, [(0.158, 0.31, -0.26), (0.175, 0.36, -0.36), (0.19, 0.44, -0.55)], [0.03, 0.05, 0.043], TRIM, '#23262e', 14)
    pipe(s, [(0.189, 0.435, -0.54), (0.193, 0.455, -0.585)], 0.044, CHROME, '#aeb6c0', 14)
    s.tube([(0.192, 0.452, -0.58), (0.194, 0.46, -0.592)], 0.03, TRIM, '#08090b', 12, n=1)
    # box swingarm, one shock, chain, hugger
    s.both(Shape().tube([(0.11, 0.42, -0.18), (0.12, 0.4, -0.4), (0.108, r, zb - 0.04)], [0.034, 0.032, 0.022], TRIM, '#5d646f', 6, n=4).cyl(0.02, 0.03, (0.13, r, zb), CHROME, S2, (0, 0, 90), seg=8))
    spring(s, (0.012, 0.42, -0.3), (0.012, 0.72, -0.2), 0.036, '#ffe14a', 6)
    chain(s, r, zb, -0.12, 0.42, -0.105)
    s.join(arc(0.355, 0.08, 70, 160, zb, r, TRIM, '#1b1d23'))
    disc(s, 0.1, 0.075, zb, r, '#c8372f', True)
    pegs(s, (0.17, 0.4, -0.2))
    pedals(s, (0.17, 0.4, -0.2))
    s.both(Shape().tube([(0.13, 0.42, -0.16), (0.15, 0.4, -0.2)], 0.013, TRIM, STEEL, 6, n=1))
    # front: gold upside-down fork, twin discs, the mask with its two eyes
    top = (0.95, 0.47)
    tubes(f, r, zf, top, 0.098, 0.031, CHROME, '#aeb6c0', TRIM, '#c9a24a', True, 0.42)
    for e in (-1, 1):
        disc(f, 0.14, e * 0.066, zf, r, '#c8372f')
    f.join(arc(0.35, 0.066, 48, 158, zf, r, PAINT, W, drop=0.5))
    f.both(Shape().tube([(0.06, 0.56, zf - 0.17), (0.096, 0.45, zf - 0.05)], 0.014, TRIM, K, 7, n=1))
    mask = blob([(0.52, 0.89, 0.1, 0.07, 0.65), (0.58, 0.89, 0.135, 0.095, 0.62), (0.66, 0.875, 0.12, 0.085, 0.65), (0.74, 0.85, 0.07, 0.05, 0.7), (0.775, 0.84, 0.02, 0.018, 0.9)], n=4, seg=24)
    q = Skin(mask)
    f.join(mask)
    for e in (-1, 1):
        q.patch(f, [(e * 0.018, 0.835), (e * 0.095, 0.868), (e * 0.105, 0.895), (e * 0.02, 0.862)], 'z+', HEAD, '#eaf6ff', 0.005, (9, 4), 0.2)
        q.patch(f, [(e * 0.012, 0.8), (e * 0.07, 0.825), (e * 0.07, 0.838), (e * 0.012, 0.815)], 'z+', TRIM, '#0d0e12', 0.004, (7, 3), 0.1)
    f.join(blob([(0.5, 1.0, 0.075, 0.012, 0.8), (0.57, 0.99, 0.085, 0.022, 0.8), (0.66, 0.945, 0.07, 0.02, 0.8), (0.7, 0.92, 0.04, 0.012, 0.9)], GLASS, '#10161e'))
    f.box(0.12, 0.012, 0.065, (0, 1.012, 0.485), GLASS, '#0c1a22', (-38, 0, 0), 0.005)
    blinkers(f, 0.83, 0.56, 0.1, 0.07, True)
    grip = (0.335, 1.02, 0.36)
    f.tube([(-0.41, 1.012, 0.335), (-0.25, 1.028, 0.4), (-0.14, 1.01, 0.45), (-0.06, 0.985, 0.47), (0.06, 0.985, 0.47), (0.14, 1.01, 0.45), (0.25, 1.028, 0.4), (0.41, 1.012, 0.335)], [0.0115, 0.0115, 0.015, 0.0165, 0.0165, 0.015, 0.0115, 0.0115], TRIM, '#c9a24a', 9, n=4)
    levers(f, grip, 0.36, mirror='edge')
    return s, f, dict(wheels=[(0, r, zf, r, 0.115, 11), (0, r, zb, r, 0.16, 11)], rig=rig([0.95, 0.47, 0.91, -0.41], grip, [0.17, 0.415, -0.2], [0.87, -0.3], lean=0.3, turn=0.36)), 11500, 5200


# ---------------------------------------------------------------- 4. Mohish, the buffalo: long, low and loud
def mohish():
    s, f = Shape(), Shape()
    r, rb, zf, zb = 0.34, 0.325, 0.92, -0.72
    tank = blob([(-0.12, 0.745, 0.05, 0.03, 0.9), (-0.05, 0.77, 0.1, 0.07, 0.88), (0.1, 0.82, 0.165, 0.115, 0.86), (0.28, 0.855, 0.18, 0.13, 0.86), (0.42, 0.87, 0.14, 0.11, 0.88), (0.51, 0.875, 0.06, 0.05, 0.95)], n=5, seg=28)
    k = Skin(tank)
    s.join(tank)
    k.patch(s, [(-0.045, -0.02), (0.045, -0.02), (0.05, 0.42), (-0.05, 0.42)], 'y+', CHROME, '#c8ced5', 0.004, (5, 16), 0.2)
    dial(s, 0, 0.985, 0.24, 0.05, -10)
    s.cyl(0.03, 0.02, (0, 0.993, 0.36), CHROME, S2, (4, 0, 0), seg=18, bevel=0.005)
    for side, c in ((0.0, '#f0c23a'),):  # flames on the tank
        for a, b, h in ((0.44, 0.1, 0.87), (0.42, 0.02, 0.83), (0.4, 0.08, 0.79)):
            both_line(s, k, [(a, h), ((a + b) / 2 + 0.05, h + 0.018), ((a + b) / 2 - 0.05, h - 0.012), (b, h + 0.012)], 'x+', w=0.02, kind=TRIM, colour=c, lift=0.005)
            both_line(s, k, [(a, h), ((a + b) / 2 + 0.05, h + 0.012), ((a + b) / 2, h - 0.004)], 'x+', w=0.011, kind=TRIM, colour='#e2622f', lift=0.008)
    # low seat with buttons and a back rest
    s.join(blob([(-0.52, 0.73, 0.1, 0.03, 0.7), (-0.47, 0.72, 0.15, 0.06, 0.62), (-0.3, 0.68, 0.17, 0.062, 0.6), (-0.14, 0.69, 0.12, 0.055, 0.65), (-0.07, 0.71, 0.06, 0.03, 0.8)], TRIM, '#3a2219', n=4, seg=24))
    for i in range(3):
        for x in (-0.07, 0.07):
            s.ball(0.011, (x, 0.748 + (i == 2) * 0.02, -0.2 - i * 0.11), CHROME, S2, (1, 0.5, 1), 8)
    s.both(Shape().tube([(0.1, 0.62, -0.66), (0.115, 0.85, -0.72), (0.1, 1.08, -0.79), (0, 1.12, -0.8)], 0.011, CHROME, S2, 8, n=5))
    s.box(0.19, 0.2, 0.05, (0, 0.98, -0.755), TRIM, '#3a2219', (-14, 0, 0), 0.024, 4)
    s.join(blob([(-0.82, 0.735, 0.06, 0.02, 0.7), (-0.78, 0.735, 0.1, 0.035, 0.65), (-0.6, 0.73, 0.11, 0.035, 0.65), (-0.52, 0.725, 0.08, 0.02, 0.7)], TRIM, '#3a2219', n=3, seg=20))
    # frame
    F = '#1b1d23'
    s.both(Shape().tube([(0.02, 0.88, 0.55), (0.06, 0.72, 0.3), (0.09, 0.62, -0.1), (0.1, 0.58, -0.5), (0.1, 0.62, -0.78)], 0.019, TRIM, F, 9, n=4).tube([(0.03, 0.8, 0.56), (0.09, 0.42, 0.44), (0.1, 0.22, 0.3), (0.1, 0.22, -0.2), (0.1, 0.5, -0.36)], 0.02, TRIM, F, 9, n=5))
    # the V: two cylinders with chrome lids
    s.box(0.2, 0.24, 0.44, (0, 0.36, 0.04), TRIM, '#6b727e', bevel=0.09, seg=4)
    cover(s, 0.105, (0.105, 0.34, 0.07), '#c8ced5', CHROME, 1, 8)
    cover(s, 0.075, (0.105, 0.36, -0.12), '#b9c0c9', CHROME)
    cover(s, 0.115, (0.105, 0.35, 0.02), '#c8ced5', CHROME, -1, 8)
    for tilt, z in ((24, 0.12), (-24, -0.02)):
        t = fins(s, (0, 0.44, z), (0.19, 0.16), 6, 0.027, tilt, '#8d949e', '#4a505b', '#c8ced5')
    s.join(blob([(0.02, 0.6, 0.03, 0.05, 0.9), (0.06, 0.6, 0.045, 0.07, 0.9), (0.1, 0.6, 0.03, 0.05, 0.9)], CHROME, S2, seg=16), move=(0.11, 0, 0))
    # two long pipes on the right that end like trumpets
    pipe(s, [(0.06, 0.62, 0.3), (0.12, 0.56, 0.38), (0.16, 0.4, 0.34), (0.17, 0.27, 0.16), (0.175, 0.25, -0.2)], 0.025, CHROME, '#d0b8a4')
    pipe(s, [(0.06, 0.6, -0.14), (0.14, 0.56, -0.18), (0.18, 0.44, -0.22), (0.185, 0.36, -0.34)], 0.025, CHROME, '#d0b8a4')
    pipe(s, [(0.175, 0.25, -0.18), (0.18, 0.25, -0.5), (0.185, 0.27, -0.95), (0.19, 0.285, -1.06)], [0.03, 0.044, 0.044, 0.062], CHROME, S2, 16)
    pipe(s, [(0.185, 0.37, -0.32), (0.187, 0.36, -0.55), (0.19, 0.38, -0.92), (0.195, 0.395, -1.02)], [0.03, 0.042, 0.042, 0.06], CHROME, S2, 16)
    for y, z in ((0.286, -1.062), (0.396, -1.022)):
        s.cyl(0.05, 0.01, (0.192, y, z), TRIM, '#08090b', (90, 0, 0), seg=16)
    # rear: fat guard, bags with buckles, lamp
    s.join(arc(0.395, 0.115, 8, 170, zb, rb, PAINT, W, drop=0.42, edge=(CHROME, S2)))
    s.both(Shape().tube([(0.1, 0.36, -0.22), (0.115, 0.33, -0.5), (0.115, rb, zb - 0.03)], 0.02, TRIM, F, 9, n=3).cyl(0.02, 0.04, (0.13, rb, zb), CHROME, S2, (0, 0, 90), seg=8))
    spring(s, (0.128, rb + 0.02, zb + 0.02), (0.125, 0.62, -0.5), 0.034, '#dfe4e8', 8)
    chain(s, rb, zb, -0.16, 0.36, -0.13, 0.05, 0.09)
    bag = Shape().box(0.11, 0.24, 0.32, (-0.235, 0.5, -0.82), TRIM, '#5a3524', (0, 0, 0), 0.035, 3)
    bag.box(0.125, 0.12, 0.335, (-0.238, 0.575, -0.82), TRIM, '#6a3f2a', (0, 0, 0), 0.03, 3)
    for z in (-0.91, -0.73):
        bag.box(0.012, 0.2, 0.026, (-0.302, 0.52, z), TRIM, '#3a2219', bevel=0.004)
        bag.box(0.012, 0.034, 0.04, (-0.308, 0.47, z), CHROME, S2, bevel=0.004)
    for i in range(6):
        bag.ball(0.008, (-0.302, 0.625, -0.945 + i * 0.05), CHROME, S2, (0.6, 1, 1), 7)
    s.join(bag)
    s.cyl(0.04, 0.05, (0, 0.63, -1.1), CHROME, S2, (78, 0, 0), seg=18, bevel=0.008)
    s.ball(0.035, (0, 0.625, -1.12), TAIL, '#ff2a20', (1, 1, 0.6), 14)
    number(s, 0.5, -1.13, -14)
    blinkers(s, 0.58, -1.06, 0.1, 0.07, back=True)
    # feet far forward
    pegs(s, (0.2, 0.32, 0.32), 0.12)
    pedals(s, (0.2, 0.32, 0.32))
    s.both(Shape().tube([(0.05, 0.62, 0.52), (0.22, 0.58, 0.48), (0.27, 0.42, 0.42), (0.2, 0.26, 0.36), (0.06, 0.24, 0.34)], 0.013, CHROME, S2, 9, n=5))
    # front: a long fork, a big lamp between two brass horns, high bars with fringes
    top = (1.0, 0.56)
    tubes(f, r, zf, top, 0.1, 0.034)
    f.join(arc(0.395, 0.07, 30, 165, zf, r, PAINT, W, drop=0.42, edge=(CHROME, S2)))
    disc(f, 0.13, -0.07, zf, r, '#aeb6c0')
    f.join(blob([(0.6, 0.86, 0.04, 0.04, 1), (0.64, 0.86, 0.09, 0.09, 1), (0.73, 0.855, 0.115, 0.115, 1), (0.775, 0.85, 0.118, 0.118, 1)], CHROME, S2, seg=26))
    f.ring(0.115, 0.013, (0, 0.85, 0.778), CHROME, S2, 'z', 32, 8)
    f.cyl(0.11, 0.014, (0, 0.85, 0.777), HEAD, '#fff2d0', (90, 0, 0), seg=28, bevel=0.005)
    f.both(Shape().tube([(0.06, 0.96, 0.7), (0.17, 0.99, 0.69), (0.27, 1.05, 0.7), (0.3, 1.16, 0.75), (0.27, 1.24, 0.8)], [0.032, 0.03, 0.024, 0.014, 0.003], TRIM, '#d8b45a', 10, n=5).tube([(0.045, 0.955, 0.7), (0.075, 0.965, 0.7)], 0.038, TRIM, '#5a3524', 10, n=1))
    blinkers(f, 0.76, 0.7, 0.11, 0.07)
    grip = (0.37, 1.2, 0.3)
    f.tube([(-0.44, 1.19, 0.24), (-0.33, 1.205, 0.33), (-0.26, 1.2, 0.42), (-0.2, 1.1, 0.5), (-0.1, 1.02, 0.55), (0.1, 1.02, 0.55), (0.2, 1.1, 0.5), (0.26, 1.2, 0.42), (0.33, 1.205, 0.33), (0.44, 1.19, 0.24)], 0.0135, CHROME, S2, 10, n=4)
    levers(f, grip, 0.6)
    for i in range(7):
        f.both(Shape().tube([(0.425 + i * 0.003, 1.185, 0.255), (0.44 + i * 0.006, 1.1, 0.24 - i * 0.006), (0.445 + i * 0.006, 0.99 + (i % 3) * 0.015, 0.22 - i * 0.004)], 0.0032, TRIM, '#5a3524', 4, n=2))
    return s, f, dict(wheels=[(0, r, zf, r, 0.12, 13), (0, rb, zb, rb, 0.2, 13)], rig=rig([1.0, 0.56, 0.88, -0.48], grip, [0.21, 0.34, 0.32], [0.745, -0.3], lean=-0.12, turn=0.6)), 12500, 5600


# ---------------------------------------------------------------- 5. Shunno, black and quiet, with a line of light
def shunno():
    s, f = Shape(), Shape()
    r, zf, zb = 0.31, 0.7, -0.67
    C, D = '#5fffe0', '#14151c'
    tank = blob([(-0.1, 0.84, 0.07, 0.04, 0.75), (-0.05, 0.865, 0.11, 0.08, 0.66), (0.08, 0.905, 0.155, 0.12, 0.62), (0.22, 0.915, 0.165, 0.12, 0.62), (0.34, 0.895, 0.13, 0.095, 0.66), (0.42, 0.875, 0.07, 0.05, 0.8)], n=4, seg=28)
    k = Skin(tank)
    s.join(tank)
    both_line(s, k, [(-0.02, 0.93), (0.12, 0.965), (0.28, 0.96), (0.38, 0.92)], 'x+', w=0.01, kind=HEAD, colour=C, lift=0.004)
    k.patch(s, [(-0.05, 0.0), (0.05, 0.0), (0.045, 0.3), (-0.045, 0.3)], 'y+', TRIM, D, 0.004, (6, 12), 0.2)
    # the full fairing: three nets that flow into each other
    panel(s, [[(0.12, 0.93, 0.3), (0.165, 0.95, 0.5), (0.13, 0.965, 0.72), (0.07, 0.93, 0.88)], [(0.18, 0.84, 0.18), (0.225, 0.85, 0.42), (0.19, 0.85, 0.7), (0.1, 0.84, 0.94)], [(0.185, 0.72, 0.14), (0.235, 0.7, 0.36), (0.2, 0.71, 0.62), (0.115, 0.765, 0.9)]], n=6)
    panel(s, [[(0.185, 0.715, 0.12), (0.235, 0.695, 0.34), (0.2, 0.7, 0.6)], [(0.19, 0.58, 0.04), (0.225, 0.55, 0.3), (0.185, 0.54, 0.54)], [(0.175, 0.42, -0.04), (0.2, 0.38, 0.24), (0.16, 0.37, 0.48)], [(0.1, 0.24, -0.1), (0.11, 0.21, 0.16), (0.08, 0.23, 0.42)]], n=6, pick=lambda i, j: (TRIM, '#0a0b0f') if 5 < i < 9 and 3 < j < 9 else (PAINT, W))
    panel(s, [[(0.0, 0.2, -0.12), (0.0, 0.185, 0.16), (0.0, 0.2, 0.44)], [(0.06, 0.205, -0.12), (0.066, 0.19, 0.16), (0.05, 0.21, 0.44)], [(0.1, 0.245, -0.1), (0.11, 0.215, 0.16), (0.08, 0.235, 0.42)]], TRIM, D, 4)
    s.both(Shape().tube([(0.19, 0.86, 0.2), (0.236, 0.85, 0.44), (0.2, 0.83, 0.7), (0.118, 0.81, 0.92)], 0.0055, HEAD, C, 6, n=6).tube([(0.194, 0.58, 0.03), (0.229, 0.545, 0.28), (0.189, 0.535, 0.54)], 0.0045, HEAD, C, 6, n=6))
    for i in range(3):
        s.both(Shape().box(0.02, 0.012, 0.11, (0.226 - i * 0.004, 0.655 - i * 0.03, 0.3 + i * 0.01), TRIM, '#3a3f49', (18, 10, 0), 0.005))
    nose = blob([(0.62, 0.91, 0.12, 0.07, 0.75), (0.72, 0.895, 0.125, 0.085, 0.75), (0.84, 0.86, 0.1, 0.07, 0.78), (0.93, 0.825, 0.055, 0.042, 0.85), (0.96, 0.815, 0.015, 0.014, 1)], n=4, seg=26)
    q = Skin(nose)
    s.join(nose)
    for e in (-1, 1):
        q.patch(s, [(e * 0.014, 0.8), (e * 0.1, 0.862), (e * 0.108, 0.88), (e * 0.014, 0.822)], 'z+', HEAD, C, 0.005, (12, 3), 0.1)
    s.join(blob([(0.5, 1.05, 0.06, 0.008, 0.85), (0.56, 1.045, 0.095, 0.03, 0.85), (0.68, 1.0, 0.105, 0.05, 0.85), (0.8, 0.94, 0.075, 0.03, 0.85), (0.86, 0.9, 0.03, 0.01, 1)], GLASS, '#0a141a', n=4, seg=22))
    # seat, hump and the knife of a tail
    s.join(blob([(-0.4, 0.86, 0.09, 0.025, 0.6), (-0.35, 0.845, 0.125, 0.035, 0.55), (-0.2, 0.83, 0.13, 0.035, 0.55), (-0.08, 0.845, 0.08, 0.03, 0.65)], TRIM, '#101116', n=4, seg=20))
    s.join(blob([(-0.88, 0.985, 0.02, 0.012, 0.8), (-0.8, 0.98, 0.06, 0.035, 0.7), (-0.6, 0.945, 0.115, 0.065, 0.62), (-0.44, 0.905, 0.125, 0.07, 0.6), (-0.38, 0.88, 0.1, 0.04, 0.65)], n=4, seg=24))
    panel(s, [[(0.04, 0.97, -0.88), (0.115, 0.93, -0.62), (0.13, 0.86, -0.36), (0.14, 0.8, -0.16)], [(0.03, 0.945, -0.9), (0.12, 0.86, -0.62), (0.145, 0.78, -0.36), (0.145, 0.72, -0.14)], [(0.015, 0.93, -0.86), (0.08, 0.82, -0.58), (0.115, 0.7, -0.32), (0.12, 0.67, -0.16)]], n=5)
    s.box(0.14, 0.014, 0.016, (0, 0.955, -0.892), TAIL, '#ff2a20', (-18, 0, 0), 0.006)
    s.tube([(0, 0.88, -0.8), (0, 0.72, -0.93), (0, 0.62, -0.95)], [0.02, 0.014, 0.012], TRIM, K, 7, n=3)
    number(s, 0.62, -0.962, -14, 0.17, 0.11, '#14151c')
    # hidden engine, beam, swingarm, under-seat pipes
    s.box(0.27, 0.36, 0.42, (0, 0.45, 0.1), TRIM, '#23262e', bevel=0.08, seg=3)
    cover(s, 0.095, (0.138, 0.4, 0.0), '#3a3f49')
    cover(s, 0.095, (0.138, 0.4, 0.02), '#3a3f49', TRIM, -1)
    s.both(Shape().tube([(0.05, 0.9, 0.46), (0.15, 0.8, 0.2), (0.155, 0.62, -0.06), (0.125, 0.42, -0.2)], [0.03, 0.036, 0.036, 0.028], TRIM, '#3a3f49', 6, n=5))
    s.both(Shape().tube([(0.11, 0.42, -0.18), (0.13, 0.42, -0.42), (0.11, r, zb - 0.04)], [0.036, 0.036, 0.024], TRIM, '#3a3f49', 6, n=4).cyl(0.02, 0.03, (0.135, r, zb), TRIM, C, (0, 0, 90), seg=8))
    spring(s, (0.012, 0.42, -0.3), (0.012, 0.74, -0.2), 0.036, C, 6)
    chain(s, r, zb, -0.12, 0.42, -0.105)
    disc(s, 0.105, 0.08, zb, r, C, True)
    s.join(arc(0.355, 0.085, 75, 165, zb, r, TRIM, '#101116'))
    pipe(s, [(0.09, 0.26, 0.1), (0.14, 0.25, -0.12), (0.17, 0.31, -0.28)], 0.027, CHROME, '#6b727e')
    pipe(s, [(0.168, 0.3, -0.26), (0.185, 0.35, -0.36), (0.2, 0.46, -0.6)], [0.03, 0.052, 0.042], TRIM, '#101116', 14)
    pipe(s, [(0.199, 0.455, -0.59), (0.203, 0.475, -0.635)], [0.044, 0.04], TRIM, C, 14)
    s.tube([(0.202, 0.47, -0.63), (0.204, 0.48, -0.642)], 0.03, TRIM, '#08090b', 12, n=1)
    pegs(s, (0.175, 0.45, -0.24))
    pedals(s, (0.175, 0.45, -0.24))
    # front end
    top = (0.94, 0.48)
    tubes(f, r, zf, top, 0.1, 0.031, CHROME, '#aeb6c0', TRIM, '#23262e', True, 0.42)
    for e in (-1, 1):
        disc(f, 0.145, e * 0.068, zf, r, C)
    f.join(arc(0.35, 0.07, 40, 160, zf, r, PAINT, W, drop=0.55))
    f.both(Shape().tube([(0.06, 0.56, zf - 0.17), (0.098, 0.45, zf - 0.05)], 0.015, TRIM, K, 7, n=1))
    grip = (0.3, 0.925, 0.4)
    f.both(Shape().tube([(0.1, 0.93, 0.47), (0.17, 0.932, 0.45), (0.37, 0.918, 0.37)], 0.013, TRIM, '#3a3f49', 9, n=1).ring(0.034, 0.012, (0.1, 0.93, 0.47), TRIM, '#3a3f49', 'y', 14, 6))
    levers(f, grip, 0.38, mirror=None)
    f.box(0.13, 0.012, 0.07, (0, 0.985, 0.505), GLASS, '#0c1a22', (-36, 0, 0), 0.005)
    f.box(0.1, 0.003, 0.03, (0, 0.996, 0.498), HEAD, C, (-36, 0, 0))
    s.both(Shape().tube([(0.16, 0.93, 0.62), (0.22, 0.99, 0.6), (0.26, 1.02, 0.57)], 0.008, TRIM, K, 6, n=3).box(0.115, 0.055, 0.035, (0.31, 1.035, 0.55), PAINT, W, (0, -14, 8), 0.016, 3).box(0.1, 0.04, 0.004, (0.308, 1.035, 0.53), GLASS, '#8fb0c8', (0, -14, 8), 0.002, 1))
    return s, f, dict(wheels=[(0, r, zf, r, 0.12, 12), (0, r, zb, r, 0.18, 12)], rig=rig([0.94, 0.48, 0.91, -0.41], grip, [0.175, 0.465, -0.24], [0.885, -0.26], lean=0.52, turn=0.38)), 12500, 4200


# ---------------------------------------------------------------- 6. The sergeant's bike
def sarge():
    s, f = Shape(), Shape()
    r, zf, zb = 0.325, 0.74, -0.7
    B, Y = '#1f3f7a', '#f4c21e'
    tank = blob([(-0.12, 0.8, 0.07, 0.045, 0.85), (-0.05, 0.83, 0.12, 0.09, 0.8), (0.1, 0.87, 0.17, 0.125, 0.76), (0.27, 0.88, 0.18, 0.13, 0.76), (0.4, 0.865, 0.14, 0.1, 0.8), (0.47, 0.85, 0.07, 0.05, 0.9)], TRIM, '#eef1f4', n=4, seg=28)
    k = Skin(tank)
    s.join(tank)
    both_patch(s, k, [(-0.02, 0.82), (0.38, 0.83), (0.38, 0.885), (-0.02, 0.87)], 'x+', kind=TRIM, colour=B, lift=0.004, n=(16, 4), round=0.1)
    both_line(s, k, [(-0.02, 0.895), (0.18, 0.905), (0.38, 0.9)], 'x+', w=0.012, kind=TRIM, colour=Y, lift=0.005)
    s.cyl(0.036, 0.016, (0, 1.006, 0.24), CHROME, S2, (0, 0, 0), seg=18, bevel=0.004)
    s.join(blob([(-0.62, 0.83, 0.1, 0.03, 0.6), (-0.57, 0.83, 0.14, 0.055, 0.55), (-0.3, 0.79, 0.15, 0.058, 0.55), (-0.12, 0.8, 0.11, 0.05, 0.6), (-0.07, 0.81, 0.07, 0.03, 0.7)], TRIM, '#1b1d23', n=4, seg=22))
    # leg fairing and engine
    F = '#1b1d23'
    s.both(Shape().tube([(0.02, 0.9, 0.5), (0.07, 0.76, 0.24), (0.1, 0.72, -0.12), (0.11, 0.72, -0.5), (0.1, 0.75, -0.82)], 0.018, TRIM, F, 9, n=4).tube([(0.09, 0.72, -0.14), (0.11, 0.5, -0.28), (0.1, 0.34, -0.22)], 0.018, TRIM, F, 8, n=4))
    s.tube([(0, 0.86, 0.5), (0, 0.6, 0.42), (0, 0.33, 0.32)], 0.024, TRIM, F, 10, n=4)
    s.box(0.24, 0.24, 0.4, (0, 0.39, 0.04), TRIM, '#6b727e', bevel=0.08, seg=4)
    cover(s, 0.095, (0.125, 0.38, -0.03), '#b9c0c9', CHROME)
    cover(s, 0.1, (0.125, 0.38, 0.0), '#b9c0c9', CHROME, -1)
    for e in (-1, 1):  # two cylinders that look out on both sides
        for i in range(6):
            s.cyl(0.078 - abs(i - 2) * 0.003, 0.012, (e * (0.15 + i * 0.024), 0.43, 0.16), TRIM, '#8d949e', (0, 0, 90), seg=18, bevel=0.003)
        s.box(0.05, 0.12, 0.14, (e * 0.31, 0.43, 0.16), CHROME, '#c8ced5', bevel=0.03, seg=3)
        pipe(s, [(0.28, 0.38, 0.23), (0.26, 0.27, 0.24), (0.2, 0.23, 0.08), (0.18, 0.25, -0.3)], 0.02, CHROME, '#c4b4a4', 10, e)
        pipe(s, [(0.18, 0.25, -0.28), (0.185, 0.27, -0.45), (0.19, 0.3, -0.98)], [0.022, 0.044, 0.038], CHROME, S2, 14, e)
    panel(s, [[(0.12, 0.72, -0.12), (0.125, 0.725, -0.28), (0.115, 0.735, -0.44)], [(0.14, 0.62, -0.14), (0.145, 0.62, -0.3), (0.13, 0.63, -0.46)], [(0.125, 0.53, -0.18), (0.13, 0.53, -0.3), (0.118, 0.55, -0.42)]], TRIM, B)
    # rear: guard, panniers, top box with lamps, a little flag
    s.both(Shape().tube([(0.1, 0.38, -0.2), (0.108, 0.35, -0.45), (0.108, r, zb - 0.03)], 0.02, TRIM, F, 9, n=3))
    spring(s, (0.13, r + 0.02, zb + 0.02), (0.12, 0.71, -0.52), 0.034, '#23262e', 7)
    chain(s, r, zb, -0.14, 0.38, -0.105)
    s.join(arc(0.385, 0.09, 15, 170, zb, r, TRIM, '#eef1f4'))
    pan = blob([(-1.02, 0.52, 0.05, 0.1, 0.5), (-0.99, 0.52, 0.075, 0.15, 0.42), (-0.75, 0.53, 0.085, 0.17, 0.4), (-0.55, 0.54, 0.075, 0.15, 0.42), (-0.52, 0.54, 0.05, 0.1, 0.5)], TRIM, '#eef1f4', n=3, seg=24)
    for e in (-1, 1):
        s.join(pan, move=(e * 0.25, 0, 0))
        s.box(0.012, 0.05, 0.42, (e * 0.334, 0.52, -0.77), TRIM, B, bevel=0.005)
        s.box(0.012, 0.012, 0.42, (e * 0.334, 0.558, -0.77), TRIM, Y, bevel=0.004)
        s.box(0.02, 0.03, 0.06, (e * 0.335, 0.63, -0.77), TRIM, K, bevel=0.008)
    s.box(0.3, 0.17, 0.26, (0, 0.95, -0.84), TRIM, '#eef1f4', bevel=0.05, seg=4)
    s.box(0.306, 0.035, 0.266, (0, 0.93, -0.84), TRIM, B, bevel=0.012)
    for x, c in ((-0.075, '#ff2a20'), (0.075, '#3a80ff')):
        s.box(0.12, 0.05, 0.08, (x, 1.06, -0.86), SIREN, c, bevel=0.018, seg=3)
    s.box(0.28, 0.02, 0.1, (0, 1.034, -0.86), TRIM, K, bevel=0.006)
    s.box(0.2, 0.034, 0.02, (0, 0.9, -0.975), TAIL, '#ff2a20', bevel=0.01)
    number(s, 0.52, -1.1, -12)
    s.box(0.03, 0.22, 0.03, (0, 0.62, -1.06), TRIM, K, (-10, 0, 0))
    s.both(Shape().tube([(0.1, 0.75, -0.8), (0.12, 0.86, -0.98), (0.1, 0.862, -0.7), (0.1, 0.74, -0.6)], 0.012, CHROME, S2, 8, n=4).tube([(0.12, 0.86, -0.98), (0.0, 0.7, -1.04)], 0.01, TRIM, F, 6, n=2).tube([(0.1, 0.7, -0.74), (0.24, 0.62, -0.74)], 0.012, TRIM, F, 7, n=1))
    s.tube([(-0.17, 0.95, -0.95), (-0.17, 1.55, -1.02)], 0.005, TRIM, K, 5, n=1)
    s.box(0.004, 0.11, 0.17, (-0.17, 1.47, -1.1), TRIM, '#1f7a3c', (-6, 0, 0))
    s.cyl(0.035, 0.007, (-0.17, 1.47, -1.09), TRIM, '#d8322a', (0, 0, 90), seg=16)
    s.both(Shape().tube([(0.04, 0.62, 0.44), (0.26, 0.6, 0.38), (0.36, 0.44, 0.3), (0.28, 0.27, 0.26), (0.06, 0.26, 0.28)], 0.013, CHROME, S2, 9, n=5))
    pegs(s, (0.19, 0.32, -0.08), 0.1)
    pedals(s, (0.19, 0.32, -0.08))
    # front: fork, lamp with two blue lamps, tall windshield, bars
    top = (0.97, 0.52)
    tubes(f, r, zf, top, 0.095, 0.032)
    f.join(arc(0.385, 0.066, 25, 170, zf, r, TRIM, '#eef1f4'))
    disc(f, 0.13, -0.065, zf, r, '#aeb6c0')
    cowl = blob([(0.52, 0.9, 0.14, 0.09, 0.7), (0.6, 0.9, 0.17, 0.11, 0.7), (0.7, 0.885, 0.15, 0.1, 0.72), (0.76, 0.875, 0.1, 0.075, 0.8)], TRIM, '#eef1f4', n=4, seg=26)
    f.join(cowl)
    f.ring(0.082, 0.01, (0, 0.875, 0.766), CHROME, S2, 'z', 28, 7)
    f.cyl(0.078, 0.014, (0, 0.875, 0.766), HEAD, '#fff2d0', (90, 0, 0), seg=24, bevel=0.005)
    for x, c in ((-0.15, '#ff2a20'), (0.15, '#3a80ff')):
        f.cyl(0.036, 0.05, (x, 0.82, 0.71), TRIM, K, (90, 0, 0), seg=16, bevel=0.008)
        f.ball(0.032, (x, 0.82, 0.735), SIREN, c, (1, 1, 0.6), 12)
    panel(f, [[(0.0, 1.38, 0.5), (0.1, 1.365, 0.485), (0.17, 1.31, 0.44)], [(0.0, 1.2, 0.585), (0.13, 1.19, 0.56), (0.215, 1.16, 0.49)], [(0.0, 1.0, 0.655), (0.13, 1.0, 0.625), (0.19, 0.99, 0.55)]], GLASS, '#9ab4c8', 5, '#8aa4b8', 0.006)
    f.tube([(-0.19, 0.99, 0.552), (-0.13, 1.0, 0.628), (0, 1.0, 0.66), (0.13, 1.0, 0.628), (0.19, 0.99, 0.552)], 0.01, TRIM, B, 7, n=4)
    dial(f, -0.05, 1.03, 0.54)
    dial(f, 0.05, 1.03, 0.54)
    grip = (0.36, 1.09, 0.34)
    f.tube([(-0.43, 1.08, 0.3), (-0.28, 1.095, 0.385), (-0.18, 1.08, 0.46), (-0.09, 1.01, 0.52), (0.09, 1.01, 0.52), (0.18, 1.08, 0.46), (0.28, 1.095, 0.385), (0.43, 1.08, 0.3)], 0.0125, CHROME, S2, 9, n=5)
    levers(f, grip, 0.45)
    return s, f, dict(wheels=[(0, r, zf, r, 0.11, 13), (0, r, zb, r, 0.13, 13)], rig=rig([0.97, 0.52, 0.91, -0.41], grip, [0.19, 0.335, -0.08], [0.85, -0.34], lean=0.05, turn=0.45)), 13500, 6000


# ---------------------------------------------------------------- wheels
def spoked(style):
    """10: thin with wires and a drum. 11: five blades. 12: three double blades with a line of light. 13: fat tyre, many wires, white wall."""
    s = Shape()
    lip = {10: 0.83, 11: 0.77, 12: 0.77, 13: 0.72}[style]
    n = 40
    prof = [(-0.55, lip), (-0.8, lip + 0.02), (-0.97, lip + (1 - lip) * 0.45), (-0.9, 0.95), (-0.62, 0.985), (-0.3, 1.0), (0, 1.0), (0.3, 1.0), (0.62, 0.985), (0.9, 0.95), (0.97, lip + (1 - lip) * 0.45), (0.8, lip + 0.02), (0.55, lip)]
    white = style == 13
    s.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in prof] for a in np.linspace(0, 2 * math.pi, n + 1)], flip=True, pick=lambda i, j: (TRIM, '#e8e2d4') if white and j in (1, 10) else (RUBBER, '#1d1f25' if j in (4, 5, 6, 7) and (i + j) % 2 else '#121318'))
    alloy = {10: '#c4cad2', 11: '#23262e', 12: '#14151c', 13: '#c4cad2'}[style]
    k = CHROME if style in (10, 13) else TRIM
    rim = [(-0.55, lip + 0.005), (-0.62, lip - 0.02), (-0.3, lip - 0.05), (0.3, lip - 0.05), (0.62, lip - 0.02), (0.55, lip + 0.005)]
    s.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in rim] for a in np.linspace(0, 2 * math.pi, n + 1)], k, alloy, flip=True, pick=(lambda i, j: (HEAD, '#5fffe0') if j in (0, 4) else (TRIM, alloy)) if style == 12 else None)
    if style in (10, 13):
        m = 18 if style == 10 else 24
        s.cyl(0.2 if style == 10 else 0.15, 1.05, (0, 0, 0), TRIM, '#aeb6c0', (0, 0, 90), seg=20, bevel=0.03)
        s.cyl(0.07, 2.0, (0, 0, 0), CHROME, S2, (0, 0, 90), seg=8)
        for e in (-1, 1):
            s.cyl(0.24 if style == 10 else 0.2, 0.08, (e * 0.5, 0, 0), CHROME, '#c4cad2', (0, 0, 90), seg=20)
            for i in range(m):
                a = (i + (e > 0) * 0.5) * 2 * math.pi / m
                b = a + (0.42 if i % 2 else -0.42)
                p, q = np.array([e * 0.5, math.sin(a) * 0.21, math.cos(a) * 0.21]), np.array([0, math.sin(b) * (lip - 0.04), math.cos(b) * (lip - 0.04)])
                s.tube([p, q], 0.0085, CHROME, '#dfe4e8', 3, n=1, close=False)
        return s, {}
    m = 5 if style == 11 else 3
    s.cyl(0.17, 1.1, (0, 0, 0), TRIM, alloy, (0, 0, 90), seg=20, bevel=0.03)
    s.cyl(0.07, 1.9, (0, 0, 0), CHROME, S2, (0, 0, 90), seg=8)
    for i in range(m):
        a = i * 2 * math.pi / m
        for d in ((-0.13, 0.13) if style == 11 else (-0.2, 0.2)):
            s.tube([(0, math.sin(a + d * 0.6) * 0.13, math.cos(a + d * 0.6) * 0.13), (0, math.sin(a + d) * 0.45, math.cos(a + d) * 0.45), (0, math.sin(a + d * 1.7) * (lip - 0.03), math.cos(a + d * 1.7) * (lip - 0.03))], [0.075, 0.05, 0.062], TRIM, alloy, 6, n=2)
    return s, {}


# ---------------------------------------------------------------- things to swing
def broom():
    s = Shape()
    s.tube([(0, 0, -0.12), (0, 0, 0.5)], [0.017, 0.015], TRIM, '#b98a4e', 9, n=1)
    s.tube([(0, 0, 0.46), (0, 0, 0.56)], [0.03, 0.036], TRIM, '#c8372f', 12, n=1)
    s.tube([(0, 0, 0.5), (0, 0, 0.52)], 0.037, TRIM, '#f0c23a', 12, n=1)
    R = np.random.default_rng(3)
    for i in range(60):
        a, q = R.random() * 6.28, math.sqrt(R.random())
        x, y = math.cos(a) * q, math.sin(a) * q
        s.tube([(x * 0.03, y * 0.024, 0.52), (x * 0.07, y * 0.045, 0.75), (x * 0.13, y * 0.06 - 0.01, 0.98 + R.random() * 0.1)], [0.006, 0.004, 0.0015], TRIM, ['#d8b45a', '#c9a24a', '#e2c274', '#b8903e'][i % 4], 3, n=1, close=False)
    return s, {}


def brolly():
    s = Shape()
    s.tube([(0, -0.055, -0.2), (0, -0.075, -0.16), (0, -0.04, -0.12), (0, 0, -0.1), (0, 0, 0.72)], [0.013, 0.014, 0.014, 0.012, 0.007], TRIM, '#6a3f26', 9, n=3)
    rows = []
    for z, r in ((0.08, 0.02), (0.1, 0.05), (0.3, 0.056), (0.5, 0.036), (0.64, 0.012)):
        rows.append([(math.cos(a) * r * (1 + 0.24 * math.cos(a * 8)), math.sin(a) * r * (1 + 0.24 * math.cos(a * 8)), z) for a in np.linspace(0, 2 * math.pi, 32, endpoint=False)])
    s.grid(rows, wrap=True, flip=True, pick=lambda i, j: (TRIM, ['#1d5fb0', '#1d5fb0', '#f4efe2', '#f4efe2'][(j // 2) % 4]))
    s.tube([(0, 0, 0.36), (0, 0, 0.375)], 0.055, TRIM, '#c8372f', 14, n=1)
    s.tube([(0, 0, 0.7), (0, 0, 0.78)], [0.006, 0.003], CHROME, S2, 7, n=1)
    return s, {}


def pan():
    s = Shape()
    s.tube([(0, 0, -0.12), (0, 0, 0.2), (0, -0.012, 0.28)], [0.017, 0.013, 0.011], TRIM, '#6a4226', 9, n=2)
    s.tube([(0, 0, 0.18), (0, -0.02, 0.36)], 0.009, TRIM, '#23262e', 7, n=1)
    P = [(0.0, -0.03), (0.1, -0.032), (0.135, -0.012), (0.152, 0.022), (0.158, 0.026), (0.156, 0.03), (0.146, 0.024), (0.128, -0.006), (0.098, -0.022), (0, -0.022)]
    s.grid([[(math.sin(a) * r, y, 0.48 + math.cos(a) * r) for r, y in P] for a in np.linspace(0, 2 * math.pi, 33)], TRIM, '#23262e', flip=True)
    s = fix(s.weld())
    return s, {}



# ---------------------------------------------------------------- the traffic of the highway
def flowers(s, x, y, z, k=1.0, c=('#e2432f', '#ffd45e'), axis='x'):
    """A painted flower, as on trucks and rickshaws. `x` is the side it lies on."""
    for i in range(7):
        a = i * 2 * math.pi / 7
        p = (x, y + math.sin(a) * 0.075 * k, z + math.cos(a) * 0.075 * k) if axis == 'x' else (z + math.cos(a) * 0.075 * k, y + math.sin(a) * 0.075 * k, x)
        s.ball(0.05 * k, p, TRIM, c[0], (0.18, 1, 1) if axis == 'x' else (1, 1, 0.18), 7)
    s.ball(0.045 * k, (x, y, z) if axis == 'x' else (z, y, x), TRIM, c[1], (0.35, 1, 1) if axis == 'x' else (1, 1, 0.35), 8)


def bus():
    """The night coach: long, tall and painted from nose to tail."""
    s = Shape()
    r, zf, zb, L, w = 0.5, 3.35, -3.0, 5.3, 1.24
    rows = []
    for z, k, lo, hi in ((-L, 0.95, 0.62, 3.12), (-L + 0.05, 0.985, 0.55, 3.2), (-L + 0.4, 1, 0.5, 3.26), (-2, 1, 0.5, 3.28), (2, 1, 0.5, 3.28), (L - 0.7, 1, 0.5, 3.26), (L - 0.25, 0.985, 0.5, 3.18), (L - 0.04, 0.95, 0.52, 3.05), (L, 0.9, 0.6, 2.9)):
        prof = [(0, lo), (0.8, lo), (0.95, lo + 0.03), (0.99, lo + 0.12), (1, 1.05), (1, 1.5), (0.995, 1.62), (0.975, 2.75), (0.955, 2.95), (0.86, hi - 0.06), (0.6, hi), (0, hi + 0.03)]
        half = [(x * w * k, y, z + (0.16 * (1 - abs(x) ** 2) if z > L - 0.3 else 0) - (0.1 * max(0, (y - 1.6) / 1.6) if z > L - 0.3 else 0)) for x, y in prof]
        rows.append(half + [(-x, y, zz) for x, y, zz in half[-2:0:-1]])
    n = len(rows[0])
    q = s.grid(rows, PAINT, W, wrap=True, pick=lambda i, j: (TRIM, '#f4efe2') if (j % n) in (9, 10, 11, 12) else (PAINT, W))
    s.face([q + j for j in range(n)][::-1], PAINT, W)
    nose = []
    for x, y, zz in rows[-1][:n // 2 + 1]:
        k = 0.16 * (1 - (x / (w * 0.9)) ** 2)
        nose.append([(x * u, y, zz - k + 0.16 * (1 - (x * u / (w * 0.9)) ** 2)) for u in np.linspace(-1, 1, 17)])
    s.grid(nose, PAINT, W)
    s = fix(s.weld(0.001))
    k = Skin(s)
    out = Shape()
    wh = [(w, r, zf, r), (w, r, zb, r)]
    out.join(wells(s, wh, gap=0.1, deep=0.5))
    lips(out, k, wh, gap=0.1, w=0.07, kind=TRIM, colour='#23272f', lift=0.02)
    for i in range(6):
        z = 2.35 - i * 1.22
        both_patch(out, k, [(z - 0.55, 1.72), (z + 0.55, 1.72), (z + 0.55, 2.66), (z - 0.55, 2.66)], 'x+', kind=TRIM, colour='#0d1016', lift=0.008, n=(5, 6), round=0.12)
        both_patch(out, k, [(z - 0.5, 1.76), (z + 0.5, 1.76), (z + 0.5, 2.62), (z - 0.5, 2.62)], 'x+', kind=GLASS, colour='#1a2430', lift=0.014, n=(5, 6), round=0.12)
        out.both(Shape().box(0.02, 0.3, 0.9, (w * 0.955, 2.44, z), TRIM, ['#e2432f', '#ffb52e'][i % 2], (0, 0, 2), 0.004, 1))
        both_line(out, k, [(z - 0.5, 2.18), (z + 0.5, 2.18)], 'x+', w=0.03, kind=TRIM, colour='#0d1016', lift=0.02)
    both_patch(out, k, [(3.55, 0.75), (4.35, 0.75), (4.35, 2.7), (3.55, 2.7)], 'x+', kind=TRIM, colour='#14161c', lift=0.012, n=(5, 12), round=0.06)
    both_patch(out, k, [(3.62, 1.6), (4.28, 1.6), (4.28, 2.62), (3.62, 2.62)], 'x+', kind=GLASS, colour='#1a2430', lift=0.02, n=(5, 7), round=0.1)
    for a, b, y0, y1, c in ((-5.1, 3.3, 1.42, 1.52, '#ffd45e'), (-5.1, 3.3, 1.3, 1.38, '#e2432f'), (-2.2, 2.5, 0.62, 0.7, '#ffd45e')):
        both_patch(out, k, [(a, y0), (b, y0), (b, y1), (a, y1)], 'x+', kind=TRIM, colour=c, lift=0.012, n=(26, 2), round=0)
    both_patch(out, k, [(-1.9, 0.78), (2.2, 0.78), (2.2, 1.24), (-1.9, 1.24)], 'x+', kind=TRIM, colour='#1f6f8a', lift=0.01, n=(18, 4), round=0.1)
    for e in (-1, 1):
        for i in range(7):
            flowers(out, e * (w + 0.018), 1.01, -1.55 + i * 0.58, 1.35 if i % 2 else 1.0, (['#ffd45e', '#f4efe2', '#ff8a5a'][i % 3], '#e2432f'))
    # the face: big glass, eyelash visor, lamps in rows, crash bars, a painted eye on each side
    k.patch(out, [(-1.06, 1.42), (1.06, 1.42), (0.98, 2.66), (-0.98, 2.66)], 'z+', GLASS, '#16202a', 0.012, (22, 12), 0.1)
    k.line(out, [(0, 1.44), (0, 2.66)], 'z+', 0.04, TRIM, '#14161c', 0.02)
    k.patch(out, [(-0.9, 2.74), (0.9, 2.74), (0.86, 2.96), (-0.86, 2.96)], 'z+', TRIM, '#1c2f6a', 0.012, (16, 3), 0.1)
    out.box(2.2, 0.04, 0.34, (0, 2.74, L + 0.2), TRIM, '#e2432f', (14, 0, 0), 0.01)
    for i in range(11):
        out.box(0.2, 0.12, 0.012, (-1.0 + i * 0.2, 2.66, L + 0.36), TRIM, ['#ffd45e', '#f4efe2', '#2f8f7a'][i % 3], (14, 0, 45), 0.004, 1)
    k.patch(out, [(-0.6, 0.86), (0.6, 0.86), (0.6, 1.2), (-0.6, 1.2)], 'z+', TRIM, '#0c0e12', 0.012, (12, 6), 0.1)
    for i in range(4):
        k.line(out, [(-0.56, 0.91 + i * 0.08), (0.56, 0.91 + i * 0.08)], 'z+', 0.025, CHROME, S2, 0.02)
    for e in (-1, 1):
        for x, a in ((0.72, 0.1), (0.97, 0.1)):
            zz = L + 0.16 * (1 - (x / w) ** 2) - 0.02
            out.cyl(a, 0.08, (e * x, 1.02, zz), CHROME, S2, (90, 0, 0), seg=22, bevel=0.015)
            out.cyl(a * 0.82, 0.02, (e * x, 1.02, zz + 0.045), HEAD, '#fff2d0', (90, 0, 0), seg=20)
        out.box(0.2, 0.06, 0.04, (e * 0.98, 0.8, L + 0.03), TRIM, AMBER, bevel=0.015)
    out.box(2.5, 0.22, 0.2, (0, 0.55, L + 0.12), CHROME, '#aeb6c0', bevel=0.06, seg=3)
    out.both(Shape().tube([(0.55, 0.5, L + 0.2), (0.55, 0.95, L + 0.34), (0.55, 1.3, L + 0.2)], 0.028, CHROME, S2, 9, n=3))
    out.tube([(-0.56, 0.82, L + 0.33), (0.56, 0.82, L + 0.33)], 0.022, CHROME, S2, 8, n=1)
    plate(out, 0.56, L + 0.23, w=0.5)
    out.both(Shape().tube([(1.12, 2.7, L - 0.2), (1.36, 2.62, L + 0.22), (1.38, 2.1, L + 0.26)], 0.018, TRIM, K, 7, n=3).box(0.17, 0.42, 0.07, (1.38, 2.0, L + 0.26), TRIM, K, (0, -6, 0), 0.03))
    # roof: rack with bags, jackfruit and a bicycle, ladder behind
    rk = Shape().tube([(1.02, 3.5, 2.4), (1.02, 3.52, -4.3)], 0.02, CHROME, S2, 7, n=1)
    for i in range(8):
        z = 2.4 - i * 0.957
        rk.tube([(0.92, 3.22, z), (1.02, 3.5, z)], 0.014, CHROME, S2, 6, n=1)
    out.both(rk)
    for z in (2.4, -4.3):
        out.tube([(-1.02, 3.51, z), (1.02, 3.51, z)], 0.02, CHROME, S2, 7, n=1)
    R = np.random.default_rng(7)
    for i in range(15):
        a, b, c = 0.5 + R.random() * 0.35, 0.28 + R.random() * 0.2, 0.6 + R.random() * 0.5
        out.box(a, b, c, (-0.6 + R.random() * 1.2, 3.3 + b / 2, 2.0 - i * 0.42), TRIM, ['#7a4a2a', '#2f5f8a', '#a8322a', '#5a6a3a', '#c98f3a', '#6a3f6a'][i % 6], (0, R.random() * 60 - 30, R.random() * 8 - 4), 0.08, 2)
    for i in range(5):
        out.ball(0.17, (-0.5 + (i % 3) * 0.42, 3.62 + (i > 2) * 0.1, -3.6 - (i % 2) * 0.3), TRIM, ['#8fae3a', '#a4b84a'][i % 2], (1, 0.9, 1.25), 12)
    for x in (-0.25, 0.25):
        out.tube([(x + 0.6, 0.9, -L - 0.08), (x + 0.6, 3.3, -L - 0.06), (x + 0.6, 3.5, -L + 0.2)], 0.018, CHROME, S2, 7, n=3)
    for i in range(8):
        out.tube([(0.35, 1.0 + i * 0.31, -L - 0.08), (0.85, 1.0 + i * 0.31, -L - 0.08)], 0.013, CHROME, S2, 6, n=1)
    # the back: glass, lamps and a painted picture of a boat at sunset
    k.patch(out, [(0.95, 2.05), (-0.95, 2.05), (-0.9, 2.75), (0.9, 2.75)], 'z-', GLASS, '#16202a', 0.012, (14, 6), 0.12)
    zz = -L - 0.012
    out.box(1.0, 0.72, 0.02, (-0.42, 1.52, zz), TRIM, '#ffb14a', bevel=0.01)
    out.box(1.0, 0.24, 0.024, (-0.42, 1.28, zz - 0.002), TRIM, '#1f7f9a')
    out.cyl(0.15, 0.03, (-0.62, 1.52, zz), TRIM, '#e2432f', (90, 0, 0), seg=22)
    out.box(0.5, 0.07, 0.03, (-0.3, 1.33, zz - 0.004), TRIM, '#3a2219', bevel=0.02)
    out.box(0.2, 0.32, 0.028, (-0.3, 1.52, zz - 0.004), TRIM, '#f4efe2', (0, 0, 6), 0.01)
    for e in (-1, 1):
        for i, c in enumerate(('#ff2a20', '#ff2a20', '#ff9a30')):
            out.box(0.14, 0.15, 0.03, (e * 1.07, 0.92 + i * 0.18, -L + 0.015), TAIL, c, bevel=0.03, seg=2)
    plate(out, 0.92, -L - 0.03, True, 0.5)
    out.box(2.44, 0.2, 0.14, (0, 0.62, -L - 0.02), TRIM, '#23272f', bevel=0.04)
    out.cyl(0.1, 2.1, (0, r, zb), TRIM, '#23272f', (0, 0, 90), seg=12)
    return out, dict(wheels=[(1.08, r, zf, r, 0.27, 4), (1.1, r, zb, r, 0.27, 4), (0.82, r, zb, r, 0.25, 4)], seat=(0.5, 1.1, 4.2))


def nosimon():
    """The farm three-wheeler: a water-pump engine, a long handle and a wooden bed full of cauliflowers."""
    s = Shape()
    r, zf, zb = 0.33, 1.35, -0.75
    F = '#2f6f5a'
    s.both(Shape().box(0.07, 0.09, 2.7, (0.34, 0.52, -0.1), TRIM, F, bevel=0.012).tube([(0.3, 0.55, 1.0), (0.1, 0.72, 1.25)], 0.03, TRIM, F, 8, n=1).tube([(0.075, r, zf), (0.075, 0.72, zf - 0.08), (0.03, 0.95, zf - 0.14)], 0.024, TRIM, F, 8, n=1))
    s.tube([(0, 0.7, zf - 0.08), (0, 1.12, zf - 0.2), (0, 1.16, zf - 0.6)], 0.026, TRIM, F, 9, n=3)
    s.tube([(-0.42, 1.15, zf - 0.95), (-0.2, 1.17, zf - 0.62), (0.2, 1.17, zf - 0.62), (0.42, 1.15, zf - 0.95)], 0.02, TRIM, F, 8, n=3)
    s.both(Shape().tube([(0.42, 1.15, zf - 0.95), (0.44, 1.145, zf - 1.08)], 0.026, TRIM, K, 9, n=1))
    # the engine with its flywheel, tank and a chimney
    s.box(0.36, 0.34, 0.46, (0, 0.74, 0.92), TRIM, '#c8372f', bevel=0.05, seg=3)
    s.box(0.32, 0.16, 0.3, (0, 0.98, 0.9), TRIM, '#8a1f1a', bevel=0.05, seg=3)
    s.cyl(0.22, 0.07, (0.24, 0.74, 0.92), TRIM, '#23272f', (0, 0, 90), seg=26, bevel=0.015)
    s.cyl(0.08, 0.09, (0.25, 0.74, 0.92), CHROME, S2, (0, 0, 90), seg=14)
    s.tube([(-0.2, 0.86, 0.98), (-0.3, 0.92, 1.0), (-0.32, 1.2, 0.98), (-0.32, 1.46, 0.94)], 0.028, TRIM, '#4a3a34', 9, n=4)
    s.cyl(0.05, 0.16, (-0.32, 1.22, 0.975), TRIM, '#5a4640', seg=12, bevel=0.01)
    s.cyl(0.075, 0.06, (0, 0.9, zf + 0.02), CHROME, S2, (90, 0, 0), seg=18, bevel=0.012)
    s.cyl(0.06, 0.02, (0, 0.9, zf + 0.055), HEAD, '#fff2d0', (90, 0, 0), seg=16)
    s.join(arc(0.38, 0.08, 20, 160, zf, r, TRIM, F))
    # the bench, the bed, painted boards
    s.box(0.95, 0.07, 0.34, (0, 0.78, 0.22), TRIM, '#8d6540', bevel=0.015)
    s.both(Shape().box(0.05, 0.24, 0.06, (0.38, 0.66, 0.22), TRIM, F))
    s.box(1.34, 0.06, 2.0, (0, 0.72, -0.95), TRIM, '#7d5836', bevel=0.01)
    for i in range(6):
        s.box(0.212, 0.025, 1.96, (-0.545 + i * 0.218, 0.76, -0.95), TRIM, ['#96704a', '#8d6540'][i % 2], bevel=0.006, seg=1)
    side = Shape()
    for y, c in ((0.86, '#f0c23a'), (1.0, '#c8372f')):
        side.box(0.035, 0.12, 2.0, (0.67, y, -0.95), TRIM, c, bevel=0.008, seg=1)
    for z in (-1.9, -1.27, -0.63, 0.0):
        side.box(0.05, 0.42, 0.05, (0.7, 0.9, z), TRIM, '#1f6f8a', bevel=0.008, seg=1)
    s.both(side)
    for e in (-1, 1):
        for i in range(3):
            flowers(s, e * 0.692, 0.93, -1.58 + i * 0.63, 1.1, (['#f4efe2', '#ffd45e', '#f4efe2'][i], '#e2432f'))
    for y, c in ((0.86, '#f0c23a'), (1.0, '#c8372f')):
        s.box(1.34, 0.12, 0.035, (0, y, -1.94), TRIM, c, bevel=0.008, seg=1)
        s.box(1.34, 0.12, 0.035, (0, y, 0.03), TRIM, c, bevel=0.008, seg=1)
    s.both(Shape().box(0.1, 0.07, 0.03, (0.5, 0.66, -1.98), TAIL, '#ff2a20', bevel=0.012))
    # cauliflowers and a basket of tomatoes
    R = np.random.default_rng(5)
    for i in range(5):
        for j in range(7):
            x, z = -0.5 + i * 0.25 + R.random() * 0.05, -1.75 + j * 0.26 + R.random() * 0.05
            y = 0.92 + 0.12 * math.cos(x * 2.2) + 0.1 * math.cos((z + 0.95) * 1.4)
            if j > 4 and i > 2:
                continue
            s.ball(0.125, (x, y - 0.02, z), TRIM, ['#5f9a45', '#4f8a3f'][(i + j) % 2], (1.1, 0.7, 1.1), 9)
            s.ball(0.105, (x, y + 0.055, z), TRIM, ['#f4efe2', '#ece4cc'][(i * j) % 2], (1, 0.7, 1), 10)
    s.cyl(0.24, 0.24, (0.36, 0.9, -0.3), TRIM, '#c9a24a', r2=0.28, seg=20, bevel=0.012)
    for i in range(16):
        a, q = i * 2.4, 0.055 * math.sqrt(i)
        s.ball(0.062, (0.36 + math.cos(a) * q, 1.05 - q * 0.12, -0.3 + math.sin(a) * q), TRIM, ['#e2432f', '#f05a3a'][i % 2], (1, 0.85, 1), 8)
    s.cyl(0.035, 1.3, (0, r, zb), TRIM, '#23272f', (0, 0, 90), seg=9)
    return s, dict(wheels=[(0, r, zf, r, 0.13, 13), (0.66, r, zb, r, 0.13, 4)], seat=(0, 0.42, 0.22))


def loco():
    """A diesel engine of the railway, green with a yellow nose and a red belt."""
    s = Shape()
    G, Y, R = '#1f6f4a', '#ffc531', '#e2432f'
    s.box(2.7, 0.34, 14.2, (0, 1.12, 0), TRIM, '#23272f', bevel=0.05)
    s.box(1.9, 1.75, 8.0, (0, 2.2, -2.3), TRIM, G, bevel=0.16, seg=3)
    s.box(1.94, 0.24, 8.0, (0, 1.72, -2.3), TRIM, Y, bevel=0.02)
    s.box(1.93, 0.07, 8.0, (0, 1.9, -2.3), TRIM, R, bevel=0.01)
    s.box(2.6, 2.35, 2.5, (0, 2.5, 3.1), TRIM, G, bevel=0.18, seg=3)
    s.box(2.64, 0.24, 2.5, (0, 1.72, 3.1), TRIM, Y, bevel=0.02)
    s.box(2.8, 0.14, 2.75, (0, 3.7, 3.1), TRIM, '#d9dee4', bevel=0.06, seg=2)
    s.box(2.0, 1.25, 2.2, (0, 1.95, 5.4), TRIM, G, bevel=0.2, seg=4)
    s.box(2.04, 0.75, 0.1, (0, 1.72, 6.5), TRIM, Y, bevel=0.05)
    for i in range(6):
        s.box(0.16, 0.8, 0.11, (-0.85 + i * 0.34, 1.72, 6.52), TRIM, '#1b1d23', (0, 0, 34), 0.005, 1)
    for x in (-0.62, 0.62):
        s.box(0.9, 0.75, 0.05, (x, 2.98, 4.37), GLASS, '#16202a', bevel=0.04)
        s.cyl(0.11, 0.1, (x * 0.5, 3.52, 4.42), CHROME, S2, (90, 0, 0), seg=18)
        s.cyl(0.09, 0.02, (x * 0.5, 3.52, 4.48), HEAD, '#fff2d0', (90, 0, 0), seg=16)
        s.box(0.16, 0.12, 0.05, (x * 1.2, 2.3, 6.5), HEAD, '#fff2d0', bevel=0.02)
    s.both(Shape().box(0.05, 0.75, 0.8, (1.31, 2.9, 3.4), GLASS, '#16202a', bevel=0.03).box(0.05, 0.75, 0.6, (1.31, 2.9, 2.5), GLASS, '#16202a', bevel=0.03))
    for i in range(9):
        s.both(Shape().box(0.03, 0.9, 0.6, (0.96, 2.45, 0.9 - i * 0.82), TRIM, '#185a3c', bevel=0.02).box(0.02, 0.03, 0.5, (0.98, 2.45, 0.9 - i * 0.82), CHROME, S2))
    for i in range(3):
        s.cyl(0.5, 0.12, (0, 3.12, -0.6 - i * 1.7), TRIM, '#3a3f49', seg=26, bevel=0.03)
    s.cyl(0.16, 0.4, (0, 3.2, 1.2), TRIM, '#23262e', seg=16, bevel=0.03)
    rail = Shape().tube([(1.28, 2.2, 6.6), (1.28, 2.2, 4.4)], 0.02, TRIM, Y, 6, n=1).tube([(1.28, 2.2, 1.8), (1.28, 2.2, -6.9)], 0.02, TRIM, Y, 6, n=1)
    for z in (6.6, 5.5, 4.5, 1.7, 0.2, -1.4, -3.0, -4.6, -6.2, -6.9):
        rail.tube([(1.28, 1.28, z), (1.28, 2.2, z)], 0.018, TRIM, Y, 6, n=1)
    s.both(rail)
    for zc in (4.3, -4.3):
        s.both(Shape().box(0.16, 0.5, 3.6, (0.98, 0.7, zc), TRIM, '#3a3f49', bevel=0.06))
        for k in (-1.25, 0, 1.25):
            s.both(Shape().cyl(0.46, 0.12, (0.78, 0.48, zc + k), TRIM, '#5d646f', (0, 0, 90), seg=26, bevel=0.02).cyl(0.2, 0.16, (1.02, 0.52, zc + k), TRIM, '#23272f', (0, 0, 90), seg=16, bevel=0.02))
    s.box(2.3, 0.7, 2.6, (0, 0.72, 0), TRIM, '#2f343e', bevel=0.12, seg=3)
    s.box(2.4, 0.5, 0.4, (0, 0.55, 7.15), TRIM, R, (24, 0, 0), 0.05)
    for z in (7.25, -7.2):
        s.cyl(0.09, 0.4, (0, 0.98, z), TRIM, '#23272f', (90, 0, 0), seg=10)
    return s, dict(wheels=[], seat=(0.6, 2.2, 3.4))


def coach():
    """A railway carriage with open windows, and people on the roof edge made by the game."""
    s = Shape()
    rows = []
    for z, k in ((-8.4, 0.985), (-8.3, 1), (8.3, 1), (8.4, 0.985)):
        half = [(x * 1.45 * k, y, z) for x, y in ((0, 0.98), (0.97, 0.98), (1, 1.05), (1, 1.75), (1, 1.95), (0.985, 3.0), (0.95, 3.2), (0.7, 3.5), (0.35, 3.62), (0, 3.66))]
        rows.append(half + [(-x, y, zz) for x, y, zz in half[-2:0:-1]])
    n = len(rows[0])
    q = s.grid(rows, PAINT, W, wrap=True, pick=lambda i, j: (TRIM, '#aeb6c0') if j in (6, 7, 8, 9, 10, 11) else (TRIM, '#f4efe2') if j in (4, 13) else (PAINT, W))
    s.face([q + j for j in range(n)][::-1], PAINT, W)
    s.face([q + (len(rows) - 1) * n + j for j in range(n)], PAINT, W)
    s = fix(s)
    side = Shape()
    for i in range(9):
        z = 5.6 - i * 1.4
        side.box(0.03, 0.78, 0.86, (1.445, 2.45, z), TRIM, '#12161e', bevel=0.02, seg=1)
        for b in range(4):
            side.box(0.03, 0.02, 0.84, (1.465, 2.16 + b * 0.19, z), CHROME, S2)
        side.box(0.05, 0.05, 0.98, (1.455, 2.04, z), TRIM, '#d8a024', bevel=0.01, seg=1)
    for z in (7.4, -7.4):
        side.box(0.03, 1.95, 0.82, (1.445, 2.05, z), TRIM, '#12161e', bevel=0.02, seg=1)
        side.both(Shape()) if False else None
        side.tube([(1.5, 1.3, z - 0.46), (1.5, 2.6, z - 0.46)], 0.016, CHROME, S2, 6, n=1)
        side.tube([(1.5, 1.3, z + 0.46), (1.5, 2.6, z + 0.46)], 0.016, CHROME, S2, 6, n=1)
        for k in range(3):
            side.box(0.3, 0.04, 0.8, (1.42, 0.86 - k * 0.2, z), TRIM, '#3a3f49', bevel=0.01, seg=1)
    side.box(0.03, 0.1, 16.5, (1.452, 1.86, 0), TRIM, '#ffc531')
    s.both(side)
    s.box(2.3, 0.2, 16.4, (0, 0.88, 0), TRIM, '#23272f', bevel=0.03)
    s.box(1.8, 0.4, 4.0, (0, 0.6, 0), TRIM, '#2f343e', bevel=0.08)
    for zc in (5.6, -5.6):
        s.both(Shape().box(0.14, 0.34, 2.8, (0.96, 0.6, zc), TRIM, '#3a3f49', bevel=0.05).cyl(0.44, 0.12, (0.78, 0.46, zc + 0.95), TRIM, '#5d646f', (0, 0, 90), seg=22, bevel=0.02).cyl(0.44, 0.12, (0.78, 0.46, zc - 0.95), TRIM, '#5d646f', (0, 0, 90), seg=22, bevel=0.02))
    for i in range(6):
        s.cyl(0.2, 0.14, (0, 3.7, 6.2 - i * 2.5), TRIM, '#8d949e', seg=16, bevel=0.03)
    return s, dict(wheels=[], seat=(0, 1, 0))


# ---------------------------------------------------------------- the tea stall at milestone 47
def stall():
    s = Shape()
    B, B2, WD = '#c9a24a', '#a8843a', '#8d6540'
    def bamboo(a, b, r=0.045):
        s.tube([a, b], r, TRIM, B, 9, n=1)
        a, b = np.array(a, float), np.array(b, float)
        l = np.linalg.norm(b - a)
        for i in range(1, int(l / 0.42) + 1):
            p = a + (b - a) * (i * 0.42 / l) if i * 0.42 < l else None
            if p is not None:
                d = (b - a) / l * 0.012
                s.tube([p - d, p + d], r * 1.16, TRIM, B2, 9, n=1)
    for x in (-1.7, 0, 1.7):
        bamboo((x, 0, 1.0), (x, 2.55, 1.0))
        bamboo((x, 0, -1.1), (x, 2.1, -1.1))
    for z, y in ((1.0, 2.5), (-1.1, 2.06)):
        bamboo((-2.0, y, z), (2.0, y, z), 0.04)
    for x in (-1.7, 0, 1.7):
        bamboo((x, 2.72, 1.75), (x, 2.02, -1.4), 0.035)
    # tin roof with rust, thatch strip on the ridge
    rows = []
    for v in np.linspace(0, 1, 9):
        rows.append([(-2.25 + 4.5 * u, 2.82 - 0.76 * v + 0.022 * math.sin(u * 34 * math.pi), 1.95 - 3.5 * v) for u in np.linspace(0, 1, 137)])
    R = np.random.default_rng(11)
    pick = lambda i, j: (TRIM, ['#aeb6c0', '#a4adb8', '#9aa3ae', '#b06a3a', '#c07a44'][min(4, int(abs(math.sin(j * 0.021 + i * 1.3) * 2.2 + math.sin(j * 0.09 + i * 2.1)) * 1.6))])
    s.grid(rows, pick=pick)
    s.grid([[(x, y - 0.012, z) for x, y, z in r] for r in rows][::-1], TRIM, '#6b727d')
    # woven walls
    for z0, w, x0 in ((-1.12, 3.4, -1.7),):
        for i in range(17):
            for j in range(9):
                s.box(0.2, 0.2, 0.018, (x0 + 0.1 + i * 0.2, 0.32 + j * 0.2, z0 + (0.008 if (i + j) % 2 else -0.008)), TRIM, ['#d8b468', '#c49c4c'][(i + j) % 2], bevel=0.004, seg=1)
    for i in range(10):
        for j in range(8):
            s.box(0.018, 0.2, 0.2, (1.72 + (0.008 if (i + j) % 2 else -0.008), 0.32 + j * 0.2, -1.0 + i * 0.2), TRIM, ['#d8b468', '#c49c4c'][(i + j) % 2], bevel=0.004, seg=1)
    # the counter: planks, painted front
    s.box(3.1, 0.06, 0.8, (-0.15, 0.92, 0.65), TRIM, WD, bevel=0.012)
    for i in range(12):
        s.box(0.25, 0.86, 0.04, (-1.56 + i * 0.257, 0.46, 0.98), TRIM, ['#1f8f8a', '#23a09a'][i % 2], bevel=0.008, seg=1)
    for i in range(5):
        flowers(s, 1.008, 0.5, -1.3 + i * 0.58, 1.5, (['#ffd45e', '#f4efe2'][i % 2], '#e2432f'), 'z')
    s.box(3.1, 0.05, 0.05, (-0.15, 0.86, 1.0), TRIM, '#ffc531', bevel=0.01)
    # clay stove, big black kettle, small kettle, milk pan
    s.box(0.95, 0.3, 0.6, (-1.1, 1.07, 0.6), TRIM, '#a8623a', bevel=0.09, seg=3)
    for x in (-1.33, -0.88):
        s.cyl(0.15, 0.04, (x, 1.23, 0.6), TRIM, '#3a1f14', seg=20)
        s.cyl(0.1, 0.05, (x, 1.225, 0.6), HEAD, '#ff8a2a', seg=16)
    def kettle(x, y, z, k, c):
        s.join(blob([(-0.17 * k, 0, 0.06 * k, 0.06 * k, 1), (-0.13 * k, 0, 0.16 * k, 0.16 * k, 1), (-0.02 * k, 0, 0.19 * k, 0.19 * k, 1), (0.09 * k, 0, 0.13 * k, 0.13 * k, 1), (0.13 * k, 0, 0.07 * k, 0.07 * k, 1)], CHROME, c, seg=20), move=(0, 0, 0)) if False else None
        P = [(0.0, 0.0), (0.15, 0.0), (0.19, 0.06), (0.185, 0.14), (0.13, 0.23), (0.085, 0.26), (0.08, 0.275), (0.03, 0.3), (0, 0.3)]
        s.grid([[(x + math.sin(a) * r * k, y + h * k, z + math.cos(a) * r * k) for r, h in P] for a in np.linspace(0, 2 * math.pi, 25)], CHROME, c, flip=True)
        s.ball(0.022 * k, (x, y + 0.315 * k, z), TRIM, '#1b1d23', seg=8)
        s.tube([(x + 0.16 * k, y + 0.08 * k, z), (x + 0.27 * k, y + 0.14 * k, z), (x + 0.33 * k, y + 0.26 * k, z)], [0.035 * k, 0.024 * k, 0.017 * k], CHROME, c, 9, n=4)
        s.tube([(x - 0.13 * k, y + 0.22 * k, z), (x - 0.1 * k, y + 0.42 * k, z), (x + 0.1 * k, y + 0.42 * k, z), (x + 0.13 * k, y + 0.22 * k, z)], 0.012 * k, CHROME, S2, 7, n=5)
    kettle(-1.33, 1.25, 0.6, 1.25, '#5a5f6a')
    kettle(-0.86, 1.25, 0.6, 0.95, '#c8ced5')
    # glasses of tea on a tray, jars of biscuits, a flask, a clay bank
    s.cyl(0.26, 0.02, (-0.25, 0.965, 0.7), CHROME, '#c8ced5', seg=28, bevel=0.005)
    for i in range(7):
        a = i * 2 * math.pi / 6
        x, z = (-0.25 + (math.cos(a) * 0.17 if i < 6 else 0), 0.7 + (math.sin(a) * 0.17 if i < 6 else 0))
        s.cyl(0.032, 0.085, (x, 1.018, z), TRIM, '#c8813a', r2=0.038, seg=12, bevel=0.003)
        s.cyl(0.038, 0.02, (x, 1.07, z), TRIM, '#f0dcc0', seg=12)
    for i, (c1, c2) in enumerate((('#d8a05a', '#e2432f'), ('#f0dcb0', '#2f8f5a'), ('#a8582a', '#ffc531'), ('#e8c07a', '#2f6fb0'))):
        x = 0.28 + i * 0.27
        s.cyl(0.11, 0.24, (x, 1.075, 0.62), GLASS, '#c8dce4', seg=20, bevel=0.02)
        s.cyl(0.095, 0.17, (x, 1.045, 0.62), TRIM, c1, seg=16)
        s.cyl(0.085, 0.06, (x, 1.22, 0.62), TRIM, c2, seg=18, bevel=0.012)
    # bananas and packets hang from the front beam
    for x in (0.7, 1.15):
        s.tube([(x, 2.48, 1.02), (x, 2.2, 1.04)], 0.008, TRIM, '#8a6a3a', 5, n=1)
        for k in range(3):
            for i in range(7):
                a = i * 2 * math.pi / 7 + k
                s.tube([(x + math.cos(a) * 0.03, 2.2 - k * 0.1, 1.04 + math.sin(a) * 0.03), (x + math.cos(a) * 0.1, 2.16 - k * 0.1, 1.04 + math.sin(a) * 0.1), (x + math.cos(a) * 0.12, 2.06 - k * 0.1, 1.04 + math.sin(a) * 0.12)], [0.012, 0.021, 0.01], TRIM, '#f4c21e' if (i + k) % 5 else '#c8b83a', 6, n=2)
    for i in range(6):
        x = -1.55 + i * 0.25
        s.tube([(x, 2.48, 1.02), (x, 1.98, 1.03)], 0.005, TRIM, '#d9dee4', 4, n=1)
        for j in range(4):
            s.box(0.13, 0.1, 0.03, (x, 2.36 - j * 0.115, 1.035), TRIM, ['#e2432f', '#2f8fc4', '#ffc531', '#2f9f5a', '#e8327e'][(i + j) % 5], (0, 12 * math.sin(i * 3 + j), 0), 0.012, 1)
    # two benches in front, a stool, a clay water jar, a hurricane lamp
    for x, w in ((-0.95, 1.5), (0.95, 1.5)):
        s.box(w, 0.05, 0.3, (x, 0.45, 2.05), TRIM, WD, bevel=0.012)
        for e in (-1, 1):
            for f2 in (-1, 1):
                s.tube([(x + e * (w / 2 - 0.12), 0.44, 2.05 + f2 * 0.09), (x + e * (w / 2 - 0.08), 0, 2.05 + f2 * 0.13)], 0.024, TRIM, B, 7, n=1)
    P = [(0.0, 0.0), (0.12, 0.0), (0.21, 0.12), (0.22, 0.22), (0.14, 0.34), (0.08, 0.38), (0.11, 0.43), (0.09, 0.44), (0, 0.38)]
    s.grid([[(1.95 + math.sin(a) * r, h, 1.3 + math.cos(a) * r) for r, h in P] for a in np.linspace(0, 2 * math.pi, 25)], TRIM, '#b0623a', flip=True)
    s.tube([(-1.7, 2.3, 1.02), (-1.7, 2.3, 1.22)], 0.008, TRIM, K, 5, n=1)
    s.cyl(0.07, 0.05, (-1.7, 1.93, 1.22), TRIM, '#2f8f5a', seg=16, bevel=0.012)
    s.cyl(0.05, 0.14, (-1.7, 2.03, 1.22), HEAD, '#ffc86a', seg=14, bevel=0.02)
    s.cyl(0.06, 0.05, (-1.7, 2.13, 1.22), TRIM, '#2f8f5a', r2=0.03, seg=16, bevel=0.01)
    s.tube([(-1.77, 1.95, 1.22), (-1.79, 2.1, 1.22), (-1.7, 2.3, 1.22), (-1.61, 2.1, 1.22), (-1.63, 1.95, 1.22)], 0.005, CHROME, S2, 5, n=4)
    # an old bicycle wheel and a radio on the shelf behind
    s.box(2.6, 0.04, 0.3, (-0.2, 1.5, -0.92), TRIM, WD, bevel=0.01)
    s.box(0.42, 0.26, 0.12, (-0.9, 1.65, -0.92), TRIM, '#7a2f2a', bevel=0.03, seg=3)
    s.cyl(0.085, 0.02, (-0.99, 1.65, -0.85), TRIM, '#d8b45a', (90, 0, 0), seg=18)
    s.box(0.14, 0.06, 0.02, (-0.79, 1.7, -0.855), HEAD, '#ffd98a', bevel=0.008)
    s.tube([(-0.72, 1.77, -0.92), (-0.55, 2.05, -0.95)], 0.004, CHROME, S2, 5, n=1)
    for i in range(9):
        s.box(0.1, 0.16 + 0.04 * (i % 3), 0.12, (-0.4 + i * 0.13, 1.6 + 0.02 * (i % 3), -0.92), TRIM, ['#f0c23a', '#2f8fc4', '#e2432f', '#f4efe2'][i % 4], bevel=0.012, seg=1)
    return s, dict(wheels=[], seat=(0, 0, 0))


TRAFFIC = dict(bus=(bus, 15000), nosimon=(nosimon, 11000), loco=(loco, 9000), coach=(coach, 6000), stall=(stall, 19000))
base_cars.wheel = lambda st, old=base_cars.wheel: spoked(st) if st >= 10 else old(st)


BIKES = dict(shalik=shalik, pankhiraj=pankhiraj, finge=finge, mohish=mohish, shunno=shunno, sarge=sarge)
PAINTS = dict(shalik='#c8372f', pankhiraj='#2f9f8f', finge='#e8327e', mohish='#5a1f1a', shunno='#23262e', sarge='#ffffff')
THINGS = dict(broom=(broom, 900), brolly=(brolly, 700), pan=(pan, 700), **{f'wheel{i}': ((lambda i=i: spoked(i)), t) for i, t in ((10, 1500), (11, 1300), (12, 1200), (13, 1700))})

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    out, names = a[0], a[1:] or [*BIKES, *THINGS, *TRAFFIC]
    os.makedirs(out, exist_ok=True)
    for x in list(bpy.data.objects):
        bpy.data.objects.remove(x)
    for n in names:
        if n in BIKES:
            s, f, more, t1, t2 = BIKES[n]()
            more['rig'] = {k: (list(v) if isinstance(v, (tuple, list)) else v) for k, v in more['rig'].items()}
            whole = Shape().join(s).join(f)
            objs = [save(s, f'{out}/{n}.bin', tris=t1, more=more, angle=40, soft=0.3, reach=0.3), save(f, f'{out}/{n}f.bin', tris=t2, angle=40, soft=0.3, reach=0.3)]
        elif n in TRAFFIC:
            fn, tris = TRAFFIC[n]
            s, more = fn()
            objs = [save(s, f'{out}/{n}.bin', tris=tris, more=more, angle=40, soft=0.4, reach=0.7)]
        else:
            fn, tris = THINGS[n]
            s, more = fn()
            objs = [save(s, f'{out}/{n}.bin', ground=False, tris=tris, more=more, angle=38, soft=0.35, reach=0.25)]
        if '--look' in sys.argv:
            if n in TRAFFIC:
                for x, y, z, r, wd, st in more['wheels']:
                    ws, _ = base_cars.wheel(st)
                    for sg in ((1, -1) if x else (1,)):
                        q = Shape().join(ws)
                        q.v = [(p[0] * wd / 2 + sg * x, p[1] * r + y, p[2] * r + z) for p in q.v]
                        q = q.object('w')
                        q.data.shade_smooth()
                        q.data.set_sharp_from_angle(angle=0.6)
                        objs.append(q)
                k = dict(bus=1.75, nosimon=0.62, loco=2.3, coach=2.5, stall=0.85)[n]
                picture(objs, f'{out}/{n}-a.jpg', paint='#2f6fb0', eye=(4.7 * k, 2.3 * k, 6.0 * k), look=(0, 0.75 * k, 0), size=(900, 560))
                picture(objs, f'{out}/{n}-b.jpg', paint='#2f6fb0', eye=(-5.4 * k, 2.6 * k, -5.2 * k), look=(0, 0.75 * k, 0), size=(900, 560))
            elif n in BIKES:
                for x, y, z, r, wd, st in more['wheels']:
                    ws, _ = spoked(st)
                    q = Shape().join(ws)
                    q.v = [(p[0] * wd / 2 + x, p[1] * r + y, p[2] * r + z) for p in q.v]
                    q = q.object('w')
                    q.data.shade_smooth()
                    q.data.set_sharp_from_angle(angle=0.6)
                    objs.append(q)
                picture(objs, f'{out}/{n}-a.jpg', paint=PAINTS[n], eye=(3.1, 1.5, 2.9), look=(0, 0.58, 0), size=(900, 620), lens=70)
                picture(objs, f'{out}/{n}-b.jpg', paint=PAINTS[n], eye=(-3.0, 1.5, -2.9), look=(0, 0.58, 0), size=(900, 620), lens=70)
            else:
                picture(objs, f'{out}/{n}.jpg', eye=(3.6, 1.4, 2.2) if n.startswith('wheel') else (1.6, 0.9, 1.2), look=(0, 0, 0 if n.startswith('wheel') else 0.4), size=(420, 420))
        for x in list(bpy.data.objects):
            bpy.data.objects.remove(x)
