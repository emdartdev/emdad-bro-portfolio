"""The racing cars of Monsoon Nitro, shaped by hand in Blender with the tools of cars.py. No real make is copied.
python racers.py <out folder> [names] [--look]   then   python pack.py <out folder> ../../apps/web/public/games/racers.dat"""
import sys, os
import cars as base_cars
from cars import *

FLAG = '#f4f1ea'


def digit(s, skin, n, z, y, h, colour='#15171d', w=0.05, lift=0.009):
    """A racing number painted on both doors, drawn with seven strokes. It reads the right way round on each side."""
    a, b = h * 0.3, h * 0.5
    P = {'t': [(-a, b), (a, b)], 'm': [(-a, 0), (a, 0)], 'l': [(-a, -b), (a, -b)], 'tl': [(-a, 0), (-a, b)], 'tr': [(a, 0), (a, b)], 'bl': [(-a, -b), (-a, 0)], 'br': [(a, -b), (a, 0)]}
    on = {0: 't tl tr bl br l', 1: 'tr br', 2: 't tr m bl l', 3: 't tr m br l', 4: 'tl tr m br', 5: 't tl m br l', 6: 't tl m bl br l', 7: 't tr br', 8: 't tl tr m bl br l', 9: 't tl tr m br l'}[n].split()
    for side in (-1, 1):
        half = Shape()
        for k in on:
            q = [np.array((z - side * u, y + v)) for u, v in P[k]]
            d = (q[1] - q[0]) / np.linalg.norm(q[1] - q[0]) * w * 0.5
            skin.line(half, [tuple(q[0] - d), tuple(q[1] + d)], 'x+', w, TRIM, colour, lift, 0.04)
        s.join(half, mirror=side < 0)


def torn(s, skin, quad, way, lift=0.02, **k):
    """A dark opening on a strongly bent nose: closer points and more air under it, so the body never shows through."""
    skin.patch(s, quad, way, TRIM, k.get('colour', '#0a0b0e'), lift, k.get('n', (34, 10)), k.get('round', 0.1), 0.5)


def roundel(s, skin, n, z, y, r=0.2, colour=FLAG, ink='#15171d'):
    both_patch(s, skin, [(z - r, y - r), (z + r, y - r), (z + r, y + r), (z - r, y + r)], 'x+', kind=TRIM, colour=ink, lift=0.011, n=(18, 18), round=1)
    k = r * 0.9
    both_patch(s, skin, [(z - k, y - k), (z + k, y - k), (z + k, y + k), (z - k, y + k)], 'x+', kind=TRIM, colour=colour, lift=0.015, n=(18, 18), round=1)
    digit(s, skin, n, z, y, r * 1.12, w=r * 0.25, lift=0.02, colour=ink)


def wing(s, y, z, half, chord=0.3, posts=(0.42,), kind=PAINT, colour=W, sweep=0.02, end=0.17, foot=0.85, thick=0.03, tilt=0.04):
    """A wing with end plates on two posts."""
    w, rows = Shape(), []
    for x in np.linspace(0, half, 8):
        u = x / half
        rows.append([(x, y - sweep * u ** 2 + a, z + b * chord - 0.02 * u ** 2) for a, b in ((-tilt * 0.2, 0.55), (thick * 0.6, 0.25), (thick + tilt * 0.4, -0.25), (tilt * 0.9, -0.5), (tilt * 0.45, -0.42), (-thick * 0.4, 0.1))])
    w.grid(rows, kind, colour, wrap=True)
    w.box(0.022, end, chord * 1.15, (half + 0.008, y - 0.02, z), TRIM, K, bevel=0.008)
    for x in posts:
        w.box(0.026, y - foot, 0.13, (x, (y + foot) / 2, z + 0.05), TRIM, K, (10, 0, 0), 0.009)
    s.both(fix(w))


def splitter(s, y, z, half, bow, depth=0.13, colour=K):
    """A flat blade under the nose."""
    a = [(x, y, z + depth - bow * abs(x / half) ** 2.2) for x in np.linspace(-half, half, 13)]
    b = [(x, y, z - 0.35) for x in np.linspace(-half, half, 13)]
    p = Shape()
    p.grid([a, b], TRIM, colour)
    p.grid([[(q[0], q[1] - 0.028, q[2]) for q in b], [(q[0], q[1] - 0.028, q[2]) for q in a]], TRIM, colour)
    p.grid([[(q[0], q[1] - 0.028, q[2]) for q in a], a], TRIM, colour)
    s.join(fix(p))


def under(s, z, y, half=0.62, fins=5, h=0.17):
    for x in np.linspace(-half, half, fins):
        s.box(0.016, h, 0.3, (x, y, z), TRIM, K, (-12, 0, 0))


def pipes(s, xs, y, z, r=0.055):
    for x in xs:
        s.both(Shape().cyl(r, 0.22, (x, y, z), CHROME, S2, (90, 0, 0), seg=18).cyl(r * 0.76, 0.23, (x, y, z - 0.003), TRIM, '#050608', (90, 0, 0), seg=14))


def door(s, skin, pts, w=0.011):
    for p in pts:
        both_line(s, skin, p, 'x+', w=w)


# ------------------------------------------------ Doel, a small rally car: short, tall and brave
def doel():
    r, zf, zb = 0.345, 1.24, -1.22
    Z = [-1.86, -1.85, -1.81, -1.74, -1.6, -1.42, -1.2, -0.98, -0.75, -0.4, 0, 0.4, 0.78, 1.02, 1.24, 1.46, 1.66, 1.8, 1.9, 1.96, 1.99, 2.0]
    half = curve([(-1.86, 0.82), (-1.8, 0.88), (-1.6, 0.94), (-1.22, 0.985), (-0.85, 0.93), (-0.4, 0.885), (0.5, 0.885), (0.85, 0.93), (1.24, 0.985), (1.6, 0.94), (1.88, 0.88), (2.0, 0.78)])
    low = curve([(-1.86, 0.44), (-1.8, 0.34), (-1.5, 0.27), (1.5, 0.25), (1.9, 0.27), (2.0, 0.36)])
    belt = curve([(-1.86, 0.9), (-1.8, 1.0), (-1.5, 1.02), (-0.8, 0.985), (0, 0.955), (0.8, 0.94), (1.3, 0.93), (1.7, 0.86), (1.93, 0.75), (2.0, 0.62)])
    top = curve([(-1.86, 0.92), (-1.78, 1.02), (-1.4, 1.04), (0, 0.985), (0.8, 1.0), (1.3, 0.98), (1.7, 0.905), (1.92, 0.79), (2.0, 0.64)])
    bow = curve([(-1.86, 0.13), (-1.4, 0.05), (-0.9, 0), (0.9, 0), (1.5, 0.07), (2.0, 0.28)])
    body = hull(Z, half, low, belt, top, bow, side=0.96, crown=0.64, tuck=0.94, crease=0.7)
    skin = Skin(body)
    wh = [(0.97, r, zf, r), (0.97, r, zb, r)]
    s = wells(body, wh, gap=0.075)
    lips(s, skin, wh, gap=0.075, w=0.075, kind=TRIM, colour='#1b1e25', lift=0.02)
    base = curve([(-1.8, 1.0), (-0.8, 0.985), (0, 0.955), (1.0, 0.955)])
    cab = cabin(-1.78, -1.36, 0.22, 0.98, base, 1.5, curve([(-1.78, 0.78), (-1.2, 0.84), (0, 0.84), (0.7, 0.81), (0.98, 0.74)]), 0.62, posts=((-0.42, -0.33), (-1.2, -1.12)), sidefrom=-1.42, sideto=0.76, bend=0.09, roofkind=(TRIM, FLAG))
    cs = Skin(cab)
    s.join(cab)
    door(s, skin, [[(0.84, 0.3), (0.86, 0.6), (0.76, 0.95)], [(-0.38, 0.97), (-0.4, 0.55), (-0.36, 0.3)], [(0.84, 0.3), (-0.36, 0.3)]])
    # the white wing patch of the bird, and its number
    both_patch(s, skin, [(-0.95, 0.42), (0.55, 0.36), (0.98, 0.62), (-0.98, 0.9)], 'x+', kind=TRIM, colour=FLAG, lift=0.008, n=(40, 12), round=0.12)
    both_line(s, skin, [(-0.95, 0.4), (0.55, 0.335), (1.0, 0.6)], 'x+', w=0.035, colour='#ffc53a', lift=0.01)
    roundel(s, skin, 7, 0.16, 0.62, 0.22, '#15171d', FLAG)
    both_line(s, skin, [(0.7, 0.86), (-0.95, 0.965)], 'x+', w=0.03, colour='#15171d', lift=0.011)
    handles(s, skin, [(-0.24, 0.87)])
    # bonnet: scoop, pins, a bird's stripe
    skin.patch(s, [(-0.2, 1.0), (0.2, 1.0), (0.13, 1.86), (-0.13, 1.86)], 'y+', TRIM, '#15171d', 0.004, (6, 12), 0.05)
    s.box(0.42, 0.09, 0.3, (0, 1.02, 1.2), PAINT, W, (6, 0, 0), 0.035, 3)
    s.box(0.34, 0.05, 0.02, (0, 1.02, 1.36), TRIM, '#08090c', (6, 0, 0))
    for x in (-0.52, 0.52):
        s.cyl(0.025, 0.02, (x, 0.945, 1.66), CHROME, S2, seg=10)
    # face: big round lamps and a pod of four more
    both_patch(s, skin, [(0.46, 0.62), (0.82, 0.63), (0.82, 0.82), (0.48, 0.8)], 'z+', kind=TRIM, colour='#0e1116', lift=0.004, n=(9, 6), round=0.55)
    s.both(Shape().ball(0.088, (0.63, 0.715, 1.875), HEAD, '#fff2d0', (1.25, 1, 0.45), 16))
    torn(s, skin, [(-0.4, 0.6), (0.4, 0.6), (0.38, 0.76), (-0.38, 0.76)], 'z+')
    torn(s, skin, [(-0.62, 0.36), (0.62, 0.36), (0.58, 0.52), (-0.58, 0.52)], 'z+')
    for i in range(3):
        skin.line(s, [(-0.56, 0.4 + i * 0.04), (0.56, 0.4 + i * 0.04)], 'z+', 0.01, TRIM, '#3a3f49', 0.03)
    s.tube([(-0.62, 0.8, 2.08), (0.62, 0.8, 2.08)], 0.022, TRIM, K, 8, n=1)
    for x in (-0.5, -0.18, 0.18, 0.5):
        s.cyl(0.125, 0.1, (x, 0.84, 2.1), TRIM, '#1b1e25', (90, 0, 0), seg=22, bevel=0.02)
        s.ball(0.108, (x, 0.84, 2.135), HEAD, '#fff6dc', (1, 1, 0.28), 16)
    s.box(1.2, 0.05, 0.12, (0, 0.3, 1.98), CHROME, '#9aa2ac', (24, 0, 0), 0.012)
    # tail, roof wing, roof vent, mud flaps
    both_patch(s, skin, [(0.52, 0.66), (0.82, 0.66), (0.82, 0.95), (0.6, 0.95)], 'z-', kind=TRIM, colour='#16080a', lift=0.012, n=(12, 14), round=0.2)
    both_patch(s, skin, [(0.57, 0.7), (0.79, 0.7), (0.79, 0.92), (0.63, 0.92)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.022, n=(10, 10), round=0.25)
    skin.patch(s, [(-0.55, 0.36), (0.55, 0.36), (0.6, 0.5), (-0.6, 0.5)], 'z-', TRIM, '#101217', 0.006, (12, 3), 0.1)
    plate(s, 0.76, -1.885, True)
    wing(s, 1.56, -1.6, 0.66, 0.34, (0.34,), foot=1.4, end=0.14)
    s.box(0.4, 0.08, 0.34, (0, 1.545, -0.1), TRIM, FLAG, (5, 0, 0), 0.03, 3)
    s.box(0.32, 0.045, 0.02, (0, 1.552, 0.075), TRIM, '#08090c', (5, 0, 0))
    for z in (zf - 0.47, zb - 0.47):
        s.both(Shape().box(0.24, 0.3, 0.018, (0.84, 0.24, z), TRIM, '#c8372f', (-6, 0, 0), 0.006))
    pipes(s, (0.5,), 0.35, -1.84, 0.06)
    mirrors(s, 0.8, 1.02, 0.62, 0.95)
    s.tube([(0.3, 1.5, -0.9), (0.3, 1.86, -1.05)], 0.007, TRIM, K, 5, n=2)
    s.box(1.3, 0.1, 2.7, (0, 0.3, 0), TRIM, K)
    cs.line(s, [(-0.55, 0.44), (0.55, 0.44)], 'y+', 0.1, TRIM, '#15171d', 0.006)
    return s, dict(wheels=[(0.855, r, zf, r, 0.24, 7), (0.855, r, zb, r, 0.24, 7)], seat=(0.34, 0, 0))


# ------------------------------------------------ Ilish, long and smooth like the fish
def ilish():
    r, zf, zb = 0.335, 1.42, -1.3
    Z = [-2.26, -2.25, -2.2, -2.1, -1.92, -1.65, -1.3, -0.95, -0.55, -0.1, 0.35, 0.8, 1.1, 1.42, 1.7, 1.92, 2.08, 2.18, 2.24, 2.26]
    half = curve([(-2.26, 0.7), (-2.16, 0.8), (-1.85, 0.905), (-1.3, 0.965), (-0.6, 0.92), (0.3, 0.905), (1.0, 0.92), (1.42, 0.945), (1.85, 0.87), (2.12, 0.72), (2.26, 0.5)])
    low = curve([(-2.26, 0.5), (-2.15, 0.36), (-1.9, 0.26), (-1.3, 0.19), (1.6, 0.17), (2.05, 0.2), (2.26, 0.34)])
    belt = curve([(-2.26, 0.82), (-2.15, 0.9), (-1.8, 0.94), (-1.3, 0.93), (-0.4, 0.85), (0.5, 0.815), (1.4, 0.8), (1.85, 0.7), (2.12, 0.58), (2.26, 0.46)])
    top = curve([(-2.26, 0.84), (-2.15, 0.93), (-1.8, 0.975), (-1.2, 0.965), (-0.2, 0.86), (0.6, 0.84), (1.1, 0.83), (1.6, 0.755), (2.0, 0.63), (2.26, 0.47)])
    bow = curve([(-2.26, 0.2), (-1.8, 0.09), (-1.0, 0), (1.0, 0), (1.7, 0.14), (2.26, 0.5)])
    body = hull(Z, half, low, belt, top, bow, side=0.97, crown=0.58, tuck=0.94, crease=0.62)
    skin = Skin(body)
    wh = [(0.945, r, zf, r), (0.965, r, zb, r)]
    s = wells(body, wh, gap=0.045)
    lips(s, skin, wh, gap=0.045, w=0.028)
    base = curve([(-2.2, 0.94), (-1.2, 0.93), (-0.3, 0.855), (1.2, 0.82)])
    cab = cabin(-1.98, -0.72, 0.06, 1.14, base, 1.235, curve([(-1.98, 0.5), (-1.2, 0.71), (-0.3, 0.79), (0.6, 0.77), (1.14, 0.64)]), 0.52, posts=((-0.72, -0.64),), sidefrom=-1.35, sideto=0.8, bend=0.15, n=(8, 6, 8), pillar=0.05)
    s.join(cab)
    door(s, skin, [[(0.9, 0.24), (0.94, 0.5), (0.78, 0.805)], [(-0.5, 0.85), (-0.52, 0.45), (-0.42, 0.23)], [(0.9, 0.24), (-0.42, 0.22)]])
    # scales: rows of small shining half moons that fade towards the front
    for i in range(13):
        for j in range(5):
            z = -1.95 + i * 0.115 + (j % 2) * 0.057
            y = 0.42 + j * 0.088
            if math.hypot(z - zb, y - r) < 0.44:
                continue
            k = 0.043 * (1 - i / 17)
            both_line(s, skin, [(z + k * 0.35, y - k), (z + k * 1.15, y - k * 0.5), (z + k * 1.3, y), (z + k * 1.15, y + k * 0.5), (z + k * 0.35, y + k)], 'x+', w=0.017 * (1 - i / 20), kind=CHROME, colour='#eaf4ff', lift=0.005)
    # a pink line from gill to tail, and the gill itself
    both_line(s, skin, [(1.0, 0.66), (0.2, 0.72), (-0.8, 0.8), (-2.05, 0.845)], 'x+', w=0.028, colour='#ff7f9e', lift=0.007)
    for i in range(3):
        both_line(s, skin, [(0.985 + i * 0.045 - 0.09, 0.34), (1.0 + i * 0.045 - 0.09, 0.46), (0.99 + i * 0.045 - 0.09, 0.57)], 'x+', w=0.017, colour='#0b0d11', lift=0.006)
    roundel(s, skin, 4, 0.12, 0.5, 0.185, FLAG, '#1d5f92')
    # bonnet
    both_line(s, skin, [(0.5, 1.14), (0.42, 1.6), (0.24, 2.02)], 'y+', w=0.011)
    both_patch(s, skin, [(0.2, 1.42), (0.42, 1.36), (0.38, 1.6), (0.2, 1.62)], 'y+', kind=TRIM, colour='#0a0b0e', lift=0.004, n=(5, 5), round=0.4)
    skin.line(s, [(0, 1.12), (0, 2.1)], 'y+', 0.12, TRIM, FLAG, 0.004)
    # face: long eyes and a wide mouth
    both_patch(s, skin, [(0.3, 0.55), (0.72, 0.6), (0.78, 0.7), (0.4, 0.635)], 'z+', kind=TRIM, colour='#0b0d11', lift=0.004, n=(12, 5), round=0.35)
    both_patch(s, skin, [(0.35, 0.565), (0.7, 0.615), (0.74, 0.68), (0.43, 0.622)], 'z+', kind=HEAD, colour='#eaf4ff', lift=0.011, n=(10, 4), round=0.4)
    torn(s, skin, [(-0.42, 0.27), (0.42, 0.27), (0.34, 0.42), (-0.34, 0.42)], 'z+', round=0.3)
    for i in range(3):
        skin.line(s, [(-0.36, 0.3 + i * 0.045), (0.36, 0.3 + i * 0.045)], 'z+', 0.008, CHROME, '#aeb6c0', 0.03)
    splitter(s, 0.2, 2.18, 0.78, 0.44, 0.1)
    # tail: one long lamp under a small lip
    skin.patch(s, [(-0.68, 0.7), (0.68, 0.7), (0.72, 0.84), (-0.72, 0.84)], 'z-', TRIM, '#12080a', 0.004, (18, 4), 0.2)
    both_line(s, skin, [(0.0, 0.775), (0.4, 0.785), (0.7, 0.8)], 'z-', w=0.05, kind=TAIL, colour='#ff2a20', lift=0.014)
    lip = Shape()
    lip.grid([[(x, 0.96 + a - 0.02 * (x / 0.72) ** 2, -2.12 + z + 0.13 * (x / 0.72) ** 2) for a, z in ((-0.03, 0.2), (0.02, 0.06), (0.085, -0.13), (0.07, -0.15), (-0.03, -0.06))] for x in np.linspace(-0.74, 0.74, 13)], PAINT, W, wrap=True)
    s.join(fix(lip))
    skin.patch(s, [(-0.55, 0.36), (0.55, 0.36), (0.5, 0.52), (-0.5, 0.52)], 'z-', TRIM, '#0b0c10', 0.006, (14, 3), 0.1)
    under(s, -2.14, 0.32, 0.45)
    pipes(s, (0.34, 0.46), 0.43, -2.19, 0.045)
    plate(s, 0.62, -2.275, True, 0.4)
    both_line(s, skin, [(1.02, 0.205), (-0.9, 0.21)], 'x+', w=0.07, colour=K, lift=0.018)
    mirrors(s, 0.75, 0.93, 0.7, 0.88)
    handles(s, skin, [(-0.36, 0.76)])
    s.box(1.3, 0.08, 3.0, (0, 0.21, 0), TRIM, K)
    return s, dict(wheels=[(0.845, r, zf, r, 0.24, 8), (0.85, r, zb, r, 0.27, 8)], seat=(0.34, -0.1, -0.1))


# ------------------------------------------------ Bagh, wide and heavy, with a tiger's stripes
def bagh():
    r, zf, zb = 0.36, 1.5, -1.36
    Z = [-2.34, -2.33, -2.28, -2.18, -2.0, -1.72, -1.36, -1.0, -0.6, -0.15, 0.3, 0.8, 1.12, 1.5, 1.8, 2.02, 2.18, 2.28, 2.33, 2.35]
    half = curve([(-2.34, 0.84), (-2.26, 0.92), (-1.95, 0.975), (-1.36, 1.02), (-0.85, 0.965), (0.2, 0.945), (1.0, 0.955), (1.5, 0.99), (2.0, 0.965), (2.25, 0.91), (2.35, 0.84)])
    low = curve([(-2.34, 0.46), (-2.25, 0.33), (-1.9, 0.26), (1.8, 0.23), (2.25, 0.27), (2.35, 0.38)])
    belt = curve([(-2.34, 0.92), (-2.26, 1.02), (-1.9, 1.05), (-1.36, 1.05), (-0.6, 0.985), (0.4, 0.96), (1.5, 0.96), (2.05, 0.92), (2.29, 0.85), (2.35, 0.74)])
    top = curve([(-2.34, 0.94), (-2.25, 1.05), (-1.8, 1.085), (-1.2, 1.07), (-0.2, 0.99), (0.8, 1.0), (1.5, 1.01), (2.05, 0.965), (2.3, 0.88), (2.35, 0.76)])
    bow = curve([(-2.34, 0.08), (-1.6, 0.02), (1.6, 0.02), (2.35, 0.12)])
    body = hull(Z, half, low, belt, top, bow, side=0.965, crown=0.7, tuck=0.95, crease=0.6)
    skin = Skin(body)
    wh = [(0.98, r, zf, r), (1.0, r, zb, r)]
    s = wells(body, wh, gap=0.055)
    lips(s, skin, wh, gap=0.055, w=0.05)
    base = curve([(-2.0, 1.055), (-1.2, 1.045), (-0.2, 0.975), (0.9, 0.965)])
    cab = cabin(-1.92, -0.95, -0.02, 0.8, base, 1.4, curve([(-1.92, 0.7), (-1.2, 0.84), (0, 0.87), (0.5, 0.84), (0.8, 0.78)]), 0.63, posts=((-0.62, -0.5),), sidefrom=-1.1, sideto=0.6, bend=0.08, n=(8, 6, 7), pillar=0.07, roofkind=(TRIM, '#17181d'))
    s.join(cab)
    door(s, skin, [[(0.68, 0.3), (0.72, 0.62), (0.6, 0.955)], [(-0.62, 0.975), (-0.64, 0.6), (-0.56, 0.3)], [(0.68, 0.3), (-0.56, 0.29)]])
    # tiger stripes: tapering strokes from the back and from the belly
    ink = '#15131a'
    for z, y0, y1, w, d in ((-2.02, 0.99, 0.62, 0.085, 0.05), (-1.78, 1.02, 0.8, 0.07, 0.04), (-0.92, 1.0, 0.5, 0.09, 0.09), (-0.68, 0.97, 0.66, 0.08, 0.06), (-0.4, 0.95, 0.54, 0.085, 0.08), (-0.1, 0.94, 0.7, 0.07, 0.05), (0.84, 0.92, 0.6, 0.085, -0.07), (1.06, 0.93, 0.76, 0.07, -0.05), (-0.8, 0.32, 0.5, 0.08, -0.05), (-0.24, 0.31, 0.46, 0.07, 0.04), (0.5, 0.31, 0.52, 0.08, -0.06), (0.92, 0.3, 0.5, 0.075, 0.05), (1.98, 0.9, 0.62, 0.08, -0.05), (2.12, 0.42, 0.56, 0.06, 0.03)):
        m = 5
        pts = [(z + d * math.sin(i / m * math.pi) + (i / m) * d * 0.6, y0 + (y1 - y0) * i / m) for i in range(m + 1)]
        for i in range(m):
            k = w * (1 - i / m) ** 0.8
            both_line(s, skin, [pts[i], pts[i + 1]], 'x+', w=max(0.014, k), colour=ink, lift=0.0045 + i * 0.0002, step=0.05)
    for z, w in ((1.28, 0.07), (1.5, 0.085), (1.74, 0.07), (1.95, 0.055)):
        for i in range(4):
            both_line(s, skin, [(0.8 - i * 0.12, z - i * 0.03), (0.68 - i * 0.12, z - (i + 1) * 0.03)], 'y+', w=w * (1 - i * 0.24), colour=ink, lift=0.004)
    roundel(s, skin, 9, 0.24, 0.66, 0.2, FLAG, ink)
    # the engine looks out of the bonnet
    s.box(0.62, 0.1, 0.9, (0, 1.03, 1.45), TRIM, '#17181d', (-1, 0, 0), 0.04, 3)
    s.box(0.44, 0.13, 0.5, (0, 1.12, 1.46), CHROME, '#c4cad2', bevel=0.03, seg=2)
    for i in range(4):
        s.both(Shape().cyl(0.05, 0.08, (0.12, 1.21, 1.29 + i * 0.115), CHROME, '#dfe4ea', seg=14, r2=0.065).cyl(0.052, 0.012, (0.12, 1.252, 1.29 + i * 0.115), TRIM, '#08090c', seg=12))
    for i in range(4):
        s.both(Shape().tube([(0.9, 0.36, 0.98 - i * 0.05), (1.0, 0.3 - i * 0.012, 0.9 - i * 0.05), (1.01, 0.24, 0.6)], 0.03, CHROME, '#c4cad2', 8, n=3))
    s.both(Shape().tube([(1.0, 0.235, 0.7), (1.0, 0.235, -0.78)], 0.055, CHROME, '#c4cad2', 10, n=1).cyl(0.045, 0.02, (1.0, 0.235, -0.79), TRIM, '#050608', (90, 0, 0), seg=12))
    # face: four round eyes in a black band, a chrome bumper and teeth
    torn(s, skin, [(-0.84, 0.6), (0.84, 0.6), (0.84, 0.81), (-0.84, 0.81)], 'z+', round=0.05)
    for x in (0.7, 0.45):
        s.both(Shape().ring(0.1, 0.014, (x, 0.71, 2.265 + (0.02 if x < 0.6 else 0)), CHROME, '#dfe4ea', 'z', 22, 6).ball(0.092, (x, 0.71, 2.262 + (0.02 if x < 0.6 else 0)), HEAD, '#fff0c8', (1, 1, 0.3), 16))
    for i in range(7):
        s.box(0.016, 0.17, 0.02, (-0.27 + i * 0.09, 0.71, 2.335), CHROME, '#9aa2ac')
    s.tube([(x, 0.46, 2.4 - 0.13 * abs(x / 0.95) ** 2.4) for x in np.linspace(-0.95, 0.95, 13)], 0.05, CHROME, '#dfe4ea', 10, n=1)
    for x in (0.28, 0.62):
        s.both(Shape().cyl(0.045, 0.16, (x, 0.39, 2.36), TRIM, FLAG, (180, 0, 0), r2=0.004, seg=10))
    # tail
    skin.patch(s, [(-0.84, 0.66), (0.84, 0.66), (0.84, 0.88), (-0.84, 0.88)], 'z-', TRIM, '#12080a', 0.005, (26, 5), 0.05)
    for i in range(3):
        both_patch(s, skin, [(0.34 + i * 0.165, 0.69), (0.47 + i * 0.165, 0.69), (0.47 + i * 0.165, 0.85), (0.34 + i * 0.165, 0.85)], 'z-', kind=TAIL, colour='#ff2a20', lift=0.012, n=(3, 4), round=0.12)
    duck = Shape()
    duck.grid([[(x, 1.08 + a - 0.015 * (x / 0.9) ** 2, -2.2 + z) for a, z in ((-0.05, 0.3), (0.03, 0.1), (0.13, -0.14), (0.11, -0.17), (-0.05, -0.1))] for x in np.linspace(-0.9, 0.9, 13)], TRIM, '#17181d', wrap=True)
    s.join(fix(duck))
    s.tube([(x, 0.48, -2.4 + 0.08 * abs(x / 0.95) ** 2.4) for x in np.linspace(-0.95, 0.95, 13)], 0.05, CHROME, '#dfe4ea', 10, n=1)
    plate(s, 0.6, -2.37, True)
    mirrors(s, 0.86, 1.03, 0.42, 1, TRIM, '#17181d')
    handles(s, skin, [(-0.46, 0.86)], (CHROME, '#dfe4ea'))
    s.box(1.4, 0.1, 3.1, (0, 0.27, 0), TRIM, K)
    return s, dict(wheels=[(0.87, r, zf, r, 0.27, 9), (0.865, r, zb, r, 0.33, 9)], seat=(0.36, 0, -0.3))


# ------------------------------------------------ Shaheen, the falcon: low, sharp, all wing
def shaheen():
    r, zf, zb = 0.345, 1.42, -1.38
    Z = [-2.3, -2.29, -2.24, -2.14, -1.96, -1.7, -1.38, -1.05, -0.7, -0.3, 0.1, 0.5, 0.85, 1.12, 1.42, 1.7, 1.92, 2.1, 2.22, 2.3, 2.34]
    half = curve([(-2.3, 0.86), (-2.2, 0.94), (-1.9, 1.0), (-1.38, 1.02), (-0.8, 0.965), (-0.2, 0.86), (0.4, 0.86), (0.95, 0.94), (1.42, 0.99), (1.8, 0.94), (2.12, 0.8), (2.34, 0.52)])
    low = curve([(-2.3, 0.52), (-2.2, 0.36), (-1.95, 0.22), (-1.3, 0.14), (1.7, 0.12), (2.15, 0.14), (2.34, 0.2)])
    belt = curve([(-2.3, 0.78), (-2.2, 0.86), (-1.85, 0.9), (-1.38, 0.89), (-0.6, 0.78), (0.2, 0.72), (1.0, 0.74), (1.42, 0.735), (1.8, 0.62), (2.12, 0.43), (2.34, 0.28)])
    top = curve([(-2.3, 0.8), (-2.2, 0.89), (-1.85, 0.93), (-1.2, 0.92), (-0.3, 0.78), (0.5, 0.73), (1.1, 0.69), (1.6, 0.58), (2.0, 0.42), (2.34, 0.29)])
    bow = curve([(-2.3, 0.1), (-1.8, 0.04), (-1.0, 0), (1.0, 0), (1.6, 0.13), (2.34, 0.5)])
    body = hull(Z, half, low, belt, top, bow, side=0.95, crown=0.56, tuck=0.95, crease=0.6)
    skin = Skin(body)
    wh = [(0.985, r, zf, r), (1.015, r, zb, r)]
    s = wells(body, wh, gap=0.04)
    lips(s, skin, wh, gap=0.04, w=0.028)
    base = curve([(-2.2, 0.9), (-1.2, 0.91), (-0.3, 0.77), (0.6, 0.72), (1.25, 0.67)])
    cab = cabin(-1.9, -0.55, 0.14, 1.22, base, 1.1, curve([(-1.9, 0.3), (-1.0, 0.56), (-0.2, 0.72), (0.6, 0.68), (1.22, 0.5)]), 0.44, posts=((-0.62, -0.5),), sidefrom=-1.0, sideto=0.9, bend=0.2, n=(8, 6, 9), pillar=0.045)
    cs = Skin(cab)
    s.join(cab)
    # feathers: long dark strokes that spread towards the tail
    for i in range(4):
        both_line(s, skin, [(0.55 - i * 0.09, 0.67 - i * 0.045), (-0.4 - i * 0.05, 0.675 - i * 0.04), (-0.86 + i * 0.01, 0.74 - i * 0.046)], 'x+', w=0.032 - i * 0.002, colour='#efeaff' if i % 2 == 0 else '#1a1430', lift=0.009)
    both_patch(s, skin, [(-0.98, 0.36), (-0.6, 0.3), (-0.42, 0.62), (-0.96, 0.76)], 'x+', kind=TRIM, colour='#07070b', lift=0.009, n=(8, 8), round=0.12)
    for i in range(4):
        both_line(s, skin, [(-0.95 + i * 0.02, 0.42 + i * 0.085), (-0.54 + i * 0.03, 0.38 + i * 0.075)], 'x+', w=0.014, colour='#3a3650', lift=0.017)
    door(s, skin, [[(0.92, 0.22), (0.98, 0.46), (0.72, 0.72)], [(-0.36, 0.77), (-0.3, 0.44), (-0.2, 0.2)], [(0.92, 0.2), (-0.2, 0.19)]], 0.01)
    both_line(s, skin, [(1.02, 0.155), (-0.98, 0.16)], 'x+', w=0.08, colour=K, lift=0.03)
    roundel(s, skin, 1, 0.28, 0.4, 0.135, '#5fe0d0', '#1a1430')
    # nose: a falcon's face
    both_line(s, skin, [(0.42, 1.24), (0.4, 1.62), (0.2, 2.1)], 'y+', w=0.012)
    both_patch(s, skin, [(0.14, 1.2), (0.42, 1.2), (0.36, 1.58), (0.1, 1.66)], 'y+', kind=TRIM, colour='#07070b', lift=0.004, n=(6, 8), round=0.25)
    skin.patch(s, [(-0.07, 1.25), (0.07, 1.25), (0.05, 2.2), (-0.05, 2.2)], 'y+', TRIM, '#efeaff', 0.005, (3, 14))
    both_patch(s, skin, [(0.3, 0.34), (0.74, 0.44), (0.82, 0.53), (0.4, 0.42)], 'z+', kind=TRIM, colour='#07070b', lift=0.01, n=(24, 8), round=0.1)
    both_line(s, skin, [(0.33, 0.37), (0.6, 0.445), (0.79, 0.505)], 'z+', w=0.026, kind=HEAD, colour='#e4f4ff', lift=0.024)
    both_line(s, skin, [(0.79, 0.505), (0.74, 0.42), (0.7, 0.37)], 'z+', w=0.018, kind=HEAD, colour='#e4f4ff', lift=0.024)
    both_patch(s, skin, [(0.26, 0.17), (0.72, 0.19), (0.66, 0.31), (0.22, 0.25)], 'z+', kind=TRIM, colour='#07070b', lift=0.02, n=(24, 9), round=0.15)
    splitter(s, 0.15, 2.24, 0.95, 0.5, 0.14)
    for x in (0.55, 0.72):
        s.both(Shape().box(0.014, 0.16, 0.2, (x, 0.22, 2.02), TRIM, K, (0, 14, 0)))
    # tail: open back, one lamp like a spread wing, four pipes in the middle
    skin.patch(s, [(-0.88, 0.5), (0.88, 0.5), (0.9, 0.84), (-0.9, 0.84)], 'z-', TRIM, '#08080c', 0.004, (26, 7), 0.06)
    both_line(s, skin, [(0.04, 0.66), (0.4, 0.72), (0.86, 0.8)], 'z-', w=0.03, kind=TAIL, colour='#ff2430', lift=0.018)
    both_line(s, skin, [(0.5, 0.735), (0.7, 0.66), (0.86, 0.6)], 'z-', w=0.022, kind=TAIL, colour='#ff2430', lift=0.018)
    for x, y in ((0.07, 0.56), (0.2, 0.56)):
        pipes(s, (x,), y, -2.28, 0.052)
    under(s, -2.16, 0.27, 0.78, 8, 0.24)
    cs.line(s, [(0, -0.6), (0, -1.8)], 'y+', 0.05, TRIM, '#1a1430', 0.01)
    fin = Shape()
    fin.box(0.03, 0.34, 0.95, (0, 1.05, -1.62), PAINT, W, (0, 0, 0), 0.012)
    s.join(fin)
    wing(s, 1.2, -2.08, 1.0, 0.36, (0.5,), kind=PAINT, colour=W, end=0.26, foot=0.86, tilt=0.06)
    wing(s, 1.06, -2.12, 0.98, 0.18, (), kind=TRIM, colour='#17181d', end=0.02, tilt=0.03)
    for z in (1.42,):
        for i in range(4):
            both_line(s, skin, [(0.68, z - 0.14 + i * 0.09), (0.84, z - 0.15 + i * 0.09)], 'y+', w=0.03, colour='#07070b', lift=0.004)
    mirrors(s, 0.66, 0.86, 0.72, 0.84)
    s.box(1.3, 0.06, 3.0, (0, 0.15, 0), TRIM, K)
    return s, dict(wheels=[(0.88, r, zf, r, 0.26, 8), (0.87, r, zb, r, 0.31, 8)], seat=(0.34, -0.16, 0))


# ------------------------------------------------ Machranga, the kingfisher: tiny, light and rude
def machranga():
    r, zf, zb = 0.33, 1.2, -1.1
    Z = [-1.78, -1.77, -1.72, -1.62, -1.45, -1.1, -0.8, -0.45, -0.1, 0.3, 0.65, 0.92, 1.2, 1.46, 1.66, 1.8, 1.88, 1.92]
    half = curve([(-1.78, 0.74), (-1.68, 0.86), (-1.45, 0.95), (-1.1, 0.985), (-0.7, 0.93), (0, 0.86), (0.6, 0.875), (0.9, 0.94), (1.2, 0.975), (1.5, 0.93), (1.75, 0.8), (1.92, 0.58)])
    low = curve([(-1.78, 0.46), (-1.66, 0.3), (-1.4, 0.21), (1.4, 0.17), (1.75, 0.2), (1.92, 0.3)])
    belt = curve([(-1.78, 0.78), (-1.68, 0.87), (-1.4, 0.9), (-1.0, 0.89), (-0.4, 0.82), (0.4, 0.79), (1.2, 0.8), (1.5, 0.72), (1.76, 0.58), (1.92, 0.44)])
    top = curve([(-1.78, 0.8), (-1.68, 0.9), (-1.3, 0.935), (-0.8, 0.92), (0, 0.83), (0.7, 0.82), (1.1, 0.77), (1.45, 0.68), (1.75, 0.56), (1.92, 0.45)])
    bow = curve([(-1.78, 0.16), (-1.3, 0.05), (-0.8, 0), (0.8, 0), (1.35, 0.1), (1.92, 0.44)])
    body = hull(Z, half, low, belt, top, bow, side=0.955, crown=0.58, tuck=0.94, crease=0.64)
    skin = Skin(body)
    wh = [(0.965, r, zf, r), (0.975, r, zb, r)]
    s = wells(body, wh, gap=0.05)
    lips(s, skin, wh, gap=0.05, w=0.06, kind=TRIM, colour='#17181d', lift=0.016)
    base = curve([(-1.6, 0.91), (-0.8, 0.9), (0, 0.815), (0.9, 0.79)])
    cab = cabin(-1.32, -0.62, 0.1, 0.86, base, 1.22, curve([(-1.32, 0.52), (-0.7, 0.7), (0, 0.75), (0.5, 0.72), (0.86, 0.6)]), 0.5, posts=((-0.5, -0.4),), sidefrom=-0.8, sideto=0.62, bend=0.12, n=(6, 5, 7), pillar=0.05)
    s.join(cab)
    door(s, skin, [[(0.72, 0.24), (0.76, 0.52), (0.62, 0.79)], [(-0.36, 0.82), (-0.38, 0.5), (-0.3, 0.24)], [(0.72, 0.24), (-0.3, 0.23)]])
    # a bolt of lightning along the side
    B = [(0.98, 0.6), (0.36, 0.74), (0.42, 0.56), (-0.22, 0.7), (-0.14, 0.5), (-0.84, 0.72)]
    for w, c, k in ((0.125, '#15171d', 0.007), (0.075, '#fff6cf', 0.013), (0.026, '#2fb8ff', 0.019)):
        for a, b in zip(B, B[1:]):
            d = np.array(b) - np.array(a)
            d = d / np.linalg.norm(d) * w * 0.32
            both_line(s, skin, [tuple(np.array(a) - d), tuple(np.array(b) + d)], 'x+', w=w, colour=c, lift=k, step=0.04)
    roundel(s, skin, 3, 0.02, 0.42, 0.15, '#15171d', '#ffd43a')
    # bonnet
    both_patch(s, skin, [(0.1, 0.92), (0.44, 0.9), (0.4, 1.3), (0.1, 1.36)], 'y+', kind=TRIM, colour='#0a0b0e', lift=0.004, n=(6, 7), round=0.2)
    for i in range(4):
        both_line(s, skin, [(0.12, 0.98 + i * 0.09), (0.41, 0.96 + i * 0.09)], 'y+', w=0.02, colour='#3a3f49', lift=0.012)
    both_line(s, skin, [(0.7, 1.12), (0.52, 1.5), (0.2, 1.82)], 'y+', w=0.05, colour='#2fb8ff', lift=0.004)
    # face: two pop-eyes and an open mouth
    for x in (0.55,):
        s.both(Shape().box(0.32, 0.13, 0.22, (x, 0.76, 1.42), PAINT, W, (4, 0, 0), 0.03, 3).box(0.27, 0.085, 0.02, (x, 0.765, 1.535), HEAD, '#fff6dc', (4, 0, 0), 0.01))
    torn(s, skin, [(-0.62, 0.25), (0.62, 0.25), (0.52, 0.42), (-0.52, 0.42)], 'z+', round=0.15)
    s.box(0.7, 0.13, 0.04, (0, 0.33, 1.85), CHROME, '#7d8590', bevel=0.01)
    for i in range(4):
        s.box(0.68, 0.006, 0.05, (0, 0.285 + i * 0.03, 1.86), TRIM, '#3a3f49')
    splitter(s, 0.19, 1.84, 0.98, 0.34, 0.24)
    for x in (0.35,):
        s.both(Shape().tube([(x, 0.2, 1.98), (x, 0.4, 1.84)], 0.008, CHROME, S2, 5, n=1))
        s.both(Shape().box(0.02, 0.15, 0.3, (0.98, 0.27, 1.72), TRIM, K, bevel=0.006))
    # tail
    skin.patch(s, [(-0.66, 0.6), (0.66, 0.6), (0.7, 0.8), (-0.7, 0.8)], 'z-', TRIM, '#0b0c10', 0.004, (18, 5), 0.1)
    for x in (0.34, 0.57):
        s.both(Shape().ring(0.076, 0.01, (x, 0.705, -1.765 + (0.03 if x > 0.5 else 0)), TRIM, '#2a2e37', 'z', 20, 5).ball(0.068, (x, 0.705, -1.76 + (0.03 if x > 0.5 else 0)), TAIL, '#ff2a20', (1, 1, 0.35), 14))
    pipes(s, (0,), 0.42, -1.76, 0.085)
    under(s, -1.68, 0.3, 0.66, 7, 0.2)
    wing(s, 1.42, -1.72, 0.92, 0.34, (0.3,), kind=TRIM, colour='#17181d', end=0.3, foot=0.86, tilt=0.07)
    plate(s, 0.66, -1.79, True, 0.34)
    both_line(s, skin, [(0.84, 0.21), (-0.74, 0.215)], 'x+', w=0.08, colour=K, lift=0.024)
    mirrors(s, 0.7, 0.9, 0.52, 0.82, TRIM, '#17181d')
    s.tube([(-0.36, 1.14, -0.6), (-0.36, 0.95, -1.2)], 0.02, TRIM, '#2fb8ff', 6, n=1)
    s.box(1.3, 0.07, 2.5, (0, 0.22, 0), TRIM, K)
    return s, dict(wheels=[(0.865, r, zf, r, 0.25, 7), (0.87, r, zb, r, 0.27, 7)], seat=(0.32, -0.06, 0))


# ------------------------------------------------ racing wheels
def race_wheel(style):
    """7: white rally wheel, 8: gold wheel of thin spokes, 9: wide black one with a polished edge."""
    lip = {7: 0.74, 8: 0.8, 9: 0.72}[style]
    s = Shape()
    prof = [(-0.6, lip), (-0.86, lip + 0.03), (-1.0, (lip + 1) / 2), (-0.95, 0.965), (-0.74, 1.0), (-0.3, 1.0), (-0.26, 0.982), (0.26, 0.982), (0.3, 1.0), (0.74, 1.0), (0.95, 0.965), (1.0, (lip + 1) / 2), (0.86, lip + 0.03), (0.6, lip)]
    n = 32
    ang = np.linspace(0, 2 * math.pi, n + 1)
    s.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in prof] for a in ang], RUBBER, '#15171c', flip=True)
    alloy, k = {7: ('#f2efe6', TRIM), 8: ('#e0b04a', CHROME), 9: ('#1c1e25', TRIM)}[style]
    for side in (-1, 1):
        d = Shape()
        d.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in ((0.87, lip + 0.03), (0.8, lip), (0.5, lip - 0.03), (0.16, lip - 0.05))] for a in ang], CHROME if style != 7 else TRIM, '#dfe4ea' if style != 7 else alloy)
        # the red letters' ring on the tyre
        d.grid([[(x, math.sin(a) * r, math.cos(a) * r) for x, r in ((1.004, lip + 0.125), (1.004, lip + 0.095))] for a in ang], TRIM, '#d8322a' if style != 7 else '#ffc53a')
        d.cyl(lip - 0.05, 0.02, (0.16, 0, 0), TRIM, '#0b0c10', (0, 0, 90), seg=24)
        d.cyl(0.46, 0.05, (0.24, 0, 0), CHROME, '#6b727d', (0, 0, 90), seg=22)
        d.box(0.1, 0.26, 0.14, (0.3, 0.2, 0.32), TRIM, '#d8322a', bevel=0.03)
        m = {7: 6, 8: 10, 9: 5}[style]
        for i in range(m):
            a = i * 2 * math.pi / m
            for t in ((-0.1, 0.1) if style != 9 else (0,)):
                w = {7: (0.09, 0.07, 0.06), 8: (0.05, 0.035, 0.032), 9: (0.16, 0.1, 0.12)}[style]
                d.tube([(0.7, math.sin(a) * 0.12, math.cos(a) * 0.12), (0.64, math.sin(a + t) * 0.42, math.cos(a + t) * 0.42), (0.66, math.sin(a + t * 1.6) * (lip - 0.02), math.cos(a + t * 1.6) * (lip - 0.02))], w, k, alloy, 5, n=1, close=False)
        d.cyl(0.17, 0.12, (0.7, 0, 0), k, alloy, (0, 0, 90), seg=14, bevel=0.03)
        d.cyl(0.07, 0.06, (0.8, 0, 0), TRIM, '#2fb8ff' if style == 7 else '#d8322a', (0, 0, 90), seg=6)
        s.join(d, mirror=side < 0)
    return s, {}


base_cars.wheel = lambda st, old=base_cars.wheel: race_wheel(st) if st > 6 else old(st)
RACERS = dict(doel=(doel, 12000), ilish=(ilish, 12000), bagh=(bagh, 13000), shaheen=(shaheen, 12000), machranga=(machranga, 12000), wheel7=(lambda: race_wheel(7), 1150), wheel8=(lambda: race_wheel(8), 1250), wheel9=(lambda: race_wheel(9), 1000))
if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    out, names = a[0], a[1:] or list(RACERS)
    os.makedirs(out, exist_ok=True)
    for x in list(bpy.data.objects):
        bpy.data.objects.remove(x)
    paints = dict(doel='#e8483f', ilish='#2f9fd8', bagh='#f08a24', shaheen='#6a48e8', machranga='#f4c21e')
    for n in names:
        f, tris = RACERS[n]
        s, more = f()
        w = n.startswith('wheel')
        o = save(s, f'{out}/{n}.bin', ground=not w, tris=tris, more=more, angle=40 if not w else 34, soft=0.12)
        if '--look' in sys.argv and not w:
            objs = [o]
            for x, y, z, r, wd, st in more['wheels']:
                ws, _ = race_wheel(st)
                for sg in (1, -1):
                    q = Shape().join(ws)
                    q.v = [(p[0] * wd / 2 + sg * x, p[1] * r + y, p[2] * r + z) for p in q.v]
                    q = q.object('w')
                    q.data.shade_smooth()
                    q.data.set_sharp_from_angle(angle=0.6)
                    objs.append(q)
            picture(objs, f'{out}/{n}-a.jpg', paint=paints[n], eye=(-4.7, 2.1, 6.0), look=(0, 0.6, 0), size=(720, 416))
            picture(objs, f'{out}/{n}-b.jpg', paint=paints[n], eye=(5.6, 2.5, -5.2), look=(0, 0.6, 0), size=(720, 416))
            for q in objs[1:]:
                wipe(q)
        for x in list(bpy.data.objects):
            bpy.data.objects.remove(x)
