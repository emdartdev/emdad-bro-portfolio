"""Things of the old lanes for Goli Runner, made with kit.py.
python alley.py <out folder> [--look folder] [names]
x is left, y is up, z is the way the runner goes. Lanes are 2 m wide. PAINT takes the colour each copy is given."""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

RED, GOLD, CREAM, INK, TEAL, PINK, GREEN, BLUE = '#d8322a', '#ffc233', '#fff0d2', '#1c1a2a', '#1f8f86', '#e8327e', '#3f9f4a', '#2f7fc0'
WOOD = ('#a8743f', '#96652f', '#b98550')
CANE = ('#c89a55', '#b5843f', '#d8ae6a')
CLAY = ('#b8532f', '#a84a2a', '#c8653a')


def flower(s, p, r, c, eye=GOLD, axis='x', n=6, side=1):
    """A painted flower lying on a side ('x') or a front ('z') wall, or on a flat top ('y')."""
    def at(u, v, d):
        return (p[0] + d * side, p[1] + v, p[2] + u) if axis == 'x' else (p[0] + u, p[1] + v, p[2] + d * side) if axis == 'z' else (p[0] + u, p[1] + d, p[2] + v)
    flat = (.28, 1, 1) if axis == 'x' else (1, 1, .28) if axis == 'z' else (1, .28, 1)
    for k in range(n):
        a = k * 2 * math.pi / n
        s.ball(r * .46, at(math.cos(a) * r * .55, math.sin(a) * r * .55, 0), TRIM, c, flat, seg=7)
    s.ball(r * .3, at(0, 0, r * .08), TRIM, eye, flat, seg=7)


def wheel(s, x, y, z, r, spokes=14, w=.035):
    s.ring(r - .02, .024, (x, y, z), RUBBER, '#1a1a1e', 'x', 34, 7)
    s.ring(r - .05, .012, (x, y, z), CHROME, '#ffffff', 'x', 34, 6)
    s.cyl(.035, w * 2.4, (x, y, z), CHROME, '#ffffff', (0, 0, 90), seg=12)
    for k in range(spokes):
        a = k * math.pi * 2 / spokes
        b = a + (.32 if k % 2 else -.32)
        s.tube([(x + (.03 if k % 2 else -.03), y + math.sin(a) * .03, z + math.cos(a) * .03), (x, y + math.sin(b) * (r - .05), z + math.cos(b) * (r - .05))], .0045, CHROME, '#ffffff', 4, close=False, n=1)


def cycle(s, zf, F, y=.36):
    """The front half of a rickshaw or van: wheel, fork, saddle, bars, chain and bell."""
    wheel(s, 0, y, zf, y)
    s.both(Shape().tube([(.055, y, zf), (.06, .74, zf - .1), (.02, .92, zf - .15)], .017, CHROME, '#ffffff', 8, n=2))
    s.tube([(0, .74, zf - .08), (0, 1.02, zf - .2)], .026, PAINT, '#ffffff', 10, n=1)
    s.tube([(-.3, 1.03, zf - .42), (-.26, 1.07, zf - .22), (0, 1.03, zf - .18), (.26, 1.07, zf - .22), (.3, 1.03, zf - .42)], .014, CHROME, '#ffffff', 8, n=4)
    s.both(Shape().tube([(.3, 1.03, zf - .4), (.3, 1.025, zf - .53)], .021, RUBBER, RED, 8, n=1))
    s.tube([(0, .86, zf - .16), (0, .5, zf - .72), (0, .34, zf - .92)], .024, PAINT, '#ffffff', 9, n=2)
    s.tube([(0, .9, zf - .18), (0, .84, zf - .86)], .022, PAINT, '#ffffff', 9, n=1)
    s.tube([(0, .34, zf - .92), (0, .96, zf - .98)], .022, PAINT, '#ffffff', 9, n=1)
    s.ball(.13, (0, 1.0, zf - 1.0), RUBBER, '#5a3420', (.85, .42, 1.25), seg=16)
    s.cyl(.09, .03, (.05, .34, zf - .92), CHROME, '#ffffff', (0, 0, 90), seg=22)
    s.both(Shape().tube([(.05, .34, zf - .92), (.09, .24, zf - .84), (.17, .24, zf - .84)], .013, CHROME, '#ffffff', 7, n=1).box(.1, .022, .08, (.19, .24, zf - .84), RUBBER, INK, bevel=.006, seg=1))
    s.box(.02, .03, .95, (.05, .43, zf - 1.36), CHROME, '#c8c8c8', bevel=.005, seg=1)
    s.ball(.045, (.1, 1.09, zf - .22), CHROME, '#ffffff', (1, .7, 1), seg=14)
    s.cyl(.075, .09, (0, .92, zf - .02), CHROME, '#ffffff', (90, 0, 0), seg=18, bevel=.012)
    s.cyl(.062, .012, (0, .92, zf + .03), HEAD, '#fff2d0', (90, 0, 0), seg=16)
    # mudguard with a painted tongue
    for k in range(9):
        a = math.radians(28 + k * 15)
        s.box(.1, .014, .105, (0, y + math.sin(a) * (y + .045), zf - math.cos(a) * (y + .045)), TRIM, (F, GOLD)[k % 2], (90 - math.degrees(a) + 90, 0, 0), bevel=.004, seg=1)


def rick():
    """A cycle rickshaw of Dhaka: painted hood, tassels, a seat in two colours and a picture on the back."""
    s = Shape()
    cycle(s, 1.28, RED)
    for e in (1, -1):
        wheel(s, .53 * e, .37, -.52, .37, 16)
    s.cyl(.02, 1.1, (0, .37, -.52), CHROME, '#ffffff', (0, 0, 90), seg=10)
    s.both(Shape().tube([(.38, .52, -1.0), (.38, .5, .1), (.24, .5, .36), (0, .5, .42)], .024, PAINT, '#ffffff', 8, n=3))
    # floor, seat box and seat
    s.box(.84, .05, .52, (0, .54, -.0), TRIM, WOOD[1], bevel=.012)
    s.box(.86, .3, .56, (0, .71, -.52), PAINT, '#ffffff', bevel=.03)
    for k in range(5):
        flower(s, (-.32 + k * .16, .72, -.235), .065, (CREAM, PINK, GOLD, CREAM, PINK)[k], RED, 'z')
    s.box(.92, .12, .52, (0, .92, -.5), HEAD, '#c8322a', bevel=.05, seg=3)
    s.box(.94, .035, .54, (0, .87, -.5), HEAD, GOLD, bevel=.012)
    s.box(.92, .46, .1, (0, 1.16, -.78), HEAD, '#c8322a', (-10, 0, 0), bevel=.045, seg=3)
    for x in (-.3, 0, .3):
        for y in (1.06, 1.24):
            s.ball(.018, (x, y, -.71 - (y - 1.06) * .18), CHROME, '#ffffff', seg=8)
    # wings over the back wheels
    for e in (1, -1):
        for k in range(11):
            a = math.radians(12 + k * 15.6)
            s.box(.17, .016, .13, (.54 * e, .37 + math.sin(a) * .43, -.52 - math.cos(a) * .43), PAINT if k % 2 else TRIM, '#ffffff' if k % 2 else GOLD, (180 - math.degrees(a) + 0, 0, 0), bevel=.004, seg=1)
        flower(s, (.63 * e, .84, -.52), .07, PINK, GOLD, 'x', side=e)
    # the hood: ribs and a cloth in panels
    hoop = lambda t: [(math.cos(a) * .53, 1.02 + max(0, math.sin(a)) ** .72 * (.92 - t * .05), 0) for a in np.linspace(0, math.pi, 23)]
    turns = [(-1.02, -.1), (-.95, .12), (-.62, .32), (-.2, .4), (.14, .34)]
    rows = []
    for i, t in enumerate(np.linspace(0, 1, 21)):
        z = -.96 + t * 1.02
        lift = math.sin(t * math.pi) * .05
        fold = abs(math.sin(t * math.pi * 5)) * .026
        rows.append([(x * (1 + fold * .8), 1.0 + (y - 1.02) * (1 + fold) * (.9 + .1 * math.sin(min(1, t * 1.6) * 1.57)) + lift, z + (.12 * (1 - (y - 1.02) / .92)) * (1 if t > .5 else -.3) * 0) for x, y, _ in hoop(0)])
    cols = (BLUE, '#ffffff', PINK, GOLD, TEAL)
    s.grid(rows, flip=False, pick=lambda i, j: (PAINT, '#ffffff') if (i // 4) % 2 == 0 else (TRIM, (GOLD, PINK)[(i // 8) % 2]))
    s.grid([[(x * .975, 1.0 + (y - 1.0) * .975, z) for x, y, z in r] for r in rows], flip=True, pick=lambda i, j: (TRIM, '#7a3a2a'))
    for i in (0, 4, 8, 12, 16, 20):
        s.tube([(x * 1.012, 1.0 + (y - 1.0) * 1.012, z) for x, y, z in rows[i]], .012, CHROME, '#ffffff', 6, close=False, n=1)
    for e in (1, -1):
        for zz, c in ((-.72, CREAM), (-.22, CREAM)):
            flower(s, (.545 * e, 1.42, zz), .1, c, RED, 'x', side=e)
    # tassels along the front edge and a crown
    fr = rows[-1]
    for k in range(2, 21, 2):
        x, y, z = fr[k]
        s.tube([(x, y - .01, z + .02), (x * 1.0, y - .13, z + .035)], .012, TRIM, (RED, GOLD, GREEN)[k // 2 % 3], 6, n=1)
        s.ball(.022, (x, y - .02, z + .025), TRIM, CREAM, seg=7)
    # the back board: a painted lake with a boat and a sun
    s.box(.98, .5, .035, (0, .74, -1.02), TRIM, GOLD, bevel=.012)
    s.box(.9, .42, .02, (0, .74, -1.04), TRIM, '#3fa0d8', bevel=.004)
    s.box(.9, .15, .022, (0, .605, -1.043), TRIM, '#2f8f5a', bevel=.004)
    s.cyl(.085, .012, (-.22, .86, -1.052), TRIM, '#ff7a2e', (90, 0, 0), seg=20)
    s.tube([(-.05, .68, -1.055), (.07, .64, -1.058), (.22, .64, -1.058), (.34, .69, -1.055)], .024, TRIM, '#5a2f1a', 7, n=3)
    s.box(.16, .16, .012, (.13, .76, -1.055), TRIM, CREAM, (0, 0, 8), bevel=.004, seg=1)
    for k in range(3):
        s.ball(.05, (-.36 + k * .09, .66 + (k % 2) * .02, -1.05), TRIM, '#1f6f3a', (1, 1.3, .3), seg=8)
    s.both(Shape().cyl(.035, .02, (.42, .5, -1.05), TAIL, '#ff2a20', (90, 0, 0), seg=14))
    return s


def pots():
    """A flat cycle van with a mountain of shining cooking pots."""
    s, R = Shape(), np.random.default_rng(3)
    cycle(s, 1.75, BLUE)
    for e in (1, -1):
        wheel(s, .66 * e, .37, -.55, .37, 16)
    s.cyl(.022, 1.36, (0, .37, -.55), CHROME, '#ffffff', (0, 0, 90), seg=10)
    s.both(Shape().box(.06, .09, 2.1, (.5, .6, -.5), PAINT, '#ffffff', bevel=.01))
    for k in range(9):
        s.box(1.5, .04, .215, (0, .67, -1.46 + k * .235), RUBBER, WOOD[k % 3], bevel=.008, seg=1)
    for e in (1, -1):
        for z in (-1.5, -.5, .45):
            s.box(.05, .5, .05, (.72 * e, .92, z), RUBBER, CANE[1], bevel=.01, seg=1)
        s.box(.04, .06, 2.0, (.72 * e, 1.12, -.52), RUBBER, CANE[2], bevel=.01, seg=1)

    def pot(x, y, z, r, tip=0, turn=0, lid=True):
        q = Shape()
        pr = [(r * .5, 0), (r * .92, r * .18), (r, r * .5), (r * .93, r * .86), (r * .8, r * .98), (r * .84, r * 1.04), (r * .96, r * 1.07)]
        n = 24
        q.grid([[(math.cos(a) * w, h, math.sin(a) * w) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for w, h in pr], wrap=True, flip=True, pick=lambda i, j: (CHROME, '#f4f4f4'))
        q.cyl(r * .5, .01, (0, .005, 0), CHROME, '#d8d8d8', seg=18)
        if lid:
            q.cyl(r * .9, .02, (0, r * 1.07, 0), CHROME, '#ffffff', seg=24, bevel=.006)
            q.ball(r * .13, (0, r * 1.15, 0), CHROME, '#ffffff', seg=10)
        a, b = math.radians(tip), math.radians(turn)
        for i, (px, py, pz) in enumerate(q.v):
            py, pz = py * math.cos(a) - pz * math.sin(a), py * math.sin(a) + pz * math.cos(a)
            px, pz = px * math.cos(b) + pz * math.sin(b), -px * math.sin(b) + pz * math.cos(b)
            q.v[i] = (px + x, py + y, pz + z)
        s.join(q)
    for i in range(3):
        for j in range(2):
            pot(-.34 + j * .68, .69, -1.16 + i * .62, .32, 0, 0, True)
    for i in range(2):
        for j in range(2):
            pot(-.32 + j * .64, 1.07, -.85 + i * .62, .27, 0, 0, True)
    for i in range(2):
        pot(.02, 1.4, -.86 + i * .58, .24, 0, 0, True)
    pot(0, 1.67, -.56, .19)
    for k in range(7):
        a = k * 1.7
        s.tube([(math.copysign(.76, (k % 2) - .5), 1.05, -1.35 + k * .28), (math.copysign(.8, (k % 2) - .5), .84, -1.35 + k * .28)], .008, RUBBER, CREAM, 5, n=1)
        s.cyl(.12, .03, (math.copysign(.8, (k % 2) - .5), .84, -1.35 + k * .28), CHROME, '#ffffff', (0, 0, 90), seg=18, bevel=.01)
    s.tube([(-.72, 1.1, -1.5), (-.4, 1.52, -1.0), (0, 1.9, -.56), (.4, 1.52, -.1), (.72, 1.1, .4)], .012, RUBBER, '#d8b050', 6, n=5)
    s.tube([(.72, 1.1, -1.5), (.4, 1.52, -1.0), (0, 1.91, -.56), (-.4, 1.52, -.1), (-.72, 1.1, .4)], .012, RUBBER, '#d8b050', 6, n=5)
    s.box(1.4, .2, .03, (0, .56, -1.6), PAINT, '#ffffff', bevel=.01)
    for k in range(5):
        flower(s, (-.52 + k * .26, .56, -1.625), .075, (CREAM, GOLD)[k % 2], RED, 'z', side=-1)
    return s


def tong():
    """A tea stall on wheels, with a kettle, glasses, biscuit jars and bananas."""
    s = Shape()
    for e in (1, -1):
        for z in (-.42, .42):
            s.box(.07, 1.95, .07, (.7 * e, 1.0, z), RUBBER, WOOD[1], bevel=.012)
        wheel(s, .77 * e, .26, 0, .26, 10)
    s.box(1.46, .72, .92, (0, .62, 0), PAINT, '#ffffff', bevel=.02)
    for z in (-1, 1):
        for k in range(6):
            s.box(.21, .6, .025, (-.575 + k * .23, .62, .47 * z), TRIM, (CREAM, '#ffffff')[0] if k % 2 else RED, bevel=.006, seg=1)
        for k in range(3):
            flower(s, (-.46 + k * .46, .64, .487 * z), .11, GOLD, RED, 'z', side=z)
    s.box(1.62, .06, 1.1, (0, 1.01, 0), RUBBER, WOOD[2], bevel=.014)
    # a curved tin roof in stripes
    n = 15
    for k in range(n):
        t = (k + .5) / n - .5
        s.box(1.9 / n + .004, .03, 1.5, (t * 1.9, 2.06 + .2 * (1 - (t * 2) ** 2), 0), TRIM, (RED, CREAM)[k % 2], (0, 0, -t * 48), bevel=.006, seg=1)
    for z in (-1, 1):
        for k in range(13):
            s.ball(.075, (-.9 + k * .15, 2.0 + .19 * (1 - ((k - 6) / 6.4) ** 2), .76 * z), TRIM, (GOLD, TEAL, PINK)[k % 3], (1, 1, .22), seg=9)
    # kettle on a stove
    s.cyl(.17, .16, (.42, 1.12, .1), RUBBER, '#5a4a44', seg=20, bevel=.015)
    s.cyl(.12, .02, (.42, 1.205, .1), TAIL, '#ff6a20', seg=16)
    s.ball(.17, (.42, 1.34, .1), CHROME, '#ffffff', (1, .82, 1), seg=22)
    s.cyl(.06, .04, (.42, 1.49, .1), CHROME, '#ffffff', seg=14, bevel=.01)
    s.ball(.02, (.42, 1.53, .1), RUBBER, INK, seg=8)
    s.tube([(.56, 1.32, .1), (.66, 1.36, .1), (.7, 1.46, .1)], .02, CHROME, '#ffffff', 8, n=3)
    s.tube([(.3, 1.42, .1), (.32, 1.58, .1), (.52, 1.58, .1), (.54, 1.42, .1)], .012, RUBBER, INK, 6, n=3)
    for k in range(6):
        s.cyl(.032, .09, (-.02 + (k % 3) * .1, 1.085, -.3 + (k // 3) * .11), HEAD, '#c8642a', r2=.04, seg=12)
        s.cyl(.036, .02, (-.02 + (k % 3) * .1, 1.13, -.3 + (k // 3) * .11), HEAD, '#fff4e0', r2=.041, seg=12)
    for k, c in enumerate(('#e8b04a', '#c87a3a', '#f0d08a')):
        s.cyl(.1, .24, (-.55 + k * .23, 1.16, .26), HEAD, c, seg=18, bevel=.02)
        s.cyl(.085, .04, (-.55 + k * .23, 1.3, .26), TRIM, RED, seg=16, bevel=.008)
    for b in range(2):
        for k in range(9):
            a = k / 8 * 2.6 - 1.3
            s.tube([(-.5 + b * .5 + math.sin(a) * .03, 1.94, -.5 * (1 if b else -1)), (-.5 + b * .5 + math.sin(a) * .13, 1.84, -.5 * (1 if b else -1)), (-.5 + b * .5 + math.sin(a) * .15, 1.7, -.5 * (1 if b else -1))], .024, TRIM, GOLD if k % 3 else '#d8c83a', 6, n=2)
    return s


def cloth():
    """A line of washing between two bamboo poles, low enough to slide under."""
    s = Shape()
    for e in (1, -1):
        s.tube([(.93 * e, 0, 0), (.95 * e, 1.1, .01), (.93 * e, 2.3, -.02)], .038, RUBBER, CANE[1], 9, n=2)
        for y in (.4, .85, 1.3, 1.75, 2.15):
            s.ring(.04, .008, (.94 * e, y, 0), RUBBER, '#8a6430', 'y', 14, 5)
        s.cyl(.13, .16, (.93 * e, .08, 0), RUBBER, '#9a938a', r2=.09, seg=14, bevel=.02)
    s.tube([(-.93, 2.14, 0), (-.4, 2.08, 0), (.1, 2.06, 0), (.93, 2.14, 0)], .01, RUBBER, '#f2e6c8', 6, n=4)

    def sheet(x0, x1, y1, y0, col, sway, hem=None, dots=None):
        nx, ny = 16, 11
        rows = []
        for i in range(ny + 1):
            t = i / ny
            rows.append([(x0 + (x1 - x0) * j / nx, y1 - .03 * math.sin(j / nx * math.pi) - (y1 - y0) * t, .015 + math.sin(j / nx * 12.5 + sway) * (.02 + .055 * t) + .05 * t * math.sin(sway + t * 2)) for j in range(nx + 1)])
        pk = lambda i, j: hem if hem and (i >= ny - 2 or i == 0) else (dots if dots and (i % 3 == 1 and j % 4 == 1) else col)
        s.grid(rows, flip=True, pick=pk)
        s.grid([[(a, b, c - .012) for a, b, c in r] for r in rows], pick=pk)
        for x in (x0 + .06, (x0 + x1) / 2, x1 - .06):
            s.box(.022, .075, .035, (x, y1 + .01, .01), TRIM, (RED, GOLD, BLUE)[int(abs(x * 10)) % 3], bevel=.005, seg=1)
    sheet(-.86, -.05, 2.08, 1.04, (PAINT, '#ffffff'), .4, (TRIM, GOLD), (TRIM, CREAM))
    sheet(.52, .88, 2.1, 1.22, (TRIM, CREAM), 2.1, (TRIM, RED))
    # a small shirt
    q = Shape()
    body = [(-.16, .02), (.16, .02), (.17, -.5), (-.17, -.5)]
    rows = []
    for i in range(9):
        t = i / 8
        w = .15 + .035 * t + (.05 if i == 1 else 0)
        rows.append([(.24 + w * (j / 10 * 2 - 1), 2.05 - t * .72, .02 + math.sin(j * .9 + 1) * .03 * t) for j in range(11)])
    for f, d in ((True, 0), (False, -.03)):
        s.grid([[(a, b, c + d) for a, b, c in r] for r in rows], flip=f, pick=lambda i, j: (TRIM, '#3f9fd8') if i % 3 else (TRIM, CREAM))
    for e in (1, -1):
        s.tube([(.24 + .14 * e, 2.0, .005), (.24 + .27 * e, 1.88, .01), (.24 + .3 * e, 1.74, .02)], .06, TRIM, '#3f9fd8', 8, n=3)
    return s


def bamboo():
    """Painters' scaffolding: planks on bamboo with paint tins. Low enough to slide under."""
    s = Shape()
    for e in (1, -1):
        for z in (-.4, .4):
            s.tube([(.92 * e, 0, z), (.9 * e, 2.5, z * .94)], .036, RUBBER, CANE[1 if z > 0 else 0], 9, n=1)
            for y in (.5, .95, 1.5, 1.95):
                s.ring(.038, .008, (.915 * e, y, z), RUBBER, '#8a6430', 'y', 12, 5)
        s.tube([(.92 * e, .35, -.4), (.92 * e, 1.05, .4)], .024, RUBBER, CANE[2], 7, n=1)
        s.tube([(.92 * e, 1.12, -.56), (.92 * e, 1.12, .56)], .032, RUBBER, CANE[2], 8, n=1)
    for z in (-.42, .42):
        s.tube([(-1.02, 1.1, z), (1.02, 1.12, z)], .034, RUBBER, CANE[0], 8, n=1)
        s.tube([(-1.0, 1.72, z), (1.0, 1.74, z)], .026, RUBBER, CANE[2], 8, n=1)
        for e in (1, -1):
            for k in range(4):
                s.ring(.052, .01, (.92 * e, 1.08 + k * .02, z), RUBBER, '#5a4a30', 'y', 12, 5)
    for k in range(4):
        s.box(1.86, .04, .2, (0, 1.17, -.33 + k * .22), RUBBER, WOOD[k % 3], (0, (k - 1.5) * .8, 0), bevel=.008, seg=1)
    for x, z, c in ((-.5, .1, RED), (-.16, -.12, TEAL), (.45, .08, GOLD)):
        s.cyl(.12, .24, (x, 1.31, z), CHROME, '#d8dce0', seg=20, bevel=.01)
        s.cyl(.108, .012, (x, 1.43, z), HEAD, c, seg=18)
        s.tube([(x + .11, 1.42, z), (x + .13, 1.3, z + .02), (x + .115, 1.22, z + .01)], .022, HEAD, c, 7, n=3)
        s.tube([(x - .12, 1.4, z), (x, 1.56, z), (x + .12, 1.4, z)], .006, CHROME, '#ffffff', 5, n=4)
    s.tube([(.45, 1.44, .08), (.6, 1.68, .0)], .014, RUBBER, WOOD[2], 7, n=1)
    s.box(1.7, .52, .02, (0, 1.98, -.42), PAINT, '#ffffff', bevel=.004)
    for k in range(3):
        flower(s, (-.5 + k * .5, 1.98, -.435), .15, CREAM, GOLD, 'z', side=-1)
    return s


def kolshi():
    """Clay water pots in rings of straw. One jump."""
    s = Shape()
    pr = [(.06, 0), (.17, .05), (.255, .17), (.27, .27), (.22, .38), (.12, .45), (.085, .5), (.1, .54), (.14, .565), (.13, .575), (.085, .55)]
    for i, (x, z, k, c) in enumerate(((-.62, .02, 1.0, 0), (0, -.05, 1.1, 1), (.62, .03, .98, 2))):
        s.ring(.17 * k, .045, (x, .04, z), RUBBER, '#d8b45a', 'y', 24, 7)
        for a in range(10):
            s.tube([(x + math.cos(a * .63) * .2 * k, .05, z + math.sin(a * .63) * .2 * k), (x + math.cos(a * .63 + .2) * .27 * k, .02, z + math.sin(a * .63 + .2) * .27 * k)], .008, RUBBER, '#e8c86a', 4, n=1)
        s.grid([[(x + math.cos(t) * w * k, .05 + h * k, z + math.sin(t) * w * k) for t in np.linspace(0, 2 * math.pi, 26, endpoint=False)] for w, h in smooth_row(pr, 2)], wrap=True, flip=True, pick=lambda a, b, c=c: (RUBBER, CREAM) if a in (9, 10) and b % 2 else (RUBBER, CLAY[c]))
        s.cyl(.08 * k, .01, (x, .05 + .52 * k, z), RUBBER, '#3a1c12', seg=14)
        for t in range(9):
            a = t * .698
            s.ball(.022, (x + math.cos(a) * .262 * k, .05 + .27 * k, z + math.sin(a) * .262 * k), RUBBER, CREAM, seg=6)
    return s


def coop():
    """A low cane coop of chickens. One jump."""
    s = Shape()
    n = 30
    s.box(1.5, .05, .72, (0, .05, 0), RUBBER, WOOD[1], bevel=.01)
    for k in range(17):
        x = -.72 + k * .09
        s.tube([(x, .06, -.33), (x, .42, -.32), (x, .58, 0), (x, .42, .32), (x, .06, .33)], .013, RUBBER, CANE[k % 3], 6, n=3)
    for y, z in ((.2, .335), (.36, .33), (.2, -.335), (.36, -.33), (.515, .17), (.515, -.17), (.585, 0)):
        s.tube([(-.76, y, z), (.76, y, z)], .015, RUBBER, CANE[1], 6, n=1)
    for e in (1, -1):
        for k in range(5):
            s.box(.018, .44 - abs(k - 2) * .05, .022, (.74 * e, .28, -.24 + k * .12), RUBBER, CANE[0], bevel=.004, seg=1)
    for x, z, c, h in ((-.45, .05, '#fff4e4', 1), (-.08, -.06, '#c8642a', -1), (.32, .04, '#fff4e4', 1), (.58, -.05, '#8a4a22', -1)):
        s.ball(.14, (x, .24, z), RUBBER, c, (.82, .84, 1.1), seg=14)
        s.ball(.065, (x, .42, z + .1 * h), RUBBER, c, (1, 1.15, 1), seg=12)
        s.ball(.03, (x, .5, z + .1 * h), TRIM, RED, (.4, 1, 1.3), seg=8)
        s.cyl(.02, .06, (x, .415, z + .18 * h), TRIM, GOLD, (90 * h, 0, 0), r2=.002, seg=8)
        for e in (1, -1):
            s.ball(.012, (x + .05 * e, .435, z + .13 * h), TRIM, INK, seg=6)
        s.ball(.09, (x, .3, z - .15 * h), RUBBER, c, (.5, 1, .8), seg=10)
    return s


def bench():
    """A tea bench with glasses left on it. One jump."""
    s = Shape()
    for z in (-.12, .12):
        s.box(1.66, .05, .2, (0, .48, z), RUBBER, WOOD[0 if z > 0 else 2], bevel=.012)
    for e in (1, -1):
        for z in (-.15, .15):
            s.box(.07, .47, .06, (.66 * e, .235, z), RUBBER, WOOD[1], (z * 40, 0, 0), bevel=.01, seg=1)
        s.box(.05, .05, .3, (.66 * e, .2, 0), RUBBER, WOOD[1], bevel=.008, seg=1)
    s.box(1.3, .05, .04, (0, .2, 0), RUBBER, WOOD[1], bevel=.008, seg=1)
    for x, z in ((-.5, .08), (-.36, -.06), (.3, .04)):
        s.cyl(.034, .09, (x, .55, z), HEAD, '#c8642a', r2=.042, seg=12)
        s.cyl(.04, .02, (x, .6, z), HEAD, CREAM, r2=.043, seg=12)
    s.box(.34, .012, .24, (.05, .512, 0), RUBBER, '#ece4d0', (0, 14, 0), bevel=.002, seg=1)
    for k in range(5):
        s.box(.24, .003, .012, (.05, .52, -.07 + k * .035), RUBBER, '#7a7a80', (0, 14, 0), seg=1)
    s.ball(.12, (.56, .55, -.02), PAINT, '#ffffff', (1.2, .35, 1), seg=14)
    return s


def chowki():
    """A wide market bench, 3 m long, to run along: planks on top and a cloth with a fringe on its sides."""
    s = Shape()
    for k in range(8):
        s.box(.205, .06, 3.0, (-.735 + k * .21, .97, 0), RUBBER, WOOD[(k * 2 + 1) % 3], bevel=.012, seg=1)
    for z in (-1.1, 0, 1.1):
        s.box(1.6, .07, .09, (0, .9, z), RUBBER, WOOD[1], bevel=.01, seg=1)
        for e in (1, -1):
            s.box(.09, .9, .09, (.7 * e, .45, z), RUBBER, WOOD[1], bevel=.012, seg=1)
    for e in (1, -1):
        nz, ny = 46, 6
        rows = [[(e * (.845 + .035 * math.sin(j * .82) * (i / ny) + .02), .98 - .56 * i / ny, -1.5 + 3.0 * j / nz) for j in range(nz + 1)] for i in range(ny + 1)]
        pk = lambda i, j: (TRIM, GOLD) if i == 0 or i == ny - 1 else (PAINT, '#ffffff') if (j // 6) % 2 else (TRIM, CREAM)
        s.grid(rows, flip=e < 0, pick=pk)
        s.grid([[(x - .01 * e, y, z) for x, y, z in r] for r in rows], flip=e > 0, pick=pk)
        for k in range(20):
            s.ball(.032, (e * .87, .4, -1.43 + k * .15), TRIM, (RED, GOLD, GREEN)[k % 3], (.7, 1.5, .7), seg=7)
    return s


def ramp():
    """Planks leading up to the bench, 2.4 m long."""
    s = Shape()
    a = math.atan2(1.0, 2.4)
    for k in range(6):
        s.box(.26, .05, 2.62, (-.665 + k * .266, .49, 0), RUBBER, WOOD[k % 3], (-math.degrees(a), 0, 0), bevel=.012, seg=1)
    for k in range(8):
        t = (k + .5) / 8
        s.box(1.6, .03, .05, (0, .04 + t * 1.0, -1.2 + t * 2.4), RUBBER, CANE[2], (-math.degrees(a), 0, 0), bevel=.008, seg=1)
    for e in (1, -1):
        s.tube([(.7 * e, .02, .3), (.7 * e, .6, .32)], .035, RUBBER, CANE[1], 8, n=1)
        s.tube([(.7 * e, .02, .95), (.7 * e, .86, .97)], .035, RUBBER, CANE[1], 8, n=1)
        for z in (-1.1, 1.0):
            s.ball(.05, (.74 * e, .12 + (z + 1.2) / 2.4, z), TRIM, RED, seg=9)
    return s


def drum():
    """A steel drum that rolls. It turns around x."""
    s = Shape()
    pr = [(.0, -.62), (.38, -.62), (.42, -.6), (.4, -.56), (.4, -.24), (.425, -.21), (.4, -.18), (.4, .18), (.425, .21), (.4, .24), (.4, .56), (.42, .6), (.38, .62), (.0, .62)]
    n = 30
    s.grid([[(x, math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for r, x in pr], wrap=True, pick=lambda i, j: (TRIM, CREAM) if i in (6,) else (PAINT, '#ffffff') if 1 < i < 11 else (TRIM, '#3a4048'))
    for k in range(8):
        a = k * math.pi / 4
        s.box(.16, .11, .012, (0, math.cos(a) * .402, math.sin(a) * .402), TRIM, RED, (math.degrees(a) + 90, 0, 0), bevel=.003, seg=1)
    s.cyl(.05, .03, (.62, .2, 0), CHROME, '#ffffff', (0, 0, 90), seg=14, bevel=.006)
    s.cyl(.03, .03, (.62, -.22, .06), CHROME, '#ffffff', (0, 0, 90), seg=12, bevel=.006)
    return s


def net():
    """A fishing net drying on bamboo, low enough to slide under."""
    s = Shape()
    for e in (1, -1):
        s.tube([(.95 * e, 0, 0), (.93 * e, 2.4, 0)], .04, RUBBER, CANE[0], 9, n=1)
        s.tube([(.95 * e, 0, .5), (.93 * e, 1.7, 0)], .028, RUBBER, CANE[1], 8, n=1)
    s.tube([(-1.1, 2.28, 0), (1.1, 2.3, 0)], .036, RUBBER, CANE[1], 9, n=1)
    f = lambda u, v: (-.9 + u * 1.8, 2.26 - v * (1.18 + .1 * math.sin(u * 9)), .03 + math.sin(u * 7 + v * 3) * .05 * v)
    for k in range(17):
        u = k / 16
        s.tube([f(min(1, max(0, u + t * .22)), t) for t in np.linspace(0, 1, 7)], .007, TRIM, '#2f9f8a', 4, close=False, n=1)
        s.tube([f(min(1, max(0, u - t * .22)), t) for t in np.linspace(0, 1, 7)], .007, TRIM, '#3fb89a', 4, close=False, n=1)
    for v in (.5, 1):
        s.tube([f(t, v) for t in np.linspace(0, 1, 13)], .011, TRIM, CREAM, 5, close=False, n=1)
    for k in range(10):
        x, y, z = f(k / 9, 1)
        s.ball(.05, (x, y - .02, z), TRIM, (RED, GOLD)[k % 2], (1, .8, 1), seg=10)
    for u, v in ((.3, .55), (.62, .35), (.78, .75)):
        x, y, z = f(u, v)
        s.ball(.1, (x, y, z + .05), CHROME, '#ffffff', (1.5, .62, .3), seg=14, rot=(0, 0, 24))
        s.ball(.05, (x + .16, y + .07, z + .05), CHROME, '#ffffff', (.5, 1.2, .2), seg=8, rot=(0, 0, 24))
    return s


def marble():
    """A glass marble with a twisted ribbon of colour."""
    s = Shape()
    n, m = 18, 12
    rows = []
    for i in range(m + 1):
        a = math.pi * i / m
        rows.append([(math.sin(a) * math.cos(b) * .16, math.cos(a) * .16, math.sin(a) * math.sin(b) * .16) for b in np.linspace(0, 2 * math.pi, n, endpoint=False)])
    s.grid(rows, wrap=True, flip=False, pick=lambda i, j: (HEAD, '#fff6e8') if (j + i) % 9 in (0, 1) else (PAINT, '#ffffff') if (j + i) % 9 < 7 else (HEAD, '#ffe08a'))
    return s


def moon():
    """The Moon Marble: milk glass with a gold sickle and a silver ring."""
    s = Shape()
    s.ball(.3, (0, 0, 0), HEAD, '#dfeaff', seg=30)
    for k in range(17):
        a = math.radians(-78 + k * 9.75)
        w = .075 * math.cos(math.radians(-78 + k * 9.75)) + .008
        for q in (1, -1):
            s.ball(w, (math.cos(a) * .2, math.sin(a) * .24, .2 * q * .98), TAIL, '#ffc84a', (1, .8, .55), seg=9)
    s.ring(.315, .016, (0, 0, 0), CHROME, '#ffffff', 'x', 40, 8)
    return s


def magnet():
    s = Shape()
    r = .24
    pts = [(math.cos(a) * r, .34 + math.sin(a) * r) for a in np.linspace(math.radians(180), math.radians(360), 13)]
    path = [(-r, .62)] + pts + [(r, .62)]
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        s.box(.15, L + .02, .15, ((x0 + x1) / 2, (y0 + y1) / 2, 0), HEAD, RED, (0, 0, math.degrees(math.atan2(-(x1 - x0), y1 - y0))), bevel=.03, seg=2)
    for e in (1, -1):
        s.box(.16, .17, .16, (r * e, .68, 0), CHROME, '#ffffff', bevel=.02)
        for k in range(3):
            s.box(.02, .09 - k * .018, .02, (r * e + (k - 1) * .055, .84 + (k % 2) * .03, 0), TAIL, '#ffe08a', bevel=.004, seg=1)
    return s


# which way the squares of the kite wind
PATANG = True


def patang():
    """A paper kite with a bow tail. One flies on it."""
    s = Shape()
    n = 12
    f = lambda u, v: ((u - v) * .74, (u + v - 1) * .82, .1 * (1 - (u - v) ** 2) - .05)
    def col(u, v):
        # every edge of colour runs along a side of the kite, so it stays sharp
        if min(u, v, 1 - u, 1 - v) < 1 / n:
            return (TRIM, CREAM)
        if abs(u - .5) < 2 / n and abs(v - .5) < 2 / n:
            return (TRIM, GOLD)
        return (PAINT, '#ffffff') if (u < .5) == (v < .5) else (TRIM, RED)
    rows = [[f(i / n, j / n) for j in range(n + 1)] for i in range(n + 1)]
    pk = lambda i, j: col((i + .5) / n, (j + .5) / n)
    s.grid(rows, flip=PATANG, pick=pk)
    s.grid([[(x, y, z - .008) for x, y, z in r] for r in rows], flip=not PATANG, pick=pk)
    s.tube([(0, -.84, -.06), (0, 0, .045), (0, .84, -.06)], .014, RUBBER, CANE[1], 6, n=4)
    s.tube([(-.76, .0, -.04), (-.4, .1, .03), (0, .13, .055), (.4, .1, .03), (.76, 0, -.04)], .013, RUBBER, CANE[1], 6, n=4)
    for k in range(8):
        y = -.92 - k * .15
        x = math.sin(k * .9) * .09
        s.tube([(math.sin((k - 1) * .9) * .09 if k else 0, y + .15, -.06), (x, y, -.06)], .006, RUBBER, CREAM, 4, n=1)
        for e in (1, -1):
            s.ball(.05, (x + .05 * e, y, -.06), TRIM, (PINK, GOLD, TEAL)[k % 3], (1.3, .75, .4), seg=8)
    return s


def chhata():
    """An open umbrella: one knock is on the house."""
    s = Shape()
    n = 8
    rows = []
    for i in range(7):
        t = i / 6
        r = math.sin(t * 1.42) * .56
        y = .92 + math.cos(t * 1.42) * .3
        rows.append([(math.cos(a) * r * (1 - .07 * (k % 4 == 2) * t), y - .035 * (k % 4 != 0) * t * (1 if k % 4 == 2 else .7) * -1, math.sin(a) * r * (1 - .07 * (k % 4 == 2) * t)) for k, a in enumerate(np.linspace(0, 2 * math.pi, n * 4, endpoint=False))])
    s.grid(rows, wrap=True, flip=False, pick=lambda i, j: (PAINT, '#ffffff') if (j // 4) % 2 else (TRIM, CREAM))
    s.grid([[(x * .985, y - .008, z * .985) for x, y, z in r] for r in rows], wrap=True, flip=True, pick=lambda i, j: (TRIM, '#8a3a4a'))
    s.cyl(.013, 1.1, (0, .7, 0), CHROME, '#ffffff', seg=8)
    s.cyl(.02, .1, (0, 1.26, 0), CHROME, '#ffffff', r2=.006, seg=8)
    s.tube([(0, .2, 0), (0, .1, 0), (.05, .04, 0), (.11, .07, 0), (.12, .14, 0)], .02, RUBBER, WOOD[1], 8, n=3)
    for k in range(8):
        a = k * math.pi / 4
        s.tube([(0, .9, 0), (math.cos(a) * .33, 1.09, math.sin(a) * .33)], .005, CHROME, '#ffffff', 4, n=1)
    return s


def jar():
    """A glass jar full of marbles. Everything counts twice."""
    s, R = Shape(), np.random.default_rng(8)
    s.cyl(.24, .06, (0, .03, 0), HEAD, '#bfe8e4', seg=26, bevel=.02)
    for k in range(64):
        y = .1 + (k // 9) * .068
        a = k * 2.4
        r = .19 if k % 9 else .02
        s.ball(.052, (math.cos(a) * r, y, math.sin(a) * r), HEAD, (RED, GOLD, BLUE, GREEN, PINK, CREAM)[int(R.integers(6))], seg=8)
    for y in (.12, .3, .5):
        s.ring(.245, .008, (0, y, 0), GLASS, '#bfe8e4', 'y', 30, 6)
    for k in range(3):
        a = .6 + k * 2.1
        s.box(.03, .42, .012, (math.cos(a) * .247, .32, math.sin(a) * .247), HEAD, '#ffffff', (0, 90 - math.degrees(a), 0), bevel=.004, seg=1)
    s.cyl(.2, .05, (0, .6, 0), HEAD, '#bfe8e4', seg=24, bevel=.015)
    s.cyl(.23, .11, (0, .67, 0), TRIM, RED, seg=26, bevel=.025)
    s.ring(.232, .012, (0, .67, 0), TRIM, GOLD, 'y', 30, 6)
    s.box(.24, .16, .014, (0, .32, .25), TRIM, CREAM, bevel=.004, seg=1)
    flower(s, (0, .32, .262), .06, RED, GOLD, 'z')
    return s


def gunny():
    """The marble bag, with a hole nobody knows about."""
    s = Shape()
    pr = [(.02, 0), (.17, .02), (.25, .12), (.26, .24), (.19, .36), (.09, .42), (.075, .46), (.14, .53), (.17, .56)]
    s.grid([[(math.cos(t) * w * (1 + .05 * math.sin(t * 7) * (i > 9)), h, math.sin(t) * w * (1 + .05 * math.sin(t * 7) * (i > 9))) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)] for i, (w, h) in enumerate(smooth_row(pr, 2))], wrap=True, flip=True, pick=lambda i, j: (RUBBER, '#c8322a') if (j // 4) % 2 else (RUBBER, '#e8b03a'))
    s.ring(.085, .02, (0, .445, 0), RUBBER, CREAM, 'y', 20, 7)
    s.tube([(.08, .44, .02), (.17, .36, .06), (.16, .27, .12)], .012, RUBBER, CREAM, 6, n=3)
    s.ball(.028, (.16, .26, .125), TRIM, GOLD, seg=8)
    s.cyl(.045, .012, (-.1, .1, .2), RUBBER, INK, (68, -26, 0), seg=14)
    return s


THINGS = dict(rick=(rick, 9000), pots=(pots, 9000), tong=(tong, 7000), cloth=(cloth, 3600), bamboo=(bamboo, 4200), kolshi=(kolshi, 3000), coop=(coop, 5000), bench=(bench, 1800), chowki=(chowki, 3200), ramp=(ramp, 900), drum=(drum, 1200), net=(net, 5000), marble=(marble, 432), moon=(moon, 2200), magnet=(magnet, 1400), patang=(patang, 6000), chhata=(chhata, 1700), jar=(jar, 3600), gunny=(gunny, 1500))

if __name__ == '__main__':
    out = sys.argv[1]
    look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
    names = [a for a in sys.argv[2:] if a in THINGS] or [*THINGS]
    os.makedirs(out, exist_ok=True)
    for n in names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.world = bpy.data.worlds.new('w')
        f, tris = THINGS[n]
        s = f()
        o = save(s, f'{out}/{n}.bin', angle=40, tris=tris, reach=.5, ground=n not in ('marble', 'moon', 'patang', 'drum', 'magnet'))
        if look:
            os.makedirs(look, exist_ok=True)
            v = np.array(s.v)
            q = max(np.abs(v).max(), .3)
            c = float((v[:, 1].max() + v[:, 1].min()) / 2)
            picture([o], f'{look}/{n}.jpg', eye=(q * 1.9, c + q * 1.1, -q * 2.6), look=(0, c, 0), size=(460, 400), lens=50, clear=False)
