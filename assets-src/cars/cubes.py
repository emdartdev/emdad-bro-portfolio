"""The fourteen friends of Cube & Friends, modelled one by one: python cubes.py <cubes.dat> [--look <picture>] [--faces <folder>]
Each of them is a soft cube on short legs with the 13 bones of the people. What grows on top of the head is a part of its own (`<name>_t`), so a hat can take its place. Eyes and mouths are parts too."""
import sys, os, tempfile, subprocess
from kit import *

W = '#ffffff'
AT = [[0, .36, 0], [0, .40, 0], [0, .92, 0], [.40, .66, 0], [.475, .53, 0], [-.40, .66, 0], [-.475, .53, 0], [.165, .36, 0], [.165, .215, 0], [-.165, .36, 0], [-.165, .215, 0], [.165, .085, 0], [-.165, .085, 0]]
Y = .755


def rnd(n):
    v = math.sin(n * 127.1 + 11.7) * 43758.5453
    return v - math.floor(v)


class Cube:
    def __init__(self):
        self.s = Shape()

    def on(self, bone, part, mirror=False):
        n = len(self.s.k)
        self.s.join(part, mirror=mirror)
        for i in range(n, len(self.s.k)):
            self.s.k[i] += 16 * bone

    def pair(self, left, part):
        self.on(left, part)
        self.on({3: 5, 4: 6, 7: 9, 8: 10, 11: 12}[left], part, True)


def soft(w=.80, h=.74, d=.68, y=Y, n=4.4, kind=PAINT, colour=W, taper=None, pick=None, rows=22, seg=52, lo=-1.0, hi=1.0):
    """A cube blown up a little, like a cushion. `taper(v)` makes it wider or narrower at height v (-1 to 1); `lo` and `hi` cut out a belt of it; `pick(v, angle)` gives each square its colour."""
    e = 2 / n
    p = lambda x: math.copysign(abs(x) ** e, x)
    a0, a1 = math.asin(max(-1, math.copysign(abs(lo) ** (n / 2), lo))), math.asin(min(1, math.copysign(abs(hi) ** (n / 2), hi)))
    pts, vs = [], []
    for i in range(rows + 1):
        f = a0 + (a1 - a0) * i / rows
        v, r = p(math.sin(f)), abs(math.cos(f)) ** e
        t = taper(v) if taper else 1
        vs.append(v)
        pts.append([(w / 2 * r * t * p(math.sin(2 * math.pi * j / seg)), y + h / 2 * v, d / 2 * r * t * p(math.cos(2 * math.pi * j / seg))) for j in range(seg)])
    s = Shape()
    s.grid(pts, kind, colour, wrap=True, pick=(lambda i, j: pick((vs[i] + vs[i + 1]) / 2, 2 * math.pi * (j + .5) / seg)) if pick else None)
    return s


def shell(w, h, d, y, n, door, rows=22, seg=60, kind=TRIM, colour='#ffffff', thick=.022, pick=None):
    """A coat around the cube with an opening in front. `door(t)` is how far the opening reaches in direction t (0 = up, clockwise), as an angle from the nose. Gives the shape and the edge."""
    def at(t, q, k=1.0):
        v = np.array([math.sin(q) * math.sin(t), math.sin(q) * math.cos(t), math.cos(q)])
        f = (abs(v[0] / (w / 2)) ** n + abs(v[1] / (h / 2)) ** n + abs(v[2] / (d / 2)) ** n) ** (-1 / n)
        return (v[0] * f * k, y + v[1] * f * k, v[2] * f * k)
    ts = [2 * math.pi * j / seg for j in range(seg)]
    k = 1 - thick * 2 / min(w, h, d)
    pts = [[at(t, door(t) + .10, k) for t in ts], [at(t, door(t) + .01, k) for t in ts], [at(t, door(t), (1 + k) / 2) for t in ts]] + [[at(t, door(t) + (3.1414 - door(t)) * (i / rows) ** 1.15, 1) for t in ts] for i in range(rows + 1)]
    s = Shape()
    s.grid(pts, kind, colour, wrap=True, pick=(lambda i, j: pick(max(0, i - 3) / rows, ts[j])) if pick else None)
    return s, [at(t, door(t), (1 + k) / 2) for t in ts] + [at(0, door(0), (1 + k) / 2)]


def rim(a, b, n, k, m):
    """m points at even steps around a rounded square with half sizes a and b; `k` is how much of it is left at that depth."""
    q = lambda f: math.copysign(abs(f) ** (2 / n), f)
    u = np.array([(a * k * q(math.sin(x)), b * k * q(math.cos(x))) for x in np.linspace(0, 2 * math.pi, 1600)])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(u, axis=0), axis=1))]
    w = np.linspace(0, s[-1], m, endpoint=False)
    return np.column_stack([np.interp(w, s, u[:, 0]), np.interp(w, s, u[:, 1])])


def band(sk, out, pts, ws, way, kind=TRIM, colour='#111', lift=.006, m=7):
    """A stripe laid on the skin that swells and gets thin: `ws` is its width along the way."""
    p = smooth_row(pts, m)
    w = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(ws)), ws)
    L = []
    for i, q in enumerate(p):
        t = p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]
        t = t / (np.linalg.norm(t) + 1e-9)
        s = np.array([-t[1], t[0]]) * w[i] / 2
        L.append([sk.hit(*(q + s * f), way) for f in (1, .33, -.33, -1)])
    toward = np.array({'z+': (0, 0, 1), 'z-': (0, 0, -1), 'x+': (1, 0, 0), 'y+': (0, 1, 0)}[way], float)
    for a, b in zip(L, L[1:]):
        for j in range(3):
            c = (a[j], a[j + 1], b[j + 1], b[j])
            if any(x is None for x in c):
                continue
            q = [x[0] + x[1] * lift for x in c]
            if np.linalg.norm(q[0] - q[2]) > .2:
                continue
            o = out.verts(q)
            f = [o, o + 1, o + 2, o + 3]
            n = np.cross(q[1] - q[0], q[3] - q[0]) + np.cross(q[2] - q[1], q[0] - q[1]) * 0
            out.face(f if n @ toward > 0 else f[::-1], kind, colour)
    return out


def dot(sk, out, x, y, r, way='z+', colour='#111', kind=TRIM, lift=.006, sy=1.0):
    rr = r * sy
    return sk.patch(out, [(x - r, y - rr), (x + r, y - rr), (x + r, y + rr), (x - r, y + rr)], way, kind, colour, lift, (6, 6), 1.0)


def blush(sk, out, colour='#ff8f8a'):
    for e in (-1, 1):
        dot(sk, out, e * .272, .665, .052, colour=colour, sy=.62)


def limbs(c, arm=W, kind=PAINT, glove='#fff6e8', shoe='#e2574c', sole='#fff6e8', sock=None, cuff=None, laces=True, leg=None):
    """Arms with mittens and legs with sneakers, the same for all but in their own colours."""
    lk, leg = (kind, arm) if leg is None else (TRIM, leg)
    c.pair(3, Shape().tube([(.36, .672, 0), (.43, .63, 0), (.475, .53, 0)], [.084, .08, .07], kind, arm, 14, n=4).ball(.071, (.475, .53, 0), kind, arm, seg=12))
    a = Shape().tube([(.475, .53, 0), (.482, .47, .004), (.48, .415, .008)], [.07, .066, .064], kind, arm, 14, n=3)
    if cuff:
        a.ring(.064, .022, (.48, .42, .008), TRIM, cuff, 'y', 22, 8)
    a.ball(.092, (.48, .352, .012), TRIM, glove, (.86, 1.02, 1.0), 18).ball(.042, (.448, .372, .085), TRIM, glove, (.9, 1.25, .95), 12, (30, 0, 12))
    for i in range(3):
        a.ball(.04, (.492, .29 + abs(i - 1) * .008, -.045 + i * .056), TRIM, glove, (.95, 1.2, .82), 10)
    c.pair(4, a)
    c.pair(7, Shape().tube([(.165, .42, 0), (.165, .34, 0), (.165, .215, 0)], [.098, .094, .082], lk, leg, 14, n=3).ball(.083, (.165, .215, 0), lk, leg, seg=12))
    s = Shape().tube([(.165, .215, 0), (.165, .13, 0)], [.082, .078], lk, leg, 14, n=1)
    if sock:
        s.tube([(.165, .19, 0), (.165, .12, 0)], [.088, .087], TRIM, sock, 16, n=1).ring(.083, .015, (.165, .19, 0), TRIM, sock, 'y', 20, 8)
    c.pair(8, s)
    f = Shape().join(soft(.212, .058, .335, y=0, n=2.7, kind=TRIM, colour=sole, rows=6, seg=22), (.165, .031, .062)).ball(.112, (.165, .092, .004), TRIM, shoe, (.94, .78, 1.0), 18).ball(.112, (.165, .078, .12), TRIM, shoe, (.96, .58, 1.08), 18).ball(.07, (.165, .066, .197), TRIM, sole, (1.12, .5, .56), 14)
    f.ring(.078, .018, (.165, .148, -.006), TRIM, shoe, 'y', 20, 8)
    if laces:
        for i in range(3):
            f.tube([(.12, .142 - i * .012, .066 + i * .034), (.165, .152 - i * .012, .07 + i * .034), (.21, .142 - i * .012, .066 + i * .034)], .009, TRIM, sole, 6, n=2)
    c.pair(11, f)


def leaf(at, l, w, yaw, up, colour, vein='#3a6a2a', curl=.5):
    """A leaf that starts at `at`, bends down at its end and has a middle line."""
    s, n = Shape(), 9
    rows = []
    for i in range(n + 1):
        u = i / n
        r, h = l * u, l * (up * u - curl * u * u)
        k = w * math.sin(math.pi * min(1, u * .94 + .06)) ** .8 * (1 - u * .15)
        rows.append([(at[0] + math.sin(yaw) * r + math.cos(yaw) * k * q, at[1] + h - abs(q) * k * .28, at[2] + math.cos(yaw) * r - math.sin(yaw) * k * q) for q in (-1, -.5, 0, .5, 1)])
    s.grid(rows, TRIM, colour, flip=True)
    s.grid([[(x, y - .012, z) for x, y, z in r] for r in rows], TRIM, vein)
    s.tube([(r[2][0], r[2][1] + .004, r[2][2]) for r in rows[:-1]], [.009, .004], TRIM, vein, 6, n=1)
    return s


# ---------- the friends, one by one
def mango():
    """Sun-ripe: green shoulders that turn golden and blush red on one cheek."""
    c = Cube()
    b = soft(.82, .75, .70, taper=lambda v: 1 + .045 * math.cos(v * 1.4) - .03 * v, pick=lambda v, a: (PAINT, '#%02x%02x%02x' % tuple(int(x * 255) for x in mixc(W, '#86c13c', max(0, (v - .55) / .45) ** 1.3 * .95))))
    k = Skin(b)
    for x, y, r in ((.27, .98, .02), (.31, .93, .012), (.22, 1.02, .013), (-.30, .52, .014), (-.25, .48, .02), (.05, 1.04, .011)):
        dot(k, b, x, y, r, colour='#d98a1f')
    blush(k, b, '#ff7a4a')
    c.on(1, b)
    limbs(c, shoe='#3f9a4a', glove='#fff3d6')
    t = Shape().tube([(0, 1.10, 0), (.01, 1.17, -.01), (.045, 1.225, -.02)], [.034, .026, .03], TRIM, '#6a4a2a', 10, n=4)
    t.join(leaf((.02, 1.17, 0), .36, .105, 1.9, .5, '#5fae3c')).join(leaf((.0, 1.16, 0), .27, .085, -1.2, .62, '#7cc64a'))
    return c, t


def mixc(a, b, t):
    a, b = srgb(a), srgb(b)
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def biscuit():
    """Baked twice, dipped in chocolate, with one corner already eaten by somebody."""
    c = Cube()
    b = soft(.86, .74, .62, n=5.2)
    bites = [((.45, 1.13, .1), .135), ((.27, 1.185, -.02), .105), ((.475, .965, -.1), .105), ((.40, 1.13, -.24), .13), ((.42, 1.13, .29), .115), ((.285, 1.18, .25), .085), ((.47, .985, .26), .085)]
    away = lambda x, y, z: any((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2 < (r + .02) ** 2 for c, r in bites)
    b = b.weld().cut([Shape().ball(r, c, seg=18) for c, r in bites], '#a8743a') or b
    for z in (.245, -.245): # the crinkled edge all around the front and the back
        for x, y in rim(.43, .37, 5.2, (1 - (.245 / .31) ** 5.2) ** (1 / 5.2), 46):
            if not away(x, Y + y, z):
                b.ball(.034, (x, Y + y, z), PAINT, '#f6e2bd', (1, 1, 1), 8)
    k = Skin(b)
    for x, y in ((-.27, .99), (-.09, 1.02), (.09, 1.02), (-.34, .84), (.34, .82), (-.19, .47), (0, .46), (.19, .47)):
        dot(k, b, x, y, .019, colour='#a8743a')
    blush(k, b, '#e8956a')
    dip = soft(.885, .765, .69, y=Y, n=5.2, kind=TRIM, colour='#4a2a1a', lo=-1, hi=-.52, rows=12)
    for i, (x, z) in enumerate(rim(.4425, .345, 5.2, 1, 30)):
        dip.ball(.042, (x * .985, .56 + .02 * math.sin(i * 2.3), z * .985), TRIM, '#4a2a1a', (1, .8 + .5 * rnd(i), .6), 10)
    for i in range(22):
        a = rnd(i) * 6.28
        q = lambda f: math.copysign(abs(f) ** .4, f)
        dip.box(.012, .035, .012, (.444 * q(math.sin(a)), .44 + rnd(i + 40) * .09, .347 * q(math.cos(a))), TRIM, ['#ff8ac0', '#ffd45e', '#8fe0ff', '#ffffff'][i % 4], (0, 0, rnd(i + 9) * 180), .005, 1)
    b.join(dip)
    c.on(1, b)
    limbs(c, arm='#f6e2bd', shoe='#7a4428', glove='#fff8ea', sock='#ff8ac0')
    t = Shape().ball(.075, (-.12, 1.145, .02), TRIM, '#d8263f', seg=16).tube([(-.12, 1.2, .02), (-.10, 1.27, .0), (-.03, 1.31, -.03)], .009, TRIM, '#4a7a2a', 6, n=5)
    for i in range(7):
        a = i / 7 * 6.28
        t.ball(.062, (-.12 + math.sin(a) * .085, 1.105, .02 + math.cos(a) * .085), TRIM, '#fff8ee', (1, .75, 1), 10)
    return c, t


def pixel():
    """Everything about him comes in squares: hair, glasses, even the freckles."""
    c = Cube()
    b = soft(.80, .75, .69, n=6.4)
    k = Skin(b)
    for e in (-1, 1):
        for i, (x, y) in enumerate(((.25, .66), (.29, .625), (.25, .59))):
            k.patch(b, [(e * x - .014, y - .014), (e * x + .014, y - .014), (e * x + .014, y + .014), (e * x - .014, y + .014)], 'z+', TRIM, '#1b6a78', .005, (1, 1))
        # square glasses with thin arms
        b.box(.245, .035, .03, (e * .168, .925, .375), TRIM, '#1d2233', bevel=.006, seg=1).box(.245, .035, .03, (e * .168, .705, .375), TRIM, '#1d2233', bevel=.006, seg=1)
        for q in (-.108, .108):
            b.box(.034, .25, .03, (e * .168 + q, .815, .375), TRIM, '#1d2233', bevel=.006, seg=1)
        b.box(.03, .035, .42, (e * .405, .86, .16), TRIM, '#1d2233', bevel=.006, seg=1).box(.13, .035, .03, (e * .345, .86, .37), TRIM, '#1d2233', bevel=.006, seg=1)
        # headphones
        b.cyl(.125, .07, (e * .425, .80, -.03), TRIM, '#ff5f7a', (0, 0, 90), seg=22, bevel=.02).cyl(.088, .09, (e * .43, .80, -.03), TRIM, '#1d2233', (0, 0, 90), seg=18, bevel=.012)
    b.box(.07, .03, .03, (0, .84, .378), TRIM, '#1d2233')
    b.patches = None
    c.on(1, b)
    limbs(c, shoe='#1d2233', glove='#e8fbff', cuff='#ff5f7a', sock='#ff5f7a')
    t = Shape().tube([(-.425, .9, -.03), (-.40, 1.10, -.03), (-.2, 1.215, -.03), (0, 1.235, -.03), (.2, 1.215, -.03), (.40, 1.10, -.03), (.425, .9, -.03)], .028, TRIM, '#1d2233', 10, n=5)
    for i in range(7):
        for j in range(6):
            x, z = (i - 3) * .108, (j - 2.4) * .108
            h = .05 + .13 * rnd(i * 7 + j * 3) + (.07 if j == 5 else 0) - (.05 if abs(i - 3) == 3 else 0)
            t.box(.104, h + .08, .104, (x, 1.07 + h / 2, z), TRIM, ['#2a3a6a', '#33488a', '#26325c'][(i * 5 + j * 3) % 3], bevel=.006, seg=1)
    return c, t


def jilapi():
    """A sweet made of one long curl, still warm, with syrup running down."""
    c = Cube()
    b = soft(.80, .74, .70, pick=None)
    k = Skin(b)
    blush(k, b, '#ff5a3a')
    drip = soft(.822, .762, .722, n=4.4, kind=TRIM, colour='#ffb03a', lo=.62, hi=1, rows=10)
    for i in range(20):
        a = i / 20 * 2 * math.pi
        q = lambda f: math.copysign(abs(f) ** .455, f)
        x, z, l = .392 * q(math.sin(a)), .342 * q(math.cos(a)), .05 + .13 * rnd(i * 3)
        if z > .3 and abs(x) < .3:
            l *= .35
        drip.tube([(x, 1.03, z), (x * 1.012, 1.0 - l * .5, z * 1.012), (x * 1.008, .985 - l, z * 1.008)], [.05, .036, .034], TRIM, '#ffb03a', 9, n=3).ball(.038, (x * 1.01, .98 - l, z * 1.01), TRIM, '#ffc04e', (1, 1.25, .8), 10)
    b.join(drip)
    c.on(1, b)
    limbs(c, shoe='#c8372f', glove='#fff1d0', cuff='#ffb03a')
    t = Shape()
    for lay, (r0, y, turns, th) in enumerate(((.31, 1.135, 2.6, .043), (.21, 1.20, 2.0, .04))):
        p = [(math.cos(a) * (r0 * (1 - a / (turns * 6.4)) + .02), y + .014 * math.sin(a * 3) + a * .004, math.sin(a) * (r0 * (1 - a / (turns * 6.4)) + .02)) for a in np.linspace(0, turns * 6.28, int(turns * 15))]
        t.tube(p, th, TRIM, ['#ff8a1f', '#ffa02e'][lay], 10, n=2)
    for a in (.4, 2.3, 4.2): # two bridges across the curl, as the frying pan makes them
        t.tube([(math.cos(a) * .33, 1.14, math.sin(a) * .33), (math.cos(a + .3) * .17, 1.22, math.sin(a + .3) * .17), (math.cos(a + .9) * .05, 1.24, math.sin(a + .9) * .05)], .032, TRIM, '#ff9426', 8, n=4)
    return c, t


def rocket():
    """Fins, a round window and goggles. Never on time, always early."""
    c = Cube()
    b = soft(.80, .76, .70, taper=lambda v: 1 - .05 * max(0, v))
    k = Skin(b)
    b.join(soft(.812, .772, .712, kind=TRIM, colour='#fff4e4', lo=-.62, hi=-.40, rows=5)).join(soft(.812, .772, .712, kind=TRIM, colour='#22304e', lo=-.76, hi=-.68, rows=3))
    blush(k, b, '#ff9a8a')
    for e in (-1, 1):
        for i in range(5):
            dot(k, b, e * (.10 + i * .065), 1.045, .012, colour='#8a1f2a')
        f = Shape().box(.045, .34, .30, (e * .43, .50, -.17), TRIM, '#ffc93f', (24, 0, e * 10), .02, 3, (1, .35))
        b.join(f)
    b.box(.045, .36, .30, (0, .56, -.45), TRIM, '#ffc93f', (24, 0, 0), .02, 3, (1, .35))
    for x in (-.17, .17):
        b.cyl(.085, .10, (x, .50, -.40), TRIM, '#3a4458', (74, 0, 0), .062, 18, .01).cyl(.055, .02, (x, .478, -.452), HEAD, '#ff9a3a', (74, 0, 0), seg=14)
    c.on(1, b)
    limbs(c, shoe='#22304e', glove='#ffc93f', sock='#fff4e4', cuff='#fff4e4')
    t = Shape().cyl(.20, .10, (0, 1.135, -.03), TRIM, '#fff4e4', seg=26, bevel=.02)
    t.grid([[(math.sin(a) * r, 1.18 + h, -.03 + math.cos(a) * r) for a in np.linspace(0, 2 * math.pi, 26, endpoint=False)] for r, h in ((.18, 0), (.17, .07), (.14, .14), (.095, .205), (.045, .25), (.001, .268))], TRIM, '#e2342f', wrap=True)
    t.ball(.03, (0, 1.455, -.03), HEAD, '#fff1a8', seg=10)
    for e in (-1, 1): # goggles pushed up
        t.cyl(.088, .07, (e * .105, 1.115, .285), TRIM, '#22304e', (62, 0, 0), seg=22, bevel=.014).cyl(.07, .076, (e * .105, 1.118, .288), GLASS, '#8fe0ff', (62, 0, 0), seg=20)
    t.box(.06, .035, .04, (0, 1.115, .30), TRIM, '#22304e', (-28, 0, 0), .01, 1)
    return c, t


def pepper():
    """Small, green and hotter than she looks."""
    c = Cube()
    tw = lambda v: 1.02 - .13 * ((v + 1) / 2) ** 2
    b = soft(.82, .78, .70, y=.765, taper=tw)
    k = Skin(b)
    blush(k, b, '#ff6a4a')
    for e in (-1, 1): # soft folds of the skin
        band(k, b, [(e * .30, 1.04), (e * .345, .9), (e * .36, .70), (e * .34, .5)], [.004, .016, .016, .004], 'z+', PAINT, '#cfcfcf', .003)
    band(k, b, [(-.09, 1.075), (-.10, 1.0), (-.12, .95)], [.004, .013, .004], 'z+', PAINT, '#d4d4d4', .003)
    band(k, b, [(.09, 1.075), (.10, 1.0), (.12, .95)], [.004, .013, .004], 'z+', PAINT, '#d4d4d4', .003)
    b.join(soft(.835, .78, .715, y=.765, taper=tw, kind=TRIM, colour='#e2342f', lo=-.60, hi=-.44, rows=4)) # a sash with a knot
    b.ball(.06, (.30, .56, .335), TRIM, '#c8281f', (1.1, .9, .7), 12).tube([(.30, .55, .35), (.35, .47, .385), (.34, .38, .40)], [.03, .045, .06], TRIM, '#e2342f', 8, n=4).tube([(.29, .55, .35), (.26, .46, .39), (.22, .40, .40)], [.03, .042, .055], TRIM, '#e2342f', 8, n=4)
    c.on(1, b)
    limbs(c, shoe='#f4efe2', sole='#e2342f', glove='#e2342f', leg='#2a2f3a')
    t = Shape()
    for i in range(6):
        a = i / 6 * 6.28 + .3
        t.join(leaf((math.sin(a) * .03, 1.155, math.cos(a) * .03), .19, .075, a, .16, '#2f7a34', '#2a6a2e', .62))
    t.tube([(0, 1.13, 0), (.0, 1.24, 0), (.04, 1.34, -.01), (.13, 1.40, -.02), (.21, 1.385, -.02)], [.055, .04, .034, .034, .042], TRIM, '#5f9a3a', 12, n=5)
    return c, t


def button():
    """Sewn by a grandmother out of four old dresses."""
    c = Cube()
    b = soft(.82, .74, .72, n=3.7)
    k = Skin(b)
    blush(k, b, '#ff6f9a')
    k.patch(b, [(-.375, .87), (-.20, .93), (-.17, 1.06), (-.345, 1.04)], 'z+', TRIM, '#8fd0e8', .008, (6, 6), .25)
    k.patch(b, [(.16, .43), (.37, .42), (.385, .57), (.18, .59)], 'z+', TRIM, '#ffe08a', .008, (6, 6), .25)
    for i in range(6):
        dot(k, b, -.335 + i * .031, .945 + (i % 2) * .05 + i * .006, .012, colour='#ffffff', lift=.012)
    for i in range(5):
        dot(k, b, .20 + i * .04, .47 + (i % 2) * .055, .012, colour='#ff8a5a', lift=.012)
    def stitch(pts, way='z+', col='#8a2f5a'):
        p = smooth_row(pts, 8)
        for i in range(0, len(p) - 1, 2):
            k.line(b, [p[i], p[i + 1]], way, .013, TRIM, col, .011, .03)
    stitch([(-.38, .865), (-.195, .925), (-.165, 1.065)]); stitch([(.155, .43), (.175, .595), (.39, .575)])
    stitch([(0, 1.10), (.004, 1.0), (0, .93)]); stitch([(.395, .98), (.40, .80), (.40, .62)]); stitch([(-.2, 1.0), (0, .75), (-.22, .45)], 'z-'); stitch([(.2, 1.0), (.02, .75), (.24, .45)], 'z-')
    for x, col in ((-.12, '#ffd45e'), (.02, '#7ad0c0')):
        b.cyl(.052, .028, (x, .505, .352), TRIM, col, (90, 0, 0), seg=20, bevel=.008).ring(.04, .008, (x, .505, .368), TRIM, '#fff4e4', 'z', 20, 6)
        for a, q in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
            b.ball(.0085, (x + a * .013, .505 + q * .013, .369), TRIM, '#5a2440', (1, 1, .5), 6)
    c.on(1, b)
    limbs(c, shoe='#8a4a9a', glove='#fff0f6', sock='#ffe08a', cuff='#8fd0e8')
    t = Shape()
    for e in (-1, 1): # a big bow
        t.ball(.12, (.17 + e * .125, 1.17, .08), TRIM, '#e2342f', (1.15, .8, .42), 16, (0, 0, e * 22)).ball(.05, (.17 + e * .12, 1.165, .115), TRIM, '#a81f2a', (1, .6, .4), 10, (0, 0, e * 22))
        t.tube([(.17, 1.15, .09), (.17 + e * .06, 1.08, .17), (.17 + e * .11, 1.03, .27)], [.025, .04, .05], TRIM, '#e2342f', 8, n=4)
    t.ball(.052, (.17, 1.165, .115), TRIM, '#ff5a50', (1, 1.05, .9), 14)
    return c, t


def cloudy():
    """Half cube, half weather."""
    c = Cube()
    b = soft(.78, .73, .67, n=4.0)
    k = Skin(b)
    blush(k, b, '#ff9ac0')
    q = lambda f: math.copysign(abs(f) ** .5, f)
    for i, (x, z) in enumerate(rim(.372, .318, 4, 1, 24)): # wool around the lower edge and the sides
        if z > .2 and abs(x) < .36:
            b.ball(.075 + .02 * rnd(i), (x, .435, z * .98), TRIM, '#ffffff', (1, .85, .9), 11)
            continue
        for y in (.44, .60, .76):
            b.ball(.10 + .035 * rnd(i * 3 + int(y * 50)), (x * .97, y + .05 * rnd(i + int(y * 9)), z * .97), TRIM, ['#ffffff', '#eaf4ff', '#f6faff'][(i + int(y * 10)) % 3], (1, .95, 1), 11)
    for e in (-1, 1): # rain for earrings
        b.tube([(e * .435, .70, .12), (e * .45, .655, .13)], .006, TRIM, '#8a9ab0', 5, n=1).ball(.033, (e * .452, .612, .13), TRIM, '#3a9af0', (1, 1.25, 1), 12)
    c.on(1, b)
    limbs(c, arm='#ffffff', shoe='#ffc93f', glove='#dff0ff', leg='#cfe2f6', laces=False)
    t = Shape()
    for i, (x, y, z, r) in enumerate(((0, 1.16, .0, .23), (-.22, 1.11, .08, .17), (.22, 1.10, .06, .18), (-.13, 1.23, -.08, .17), (.13, 1.25, -.05, .17), (-.29, 1.06, -.14, .14), (.30, 1.06, -.15, .15), (0, 1.13, -.24, .18), (-.05, 1.12, .23, .13), (.12, 1.10, .22, .12), (0, 1.33, -.04, .13))):
        t.ball(r, (x, y, z), TRIM, ['#ffffff', '#eef6ff', '#e2effc'][i % 3], (1.05, .88, 1), 14)
    t.tube([(.10, 1.40, .02), (.15, 1.33, .06), (.09, 1.32, .06), (.15, 1.23, .11)], [.03, .024, .024, .006], TRIM, '#ffd45e', 6, n=1)
    return c, t


def tiger():
    """The one who roars first and asks later."""
    c = Cube()
    b = soft(.82, .75, .70, n=4.2)
    k = Skin(b)
    ink = '#2a1a18'
    for e in (-1, 1):
        for y, l, w in ((.985, .13, .034), (.86, .10, .03), (.60, .11, .032)):
            band(k, b, [(e * .40, y + .01), (e * (.40 - l * .5), y - .004), (e * (.40 - l), y - .03)], [w * 1.2, w, .004], 'z+', TRIM, ink)
    band(k, b, [(0, 1.115), (0, 1.03), (0, .955)], [.05, .04, .004], 'z+', TRIM, ink)
    for x in (-.085, .085):
        band(k, b, [(x, 1.105), (x * .95, 1.04), (x * .8, .985)], [.034, .028, .004], 'z+', TRIM, ink)
    right = Shape()
    for i in range(4): # stripes on both sides and the back
        z, y = -.25 + i * .12, .98 - (i % 2) * .05
        band(k, right, [(z, y + .10), (z + .03, y - .06), (z - .01, y - .2)], [.012, .046, .004], 'x+', TRIM, ink)
        band(k, right, [(z + .05, .41), (z + .035, .52), (z + .06, .62)], [.034, .04, .004], 'x+', TRIM, ink)
    b.both(right)
    for i in range(4):
        y = 1.0 - i * .14
        for e in (-1, 1):
            band(k, b, [(e * .37, y), (e * .2, y - .035), (e * .04, y - .02)], [.012, .045, .004], 'z-', TRIM, ink)
    k.patch(b, [(-.21, .50), (.21, .50), (.20, .72), (-.20, .72)], 'z+', TRIM, '#fff6e8', .007, (10, 8), .95)
    b.ball(.038, (0, .705, .368), TRIM, '#e2577a', (1.25, .8, .7), 14)
    for e in (-1, 1):
        for i in range(3):
            b.tube([(e * .13, .655 - i * .03, .352), (e * .27, .67 - i * .045, .385), (e * .40, .66 - i * .06, .39)], [.005, .004, .002], TRIM, '#fff6e8', 5, n=3)
    b.tube([(0, .46, -.33), (.04, .48, -.47), (.16, .60, -.55), (.24, .76, -.52), (.22, .88, -.46)], [.05, .048, .046, .046, .05], PAINT, W, 12, n=5)
    for p in ((.10, .54, -.52), (.215, .69, -.54), (.232, .81, -.49)):
        b.ball(.052, p, TRIM, ink, (1.02, .42, 1.02), 12, (-40, 0, -30))
    b.ball(.056, (.215, .90, -.455), TRIM, ink, (1, 1.2, 1), 12)
    c.on(1, b)
    limbs(c, shoe='#2f6fb0', glove='#fff6e8', sock='#2a1a18', cuff='#2a1a18')
    t = Shape()
    for e in (-1, 1):
        t.ball(.125, (e * .275, 1.12, -.02), PAINT, W, (1, 1.05, .55), 18, (0, 0, -e * 14)).ball(.078, (e * .278, 1.125, .038), TRIM, '#ffc0b0', (1, 1.05, .5), 14, (0, 0, -e * 14))
    t.tube([(-.02, 1.12, .06), (-.03, 1.19, .05), (-.07, 1.23, .06)], [.035, .026, .006], TRIM, ink, 8, n=4).tube([(.02, 1.12, .04), (.03, 1.20, .02), (.08, 1.26, .02)], [.035, .026, .006], TRIM, ink, 8, n=4)
    return c, t


def lychee():
    """A rough red coat, half open, and something very soft inside."""
    c = Cube()
    b = soft(.78, .73, .66, n=4.0, kind=TRIM, colour='#fff2ea')
    k = Skin(b)
    blush(k, b, '#ff9aa8')
    tear = lambda a: 1.0 + .10 * math.sin(a * 5 + .6) + .05 * math.sin(a * 11) + (.20 * abs(math.sin(a)) if math.cos(a) > 0 else .30 * abs(math.sin(a))) - .06 * math.cos(a)
    coat, edge = shell(.845, .79, .73, Y, 4.0, tear, kind=PAINT, colour=W)
    coat.tube(edge, .013, TRIM, '#ffb9b4', 7, n=1)
    q = lambda f: math.copysign(abs(f) ** .5, f)
    for i in range(150): # the bumps of the shell, in the way seeds sit in a sunflower
        v = -0.86 + 1.72 * (i + .5) / 150
        a = i * 2.39996
        r = (1 - abs(v) ** 4) ** .25
        x, y, z = .42 * r * q(math.sin(a)), .39 * v, .362 * r * q(math.cos(a))
        if math.acos(max(-1, min(1, z / math.hypot(x, y, z)))) < tear(math.atan2(x, y) % 6.2832) + .10:
            continue
        coat.ball(.034, (x * .985, Y + y * .985, z * .985), PAINT, '#ffd2cc', (1.1, 1.1, 1.1), 7)
    b.join(coat)
    c.on(1, b)
    limbs(c, arm='#fff2ea', kind=TRIM, shoe='#c8304a', glove='#ffd0d6', cuff='#c8304a', sock='#5fa84a')
    t = Shape().tube([(0, 1.10, 0), (-.01, 1.20, 0), (.03, 1.30, -.02)], [.04, .026, .022], TRIM, '#7a5232', 9, n=4)
    t.join(leaf((0, 1.2, 0), .33, .075, 1.45, .75, '#4a9a40')).join(leaf((0, 1.22, 0), .28, .066, -1.7, .85, '#5fae4a')).join(leaf((.02, 1.28, -.02), .24, .06, 2.9, .7, '#3f8a38'))
    for i in range(20):
        a, v = i * 2.4, .3 + .7 * i / 20
        t.ball(.03, (math.sin(a) * .28 * math.sqrt(1 - v * .8), 1.115 + v * .012, math.cos(a) * .24 * math.sqrt(1 - v * .8)), PAINT, '#ffe4e0', seg=6)
    return c, t


def turbo():
    """Number seven, in his own opinion number one."""
    c = Cube()
    b = soft(.80, .74, .70, n=4.6)
    k = Skin(b)
    blush(k, b, '#ff9a5a')
    ink = '#20222c'
    b.join(soft(.812, .752, .712, n=4.6, kind=TRIM, colour=ink, lo=-1, hi=-.56, rows=10)).join(soft(.815, .755, .715, n=4.6, kind=TRIM, colour=W, lo=-.555, hi=-.50, rows=2))
    for y in (-1, 1):
        k.patch(b, [(-.05 + y * .075 - .03, .6), (-.05 + y * .075 + .03, .6), (-.05 + y * .075 + .03, 1.08), (-.05 + y * .075 - .03, 1.08)], 'z-', TRIM, ink, .006, (2, 10))
    side = Shape()
    k.patch(side, [(-.15, .66), (.11, .66), (.11, .95), (-.15, .95)], 'x+', TRIM, W, .008, (8, 8), 1.0)
    b.both(side)
    for e in (-1, 1): # a seven on both sides, readable from each
        x = e * .418
        for (z0, y0), (z1, y1) in (((-.075, .885), (.045, .885)), ((.035 if e > 0 else -.065, .88), (-.035 if e > 0 else .005, .72))):
            b.tube([(x, y0, z0 - (0 if e > 0 else 0)), (x, y1, z1)], .017, TRIM, ink, 6, n=1)
    b.box(.66, .03, .17, (0, .98, -.45), TRIM, ink, (-10, 0, 0), .012, 2) # the wing on his back
    for x in (-.2, .2):
        b.box(.035, .19, .09, (x, .89, -.40), TRIM, ink, (18, 0, 0), .01, 1)
    for x in (-.34, .34):
        b.box(.025, .11, .19, (x, .985, -.45), TRIM, '#e2342f', (-10, 0, 0), .01, 1)
    c.on(1, b)
    limbs(c, shoe='#e2342f', glove=ink, sock=W, cuff=W)
    h = soft(.90, .50, .80, y=.985, n=4.0, kind=PAINT, lo=-.12, hi=1, rows=14)
    t = Shape().join(h)
    kh = Skin(h)
    for x in (-.075, .075):
        kh.patch(t, [(x - .035, -.36), (x + .035, -.36), (x + .035, .36), (x - .035, .36)], 'y+', TRIM, ink, .006, (2, 14))
    ring = [(x, .953, z) for x, z in rim(.445, .395, 4, 1, 44)]
    t.tube(ring + ring[:1], .022, TRIM, ink, 8, n=1)
    for q, col, k in ((GLASS, '#3a4a6a', 0), (TRIM, '#e2342f', .012)): # the visor, pushed up, in a red frame
        t.join(soft(.955 - k, .56 - k, .855 - k, y=.985, n=4.0, kind=q, colour=col, lo=.16 - k * 3, hi=.60 + k * 3, rows=6, seg=64, pick=lambda v, a, q=q, col=col, k=k: (q, col) if math.cos(a) > .30 - k * 4 else (None, None)))
    for e in (-1, 1):
        t.cyl(.05, .03, (e * .455, 1.04, .10), TRIM, '#e2342f', (0, 0, 90), seg=18, bevel=.008)
    return c, t


def noodle():
    """Combed once, in spring. The chopsticks have been there since."""
    c = Cube()
    b = soft(.79, .75, .68, n=4.3, taper=lambda v: 1 + .03 * v)
    k = Skin(b)
    blush(k, b, '#ff8f7a')
    for i in range(13): # a scarf with small checks
        b.join(soft(.83 - .012 * abs(i - 6) ** .8, .78, .72 - .012 * abs(i - 6) ** .8, n=4.3, kind=TRIM, colour='#d8322f' if i % 3 else '#fff0e0', lo=-.72 + i * .02, hi=-.70 + i * .02, rows=1))
    b.tube([(-.24, .50, .345), (-.27, .42, .39), (-.25, .33, .41)], [.04, .06, .065], TRIM, '#d8322f', 10, n=4).tube([(-.20, .50, .345), (-.16, .43, .385), (-.13, .37, .40)], [.04, .055, .06], TRIM, '#b8241f', 10, n=4).ball(.055, (-.22, .52, .345), TRIM, '#d8322f', (1.1, .9, .8), 12)
    c.on(1, b)
    limbs(c, shoe='#2f8a7a', glove='#fff4e0', cuff='#d8322f', leg='#3a4a6a')
    t = Shape()
    for i in range(54): # the hair: long, soft and going everywhere
        a = i * 2.39996
        r = .30 * math.sqrt((i + 1) / 54)
        x, z = math.sin(a) * r, math.cos(a) * r * .86
        o = 1.12 - r * .12
        l = .16 + .22 * rnd(i) + r * .5
        ex, ez = math.sin(a) * (.36 + .10 * rnd(i + 5)), math.cos(a) * (.31 + .09 * rnd(i + 8))
        if ez > .2 and abs(ex) < .3:
            l, ez = .10 + .05 * rnd(i), ez * .92
        if r < .12:
            l *= .35
        w = .035 * math.sin(i * 1.7)
        t.tube([(x, o, z), ((x + ex) / 2 + w, o + .085 + .05 * rnd(i + 2), (z + ez) / 2 - w), (ex, o - l * .25, ez), (ex + w * 1.4, o - l * .65, ez + w), (ex - w, o - l, ez - w)], [.03, .031, .029, .027, .022], TRIM, ['#ffe2a0', '#ffd888', '#fff0c0'][i % 3], 7, n=3)
    for a, col in ((.42, '#a8281f'), (.12, '#a8281f')):
        t.tube([(-.30, 1.02 + a * .3, -.14), (.36, 1.40 - a * .2, -.05)], [.012, .02], TRIM, col, 8, n=1)
    return c, t


def grey():
    """The seventh. Nobody painted him, so he wears a cloak of other people's colours."""
    c = Cube()
    b = soft(.79, .74, .67, n=5.6, kind=PAINT)
    k = Skin(b)
    for y in (.52, 1.02):
        k.line(b, [(-.36, y), (.36, y)], 'z+', .006, TRIM, '#6a6e80', .003)
    door = lambda a: .93 + .12 * abs(math.sin(a)) - .10 * math.cos(a) + (.55 * max(0, -math.cos(a)) ** 3)
    cloak, edge = shell(.93, .86, .82, .765, 3.6, door, rows=24, seg=64, thick=.03, pick=lambda u, a: (TRIM, ['#4a4760', '#544f6c', '#443f58'][int(a * 3.3 + u * 3) % 3]))
    cloak.tube(edge, .030, TRIM, '#6a6488', 10, n=1)
    b.join(cloak)
    kc = Skin(cloak)
    for i, (x, y, w, col) in enumerate(((-.22, .92, .10, '#e2847a'), (.10, .80, .12, '#e8c46a'), (-.08, .56, .11, '#7ab8a0'), (.24, .58, .09, '#8aa8d8'), (.22, 1.0, .08, '#c88ab8'))):
        kc.patch(b, [(x - w, y - w * .8), (x + w, y - w), (x + w * .9, y + w * .8), (x - w * 1.05, y + w * .9)], 'z-', TRIM, col, .007, (5, 5), .2)
        for j in range(7):
            f = -1 + j / 3
            kc.line(b, [(x + w * f, y + w * .78), (x + w * f, y + w * .98)], 'z-', .008, TRIM, '#e8e4f0', .011, .03)
    b.cyl(.05, .03, (0, .42, .385), TRIM, '#c8a24a', (90, 0, 0), seg=16, bevel=.008)
    c.on(1, b)
    limbs(c, shoe='#3a3850', glove='#b8bccc', sole='#8a8ea0', cuff='#544f6c')
    t = Shape().tube([(0, 1.10, -.20), (0, 1.20, -.34), (.01, 1.16, -.50), (.04, 1.02, -.58), (.09, .90, -.57)], [.17, .13, .085, .05, .018], TRIM, '#4f4a68', 14, n=5)
    return c, t


def patch():
    """Grey on the last page: twelve friends, twelve colours, sewn together with a grey thread."""
    c = Cube()
    cols = ['#ffb52e', '#e8b878', '#34b8c8', '#ff9430', '#ea4a3c', '#4aa83e', '#f584b4', '#8fc4ff', '#ff9a2c', '#e23a56', '#ffd028', '#f6dfb4']
    def pick(v, a):
        i, j = int(min(3, max(0, (math.asin(max(-1, min(1, math.copysign(abs(v) ** 2.5, v)))) / math.pi + .5) * 4))), int(a / 6.2832 * 8) % 8
        return TRIM, cols[(i * 5 + j * 3 + (i * j) % 4) % 12]
    b = soft(.80, .75, .69, n=5.0, pick=pick, rows=16, seg=48)
    k = Skin(b)
    blush(k, b, '#ff6f7a')
    for way, w in (('z+', .36), ('z-', .36)):
        for y in (.755 - .09, .755 + .16):
            for i in range(17):
                x = -w + i * w / 8.5
                if way == 'z+' and abs(x) < .28 and y < .8:
                    continue
                k.line(b, [(x, y - .02), (x + .02, y + .02)], way, .011, TRIM, '#5a5e70', .009, .05)
    b.cyl(.05, .028, (-.24, .475, .335), TRIM, '#9a9db0', (90, 0, 0), seg=20, bevel=.008)
    for a, q in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        b.ball(.009, (-.24 + a * .014, .475 + q * .014, .352), TRIM, '#3a3850', (1, 1, .5), 6)
    c.on(1, b)
    limbs(c, arm='#8fc4ff', kind=TRIM, shoe='#ea4a3c', glove='#ffd028', cuff='#f584b4', sock='#4aa83e', leg='#ff9430')
    t = Shape()
    for i in range(12):
        a, l = i * 2.39996, .11 + .07 * rnd(i)
        t.tube([(math.sin(a) * .05, 1.11, math.cos(a) * .05), (math.sin(a) * .10, 1.13 + l * .7, math.cos(a) * .10), (math.sin(a) * .19, 1.13 + l, math.cos(a) * .19)], [.034, .032, .012], TRIM, cols[i], 8, n=4)
    return c, t


# ---------- faces and hats
def eye():
    s = Shape().ball(.098, (0, 0, 0), TRIM, '#ffffff', (.86, 1.12, .30), 24)
    s.ball(.069, (0, -.008, .017), PAINT, W, (.88, 1.06, .26), 20).ball(.046, (0, -.008, .029), TRIM, '#161320', (.9, 1.08, .2), 16)
    s.ball(.0215, (.021, .034, .0375), HEAD, '#ffffff', (1, 1, .3), 10).ball(.0115, (-.018, -.034, .037), HEAD, '#ffffff', (1, 1, .3), 8)
    return s


def lip(pts, r=.013):
    return Shape().tube(pts, [r * .8, r, r, r * .8], TRIM, '#3a1a26', 8, n=5)


def smile():
    return lip([(-.075, .012, 0), (-.035, -.022, .003), (.035, -.022, .003), (.075, .012, 0)])


def laugh():
    s, pts = Shape(), []
    for i in range(9):
        a = math.pi * i / 8
        pts.append((math.cos(a) * .088, -math.sin(a) * .092 + .014))
    n = len(pts)
    for y, k, z, col in ((0, 1, .004, '#5a1424'),):
        o = s.verts([(x * k, yy * k, z) for x, yy in pts])
        s.face([o + i for i in range(n)][::-1], TRIM, col)
    s.ball(.055, (0, -.062, .004), TRIM, '#ff7a86', (1, .55, .16), 14).box(.13, .024, .012, (0, .002, .008), TRIM, '#ffffff', bevel=.005, seg=2)
    s.tube([(x, y, .006) for x, y in pts] + [(pts[0][0], pts[0][1], .006)], .010, TRIM, '#3a1a26', 7, n=1)
    return s


def wow():
    return Shape().ball(.046, (0, -.012, 0), TRIM, '#5a1424', (.86, 1.15, .14), 16).ball(.026, (0, -.04, .003), TRIM, '#ff7a86', (1, .6, .14), 12).ring(.046, .009, (0, -.012, .003), TRIM, '#3a1a26', 'z', 24, 7, 1).weld()


def grit():
    s = Shape().box(.15, .058, .012, (0, -.006, 0), TRIM, '#ffffff', bevel=.005, seg=2)
    for i in range(4):
        s.box(.005, .056, .013, (-.045 + i * .03, -.006, .001), TRIM, '#8a7a86')
    s.box(.15, .006, .013, (0, -.006, .001), TRIM, '#8a7a86')
    return s.tube([(-.076, .026, .004), (.076, .026, .004), (.076, -.038, .004), (-.076, -.038, .004), (-.076, .026, .004)], .009, TRIM, '#3a1a26', 7, n=1)


def smirk():
    return lip([(-.062, -.012, 0), (-.02, -.018, .003), (.035, -.008, .003), (.078, .026, 0)])


def sad():
    return lip([(-.066, -.022, 0), (-.03, .008, .003), (.03, .008, .003), (.066, -.022, 0)])


def brow():
    return Shape().tube([(-.058, -.008, 0), (0, .008, .006), (.058, -.006, 0)], [.010, .0165, .011], TRIM, '#2a1a22', 9, n=5)


def shades():
    s = Shape()
    for e in (-1, 1):
        s.box(.27, .17, .035, (e * .165, 0, .03), GLASS, '#20242e', bevel=.03, seg=3).box(.03, .04, .40, (e * .405, .04, -.18), TRIM, '#161820', bevel=.01, seg=1)
        s.box(.13, .03, .03, (e * .345, .045, .02), TRIM, '#161820', bevel=.008, seg=1)
    return s.box(.68, .035, .04, (0, .085, .034), TRIM, '#161820', bevel=.012, seg=2)


def h_cap():
    h = soft(.86, .50, .76, y=1.03, n=3.4, kind=PAINT, lo=.10, hi=1, rows=12)
    s = Shape().join(h).ball(.03, (0, 1.285, 0), TRIM, '#fff4e4', (1, .5, 1), 12)
    rows = [[(math.sin(a) * (.40 + .02 * u), 1.075 - .05 * u * u - .06 * abs(math.sin(a)) ** 2 * u, .30 + (.10 + .26 * u) * math.cos(a) ** .6) for a in np.linspace(-1.35, 1.35, 18)] for u in np.linspace(0, 1, 6)]
    s.grid(rows, PAINT, '#d8d8d8', flip=True)
    s.grid([[(x, y - .022, z) for x, y, z in r] for r in rows], TRIM, '#3a3f52')
    s.tube([(x, y - .011, z) for x, y, z in rows[-1]], .013, PAINT, '#c4c4c4', 7, n=1)
    k = Skin(h)
    for x in (-.14, .14):
        k.line(s, [(x * 1.4, 1.08), (x, 1.2), (x * .3, 1.27)], 'z+', .008, TRIM, '#fff4e4', .003)
    return s


def h_mathal():
    """The farmer's hat of bamboo and leaves."""
    prof = [(.001, 1.44), (.05, 1.425), (.12, 1.36), (.24, 1.27), (.38, 1.19), (.52, 1.13), (.60, 1.105)]
    s, n = Shape(), 44
    s.grid([[(math.sin(a) * r, y, math.cos(a) * r) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for r, y in prof], TRIM, wrap=True, flip=True, pick=lambda i, j: (TRIM, ['#e8c878', '#d8b05e', '#f0d48c', '#cfa552'][(i * 3 + j) % 4]))
    s.grid([[(math.sin(a) * r, y - .02, math.cos(a) * r) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for r, y in prof], TRIM, '#a8803a', wrap=True)
    for r, y in ((.60, 1.10), (.38, 1.195), (.18, 1.32)):
        s.ring(r, .013, (0, y, 0), TRIM, '#8a6428', 'y', 44, 7)
    for i in range(12):
        a = i / 12 * 6.283
        s.tube([(math.sin(a) * .03, 1.44, math.cos(a) * .03), (math.sin(a) * .24, 1.282, math.cos(a) * .24), (math.sin(a) * .60, 1.112, math.cos(a) * .60)], .007, TRIM, '#8a6428', 5, n=3)
    return s


def h_crown():
    s, n = Shape(), 40
    out = lambda r, y, a: (math.sin(a) * r, y, math.cos(a) * r * .92)
    top = lambda j: 1.23 + .10 * abs(math.cos(j / n * math.pi * 5)) ** 1.5
    s.grid([[out(.33, 1.08, j / n * 6.283) for j in range(n)], [out(.335, 1.16, j / n * 6.283) for j in range(n)], [out(.36, top(j), j / n * 6.283) for j in range(n)], [out(.335, top(j) - .004, j / n * 6.283) for j in range(n)], [out(.31, 1.10, j / n * 6.283) for j in range(n)]], CHROME, '#ffcf4a', wrap=True)
    s.ring(.335, .022, (0, 1.095, 0), CHROME, '#ffdf7a', 'y', 40, 8)
    for i in range(5):
        a = i / 5 * 6.283
        s.ball(.034, out(.362, 1.345, a), CHROME, '#ffe9a0', seg=12).ball(.032, out(.345, 1.165, a), GLASS, ['#e2342f', '#2f8fe0', '#2fb06a'][i % 3], (1, 1.2, .7), 10, (0, math.degrees(a), 0))
    return s


def h_party():
    s, n = Shape(), 28
    s.grid([[(math.sin(a) * r, y, math.cos(a) * r) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)] for r, y in [(.26 * (1 - i / 11), 1.09 + i * .052) for i in range(12)]], TRIM, wrap=True, pick=lambda i, j: (TRIM, ['#ff7ab0', '#fff4e4', '#7ad0e8', '#ffd45e'][((j + i * 2) // 4) % 4]))
    for i in range(22):
        a = i / 22 * 6.283
        s.ball(.034, (math.sin(a) * .262, 1.09, math.cos(a) * .262), TRIM, '#fff4e4' if i % 2 else '#ffd45e', seg=8)
    for i in range(18):
        a, b = i * 2.4, (i / 18) * 3.1
        s.ball(.03, (math.sin(a) * math.sin(b) * .055, 1.68 + math.cos(b) * .055, math.cos(a) * math.sin(b) * .055), TRIM, '#ffd45e', seg=8)
    return s


def h_prop():
    s = Shape().join(soft(.84, .46, .74, y=1.04, n=3.2, lo=.10, hi=1, rows=10, seg=48, pick=lambda v, a: (TRIM, ['#e2342f', '#ffd45e', '#2f8fe0', '#2fb06a'][int(a / 6.2832 * 8) % 4])))
    return s.ring(.36, .02, (0, 1.075, 0), TRIM, '#fff4e4', 'y', 40, 7, .8).cyl(.016, .10, (0, 1.31, 0), CHROME, '#c8ccd4', seg=10).ball(.034, (0, 1.375, 0), TRIM, '#e2342f', seg=12)


def prop():
    s = Shape()
    for e in (0, 1):
        s.join(Shape().box(.30, .014, .075, (.165, 0, 0), TRIM, '#ffd45e' if e else '#2f8fe0', (24, 0, 0), .006, 2), mirror=bool(e))
    return s.cyl(.03, .035, (0, 0, 0), TRIM, '#e2342f', seg=12, bevel=.006)


def h_gamcha():
    """The checked cotton towel, tied the way boatmen tie it."""
    s = Shape()
    for i in range(16):
        s.join(soft(.88 + .02 * math.sin(i * .9), .52, .78 + .02 * math.sin(i * .9), y=1.0, n=3.4, kind=TRIM, colour=['#d8322f', '#f4e8d8', '#d8322f', '#e85a50'][i % 4], lo=.12 + i * .054, hi=.12 + (i + 1) * .054 if i < 15 else 1, rows=1 if i < 15 else 3, seg=48, pick=lambda v, a, i=i: (TRIM, '#a81f22' if int(a * 7) % 5 == 0 else ['#d8322f', '#f4e8d8', '#d8322f', '#e85a50'][i % 4])))
    s.tube([(math.sin(a) * .435, 1.065 + .035 * math.cos(a), math.cos(a) * .385) for a in np.linspace(0, 6.283, 40)], .05, TRIM, '#d8322f', 10, n=1)
    return s.ball(.07, (.30, 1.10, .33), TRIM, '#e85a50', (1.1, .8, .8), 12).tube([(.31, 1.11, .35), (.42, 1.17, .38), (.50, 1.13, .36)], [.03, .055, .07], TRIM, '#d8322f', 9, n=4).tube([(.30, 1.09, .36), (.36, 1.0, .43), (.40, .92, .42)], [.03, .05, .06], TRIM, '#f4e8d8', 9, n=4)


friends = {'mango': mango, 'biscuit': biscuit, 'pixel': pixel, 'jilapi': jilapi, 'rocket': rocket, 'pepper': pepper, 'button': button, 'cloudy': cloudy, 'tiger': tiger, 'lychee': lychee, 'turbo': turbo, 'noodle': noodle, 'grey': grey, 'patch': patch}
paints = {'mango': '#ffb52e', 'biscuit': '#e8b878', 'pixel': '#34b8c8', 'jilapi': '#ff9430', 'rocket': '#ea4a3c', 'pepper': '#4aa83e', 'button': '#f584b4', 'cloudy': '#bcdcff', 'tiger': '#ff9a2c', 'lychee': '#e23a56', 'turbo': '#ffd028', 'noodle': '#f6dfb4', 'grey': '#9a9db0', 'patch': '#ffffff'}
parts = {'eye': eye, 'm_smile': smile, 'm_laugh': laugh, 'm_wow': wow, 'm_grit': grit, 'm_smirk': smirk, 'm_sad': sad, 'brow': brow, 'shades': shades, 'h_cap': h_cap, 'h_mathal': h_mathal, 'h_crown': h_crown, 'h_party': h_party, 'h_prop': h_prop, 'prop': prop, 'h_gamcha': h_gamcha}


def plain_kind(o):
    k = o.data.attributes['kind']
    v = np.zeros(len(o.data.polygons), np.int32)
    k.data.foreach_get('value', v)
    k.data.foreach_set('value', v % 16)


if __name__ == '__main__':
    out = sys.argv[1]
    only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    tmp = os.environ.get('BINS') or tempfile.mkdtemp()
    os.makedirs(tmp, exist_ok=True)
    show = {}
    for n, f in friends.items():
        if only and n not in only:
            continue
        c, t = f()
        a = save(c.s, f'{tmp}/{n}.bin', ground=False, tris=11000 if n == 'patch' else 6800, more={'at': AT, 'tall': 1.16}, soft=.34, reach=.4)
        plain_kind(a)
        b = save(t, f'{tmp}/{n}_t.bin', ground=False, tris=4600 if n == 'noodle' else 3000, soft=.34, reach=.4)
        for o in (a, b):
            o.location = (0, 0, 60)
        show[n] = [a, b]
    face = {}
    for n, f in parts.items():
        if only and n not in only and '--look' not in sys.argv and '--hats' not in sys.argv:
            continue
        o = save(f(), f'{tmp}/{n}.bin', ground=False, tris=1700, angle=50, soft=.3, reach=.4)
        o.location = (0, 0, 60)
        face[n] = o
    if '--look' in sys.argv or '--faces' in sys.argv:
        ims = []
        for i, (n, (a, b)) in enumerate(show.items()):
            for q in list(bpy.data.objects):
                q.hide_render = True
            group = [a, b]
            for e in (-1, 1):
                for part, y, z in (('eye', .835, .352), ('brow', .985, .358)):
                    q = face[part].copy()
                    bpy.context.scene.collection.objects.link(q)
                    q.location = (e * .165, y, z)
                    group.append(q)
            q = face['m_laugh' if i % 2 else 'm_smile'].copy()
            bpy.context.scene.collection.objects.link(q)
            q.location = (0, .66, .356)
            group.append(q)
            for o in group:
                o.hide_render = False
            a.location = b.location = (0, 0, 0)
            faces = '--faces' in sys.argv
            p = (sys.argv[sys.argv.index('--faces') + 1] if faces else tmp) + f'/{n}.' + ('png' if faces else 'jpg')
            picture(group, p, paints[n], eye=(-.9, 1.05, 3.4) if faces else (-1.6, 1.5, 3.6), look=(0, .72, 0), size=(400, 400), lens=62 if faces else 84, clear=faces, tint=True)
            a.location = b.location = (0, 0, 60)
            ims.append(p)
            for q in group[2:]:
                bpy.data.objects.remove(q)
        if '--look' in sys.argv:
            from PIL import Image
            w = Image.new('RGB', (1600, 400 * ((len(ims) + 3) // 4)), '#dfe6ee')
            for i, p in enumerate(ims):
                im = Image.open(p).convert('RGBA')
                w.paste(im, (i % 4 * 400, i // 4 * 400), im)
            w.save(sys.argv[sys.argv.index('--look') + 1], quality=90)
    if '--hats' in sys.argv:
        from PIL import Image
        hats = [n for n in parts if n.startswith('h_')] + ['shades']
        w = Image.new('RGB', (1600, 800), '#dfe6ee')
        body = next(iter(show.values()))[0]
        for i, n in enumerate(hats):
            for q in list(bpy.data.objects):
                q.hide_render, q.location = True, (0, 0, 60)
            body.hide_render, body.location = False, (0, 0, 0)
            face[n].hide_render, face[n].location = False, (0, .84, .36) if n == 'shades' else (0, 0, 0)
            if n == 'h_prop':
                face['prop'].hide_render, face['prop'].location = False, (0, 1.36, 0)
            picture([body, face[n]] + ([face['prop']] if n == 'h_prop' else []), f'{tmp}/{n}.jpg', '#ffb52e', eye=(-1.6, 1.9, 3.6), look=(0, .85, 0), size=(400, 400), lens=74, tint=True)
            w.paste(Image.open(f'{tmp}/{n}.jpg'), (i % 4 * 400, i // 4 * 400))
        w.save(sys.argv[sys.argv.index('--hats') + 1], quality=90)
    if not only:
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py'), tmp, out], check=True)
