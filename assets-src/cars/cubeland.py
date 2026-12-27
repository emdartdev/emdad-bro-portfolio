"""The world of Cube & Friends: floating islands dressed with the toys of a Bangladeshi childhood. python cubeland.py <cubeland.dat> [--look <picture>]"""
import sys, os, tempfile, subprocess
from kit import *
from cubes import soft, rim, rnd

W, INK = '#ffffff', '#2a2140'
RED, YEL, BLU, GRN, CRM, TEA, PNK = '#e2342f', '#ffc93f', '#2f8fe0', '#2fae6a', '#fff1dc', '#2f9a94', '#ff7ab0'
BAM = ['#d9b45e', '#c8a04a', '#e2c274']
at = lambda r, y, a, z=1.0: (math.sin(a) * r, y, math.cos(a) * r * z)


def lathe(prof, seg=28, kind=TRIM, colour=W, pick=None, sq=2.0):
    """Turns a list of (radius, height), from the bottom up, around the y axis. `sq` above 2 makes it square."""
    q = lambda f: math.copysign(abs(f) ** (2 / sq), f)
    s = Shape()
    s.grid([[(r * q(math.sin(2 * math.pi * j / seg)), y, r * q(math.cos(2 * math.pi * j / seg))) for j in range(seg)] for r, y in prof], kind, colour, wrap=True, pick=pick)
    return s


def sheet(rows, colour=W, kind=TRIM, thick=.02, pick=None):
    """Cloth or paper with two sides."""
    s = Shape()
    s.grid(rows, kind, colour, pick=pick)
    p = np.array(rows, float)
    n = np.cross(np.gradient(p, axis=0), np.gradient(p, axis=1))
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
    s.grid((p - n * thick).tolist(), kind, colour, flip=True, pick=pick)
    s.grid((p + n * thick * 0).tolist(), kind, colour, pick=pick) if False else None
    return s


def bamboo(a, b, r, s=None, knots=4):
    s = s or Shape()
    a, b = np.array(a, float), np.array(b, float)
    s.tube([a, b], r, TRIM, BAM[0], 10, n=1)
    L = np.linalg.norm(b - a)
    for i in range(1, knots + 1):
        p, t = a + (b - a) * i / (knots + 1), (b - a) / L * .02
        s.tube([p - t, p + t], r * 1.16, TRIM, '#a8823a', 10, n=1)
    return s


# ---------- islands
def rock(seed, cols):
    """The underside of an island: 1 x 1 on top, 1 deep. It is stretched to size in the game."""
    lay = [(1.0, 0), (1.03, -.05), (.98, -.13), (.80, -.17), (.84, -.30), (.74, -.37), (.52, -.42), (.56, -.56), (.46, -.63), (.27, -.68), (.29, -.80), (.18, -.88), (.03, -1.0)]
    n = 30
    s, pts = Shape(), []
    for i, (r, y) in enumerate(lay):
        row = []
        for j in range(n):
            a = 2 * math.pi * j / n
            e = 2 / (7 - min(4.6, i * .6))
            q = lambda f: math.copysign(abs(f) ** e, f)
            k = 1 + (.0 if i < 1 else .05 + .10 * i / 12) * (math.sin(j * 1.9 + seed + i * .55) + .7 * math.sin(j * 3.3 + seed * 2 - i * .8))
            row.append((q(math.sin(a)) * r * .5 * k, y - (.03 * math.sin(j * 2.2 + seed) if i > 1 else 0), q(math.cos(a)) * r * .5 * k))
        pts.append(row)
    s.grid(pts[::-1], TRIM, W, wrap=True, pick=lambda i, j: (TRIM, cols[min(len(cols) - 1, (11 - i) // 2 if (i + j * 3) % 7 else min(len(cols) - 1, (11 - i) // 2 + 1))]))
    for i in range(7): # roots
        a = i * .9 + seed
        s.tube([at(.40, -.02, a), at(.47, -.16, a + .05), at(.36 + .06 * rnd(i), -.32 - .12 * rnd(i + 3), a + .12), at(.33, -.46 - .16 * rnd(i + 5), a + .06)], [.012, .009, .003], TRIM, '#6a4a34', 6, n=3)
    return s


rock1 = lambda: rock(1.3, ['#8a6248', '#7a5542', '#6a4a40', '#5c4240', '#4e3a42', '#44343f'])
rock2 = lambda: rock(4.1, ['#a87a56', '#956a4c', '#835c46', '#6e4e42', '#5b4340', '#4a3a40'])


def cloud(seed, n):
    s = Shape()
    for i in range(n):
        a, r = i * 2.4 + seed, .62 * math.sqrt((i + .3) / n)
        x, z = math.sin(a) * r * 1.5, math.cos(a) * r * .8
        k = (.42 - r * .32) * (.85 + .4 * rnd(i + seed))
        s.ball(k, (x, k * .62 + .05 * rnd(i * 3 + seed), z), TRIM, W, (1.15, .82, 1), 12)
    return s


# ---------- houses of the cube people
def house(wall, roof, door, kind):
    s = Shape().join(soft(1.9, 1.7, 1.8, y=.85, n=9, kind=TRIM, colour=wall, rows=16, seg=40))
    s.box(2.06, .16, 1.96, (0, .08, 0), TRIM, '#b98a62', bevel=.05)
    s.box(.56, .96, .08, (0, .62, .90), TRIM, door, bevel=.03).box(.66, .09, .11, (0, 1.13, .91), TRIM, CRM, bevel=.02).ball(.035, (.18, .62, .955), CHROME, YEL, seg=8)
    for e in (-1, 1):
        s.box(.06, 1.02, .11, (e * .32, .62, .91), TRIM, CRM, bevel=.02)
        s.box(.36, .36, .06, (e * .64, .98, .90), HEAD, '#ffdf9a', bevel=.02).box(.42, .05, .1, (e * .64, .78, .92), TRIM, CRM, bevel=.015).box(.03, .36, .08, (e * .64, .98, .91), TRIM, CRM).box(.36, .03, .08, (e * .64, .98, .91), TRIM, CRM)
        for i in range(3):
            s.ball(.06, (e * .64 - .11 + i * .11, .855, .96), TRIM, [PNK, YEL, RED][i], seg=8)
        s.box(.05, .4, .4, (e * .955, .95, 0), HEAD, '#ffdf9a', bevel=.02).box(.08, .05, .48, (e * .97, .73, 0), TRIM, CRM, bevel=.015)
    if kind == 0: # thatch
        for i, (w, y, h) in enumerate(((2.75, 1.72, .30), (2.35, 1.98, .28), (1.82, 2.22, .28), (1.2, 2.45, .28), (.55, 2.66, .26))):
            s.join(soft(w, h, w * .95, y=y, n=4.5, kind=TRIM, colour=[roof, '#c89a48', roof, '#d0a452', roof][i], rows=6, seg=40, taper=lambda v: 1 - .13 * v))
        for i in range(44):
            a = i / 44 * 6.283
            q = lambda f: math.copysign(abs(f) ** .44, f)
            s.box(.07, .16 + .06 * rnd(i), .05, (1.35 * q(math.sin(a)), 1.60, 1.28 * q(math.cos(a))), TRIM, ['#b8893c', '#d9b05a'][i % 2], (0, math.degrees(a), 0))
        s.ball(.09, (0, 2.82, 0), TRIM, RED, seg=10)
    elif kind == 1: # a tin roof
        for e in (-1, 1):
            rows = [[(x, 2.46 - .86 * u + .028 * math.cos(x * 26), e * 1.32 * u) for x in np.linspace(-1.3, 1.3, 40)] for u in (0, .5, 1)]
            s.join(sheet(rows if e < 0 else [r[::-1] for r in rows], roof, thick=-.03))
        for e in (-1, 1):
            g = s.verts([(e * .95, 1.66, -.9), (e * .95, 1.66, .9), (e * .95, 2.38, 0)])
            s.face([g, g + 2, g + 1] if e > 0 else [g, g + 1, g + 2], TRIM, wall)
        s.tube([(-1.32, 2.48, 0), (1.32, 2.48, 0)], .06, TRIM, CRM, 10, n=1)
        s.box(.26, .5, .26, (.6, 2.42, -.4), TRIM, '#c8705a', bevel=.02).box(.34, .08, .34, (.6, 2.68, -.4), TRIM, CRM, bevel=.02)
    else: # a dome like an upturned cup
        s.join(lathe([(1.18, 1.62), (1.22, 1.70), (1.12, 1.98), (.88, 2.28), (.52, 2.50), (.14, 2.60), (.001, 2.61)], 34, TRIM, roof, lambda i, j: (TRIM, roof if (j // 2) % 2 else CRM), 3.0))
        s.ring(1.13, .06, (0, 1.64, 0), TRIM, CRM, 'y', 40, 8).ball(.12, (0, 2.7, 0), TRIM, YEL, seg=12).tube([(0, 2.7, 0), (0, 3.2, 0)], .025, TRIM, INK, 6, n=1)
        s.join(sheet([[(.04 + x * .5, 3.16 - y * .28 + .03 * math.sin(x * 6), .02 * math.sin(x * 9)) for x in (0, .25, .5, .75, 1)] for y in (0, .5, 1)], RED, thick=.012))
    return s


house1 = lambda: house('#ffe2b8', '#dcae55', '#3f8a7a', 0)
house2 = lambda: house('#9fd8d2', '#e2705a', '#c8433a', 1)
house3 = lambda: house('#f7b8cc', '#e2577a', '#4a6ab8', 2)


# ---------- things in the way
def arch():
    """The gate at the end: bamboo, cloth, and marigolds."""
    s = Shape()
    for e in (-1, 1):
        for dx, dz in ((-.16, -.16), (.16, -.16), (-.16, .16), (.16, .16)):
            bamboo((e * 4.3 + dx, 0, dz), (e * 4.3 + dx * .5, 5.4, dz * .5), .085, s, 6)
        s.box(.85, .3, .85, (e * 4.3, .15, 0), TRIM, RED, bevel=.05).box(.98, .12, .98, (e * 4.3, .33, 0), TRIM, YEL, bevel=.04)
        for i in range(5):
            s.ring(.26, .05, (e * 4.3, .9 + i * .95, 0), TRIM, [RED, CRM][i % 2], 'y', 20, 7)
        for i in range(9): # a marigold string along the post
            s.ball(.12, (e * (3.92 - .05 * math.sin(i)), 5.0 - i * .36, .22), TRIM, ['#ff9a1f', '#ffc02e'][i % 2], (1, .8, 1), 8)
    bamboo((-4.9, 5.05, 0), (4.9, 5.05, 0), .10, s, 9)
    bamboo((-4.7, 6.25, 0), (4.7, 6.25, 0), .085, s, 9)
    for i in range(21):
        x = -4.2 + i * .42
        s.ball(.13, (x, 4.93 - .34 * abs(math.sin(i / 20 * math.pi * 3)), .1), TRIM, ['#ff9a1f', '#ffc02e'][i % 2], (1, .85, 1), 8)
    for i in range(16):
        x = -4.35 + i * .58
        g = s.verts([(x - .24, 6.2, .02), (x + .24, 6.2, .02), (x, 6.68, .02), (x - .24, 6.2, -.02), (x + .24, 6.2, -.02), (x, 6.68, -.02)])
        c = [RED, YEL, TEA, PNK][i % 4]
        s.face([g, g + 1, g + 2], TRIM, c)
        s.face([g + 5, g + 4, g + 3], TRIM, c)
    return s


def post():
    s = lathe([(.52, 0), (.55, .06), (.50, .14), (.36, .20), (.40, .34), (.33, .44), (.36, .60), (.30, .70), (.34, .84), (.24, .98), (.10, 1.05), (.001, 1.06)], 26, TRIM, W, lambda i, j: (TRIM, [RED, RED, YEL, CRM, TEA, YEL, RED, CRM, TEA, YEL, RED][i]))
    return s


def rod():
    """One metre of the arm of a turning bar, wrapped in cloth."""
    s = Shape()
    n = 10
    s.grid([[(i / n, math.cos(a) * .19, math.sin(a) * .19) for a in np.linspace(0, 2 * math.pi, 16, endpoint=False)] for i in range(n + 1)], TRIM, W, wrap=True, pick=lambda i, j: (TRIM, RED if (i * 1.6 + j) % 8 < 4 else CRM), flip=False)
    return s


def rodend():
    return Shape().ball(.27, (0, 0, 0), TRIM, YEL, (1, 1, 1), 16).ring(.19, .05, (-.14, 0, 0), TRIM, RED, 'x', 20, 8)


def mallet():
    """A padded drum that swings."""
    s = Shape()
    n, k = 30, 11
    for x0, x1, c in ((-.62, .62, None),):
        s.grid([[(x0 + (x1 - x0) * i / k, math.sin(a) * (.78 + .07 * math.sin(math.pi * i / k)), math.cos(a) * (.78 + .07 * math.sin(math.pi * i / k))) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for i in range(k + 1)], TRIM, W, wrap=True, flip=True, pick=lambda i, j: (TRIM, '#b8442f' if (j + (i if i < k / 2 else k - i)) % 6 < 3 else '#d8604a'))
    for e in (-1, 1):
        s.ball(.74, (e * .62, 0, 0), TRIM, CRM, (.24, 1, 1), 26).ring(.79, .085, (e * .62, 0, 0), TRIM, YEL, 'x', 36, 9).ball(.30, (e * .74, 0, 0), TRIM, INK, (.22, 1, 1), 18)
    s.ring(.86, .05, (0, 0, 0), TRIM, YEL, 'x', 36, 8)
    return s.cyl(.14, .3, (0, .92, 0), CHROME, '#8a90a0', seg=14, bevel=.02)


def frame():
    """What the drum hangs from: 9 wide, 6.4 high, the beam at y = 6."""
    s = Shape()
    for e in (-1, 1):
        for z in (-1, 1):
            bamboo((e * 4.5, 0, z * 1.0), (e * 4.2, 6.15, z * .12), .13, s, 6)
        bamboo((e * 4.42, 1.8, -.76), (e * 4.42, 1.8, .76), .08, s, 1)
    bamboo((-4.7, 6, 0), (4.7, 6, 0), .15, s, 10)
    for x in (-4.2, 0, 4.2):
        for i in range(4):
            s.ring(.17, .03, (x - .09 + i * .06, 6, 0), TRIM, '#8a5a34', 'x', 16, 6)
    return s


def rope():
    """One metre of rope, hanging down from y = 0."""
    s = Shape()
    for k in range(3):
        s.tube([(math.sin(i * .9 + k * 2.09) * .035, -i / 16, math.cos(i * .9 + k * 2.09) * .035) for i in range(17)], .036, TRIM, ['#b08a54', '#9a7444', '#c09a62'][k], 6, n=1)
    return s


def button(c, c2):
    s = lathe([(.001, -.028), (.25, -.028), (.265, -.035), (.30, -.055), (.345, -.035), (.36, 0), (.345, .035), (.30, .055), (.265, .035), (.25, .028), (.001, .028)], 30, PAINT, W)
    for x, y in ((-.09, -.09), (.09, -.09), (-.09, .09), (.09, .09)):
        for k in (-1, 1): s.cyl(.045, .012, (x, .032 * k, y), TRIM, INK, seg=12)
    for k in (-1, 1): s.box(.30, .025, .035, (0, .042 * k, 0), TRIM, c2, (0, 45, 0), .01, 1).box(.30, .025, .035, (0, .046 * k, 0), TRIM, c2, (0, -45, 0), .01, 1)
    t = Shape() # standing up, facing z
    t.join(s)
    t.v = [(x, -z, y) for x, y, z in t.v]
    return t


btn = lambda: button(W, CRM)


def ribbon():
    """One of the seven pieces of the ribbon: a rolled bow that shines."""
    s = Shape()
    for e in (-1, 1):
        s.join(sheet([[(e * (.03 + .42 * math.sin(math.pi * u)), .30 * math.sin(2 * math.pi * u) * .75, z) for z in (-.11, 0, .11)][::e] for u in np.linspace(.0, 1, 18)], W, PAINT, .03))
        s.join(sheet([[(e * (.05 + .22 * u), -.04 - .42 * u + .05 * math.sin(u * 7), z + .03 * math.sin(u * 6)) for z in (-.09, 0, .09)][::e] for u in np.linspace(0, 1, 10)], W, PAINT, .03))
    return s.ball(.12, (0, 0, 0), PAINT, '#e8e8e8', (1, 1, 1.15), 14)


def bucket():
    s = lathe([(.001, 0), (.26, 0), (.28, .02), (.36, .52), (.385, .55), (.36, .57), (.33, .54), (.32, .47), (.001, .47)], 28, CHROME, '#b8c0cc', lambda i, j: (PAINT, W) if i in (7,) else (CHROME, '#b8c0cc'))
    s.tube([(-.375, .5, 0), (-.30, .82, 0), (0, .95, 0), (.30, .82, 0), (.375, .5, 0)], .018, CHROME, '#8a92a0', 7, n=5)
    for a, l in ((.3, .30), (1.4, .16), (2.4, .24), (4.1, .34), (5.3, .2)):
        s.tube([at(.375, .55, a), at(.37, .55 - l * .5, a), at(.355, .55 - l, a)], [.05, .042, .04], PAINT, W, 8, n=3).ball(.045, at(.353, .55 - l, a), PAINT, W, (1, 1.3, .8), 8)
    return s


def fruit():
    """A jackfruit that rolls down the stairs. Radius 1."""
    s = Shape().ball(.94, (0, 0, 0), TRIM, '#8fa63a', (1.06, 1, 1), 24)
    n = 170
    for i in range(n):
        v = 1 - 2 * (i + .5) / n
        a, r = i * 2.39996, math.sqrt(1 - v * v)
        p = np.array([v * 1.06, math.sin(a) * r, math.cos(a) * r])
        s.cyl(.10, .13, tuple(p * .97), TRIM, ['#a8bc48', '#93a83a', '#bccb5a'][i % 3], (math.degrees(math.atan2(math.hypot(p[0], p[2]), p[1])) if False else 0, 0, 0), r2=.02, seg=5) if False else spike(s, p, i)
    return s.tube([(1.0, 0, 0), (1.18, .06, 0), (1.32, .16, .02)], [.09, .07, .08], TRIM, '#6a4a2a', 8, n=3)


def spike(s, p, i):
    u = p / np.linalg.norm(p)
    a = np.cross(u, [0, 0, 1.0] if abs(u[2]) < .9 else [1.0, 0, 0])
    a /= np.linalg.norm(a)
    b = np.cross(u, a)
    o = s.verts([p * .92 + (a * math.cos(q) + b * math.sin(q)) * .105 for q in np.linspace(0, 2 * math.pi, 5, endpoint=False)] + [p * 1.05])
    c = ['#a8bc48', '#93a83a', '#bccb5a'][i % 3]
    for j in range(5):
        s.face([o + j, o + (j + 1) % 5, o + 5], TRIM, c)
    return s


def drum():
    """The stage of the turning bars: a dhol lying flat. Radius 7, its skin at y = 0."""
    n = 64
    cols = lambda i, j: (TRIM, CRM) if i == 0 else (TRIM, '#e8a04a' if (j // 2) % 2 else '#f2e2c4') if i == 1 else (TRIM, CRM) if i == 2 else (TRIM, RED if (j // 2) % 2 else YEL) if i == 3 else (TRIM, '#f7e8cc') if i in (4, 5) else (TRIM, RED)
    s = Shape()
    rad = [.001, 1.0, 2.2, 3.3, 3.9, 5.2, 6.4, 6.75]
    s.grid([[at(r, 0, 2 * math.pi * j / n) for j in range(n)] for r in rad], TRIM, W, wrap=True, flip=False if False else True, pick=cols)
    s.join(lathe([(5.6, -2.2), (6.1, -2.0), (6.7, -1.1), (6.85, -.35), (7.0, -.30), (7.05, -.10), (6.98, 0), (6.75, .0)], n, TRIM, W, lambda i, j: (TRIM, ['#a8442f', '#a8442f', '#c8603f', '#d9a441', '#ffd05a', '#ffd05a', '#ffe08a'][i])))
    for i in range(24): # the cords that pull the skin tight
        a0, a1 = i / 24 * 6.283, (i + .5) / 24 * 6.283
        s.tube([at(7.02, -.25, a0), at(6.92, -1.0, a1), at(6.2, -2.0, a1 + .06)], .045, TRIM, CRM, 6, n=2).tube([at(7.02, -.25, a1 + .13), at(6.92, -1.0, a1), at(6.2, -2.0, a1 + .06)], .045, TRIM, CRM, 6, n=2)
    for i in range(12): # white petals, painted on the skin
        a = i / 12 * 6.283
        pts = [at(4.1 + .95 * u, .012, a + w) for u, w in ((0, 0), (.35, .09), (.7, .07), (1, 0), (.7, -.07), (.35, -.09))]
        o = s.verts(pts)
        s.face([o + k for k in range(6)], TRIM, '#e2705a' if i % 2 else TEA)
    return s


# ---------- the toy shelf
def lattu():
    """A wooden spinning top, as tall as three cubes."""
    s = lathe([(.001, 0), (.05, .04), (.06, .30), (.22, .42), (.75, .95), (1.02, 1.42), (1.05, 1.66), (.92, 1.90), (.60, 2.05), (.26, 2.12), (.22, 2.30), (.27, 2.42), (.20, 2.52), (.001, 2.54)], 34, TRIM, W, lambda i, j: (TRIM if i > 1 else CHROME, ['#a8b0bc', '#a8b0bc', '#a8b0bc', RED, YEL, TEA, CRM, RED, YEL, '#b87a42', '#b87a42', RED, RED][i]))
    for i in range(3):
        s.ring(1.045 - i * .008, .022, (0, 1.50 + i * .06, 0), TRIM, INK, 'y', 40, 6)
    return s


def boat():
    """A paper boat."""
    P = '#fbf7ee'
    s = Shape()
    L, H = 1.5, .62
    for e in (-1, 1):
        rows = [[(-L, H, 0), (-.75, 0, e * .02), (0, -.02, e * .02), (.75, 0, e * .02), (L, H, 0)], [(-L * .99, H * 1.0, e * .01), (-.72, H * .74, e * .50), (0, H * .70, e * .66), (.72, H * .74, e * .50), (L * .99, H * 1.0, e * .01)]]
        s.join(sheet(rows if e > 0 else [r[::-1] for r in rows], P, thick=.03))
        o = s.verts([(-.62, .30, e * .14), (.62, .30, e * .14), (0, 1.35, 0)])
        s.face([o, o + 1, o + 2] if e > 0 else [o + 2, o + 1, o], TRIM, '#eef2f8' if e > 0 else P)
        for i in range(5): # lines of the school notebook
            s.tube([(-.62 + i * .06, .50 + i * .14, e * (.115 - i * .021)), (.62 - i * .06 - .1 * i * 0, .50 + i * .14, e * (.115 - i * .021))], .006, TRIM, '#8ab0e0', 4, n=1) if i < 4 else None
    return s


def horse():
    """The clay horse from the fair, with painted rings."""
    c, r, y = '#c8683a', RED, YEL
    s = Shape()
    s.tube([(0, 1.05, -.62), (0, 1.12, -.2), (0, 1.12, .25), (0, 1.18, .52)], [.30, .33, .32, .30], TRIM, c, 20, n=5).ball(.30, (0, 1.05, -.62), TRIM, c, seg=16).ball(.31, (0, 1.16, .5), TRIM, c, seg=16)
    s.tube([(0, 1.22, .50), (0, 1.60, .74), (0, 1.98, .86)], [.25, .19, .17], TRIM, c, 18, n=5)
    s.tube([(0, 2.02, .82), (0, 1.94, 1.08), (0, 1.84, 1.30)], [.18, .15, .11], TRIM, c, 16, n=4).ball(.115, (0, 1.84, 1.30), TRIM, c, seg=12).ball(.18, (0, 2.02, .83), TRIM, c, seg=14)
    for e in (-1, 1):
        for z in (-.58, .46):
            s.tube([(e * .19, 1.0, z), (e * .22, .5, z), (e * .24, .02, z)], [.15, .115, .14], TRIM, c, 14, n=4).ring(.125, .03, (e * .235, .16, z), TRIM, y, 'y', 18, 7).ring(.12, .02, (e * .228, .34, z), TRIM, CRM, 'y', 18, 6)
        s.tube([(e * .10, 2.12, .78), (e * .13, 2.36, .76)], [.07, .02], TRIM, c, 9, n=1).ball(.045, (e * .155, 2.05, .95), TRIM, INK, seg=9).ball(.075, (e * .135, 2.05, .945), TRIM, CRM, (.6, 1, 1), 10)
    for i, (py, pz, rr) in enumerate(((1.36, .60, .235), (1.50, .69, .215), (1.64, .77, .20))):
        s.ring(rr, .03, (0, py, pz), TRIM, [y, CRM, r][i], 'y', 24, 7)
    for i in range(9):
        a = i / 8
        s.ball(.075, (0, 2.24 - a * 1.0, .72 - a * .30 - .10 * math.sin(a * 3)), TRIM, [INK, '#3a2a4a'][i % 2], (.6, 1, 1), 8)
    s.box(.70, .05, .62, (0, 1.44, -.12), TRIM, r, bevel=.02).ring(.345, .02, (0, 1.12, -.40), TRIM, y, 'z', 28, 6).ring(.345, .02, (0, 1.12, .16), TRIM, y, 'z', 28, 6)
    return s.tube([(0, 1.18, -.88), (0, 1.12, -1.10), (0, .72, -1.18)], [.06, .08, .02], TRIM, INK, 9, n=4)


def charki():
    """A paper pinwheel on a stick; the wheel is a part of its own."""
    return bamboo((0, 0, 0), (0, 3.0, 0), .055, None, 4).ball(.07, (0, 3.0, .08), TRIM, RED, seg=10)


def wheel():
    s = Shape()
    for i in range(6):
        a, b = i / 6 * 6.283, (i + 1) / 6 * 6.283
        c = [RED, YEL, TEA, PNK, BLU, GRN][i]
        rows = [[(math.cos(a + (b - a) * v * .92) * r * (1 - v * .12), math.sin(a + (b - a) * v * .92) * r * (1 - v * .12), .30 * r * (1 - v) ** 2 + .02) for v in (0, .25, .5, .75, 1)] for r in (.06, .5, 1.05)]
        s.join(sheet(rows, c, thick=.015))
    return s.ball(.10, (0, 0, .09), TRIM, CRM, seg=12)


def marble():
    s = Shape().ball(1, (0, 0, 0), GLASS, '#bfe6f0', seg=26)
    return s


def kite():
    """A fighting kite."""
    s = Shape()
    def cell(i, j):
        return (TRIM, [RED, YEL][(i > 2) ^ (j > 2)] if abs(i - 2.5) + abs(j - 2.5) > 1.2 else W)
    rows = [[((u + v) * .72, (v - u) * .72, .10 * math.cos((u + v) * 1.4)) for v in np.linspace(-1, 1, 7)] for u in np.linspace(-1, 1, 7)]
    s.join(sheet(rows, W, thick=.012, pick=cell))
    s.tube([(0, 1.44, .12), (0, -1.44, .12)], .022, TRIM, BAM[0], 6, n=1).tube([(-1.42, 0, .02), (-.7, .42, .12), (0, .56, .14), (.7, .42, .12), (1.42, 0, .02)], .02, TRIM, BAM[0], 6, n=4)
    g = s.verts([(-.34, -1.85, .1), (.34, -1.85, .1), (0, -1.36, .1), (-.34, -1.85, .085), (.34, -1.85, .085), (0, -1.36, .085)])
    s.face([g, g + 1, g + 2], TRIM, TEA)
    s.face([g + 5, g + 4, g + 3], TRIM, TEA)
    return s


def lantern():
    """A paper lantern that rises into the night."""
    s = lathe([(.44, 0), (.50, .06), (.62, .42), (.70, .82), (.66, 1.12), (.46, 1.34), (.12, 1.44), (.001, 1.45)], 20, HEAD, '#ff9a3a', lambda i, j: (HEAD, ['#ffe08a', '#ffd070', '#ffb84a', '#ff9a34', '#f58026', '#e06a20', '#d86020'][i]))
    return s.ring(.45, .03, (0, 0, 0), TRIM, '#a8703a', 'y', 24, 6).tube([(-.45, 0, 0), (.45, 0, 0)], .012, TRIM, '#8a5a34', 5, n=1).tube([(0, 0, -.45), (0, 0, .45)], .012, TRIM, '#8a5a34', 5, n=1).ball(.09, (0, .06, 0), HEAD, '#fff4c8', (1, 1.6, 1), 10)


def flag():
    s = bamboo((0, 0, 0), (0, 2.5, 0), .05, None, 4).ball(.075, (0, 2.54, 0), TRIM, YEL, seg=10)
    s.box(.5, .12, .5, (0, .06, 0), TRIM, RED, bevel=.03)
    rows = [[(.04 + x * 1.0, 2.44 - y * (.62 * (1 - x * .0)) - x * .02 + .05 * math.sin(x * 6), .07 * math.sin(x * 7 + y)) for x in np.linspace(0, 1, 9)] for y in (0, .5, 1)]
    return s.join(sheet(rows, W, PAINT, .012))


def fan():
    """The stand of a big hand-made wind machine, and its wheel apart."""
    s = Shape().box(1.5, .24, 1.3, (0, .12, 0), TRIM, '#8a5a3a', bevel=.05)
    for e in (-1, 1):
        s.tube([(e * .55, .2, -.1), (e * .16, 1.9, 0)], .09, TRIM, '#b87a42', 10, n=1)
    s.cyl(.28, .5, (0, 1.95, -.05), TRIM, RED, (90, 0, 0), seg=22, bevel=.05).ring(1.32, .07, (0, 1.95, .3), TRIM, YEL, 'z', 44, 8)
    for i in range(8):
        a = i / 8 * 6.283
        s.tube([(math.cos(a) * .24, 1.95 + math.sin(a) * .24, .1), (math.cos(a) * 1.32, 1.95 + math.sin(a) * 1.32, .3)], .025, CHROME, '#c8ccd4', 6, n=1)
    return s


def blades():
    s = Shape()
    for i in range(5):
        a = i / 5 * 6.283
        rows = [[(math.cos(a + (v - .5) * (.75 - r * .18)) * r, math.sin(a + (v - .5) * (.75 - r * .18)) * r, (v - .5) * .34) for v in (0, .33, .67, 1)] for r in (.12, .5, .85, 1.16)]
        s.join(sheet(rows, [TEA, CRM][i % 2] if i < 4 else YEL, thick=.02))
    return s.ball(.2, (0, 0, .04), TRIM, RED, (1, 1, .7), 16)


def matchbox():
    s = Shape().box(2.2, .8, 1.5, (0, .4, 0), TRIM, '#d8433a', bevel=.02, seg=1).box(2.0, .66, 1.44, (.55, .4, 0), TRIM, '#e8d8b8', bevel=.02, seg=1).box(2.22, .5, .02, (0, .4, .755), TRIM, '#5a3a34').box(1.5, .02, 1.0, (-.05, .81, 0), TRIM, YEL, bevel=.005, seg=1).ball(.32, (-.05, .82, 0), TRIM, RED, (1, .06, 1), 18)
    for i in range(5):
        s.box(1.3, .06, .06, (1.0 + .05 * i, .74 + .02 * (i % 2), -.5 + i * .24), TRIM, '#e8c890', (0, i * 5 - 10, 0)).ball(.065, (1.66 + .05 * i, .75, -.5 + i * .24 - (i * 5 - 10) * .011), TRIM, '#7a2a2a', seg=8)
    return s


def pencil():
    s = lathe([(.16, 0), (.20, .03), (.20, .26), (.185, .27), (.185, .40), (.20, .41), (.20, 3.1), (.06, 3.6), (.001, 3.75)], 6, TRIM, W, lambda i, j: (TRIM, [PNK, PNK, '#c8ccd4', '#c8ccd4', '#c8ccd4', TEA if j % 2 else '#268a84', '#f0d0a0', INK][i]))
    return s


def bunting():
    """Four metres of little flags on a sagging string, from (-2, 0) to (2, 0)."""
    s = Shape()
    y = lambda x: -.38 * (1 - (x / 2) ** 2)
    s.tube([(x, y(x), 0) for x in np.linspace(-2, 2, 13)], .014, TRIM, CRM, 5, n=1)
    for i in range(9):
        x = -1.76 + i * .44
        g = s.verts([(x - .16, y(x - .16), .008), (x + .16, y(x + .16), .008), (x, y(x) - .40, .008), (x - .16, y(x - .16), -.008), (x + .16, y(x + .16), -.008), (x, y(x) - .40, -.008)])
        c = [RED, YEL, TEA, PNK, BLU][i % 5]
        s.face([g + 2, g + 1, g], TRIM, c)
        s.face([g + 3, g + 4, g + 5], TRIM, c)
    return s


def signpost():
    s = bamboo((-.7, 0, 0), (-.7, 1.9, 0), .07, None, 3)
    bamboo((.7, 0, 0), (.7, 1.9, 0), .07, s, 3)
    return s.box(2.1, .92, .10, (0, 1.42, .06), TRIM, '#c8905a', bevel=.03).box(2.24, .1, .16, (0, 1.92, .06), TRIM, RED, bevel=.03)


def easel():
    """The great pot into which every colour goes."""
    s = lathe([(.001, 0), (.7, 0), (.95, .10), (1.35, .75), (1.42, 1.25), (1.22, 1.62), (1.05, 1.76), (1.12, 1.92), (1.24, 1.98), (1.12, 2.02), (1.0, 1.9), (.98, 1.72), (.001, 1.72)], 40, TRIM, W, lambda i, j: (PAINT, W) if i >= 11 else (TRIM, ['#a8542f', '#b86038', CRM if (j // 2) % 2 else '#b86038', '#b86038', RED if (j // 2) % 2 else CRM, '#b86038', '#b86038', '#a8542f', '#c8683f', '#c8683f', '#a8542f'][min(10, i)]))
    return s


things = {k: v for k, v in dict(rock1=rock1, rock2=rock2, cloud1=lambda: cloud(1, 11), cloud2=lambda: cloud(7, 8), house1=house1, house2=house2, house3=house3, arch=arch, post=post, rod=rod, rodend=rodend, mallet=mallet, frame=frame, rope=rope, btn=btn, ribbon=ribbon, bucket=bucket, fruit=fruit, drum=drum, lattu=lattu, boat=boat, horse=horse, charki=charki, vane=wheel, marble=marble, kite=kite, lantern=lantern, flag=flag, fan=fan, blades=blades, matchbox=matchbox, pencil=pencil, bunting=bunting, signpost=signpost, pot=easel).items()}
lots = {'house1': 3400, 'house2': 2600, 'house3': 2600, 'arch': 4200, 'horse': 3400, 'drum': 4200, 'cloud1': 1100, 'cloud2': 900, 'rock1': 900, 'rock2': 900, 'btn': 620, 'ribbon': 700, 'fruit': 1700, 'flag': 420, 'lantern': 460, 'rod': 330, 'frame': 1900, 'bunting': 260}

if __name__ == '__main__':
    out = sys.argv[1]
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    tmp = tempfile.mkdtemp()
    ob = {}
    for n, f in things.items():
        ob[n] = save(f(), f'{tmp}/{n}.bin', ground=False, tris=lots.get(n, 1700), soft=.3, reach=.6)
    if '--look' in sys.argv:
        size = {'arch': .32, 'drum': .24, 'frame': .3, 'house1': .8, 'house2': .8, 'house3': .8, 'rock1': 2, 'rock2': 2, 'btn': 2.5, 'ribbon': 2.2, 'bucket': 2, 'rod': 2, 'rodend': 3, 'horse': .8, 'lattu': .8, 'charki': .6, 'kite': .7, 'flag': .8, 'fan': .7, 'pencil': .55, 'signpost': .8, 'post': 1.6, 'bunting': .5, 'matchbox': .7, 'pot': .8, 'cloud1': 1.4, 'cloud2': 1.4, 'boat': .7}
        for i, (n, o) in enumerate(ob.items()):
            k = size.get(n, 1)
            o.scale = (k, k, k)
            o.location = (i % 9 * 2.7 - 10.8, 7.8 - i // 9 * 2.6 + (.6 if n in ('kite', 'vane', 'blades', 'marble', 'btn', 'ribbon', 'fruit', 'mallet') else 1.7 if n in ('rock1', 'rock2', 'rope', 'bunting') else 0), 0)
        picture(list(ob.values()), sys.argv[sys.argv.index('--look') + 1], '#ffc93f', eye=(-5, 9.5, 26), look=(0, 5.2, 0), size=(1800, 860), lens=36, tint=True)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py'), tmp, out], check=True)
