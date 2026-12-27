"""The machines of Steel Delta, modelled part by part: python robots.py <robots.dat> [--look <picture>] [--faces <folder>]
Every part hangs on one of the 13 bones the people use, so the same poses move both. The bone travels in the upper bits of the part's kind."""
import sys, os, glob, tempfile, subprocess
from kit import *

D, F, S2, W = '#2a2f3a', '#454c5a', '#c4ccd6', '#ffffff'
AT = [[0, .95, 0], [0, 1.06, 0], [0, 1.5, 0], [.205, 1.42, 0], [.235, 1.13, 0], [-.205, 1.42, 0], [-.235, 1.13, 0], [.1, .92, 0], [.1, .5, 0], [-.1, .92, 0], [-.1, .5, 0], [.1, .09, 0], [-.1, .09, 0]]


class Bot:
    def __init__(self, at):
        self.s, self.at = Shape(), at

    def on(self, bone, part, mirror=False):
        n = len(self.s.k)
        self.s.join(part, mirror=mirror)
        for i in range(n, len(self.s.k)):
            self.s.k[i] += 16 * bone

    def pair(self, left, part):
        """The same part on the left bone and, mirrored, on the right one."""
        self.on(left, part)
        self.on({3: 5, 4: 6, 7: 9, 8: 10, 11: 12}[left], part, True)


def limb(bot, bone, a, b, r, armour, col=W, plate=(1.35, 1.15), up=0.12, down=0.16):
    """A frame rod with a piston beside it, a joint drum on top and a shell of armour."""
    x, y1, y0 = a[0], a[1], b[1]
    n, m = y1 - y0, (y1 + y0) / 2
    s = Shape()
    s.cyl(r * 0.92, r * 1.9, (x, y1, 0), TRIM, D, (0, 0, 90), seg=18, bevel=r * 0.14).cyl(r * 0.5, r * 2.06, (x, y1, 0), CHROME, S2, (0, 0, 90), seg=12)
    s.tube([(x, y1, 0), (x + (b[0] - x) * .5, m, 0.004), (b[0], y0 + r * .5, 0)], r * 0.46, TRIM, F, 10, n=2)
    s.tube([(x, y1 - n * .12, -r * .9), (b[0], y0 + n * .16, -r * .75)], r * 0.17, CHROME, S2, 8, n=1).tube([(x, y1 - n * .12, -r * .9), (x, m, -r * .84)], r * 0.27, TRIM, D, 8, n=1)
    if armour:
        h = n * (1 - up - down)
        s.box(r * 2 * plate[0], h, r * 2 * plate[1], ((x + b[0]) / 2, y0 + n * down + h / 2, r * .1), PAINT, col, bevel=r * .55, seg=3, taper=(1.1, 1.05))
        s.box(r * 1.5, h * .1, r * 2 * plate[1] + .008, ((x + b[0]) / 2, y0 + n * down + h * .72, r * .1), TRIM, D, bevel=.004, seg=1)
        s.box(r * .7, h * .28, .012, ((x + b[0]) / 2, y0 + n * down + h * .4, r * .1 + r * plate[1] + .001), TRIM, F, bevel=.005, seg=1)
    bot.pair(bone, s)


def hand(bot, r):
    at = bot.at[4]
    x, y = at[0], at[1] - .29
    s = Shape().cyl(r * .62, .05, (x, y + .025, 0), TRIM, D, seg=14, bevel=.008).box(r * 1.5, .075, r * 1.8, (x, y - .03, .004), TRIM, F, bevel=.018, seg=2)
    for i in range(4):
        z = (i - 1.5) * r * .46
        s.tube([(x + r * .3, y - .06, z), (x + r * .42, y - .105, z), (x - r * .05, y - .13, z), (x - r * .3, y - .1, z)], r * .19, TRIM, D, 7, n=2)
    s.tube([(x - r * .5, y - .02, r * .8), (x - r * .75, y - .07, r * 1.0), (x - r * .45, y - .11, r * .7)], r * .2, TRIM, D, 7, n=2)
    bot.pair(4, s)


def foot(bot, w, col=W):
    x, y = bot.at[11][0], bot.at[11][1]
    s = Shape().cyl(.04, w * 1.1, (x, y, 0), TRIM, D, (0, 0, 90), seg=14, bevel=.006).box(w, .06, .27, (x, .034, .045), TRIM, D, bevel=.02).box(w * .92, .06, .17, (x, .075, .085), PAINT, col, bevel=.025, seg=3, taper=(.8, .7)).box(w * .5, .05, .06, (x, .06, -.095), TRIM, F, bevel=.015)
    for k in (-1, 0, 1):
        s.box(w * .24, .04, .06, (x + k * w * .33, .03, .185), TRIM, F, bevel=.012)
    bot.pair(11, s)


def lens(s, at, r, c, ring=D):
    x, y, z = at
    s.cyl(r * 1.35, .03, (x, y, z), TRIM, ring, (90, 0, 0), seg=20, bevel=.006).cyl(r, .034, (x, y, z + .005), HEAD, c, (90, 0, 0), seg=18, bevel=.008)


def waist(bot, w, col=W):
    s = Shape().box(w * 1.5, .1, .17, (0, .95, 0), TRIM, D, bevel=.03, seg=3).box(w * .75, .13, .2, (0, .93, .008), PAINT, col, bevel=.035, seg=3, taper=(1.25, 1)).cyl(.055, w * 1.95, (0, .925, 0), TRIM, F, (0, 0, 90), seg=16, bevel=.01)
    s.both(Shape().box(.06, .12, .15, (w * .82, .945, 0), PAINT, col, (0, 0, -8), bevel=.02, seg=2))
    bot.on(0, s)
    q = Shape()
    for i in range(4):
        q.cyl(w * (.52 + .05 * i), .03, (0, 1.035 + i * .034, 0), TRIM, D if i % 2 else F, seg=18, bevel=.008)
    q.both(Shape().tube([(w * .45, 1.02, -.05), (w * .62, 1.09, -.065), (w * .5, 1.17, -.05)], .012, CHROME, S2, 7, n=3))
    bot.on(1, q)


def neck(bot, r=.045):
    s = Shape()
    for i in range(3):
        s.cyl(r * (1.1 - i * .08), .024, (0, 1.468 + i * .027, 0), TRIM, D if i % 2 else F, seg=14, bevel=.006)
    bot.on(1, s)


def grunt():
    b = Bot([list(p) for p in AT])
    waist(b, .17)
    s = Shape().box(.36, .27, .24, (0, 1.33, 0), PAINT, W, bevel=.055, seg=3, taper=(1.12, .92)).box(.2, .12, .2, (0, 1.18, 0), TRIM, D, bevel=.03).box(.26, .09, .05, (0, 1.42, .105), TRIM, D, (-16, 0, 0), .015)
    s.both(Shape().box(.12, .13, .04, (.085, 1.33, .125), PAINT, W, (-6, 10, 0), .02, 3).box(.05, .05, .06, (.17, 1.45, .02), TRIM, F, bevel=.015))
    for i in range(4):
        s.box(.1, .009, .012, (0, 1.235 + i * .017, .117), TRIM, '#14171d', (-6, 0, 0), .002, 1)
    lens(s, (0, 1.345, .14), .021, '#ff5a3a')
    s.box(.25, .24, .11, (0, 1.33, -.16), TRIM, F, bevel=.03).box(.17, .05, .03, (0, 1.4, -.22), HEAD, '#ff9a3a', bevel=.008, seg=1)
    s.both(Shape().cyl(.036, .24, (.08, 1.32, -.225), TRIM, D, seg=14, bevel=.01).cyl(.039, .025, (.08, 1.39, -.225), PAINT, W, seg=14).tube([(.1, 1.46, -.18), (.15, 1.5, -.1), (.13, 1.47, .02)], .011, TRIM, '#d8342a', 7, n=3))
    b.on(1, s)
    neck(b)
    h = Shape().box(.2, .19, .22, (0, 1.63, .005), PAINT, W, bevel=.06, seg=4, taper=(.86, .84)).box(.18, .075, .1, (0, 1.555, .065), TRIM, D, bevel=.025, seg=2, taper=(1.1, 1)).box(.165, .046, .04, (0, 1.64, .102), TRIM, '#0c0e13', bevel=.012).box(.135, .02, .03, (0, 1.642, .113), HEAD, '#ff4a30', bevel=.006, seg=1).box(.03, .05, .2, (0, 1.72, -.01), TRIM, D, bevel=.01)
    h.both(Shape().cyl(.044, .03, (.106, 1.63, 0), TRIM, D, (0, 0, 90), seg=16, bevel=.008).cyl(.022, .04, (.11, 1.63, 0), CHROME, S2, (0, 0, 90), seg=12)).tube([(.112, 1.65, -.02), (.118, 1.8, -.05)], .005, TRIM, D, 6, n=1).ball(.011, (.118, 1.805, -.051), TAIL, '#ff3a2a', seg=8)
    b.on(2, h)
    limb(b, 3, b.at[3], b.at[4], .046, True)
    b.pair(3, Shape().ball(.098, (.222, 1.43, 0), PAINT, W, (.95, .82, 1.05), 16).box(.15, .022, .2, (.225, 1.4, 0), TRIM, D, bevel=.008))
    limb(b, 4, b.at[4], [.235, .86, 0], .044, True, plate=(1.45, 1.35))
    hand(b, .044)
    limb(b, 7, b.at[7], b.at[8], .056, True)
    limb(b, 8, b.at[8], b.at[11], .052, True, plate=(1.35, 1.35))
    b.pair(8, Shape().box(.085, .1, .05, (.1, .505, .062), PAINT, W, bevel=.022, seg=3))
    foot(b, .115)
    return b


def rush():
    b = Bot([list(p) for p in AT])
    waist(b, .135)
    s = Shape().box(.26, .25, .18, (0, 1.33, 0), PAINT, W, bevel=.05, seg=3, taper=(1.32, .9)).box(.13, .13, .15, (0, 1.17, 0), TRIM, D, bevel=.03).box(.05, .24, .02, (0, 1.34, .096), TRIM, D, (-4, 0, 0), .008)
    s.both(Shape().box(.045, .012, .02, (.06, 1.3, .092), TRIM, D, (0, 0, 32), .003, 1).box(.045, .012, .02, (.062, 1.26, .09), TRIM, D, (0, 0, 32), .003, 1).box(.05, .2, .1, (.075, 1.36, -.13), TRIM, F, (12, 0, 0), .02).cyl(.026, .06, (.075, 1.25, -.155), HEAD, '#7fe4ff', (12, 0, 0), seg=12, bevel=.006))
    lens(s, (0, 1.4, .1), .016, '#fff04a')
    b.on(1, s)
    neck(b, .035)
    h = Shape().box(.15, .13, .25, (0, 1.63, .015), PAINT, W, bevel=.045, seg=3, taper=(.7, .7)).box(.13, .05, .12, (0, 1.565, .05), TRIM, D, bevel=.018, taper=(1.15, 1)).box(.14, .03, .05, (0, 1.625, .115), HEAD, '#fff04a', (0, 0, 0), .012, 2)
    h.both(Shape().box(.012, .16, .06, (.08, 1.7, -.06), PAINT, W, (-28, 0, 12), .005, 1).cyl(.03, .022, (.078, 1.62, 0), TRIM, D, (0, 0, 90), seg=14, bevel=.006))
    b.on(2, h)
    limb(b, 3, b.at[3], b.at[4], .036, True)
    b.pair(3, Shape().box(.1, .1, .13, (.222, 1.44, 0), PAINT, W, (0, 0, -14), .035, 3))
    limb(b, 4, b.at[4], [.235, .86, 0], .036, True, plate=(1.3, 1.3))
    b.pair(4, Shape().box(.014, .24, .05, (.285, 1.0, -.02), CHROME, S2, (8, 0, 4), .004, 1))
    hand(b, .038)
    limb(b, 7, b.at[7], b.at[8], .046, True, plate=(1.25, 1.4))
    limb(b, 8, b.at[8], b.at[11], .04, True, plate=(1.3, 1.45))
    b.pair(8, Shape().box(.06, .16, .035, (.1, .52, .062), PAINT, W, (-10, 0, 0), .015, 2).cyl(.022, .1, (.1, .3, -.075), HEAD, '#7fe4ff', (6, 0, 0), seg=10, bevel=.005))
    foot(b, .09)
    return b


def heavy():
    at = [list(p) for p in AT]
    for i, s in ((3, 1), (4, 1), (5, -1), (6, -1)):
        at[i][0] = s * (.3 if i % 2 else .345)
    for i, s in ((7, 1), (8, 1), (9, -1), (10, -1), (11, 1), (12, -1)):
        at[i][0] = s * .15
    at[2][1] = 1.53
    b = Bot(at)
    waist(b, .25)
    s = Shape().box(.5, .34, .36, (0, 1.33, 0), PAINT, W, bevel=.09, seg=4, taper=(1.1, .9)).box(.32, .12, .27, (0, 1.15, 0), TRIM, D, bevel=.035).box(.34, .2, .06, (0, 1.36, .17), TRIM, F, (-8, 0, 0), .02).box(.3, .16, .05, (0, 1.36, .19), PAINT, W, (-8, 0, 0), .018, 2)
    lens(s, (0, 1.37, .222), .034, '#ffcf4a')
    for i in range(5):
        s.box(.2, .01, .02, (0, 1.18 + i * .018, .165), TRIM, '#14171d', (0, 0, 0), .002, 1)
    s.both(Shape().cyl(.11, .24, (.13, 1.38, -.24), TRIM, F, (0, 0, 0), seg=20, bevel=.02).cyl(.114, .03, (.13, 1.45, -.24), PAINT, W, seg=20).cyl(.114, .03, (.13, 1.31, -.24), PAINT, W, seg=20).tube([(.2, 1.3, -.2), (.33, 1.28, -.08), (.33, 1.12, .06)], .022, TRIM, '#d8a83a', 8, n=4).tube([(.17, 1.52, -.16), (.17, 1.66, -.2)], .03, TRIM, D, 10, n=1).cyl(.024, .012, (.17, 1.664, -.2), TRIM, '#08090c', (10, 0, 0), seg=10))
    s.box(.32, .1, .14, (0, 1.52, -.06), PAINT, W, bevel=.035, seg=3)
    b.on(1, s)
    h = Shape().box(.2, .15, .2, (0, 1.61, .05), PAINT, W, bevel=.055, seg=4, taper=(.8, .8)).box(.18, .06, .08, (0, 1.6, .12), TRIM, '#0c0e13', bevel=.018)
    for x in (-.05, 0, .05):
        h.cyl(.016, .02, (x, 1.6, .162), HEAD, '#ffcf4a', (90, 0, 0), seg=12, bevel=.004)
    h.box(.15, .035, .06, (0, 1.545, .13), TRIM, D, bevel=.012)
    b.on(2, h)
    limb(b, 3, b.at[3], b.at[4], .068, True)
    b.pair(3, Shape().ball(.17, (.33, 1.45, 0), PAINT, W, (.9, .8, 1), 20).cyl(.125, .03, (.36, 1.39, 0), TRIM, D, (0, 0, 14), seg=20, bevel=.008).cyl(.05, .03, (.47, 1.47, 0), TRIM, D, (0, 0, 76), seg=14, bevel=.006))
    limb(b, 4, b.at[4], [.345, .86, 0], .068, True, plate=(1.45, 1.5))
    b.pair(4, Shape().box(.15, .05, .18, (.345, .9, 0), TRIM, D, bevel=.018))
    hand(b, .062)
    limb(b, 7, b.at[7], b.at[8], .078, True, plate=(1.35, 1.35))
    limb(b, 8, b.at[8], b.at[11], .076, True, plate=(1.35, 1.5))
    b.pair(8, Shape().box(.14, .15, .07, (.15, .5, .09), PAINT, W, bevel=.032, seg=3).box(.05, .05, .02, (.15, .5, .128), TRIM, D, bevel=.006))
    foot(b, .17)
    return b


def sniper():
    b = Bot([list(p) for p in AT])
    waist(b, .13)
    s = Shape().box(.24, .24, .17, (0, 1.33, 0), PAINT, W, bevel=.05, seg=3, taper=(1.25, .9)).box(.12, .15, .13, (0, 1.17, 0), TRIM, D, bevel=.03)
    rows = []
    for i, k in enumerate(np.linspace(0, 1, 9)):
        row = []
        for a in np.linspace(-2.35, 2.35, 27):
            r = .11 + .15 * k ** .7 + .012 * math.sin(a * 9) * k
            y = 1.5 - .3 * k - .3 * k * max(0, abs(a) - 1.25) / 1.1 + .012 * math.sin(a * 9)
            row.append((math.sin(a + math.pi) * -r * 1.18, y, math.cos(a + math.pi) * r * .92 + .012))
        rows.append(row)
    s.grid(rows, TRIM, '#c9bd98')
    s.grid([[(x * .985, y - .004, z * .985) for x, y, z in r] for r in rows], TRIM, '#8f8566', flip=True)
    s.tube([(math.sin(a) * .1, 1.475 + .012 * math.sin(a * 5), math.cos(a) * .095) for a in np.linspace(0, 2 * math.pi, 17)], .032, TRIM, '#c9bd98', 9, n=2)
    s.cyl(.05, .3, (-.06, 1.34, -.15), TRIM, F, (0, 0, 14), seg=14, bevel=.01).cyl(.053, .03, (-.085, 1.44, -.15), PAINT, W, (0, 0, 14), seg=14)
    b.on(1, s)
    neck(b, .032)
    h = Shape().box(.15, .17, .19, (0, 1.64, 0), PAINT, W, bevel=.055, seg=4, taper=(.82, .8)).box(.12, .1, .06, (0, 1.63, .08), TRIM, D, bevel=.02)
    h.cyl(.045, .09, (.022, 1.645, .12), TRIM, D, (90, 0, 0), seg=20, bevel=.008).cyl(.035, .096, (.022, 1.645, .122), HEAD, '#6affd0', (90, 0, 0), seg=18, bevel=.01)
    h.cyl(.018, .05, (-.045, 1.665, .11), TRIM, D, (90, 0, 0), seg=12, bevel=.004).cyl(.012, .056, (-.045, 1.665, .112), HEAD, '#6affd0', (90, 0, 0), seg=10)
    h.box(.03, .04, .16, (.09, 1.7, .02), TRIM, F, bevel=.01).cyl(.02, .02, (.09, 1.7, .11), GLASS, '#101820', (90, 0, 0), seg=12).tube([(-.075, 1.7, -.04), (-.085, 1.92, -.09)], .0045, TRIM, D, 6, n=1)
    b.on(2, h)
    limb(b, 3, b.at[3], b.at[4], .034, True)
    limb(b, 4, b.at[4], [.235, .86, 0], .035, True, plate=(1.35, 1.3))
    hand(b, .038)
    limb(b, 7, b.at[7], b.at[8], .044, True)
    limb(b, 8, b.at[8], b.at[11], .041, True, plate=(1.3, 1.35))
    b.pair(8, Shape().box(.07, .1, .04, (.1, .51, .055), PAINT, W, bevel=.018, seg=2))
    foot(b, .1)
    return b


def drone():
    s = Shape().ball(.2, (0, 0, 0), PAINT, W, (1, .55, 1.15), 22).cyl(.205, .035, (0, 0, 0), TRIM, D, seg=26, bevel=.01).box(.16, .06, .2, (0, .1, -.04), TRIM, F, bevel=.02)
    lens(s, (0, -.015, .215), .05, '#ff5a3a')
    s.tube([(0, .12, -.1), (0, .26, -.14)], .006, TRIM, D, 6, n=1).ball(.013, (0, .265, -.142), TAIL, '#ff3a2a', seg=8).cyl(.02, .3, (0, -.13, .16), TRIM, D, (90, 0, 0), seg=10, bevel=.004).box(.06, .06, .16, (0, -.12, .02), TRIM, F, bevel=.015)
    for x in (-1, 1):
        for z in (-1, 1):
            s.tube([(x * .14, .02, z * .13), (x * .33, .07, z * .29)], .02, TRIM, F, 8, n=1).cyl(.045, .09, (x * .36, .07, z * .32), PAINT, W, seg=14, bevel=.01).ring(.17, .012, (x * .36, .11, z * .32), TRIM, D, 'y', 26, 6).cyl(.158, .004, (x * .36, .115, z * .32), GLASS, '#5a6472', seg=22)
            for a in (0, 60, 120):
                s.box(.31, .004, .012, (x * .36, .12, z * .32), TRIM, D, (0, a, 0), 0)
    return s


def base():
    s = Shape().cyl(.5, .1, (0, .05, 0), TRIM, D, seg=28, bevel=.03).cyl(.2, .55, (0, .4, 0), TRIM, F, seg=22, r2=.15, bevel=.02).cyl(.23, .08, (0, .7, 0), TRIM, D, seg=22, bevel=.02)
    for i in range(6):
        a = i * math.pi / 3
        s.box(.1, .07, .22, (math.sin(a) * .42, .1, math.cos(a) * .42), PAINT, W, (0, i * 60, 0), .02).box(.05, .42, .1, (math.sin(a) * .2, .32, math.cos(a) * .2), TRIM, D, (-10, i * 60, 0), .012)
    return s


def turret():
    """Looks along -z, like the camera."""
    s = Shape().box(.5, .36, .56, (0, 0, .02), PAINT, W, bevel=.09, seg=4, taper=(.82, .85)).box(.34, .2, .2, (0, -.02, -.28), TRIM, D, bevel=.04).box(.3, .12, .3, (0, .2, .06), TRIM, F, bevel=.03).box(.26, .035, .03, (0, .1, -.28), HEAD, '#ff4a3a', bevel=.008, seg=1)
    s.both(Shape().cyl(.045, .5, (.11, -.05, -.5), TRIM, F, (90, 0, 0), seg=14, bevel=.008).cyl(.028, .72, (.11, -.05, -.62), CHROME, S2, (90, 0, 0), seg=12).cyl(.05, .1, (.11, -.05, -.95), TRIM, D, (90, 0, 0), seg=14, bevel=.012).cyl(.12, .09, (.29, 0, .04), TRIM, D, (0, 0, 90), seg=20, bevel=.015).cyl(.13, .16, (.36, -.05, .12), PAINT, W, (0, 0, 90), seg=20, bevel=.02))
    return s


def side(s, pts, w, x=0.0, kind=PAINT, colour=W, bevel=0.04, seg=2):
    """A side view (z, y) cut out of a plate that is w thick."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x - w / 2, y, z)) for z, y in pts])
    for v in bmesh.ops.extrude_face_region(bm, geom=[f])['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x += w
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    e = [q for q in bm.edges if len(q.link_faces) == 2 and q.calc_face_angle(0) > 0.6]
    bmesh.ops.bevel(bm, geom=e, offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    return s._bm(bm, (0, 0, 0), (0, 0, 0), kind, colour)


def wtop():
    """The body of the Walker. Looks along -z. The core sits at (0, 0, -1.32)."""
    s = Shape()
    side(s, [(-1.0, -.62), (-1.22, -.3), (-1.22, .42), (-.95, .82), (.5, 1.02), (1.15, .7), (1.3, .1), (1.1, -.5), (.6, -.78)], 1.9, bevel=.14, seg=4)
    side(s, [(-.7, -.55), (-.85, .1), (-.6, .62), (.55, .78), (1.0, .42), (.95, -.35), (.5, -.6)], 2.5, colour='#d9dde4', bevel=.12, seg=3)
    side(s, [(-.55, -.74), (-.7, -.5), (.7, -.5), (.6, -.9), (.2, -1.0), (-.3, -.98)], 1.5, kind=TRIM, colour=D, bevel=.07, seg=3)
    # the ring around the core, with bolts
    s.cyl(.86, .3, (0, 0, -1.2), TRIM, D, (90, 0, 0), seg=40, bevel=.06).cyl(.7, .34, (0, 0, -1.2), TRIM, '#0a0c11', (90, 0, 0), seg=36, bevel=.03)
    for i in range(12):
        a = i * math.pi / 6
        s.cyl(.045, .06, (math.sin(a) * .78, math.cos(a) * .78, -1.35), CHROME, S2, (90, 0, 0), seg=8, bevel=.01)
    # a brow with two eyes
    side(s, [(-1.0, .78), (-1.36, .62), (-1.4, .74), (-1.0, 1.02), (-.3, 1.1), (-.3, .92)], 1.72, colour=W, bevel=.05, seg=3)
    s.both(Shape().box(.42, .1, .06, (.52, .7, -1.33), HEAD, '#ff4a30', (0, 0, 8), .02).box(.5, .17, .04, (.52, .7, -1.31), TRIM, '#0a0c11', (0, 0, 8), .02))
    for i in range(9):
        s.box(.16, .2, .012, (-.8 + i * .2, -.66, -.9), TRIM, D if i % 2 else '#ffb52e', (-28, 0, 0), .0)
    h = Shape()
    # shoulders that carry the guns, and rocket boxes above them
    h.cyl(.4, .5, (1.42, .12, 0), TRIM, D, (0, 0, 90), seg=26, bevel=.05).cyl(.3, .56, (1.44, .12, 0), CHROME, '#8d95a2', (0, 0, 90), seg=22, bevel=.03)
    side(h, [(-.42, 1.08), (-.5, 1.5), (-.4, 1.76), (.72, 1.7), (.8, 1.2), (.6, 1.04)], .82, .92, bevel=.07, seg=3)
    h.box(.72, .56, .05, (.92, 1.42, -.47), TRIM, '#0d0f14', (-8, 0, 0), .02)
    for i in range(6):
        x, y = .92 + (i % 3 - 1) * .22, 1.3 + (i // 3) * .25
        h.cyl(.095, .1, (x, y, -.5), TRIM, F, (82, 0, 0), seg=16, bevel=.012).cyl(.06, .12, (x, y, -.51), HEAD, '#ff6a3a', (82, 0, 0), seg=14, r2=.02)
    h.box(.5, .3, .3, (.92, 1.0, .2), TRIM, D, bevel=.05)
    # vents, hoses and exhausts at the back
    for i in range(6):
        h.box(.5, .05, .06, (.45, -.12 + i * .1, 1.28 - abs(i - 2) * .02), TRIM, '#14171d', (-20, 0, 0), .01, 1)
    h.tube([(.85, .5, 1.0), (1.05, .9, 1.15), (1.0, 1.35, 1.05), (1.02, 1.7, .95)], .1, CHROME, '#6d747f', 14, n=4).tube([(1.02, 1.68, .955), (1.03, 1.78, .93)], .125, TRIM, D, 14, n=1)
    h.tube([(.7, -.6, -.6), (1.15, -.75, -.3), (1.3, -.35, 0)], .045, TRIM, '#d8342a', 10, n=5).tube([(.62, -.62, -.5), (1.1, -.86, -.1), (1.28, -.35, .14)], .045, TRIM, D, 10, n=5)
    h.box(.03, .5, .9, (1.255, .12, .1), TRIM, F, bevel=.01).box(.02, .1, .5, (1.275, .24, .1), HEAD, '#7fe4ff', bevel=.01)
    for y, z in ((.4, -.5), (.4, .7), (-.3, -.5), (-.3, .7)):
        h.cyl(.035, .03, (1.262, y, z), CHROME, S2, (0, 0, 90), seg=8)
    s.both(h)
    s.tube([(.3, 1.02, .75), (.32, 2.1, .85)], .022, TRIM, D, 8, n=1).ball(.05, (.32, 2.12, .85), TAIL, '#ff3a2a', seg=12).cyl(.3, .08, (-.3, 1.06, .6), TRIM, D, seg=26, bevel=.02)
    s.cyl(.27, .05, (-.3, 1.16, .55), CHROME, S2, (35, 0, 0), r2=.05, seg=24)
    # hip block
    s.cyl(.5, .4, (0, -.98, .05), TRIM, F, seg=28, bevel=.06).cyl(.62, .1, (0, -1.1, .05), TRIM, D, seg=30, bevel=.03).cyl(.24, 2.3, (0, -1.16, .08), TRIM, D, (0, 0, 90), seg=22, bevel=.03)
    return s


def wdoor():
    s = Shape()
    side(s, [(-.075, -.6), (-.09, 0), (-.075, .6), (.03, .66), (.05, 0), (.03, -.66)], .66, bevel=.03, seg=3)
    s.box(.5, .1, .03, (0, .3, -.09), TRIM, '#ffb52e', bevel=.01).box(.5, .1, .03, (0, -.3, -.09), TRIM, '#ffb52e', bevel=.01).cyl(.08, .05, (0, 0, -.1), CHROME, S2, (90, 0, 0), seg=16, bevel=.012)
    return s


def wguns():
    s, h = Shape(), Shape()
    h.box(.44, .56, 1.1, (1.82, 0, -.25), PAINT, W, bevel=.1, seg=3).box(.3, .3, .5, (1.82, -.05, -.95), TRIM, D, bevel=.06)
    h.cyl(.24, .3, (1.82, -.05, -1.25), TRIM, F, (90, 0, 0), seg=24, bevel=.03)
    for i in range(6):
        a = i * math.pi / 3
        x, y = 1.82 + math.sin(a) * .14, -.05 + math.cos(a) * .14
        h.cyl(.047, 1.1, (x, y, -1.85), CHROME, '#7d8592', (90, 0, 0), seg=12, bevel=.008).cyl(.03, .02, (x, y, -2.41), TRIM, '#050608', (90, 0, 0), seg=10)
    for z in (-1.6, -2.28):
        h.cyl(.215, .07, (1.82, -.05, z), TRIM, D, (90, 0, 0), seg=24, bevel=.015)
    h.box(.36, .5, .56, (1.86, -.42, -.1), TRIM, '#4c5238', bevel=.06, seg=3).box(.06, .1, .7, (2.05, .08, -.2), TRIM, '#ffb52e', bevel=.015)
    h.tube([(1.86, -.3, -.4), (1.95, -.4, -.75), (1.88, -.2, -1.0)], .06, CHROME, '#c79a3c', 10, n=4)
    return s.both(h)


def wthigh():
    """Left leg; x > 0 is outside. Its joint is at the origin and it hangs 1.45 down."""
    s = Shape().cyl(.42, .62, (0, 0, 0), TRIM, D, (0, 0, 90), seg=30, bevel=.06).cyl(.26, .7, (0, 0, 0), CHROME, '#8d95a2', (0, 0, 90), seg=24, bevel=.03)
    side(s, [(-.3, .28), (-.4, -.2), (-.3, -1.15), (-.1, -1.4), (.16, -1.36), (.36, -.8), (.4, -.1), (.2, .3)], .36, kind=TRIM, colour=F, bevel=.06, seg=3)
    side(s, [(-.42, .2), (-.5, -.3), (-.36, -1.05), (.02, -1.18), (.4, -.75), (.46, -.1), (.2, .36), (-.2, .38)], .2, .26, bevel=.07, seg=3)
    s.box(.04, .7, .12, (.37, -.4, -.02), TRIM, '#ffb52e', bevel=.01)
    s.tube([(-.1, -.1, .44), (-.1, -.7, .5)], .085, TRIM, D, 14, n=1).tube([(-.1, -.7, .5), (-.1, -1.25, .3)], .05, CHROME, S2, 12, n=1)
    return s


def wshin():
    s = Shape().cyl(.33, .56, (0, 0, 0), TRIM, D, (0, 0, 90), seg=26, bevel=.05).cyl(.18, .62, (0, 0, 0), CHROME, '#8d95a2', (0, 0, 90), seg=20, bevel=.02)
    side(s, [(-.2, .1), (-.26, -.5), (-.16, -1.5), (.14, -1.5), (.22, -.6), (.2, .1)], .3, kind=TRIM, colour=F, bevel=.05, seg=3)
    side(s, [(-.34, .14), (-.4, -.35), (-.26, -1.1), (.06, -1.2), (.16, -.6), (.1, .1), (-.1, .3)], .46, bevel=.08, seg=4)
    for sg in (-1, 1):
        s.tube([(sg * .16, -.2, .28), (sg * .16, -.85, .3)], .075, TRIM, D, 12, n=1).tube([(sg * .16, -.85, .3), (sg * .13, -1.42, .16)], .045, CHROME, S2, 10, n=1)
    for i in range(3):
        s.box(.28, .04, .02, (0, -.4 - i * .12, -.385 + i * .012), TRIM, D, bevel=.006)
    return s


def wfoot():
    s = Shape().cyl(.22, .5, (0, .04, 0), TRIM, D, (0, 0, 90), seg=22, bevel=.03).box(.62, .22, .8, (0, -.02, -.02), TRIM, F, bevel=.07, seg=3)
    for x, a in ((-.3, 14), (0, 0), (.3, -14)):
        t = Shape()
        side(t, [(-.95, -.13), (-.9, .0), (-.5, .16), (-.1, .14), (-.05, -.13)], .24, x, bevel=.045, seg=3)
        t.box(.18, .06, .2, (x, -.1, -.92), TRIM, D, bevel=.02)
        s.join(t)
    side(s, [(.3, -.13), (.35, .12), (.62, .06), (.78, -.13)], .36, bevel=.04, seg=3)
    return s


def prohori():
    """The mind of the machines: one great eye in a cage of ribs. Looks along +z."""
    s = Shape().ball(1.0, (0, 0, 0), TRIM, D, seg=36).cyl(.72, .3, (0, 0, .84), TRIM, F, (90, 0, 0), seg=40, bevel=.05).cyl(.6, .02, (0, 0, .985), TRIM, '#07090d', (90, 0, 0), seg=36).ball(.46, (0, 0, .97), HEAD, '#ff5a30', (1, 1, .42), 28).ball(.2, (0, 0, 1.13), HEAD, '#fff0c0', (1, 1, .35), 20)
    for i in range(10):
        a = i * math.pi / 5 + .314
        c, n = math.cos(a), math.sin(a)
        s.tube([(c * .74, n * .74, .98), (c * 1.12, n * 1.12, .5), (c * 1.24, n * 1.24, -.2), (c * .8, n * .8, -.95)], [.05, .09, .1, .06], PAINT, W, 10, n=5)
        s.box(.12, .12, .1, (c * .8, n * .8, .93), CHROME, S2, (0, 0, math.degrees(a)), .02)
    for i in range(7):
        a = i * math.pi * 2 / 7
        s.tube([(math.cos(a) * .5, .7 + math.sin(a) * .1, -.5), (math.cos(a) * .8, 1.6, -.6 + math.sin(a) * .3), (math.cos(a) * .5, 2.6, -.2 + math.sin(a) * .3), (math.cos(a) * .7, 3.6, math.sin(a) * .4)], .07 + (i % 3) * .02, TRIM, [D, '#8a2f28', F][i % 3], 10, n=5)
    s.ring(1.3, .05, (0, 0, 0), CHROME, '#8d95a2', 'z', 48, 8)
    return s


if __name__ == '__main__':
    out = sys.argv[1]
    for o in list(bpy.data.objects): # the empty file starts with a cube, which would throw shade on everything
        bpy.data.objects.remove(o)
    bots = {'grunt': grunt, 'rush': rush, 'heavy': heavy, 'sniper': sniper, 'drone': drone, 'base': base, 'turret': turret, 'wtop': wtop, 'wdoor': wdoor, 'wguns': wguns, 'wthigh': wthigh, 'wshin': wshin, 'wfoot': wfoot, 'prohori': prohori}
    lots = {'wtop': 8000, 'prohori': 7000, 'wdoor': 700, 'wthigh': 2600, 'wshin': 2600, 'wfoot': 2200, 'wguns': 5200}
    tmp = tempfile.mkdtemp()
    objs = []
    for i, (n, f) in enumerate(bots.items()):
        b = f()
        if isinstance(b, Bot):
            o = save(b.s, f'{tmp}/{n}.bin', ground=False, tris=9000, more={'at': b.at, 'tall': 1.75})
        else:
            o = save(b, f'{tmp}/{n}.bin', ground=False, tris=lots.get(n, 5000))
        o.location.x = i * 1.15 - 3
        k = o.data.attributes['kind']
        v = np.zeros(len(o.data.polygons), np.int32)
        k.data.foreach_get('value', v)
        k.data.foreach_set('value', v % 16)
        if n in ('drone', 'turret'):
            o.location.y = 1.1
        objs.append(o)
    if '--look' in sys.argv:
        picture(objs, sys.argv[sys.argv.index('--look') + 1], '#c8752f', eye=(1.2, 1.7, 8.4), look=(.4, .85, 0), size=(1500, 520), lens=42)
    if '--faces' in sys.argv:
        out2 = sys.argv[sys.argv.index('--faces') + 1]
        by = dict(zip(bots, objs))
        for n, paint in (('grunt', '#7b8aa6'), ('rush', '#e0a030'), ('heavy', '#a83f3a'), ('sniper', '#3f8a78'), ('prohori', '#c9cdd4')):
            o = by[n]
            o.location = (0, 0, 0)
            for q in objs:
                q.hide_render = q is not o
            big = n == 'prohori'
            t = 0 if big else 1.6 if n != 'heavy' else 1.62
            picture([o], f'{out2}/{n}.png', paint, eye=(-1.5, .5, 6.4) if big else (-.5, t + .14, 1.75), look=(0, 0, 0) if big else (0, t - .06, 0), size=(400, 400), lens=62, clear=True)
        w = [by[n] for n in ('wtop', 'wguns')]
        for q in objs:
            q.hide_render = q not in w
            if q in w:
                q.location = (0, 0, 0)
        picture(w, f'{out2}/walker.png', '#6d7890', eye=(-4.2, .6, -8.6), look=(0, .25, 0), size=(400, 400), lens=60, clear=True)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pack.py'), tmp, out], check=True)
