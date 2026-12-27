"""Wind-up tin toys of Chawkbazar and the things of Potka Panic, made with kit.py.
python toys.py <out.dat> [--look folder] [names]
HEAD is used as glossy enamel of any colour (it glows when a toy is hit), CHROME for keys and springs. A cell of the maze is 1.4 m."""
import sys, math, os, gzip, json, struct, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

E = HEAD
WHITE, INK, RED, GOLD, CREAM = '#fff4e0', '#1c1a2a', '#e23a2e', '#ffc233', '#ffe9c4'


def loft(st, pick, n=22, seg=30, pw=2.0, cap=True):
    """A smooth skin along z over stations (z, y, half width, half height)."""
    s = Shape()
    rows = smooth_row(st, max(2, n // (len(st) - 1)))
    pts = []
    for z, y, w, h in rows:
        r = []
        for j in range(seg):
            a = 2 * math.pi * j / seg
            c, d = math.cos(a), math.sin(a)
            r.append((abs(c) ** (2 / pw) * math.copysign(max(w, .001), c), y + abs(d) ** (2 / pw) * math.copysign(max(h, .001), d), z))
        pts.append(r)
    m = len(pts)
    s.grid(pts, wrap=True, pick=lambda i, j: (E, pick(i / (m - 1), (j + .5) / seg)))
    return s


def key(at, r=.16, turn=0):
    """The place of the key is kept in the file; the key itself is its own model."""
    return [round(v, 3) for v in at]


def wheel(s, x, y, z, r=.11, w=.05, c=RED):
    for e in ((1, -1) if x else (1,)):
        s.cyl(r, w, (x * e, y, z), RUBBER, '#22222a', (0, 0, 90), seg=22, bevel=.01)
        s.cyl(r * .72, w + .012, (x * e, y, z), E, c, (0, 0, 90), seg=20, bevel=.006)
        s.cyl(r * .22, w + .03, (x * e, y, z), CHROME, '#ffffff', (0, 0, 90), seg=10)


def eye(s, x, y, z, r=.05, look=(0, 0), way=(0, 0, 1), both=True, lid=None):
    for e in ((1, -1) if both else (1,)):
        d = np.array(way, float)
        d[0] *= e
        d /= np.linalg.norm(d)
        p = np.array((x * e, y, z), float)
        s.ball(r, p, E, '#ffffff', seg=16)
        s.ball(r * .62, p + d * r * .52 + np.array((look[0] * e * r, look[1] * r, 0)), E, INK, seg=12)
        s.ball(r * .2, p + d * r * 1.02 + np.array((r * .2, r * .28, 0)), E, '#ffffff', seg=8)
        if lid:
            s.ball(r * 1.1, p + np.array((0, r * .28, -r * .2)), E, lid, (1, .72, 1), seg=14)


def plate(s, pts, t, colour, at=(0, 0, 0), kind=E, axis='x', edge=None):
    """A cut piece of tin: an outline (z, y) or (x, y) with thickness."""
    n = len(pts)
    f = (lambda p, k: (k + at[0], p[1] + at[1], p[0] + at[2])) if axis == 'x' else (lambda p, k: (p[0] + at[0], p[1] + at[1], k + at[2]))
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    q = pts if area > 0 else pts[::-1]
    a, b = s.verts([f(p, t / 2) for p in q]), s.verts([f(p, -t / 2) for p in q])
    fl = axis == 'x'
    top, bot = [a + i for i in range(n)], [b + i for i in range(n)]
    s.face(top[::-1] if fl else top, kind, colour)
    s.face(bot if fl else bot[::-1], kind, colour)
    for i in range(n):
        j = (i + 1) % n
        r = [a + i, b + i, b + j, a + j]
        s.face(r[::-1] if fl else r, kind, edge or colour)
    return s


def oval(rx, ry, n=20, at=(0, 0), a0=0):
    return [(at[0] + math.cos(a0 + 2 * math.pi * i / n) * rx, at[1] + math.sin(a0 + 2 * math.pi * i / n) * ry) for i in range(n)]


def rivets(s, pts, r=.014, c='#ffffff'):
    for p in pts:
        s.ball(r, p, CHROME, c, seg=8)


# ------------------------------------------------------------ the toys
def mouse():
    s = loft([(-.42, .2, .02, .02), (-.36, .24, .17, .15), (-.2, .28, .25, .22), (.04, .27, .25, .21), (.26, .22, .17, .15), (.42, .17, .07, .065), (.47, .165, .02, .02)],
             lambda u, a: '#ffcf4a' if .3 < u < .36 or .42 < u < .48 else ('#8fd0e8' if .2 < a < .3 and u < .7 else '#4a7fc8') if not .5 < a < 1 else CREAM)
    for e in (1, -1):
        s.cyl(.115, .025, (.15 * e, .47, .1), E, '#4a7fc8', (78, 0, 14 * e), seg=22, bevel=.008)
        s.cyl(.075, .03, (.15 * e, .47, .106), E, '#ff9ab0', (78, 0, 14 * e), seg=18)
        for k in (-1, 0, 1):
            s.tube([(.05 * e, .17, .4), (.2 * e, .17 + k * .045, .4), (.3 * e, .15 + k * .08, .36)], .006, CHROME, '#ffffff', 5, n=3)
    s.ball(.045, (0, .185, .475), E, RED, seg=14)
    eye(s, .09, .32, .28, .05, way=(.5, .3, 1))
    s.tube([(0, .2, -.4), (0, .22, -.55), (.09, .34, -.66), (-.02, .46, -.72)], [.02, .008], E, '#ff9ab0', 8, n=5)
    wheel(s, .2, .1, -.18, .1, .045)
    wheel(s, 0, .07, .28, .07, .05)
    s.cyl(.05, .04, (0, .5, -.12), CHROME, '#ffffff', seg=14, bevel=.008)
    return s, key((0, .53, -.12))


def frog():
    s = loft([(-.36, .2, .03, .03), (-.3, .23, .2, .14), (-.08, .28, .31, .21), (.16, .3, .31, .2), (.34, .26, .2, .12), (.4, .25, .03, .02)],
             lambda u, a: CREAM if .53 < a < .97 else '#ffe14a' if (int(u * 13) * 7 + int(a * 24) * 5) % 11 == 0 else '#3fae4a' if .22 < a < .28 else '#59c84f', pw=2.2)
    for e in (1, -1):
        s.ball(.105, (.16 * e, .47, .14), E, '#59c84f', (1, .95, 1), seg=18)
        plate(s, [(-.42, .0), (-.1, .0), (-.02, .06), (-.14, .13), (-.05, .3), (-.2, .33), (-.33, .16)], .05, '#3fae4a', (.34 * e, .02, 0))
        plate(s, [(.14, 0), (.42, 0), (.44, .05), (.3, .08), (.26, .24), (.16, .22)], .045, '#3fae4a', (.27 * e, .02, 0))
        s.cyl(.03, .02, (.375 * e, .2, -.14), CHROME, '#ffffff', (0, 0, 90), seg=12)
    eye(s, .165, .49, .205, .075, way=(.25, .25, 1))
    s.tube([(-.2, .3, .345), (-.1, .265, .392), (0, .255, .405), (.1, .265, .392), (.2, .3, .345)], .012, E, '#b8281f', 7)
    s.cyl(.05, .04, (0, .47, -.12), CHROME, '#ffffff', seg=14, bevel=.008)
    return s, key((0, .5, -.12))


def base(s, w, l, c, c2, y=.13, r=.12):
    s.box(w, .05, l, (0, y, 0), E, c, bevel=.018)
    s.box(w * .86, .012, l * .92, (0, y + .03, 0), E, c2, bevel=.004)
    wheel(s, w / 2 + .02, r, l * .33, r, .045, GOLD)
    wheel(s, w / 2 + .02, r, -l * .33, r, .045, GOLD)
    rivets(s, [(x * w * .38, y + .04, z * l * .42) for x in (1, -1) for z in (1, -1)])


def rooster():
    s = loft([(-.26, .56, .03, .04), (-.18, .5, .13, .14), (0, .44, .2, .2), (.16, .46, .17, .19), (.24, .6, .1, .12), (.26, .78, .09, .1), (.24, .9, .05, .05), (.22, .94, .01, .01)],
             lambda u, a: '#ffb52e' if u > .62 else '#d8322a' if int(u * 16) % 2 else '#f2662e', n=26, seg=26)
    s.ball(.115, (0, .84, .26), E, '#ffb52e', seg=18)
    s.cyl(.05, .13, (0, .83, .41), E, '#ffd84a', (90, 0, 0), r2=.004, seg=12)
    plate(s, [(.1, .92), (.12, 1.04), (.19, .98), (.23, 1.1), (.29, .99), (.35, 1.05), (.37, .92)], .03, RED)
    for e in (1, -1):
        s.ball(.04, (.03 * e, .74, .37), E, RED, (.7, 1.5, .8), seg=12)
        plate(s, [(-.16, .52), (-.02, .6), (.13, .54), (.1, .42), (-.02, .34), (-.2, .38)], .03, '#2f8f78', (.2 * e, 0, 0))
        plate(s, [(-.14, .5), (-.03, .55), (.07, .5), (.04, .43), (-.05, .39)], .034, GOLD, (.203 * e, 0, 0))
        s.cyl(.022, .16, (.08 * e, .23, .02), CHROME, '#ffffff', seg=10)
    for k, (c, a) in enumerate([('#2f8f78', 8), ('#3da2d8', 26), ('#ffc233', 44), ('#d8508a', 62)]):
        q = math.radians(a)
        pts = [(-.16, .46), (-.24 - math.sin(q) * .1, .64)] + [(-.26 - math.sin(q) * .32 + math.cos(t) * .11, .58 + math.cos(q) * .42 + math.sin(t) * .13) for t in np.linspace(.2, 3.6, 9)]
        plate(s, pts, .022, c, ((k - 1.5) * .035, 0, 0))
    eye(s, .095, .87, .3, .035, way=(1, .1, .5))
    base(s, .42, .72, '#3da2d8', '#ffe9c4')
    s.cyl(.04, .04, (.22, .47, -.04), CHROME, '#ffffff', (0, 0, 90), seg=14, bevel=.008)
    return s, key((.25, .47, -.04)) + [1]


def tortoise():
    s = loft([(-.4, .2, .04, .03), (-.34, .25, .22, .13), (-.14, .31, .36, .24), (.1, .31, .36, .24), (.3, .24, .22, .13), (.36, .2, .04, .03)],
             lambda u, a: '#c8a25a' if .5 < a else GOLD if (int(u * 9 + .5) + int(a * 14)) % 2 else '#2f7f78', n=24, seg=32)
    s.ring(.3, .035, (0, .2, -.02), E, RED, 'y', 34, 8, 1.0)
    h = loft([(.28, .26, .07, .07), (.42, .3, .11, .1), (.54, .31, .1, .09), (.6, .3, .02, .02)], lambda u, a: '#8fbf5a' if a < .5 else CREAM, n=12, seg=20)
    s.join(h)
    eye(s, .085, .36, .5, .04, way=(.8, .4, .7))
    s.tube([(-.06, .27, .58), (0, .255, .605), (.06, .27, .58)], .008, E, '#8a2f2a', 6)
    for z in (.2, -.24):
        for e in (1, -1):
            s.ball(.09, (.31 * e, .1, z), E, '#8fbf5a', (1.1, .8, 1.2), seg=14)
    s.cyl(.03, .12, (0, .17, -.43), E, '#8fbf5a', (110, 0, 0), r2=.005, seg=10)
    wheel(s, .22, .08, 0, .08, .05)
    s.cyl(.05, .04, (0, .56, -.05), CHROME, '#ffffff', seg=14, bevel=.008)
    return s, key((0, .59, -.05))


def goat():
    s = loft([(-.34, .5, .05, .06), (-.28, .5, .15, .16), (-.05, .5, .17, .17), (.18, .52, .16, .17), (.26, .54, .06, .08)], lambda u, a: '#d8508a' if .34 < u < .62 and a < .5 else GOLD if .3 < u < .66 and a < .5 else WHITE, n=22, seg=24, pw=2.4)
    s.join(loft([(.12, .62, .08, .1), (.22, .76, .08, .1), (.3, .84, .085, .085), (.44, .8, .06, .055), (.52, .76, .03, .03)], lambda u, a: WHITE if u < .8 else '#ffb0a8', n=14, seg=20))
    for e in (1, -1):
        s.tube([(.04 * e, .92, .27), (.07 * e, 1.06, .22), (.09 * e, 1.1, .1), (.1 * e, 1.02, .02)], [.028, .006], E, '#8a6a4a', 8)
        s.box(.13, .02, .06, (.13 * e, .86, .25), E, WHITE, (0, 20 * e, -24 * e), bevel=.008)
        for z in (.12, -.2):
            s.cyl(.035, .26, (.09 * e, .28, z), E, WHITE, r2=.028, seg=12)
            s.cyl(.036, .05, (.09 * e, .175, z), E, INK, seg=12)
    eye(s, .068, .85, .36, .032, way=(1, .1, .6))
    s.cyl(.035, .15, (0, .68, .45), E, '#d8c8b0', (170, 0, 0), r2=.004, seg=10)
    s.ball(.035, (0, .58, .27), CHROME, '#ffffff', seg=12)
    s.ring(.095, .014, (0, .65, .2), E, RED, 'y', 20, 6)
    s.tube([(0, .58, -.33), (0, .66, -.4), (0, .7, -.38)], [.03, .01], E, WHITE, 8)
    base(s, .4, .76, '#3f8f4a', '#8fcf6a')
    s.cyl(.04, .04, (.17, .52, -.05), CHROME, '#ffffff', (0, 0, 90), seg=14, bevel=.008)
    return s, key((.2, .52, -.05)) + [1]


def robot():
    s = Shape()
    s.box(.46, .42, .32, (0, .55, 0), E, '#e8a02e', bevel=.045, seg=3)
    s.box(.32, .2, .02, (0, .58, .165), E, INK, bevel=.012)
    for x, c in ((-.09, RED), (0, GOLD), (.09, '#4fd8a0')):
        s.cyl(.032, .03, (x, .62, .18), TAIL, c, (90, 0, 0), seg=14, bevel=.006)
    for k in range(5):
        s.box(.022, .05, .012, (-.09 + k * .045, .53, .18), E, WHITE)
    s.box(.36, .28, .28, (0, .93, .01), E, '#d8322a', bevel=.05, seg=3)
    s.box(.26, .1, .02, (0, .96, .152), E, INK, bevel=.02)
    for e in (1, -1):
        s.cyl(.036, .03, (.065 * e, .96, .165), TAIL, '#ffe08a', (90, 0, 0), seg=16, bevel=.008)
        s.cyl(.05, .06, (.2 * e, .94, .01), CHROME, '#ffffff', (0, 0, 90), seg=16, bevel=.01)
        s.cyl(.07, .1, (.27 * e, .66, 0), CHROME, '#ffffff', (0, 0, 90), seg=18, bevel=.012)
        s.tube([(.32 * e, .66, 0), (.36 * e, .54, .04), (.34 * e, .42, .16)], .045, E, '#c8d0d8', 12)
        s.ring(.05, .018, (.34 * e, .4, .22), E, RED, 'x', 14, 8, 1, (40, 320))
        s.box(.16, .24, .2, (.12 * e, .22, 0), E, '#c8d0d8', bevel=.03)
        s.box(.2, .1, .34, (.12 * e, .06, .05), E, '#d8322a', bevel=.035)
    for k in range(4):
        s.box(.17, .014, .012, (0, .86 - k * .001 + .0, .153), E, WHITE)
    for k in range(5):
        s.box(.014, .05, .012, (-.06 + k * .03, .865, .155), E, WHITE)
    s.cyl(.012, .16, (0, 1.14, 0), CHROME, '#ffffff', seg=8)
    s.ball(.04, (0, 1.23, 0), TAIL, '#ff5a4a', seg=14)
    rivets(s, [(x * .18, y, .165) for x in (1, -1) for y in (.4, .7)], .016)
    s.cyl(.04, .05, (0, .56, -.18), CHROME, '#ffffff', (90, 0, 0), seg=14, bevel=.008)
    return s, key((0, .56, -.22)) + [2]


def croc():
    s = loft([(-1.0, .2, .02, .03), (-.8, .22, .09, .1), (-.5, .3, .22, .18), (-.15, .34, .3, .22), (.2, .33, .27, .2), (.4, .34, .2, .15), (.5, .33, .05, .06)],
             lambda u, a: '#ffe14a' if a > .52 and a < .98 else '#2f7f4a' if int(u * 18) % 2 else '#4fae5a', n=30, seg=28, pw=2.3)
    up = loft([(.34, .42, .16, .1), (.5, .43, .2, .1), (.74, .39, .15, .06), (.96, .38, .13, .055), (1.05, .37, .02, .02)], lambda u, a: '#4fae5a', n=16, seg=22, pw=2.6)
    lo = loft([(.34, .28, .15, .06), (.5, .24, .18, .05), (.74, .2, .13, .035), (.94, .18, .1, .03), (1.0, .18, .02, .01)], lambda u, a: '#2f7f4a' if a > .5 else RED, n=14, seg=22, pw=2.6)
    s.join(up).join(lo)
    for e in (1, -1):
        for k in range(6):
            z = .56 + k * .075
            s.cyl(.02, .06, ((.165 - k * .008) * e, .325 - k * .004, z), E, WHITE, (180, 0, 0), r2=.002, seg=8)
            s.cyl(.018, .05, ((.145 - k * .008) * e, .255 - k * .008, z + .035), E, WHITE, r2=.002, seg=8)
        s.ball(.085, (.12 * e, .54, .46), E, '#4fae5a', seg=16)
        for z in (.18, -.42):
            plate(s, [(z - .1, 0), (z + .16, 0), (z + .15, .05), (z + .05, .09), (z + .03, .26), (z - .09, .24)], .06, '#2f7f4a', (.33 * e, .02, 0))
        s.ball(.025, (.05 * e, .43, 1.0), E, INK, seg=8)
    eye(s, .125, .565, .515, .06, way=(.3, .3, 1), lid='#2f7f4a')
    for k in range(9):
        z = .3 - k * .14
        h = .07 + .03 * math.sin(k)
        y = [.53, .55, .56, .56, .53, .48, .42, .36, .3][k]
        plate(s, [(z - .06, y - .03), (z + .06, y - .03), (z - .02, y + h)], .03, RED if k % 2 else GOLD)
    wheel(s, .24, .12, .1, .12, .05)
    wheel(s, .22, .12, -.35, .12, .05)
    s.cyl(.06, .05, (.27, .42, -.12), CHROME, '#ffffff', (0, 0, 70), seg=16, bevel=.01)
    return s, key((.32, .44, -.12)) + [1]


def tiger():
    st = lambda u, a: CREAM if .56 < a < .94 else INK if int(u * 15 + .5) % 3 == 0 and (a < .22 or .28 < a < .5) else '#ff9a2e'
    s = loft([(-.62, .62, .05, .06), (-.52, .62, .2, .2), (-.2, .62, .26, .25), (.15, .65, .27, .28), (.34, .7, .2, .22), (.42, .74, .08, .1)], st, n=28, seg=30, pw=2.2)
    s.join(loft([(.26, .9, .12, .12), (.36, .93, .27, .24), (.52, .92, .28, .24), (.66, .87, .2, .15), (.74, .84, .04, .04)], lambda u, a: INK if a < .5 and u < .6 and (int(a * 40) % 5 == 0) else CREAM if u > .72 or a > .6 and a < .9 else '#ff9a2e', n=16, seg=32))
    for e in (1, -1):
        s.cyl(.085, .05, (.2 * e, 1.14, .42), E, '#ff9a2e', (70, 0, 16 * e), seg=18, bevel=.01)
        s.cyl(.05, .055, (.2 * e, 1.14, .43), E, INK, (70, 0, 16 * e), seg=16)
        s.ball(.09, (.085 * e, .83, .68), E, CREAM, (1, .8, .8), seg=16)
        for k in (-1, 0, 1):
            s.tube([(.12 * e, .84 + k * .02, .73), (.32 * e, .86 + k * .07, .7)], .006, CHROME, '#ffffff', 5, n=2)
        s.cyl(.028, .1, (.06 * e, .745, .7), E, WHITE, (180, 0, 0), r2=.003, seg=8)
        for z in (.24, -.4):
            s.cyl(.085, .4, (.17 * e, .36, z), E, '#ff9a2e', r2=.075, seg=18)
            s.cyl(.088, .03, (.17 * e, .4, z), E, INK, seg=18)
            s.cyl(.088, .03, (.17 * e, .3, z), E, INK, seg=18)
            s.ball(.11, (.17 * e, .2, z + .05), E, CREAM, (1, .6, 1.3), seg=14)
    s.ball(.05, (0, .9, .74), E, '#d8322a', (1.2, .8, .8), seg=12)
    s.tube([(-.08, .765, .72), (0, .74, .745), (.08, .765, .72)], .012, E, INK, 7)
    eye(s, .115, .99, .6, .062, way=(.2, .1, 1), lid='#ff9a2e')
    s.tube([(0, .7, -.6), (0, .78, -.78), (0, 1.0, -.86), (0, 1.16, -.76)], [.05, .045], E, '#ff9a2e', 12)
    s.ball(.07, (0, 1.18, -.75), E, INK, seg=12)
    base(s, .62, 1.24, '#d8322a', GOLD, .15, .14)
    s.cyl(.06, .05, (.26, .66, -.12), CHROME, '#ffffff', (0, 0, 90), seg=16, bevel=.01)
    return s, key((.31, .66, -.12)) + [1]


def elephant():
    G = '#6f8fb8'
    s = loft([(-.8, .95, .06, .08), (-.68, .95, .32, .34), (-.25, .96, .44, .44), (.2, .98, .42, .42), (.42, 1.0, .26, .3), (.5, 1.0, .08, .1)],
             lambda u, a: (GOLD if .3 < u < .34 or .62 < u < .66 else RED if .34 <= u <= .62 else G) if a < .5 or a > .94 or a < .56 else G, n=28, seg=34)
    s.join(loft([(.34, 1.2, .2, .22), (.5, 1.26, .33, .34), (.72, 1.24, .32, .32), (.88, 1.16, .2, .2), (.94, 1.12, .05, .06)], lambda u, a: G, n=16, seg=30))
    s.tube([(0, 1.14, .84), (0, 1.0, 1.04), (0, .74, 1.12), (0, .5, 1.16), (0, .42, 1.32), (0, .56, 1.42)], [.17, .14, .11, .09, .075, .07], E, G, 18, n=5)
    for k in range(6):
        s.ring([.155, .14, .125, .11, .1, .09][k], .012, [(0, 1.05, .975), (0, .93, 1.07), (0, .8, 1.11), (0, .68, 1.13), (0, .56, 1.15), (0, .47, 1.2)][k], E, '#5a7aa6', 'y', 20, 6)
    for e in (1, -1):
        ear = [(-.02, 1.5), (.1, 1.58), (.3, 1.54), (.42, 1.36), (.42, 1.12), (.3, .94), (.14, .92), (.02, 1.06)]
        p = [(x * e, y) for x, y in ear]
        plate(s, [(x + .24 * e, y) for x, y in p], .04, G, (0, 0, .5), axis='z')
        plate(s, [(x * .74 + .3 * e, 1.25 + (y - 1.25) * .74) for x, y in p], .05, '#ff9ab0', (0, 0, .5), axis='z')
        s.tube([(.15 * e, 1.02, .86), (.2 * e, .86, 1.04), (.2 * e, .84, 1.24), (.17 * e, .94, 1.36)], [.05, .01], E, WHITE, 12)
        for z in (.24, -.46):
            s.cyl(.17, .56, (.26 * e, .44, z), E, G, r2=.155, seg=22)
            s.cyl(.178, .06, (.26 * e, .3, z), E, GOLD, seg=22, bevel=.01)
            for k in range(3):
                s.ball(.035, (.26 * e + (k - 1) * .085, .2, z + .145), E, WHITE, seg=10)
    plate(s, [(0, 1.62), (.17, 1.42), (.1, 1.22), (0, 1.12), (-.1, 1.22), (-.17, 1.42)], .04, RED, (0, 0, .86), axis='z')
    s.ball(.05, (0, 1.4, .9), E, GOLD, seg=12)
    eye(s, .22, 1.32, .76, .06, way=(.55, 0, 1), lid=G)
    for z, c in ((-.5, GOLD), (.0, GOLD)):
        pass
    s.box(.6, .1, .62, (0, 1.44, -.2), E, '#3f2f8a', bevel=.03)
    for x in (1, -1):
        for z in (.05, -.45):
            s.cyl(.02, .5, (.25 * x, 1.72, z), CHROME, '#ffffff', seg=10)
    s.cyl(.46, .34, (0, 2.1, -.2), E, RED, r2=.03, seg=8)
    s.ring(.43, .025, (0, 1.94, -.2), E, GOLD, 'y', 32, 8)
    s.ball(.055, (0, 2.3, -.2), CHROME, '#ffffff', seg=14)
    for k in range(16):
        a = k * math.pi / 8
        s.ball(.03, (math.cos(a) * .43, 1.9, -.2 + math.sin(a) * .43), E, GOLD, seg=8)
    s.tube([(0, 1.0, -.78), (0, .84, -.9), (0, .6, -.9)], [.035, .02], E, G, 10)
    s.ball(.05, (0, .56, -.9), E, INK, seg=10)
    base(s, .86, 1.5, '#d8508a', '#ffe9c4', .15, .15)
    s.cyl(.07, .06, (.44, 1.0, -.24), CHROME, '#ffffff', (0, 0, 90), seg=18, bevel=.012)
    return s, key((.5, 1.0, -.24)) + [1]


# ------------------------------------------------------------ parts and things
def the_key():
    s = Shape()
    s.cyl(.03, .2, (0, .08, 0), CHROME, '#ffffff', seg=14)
    for e in (1, -1):
        s.ring(.075, .024, (.095 * e, .22, 0), CHROME, '#ffffff', 'z', 24, 8, .6)
    s.box(.09, .06, .03, (0, .19, 0), CHROME, '#ffffff', bevel=.012)
    return s


def spring():
    s = Shape()
    s.tube([(math.cos(t) * .1, .02 + t * .016, math.sin(t) * .1) for t in np.linspace(0, 31, 90)], .014, CHROME, '#ffffff', 6, n=1)
    return s


def cracker():
    s = Shape()
    s.ball(.3, (0, .31, 0), E, RED, (1, .96, 1), seg=28)
    s.ring(.285, .03, (0, .33, 0), E, GOLD, 'y', 34, 8, 1.6)
    s.cyl(.09, .06, (0, .6, 0), E, GOLD, seg=20, bevel=.012)
    s.tube([(0, .62, 0), (.02, .7, 0), (.08, .76, .02), (.1, .84, .03)], .018, TRIM, '#e8dcc0', 8)
    for k in range(8):
        a = k * math.pi / 4
        s.ball(.042, (math.cos(a) * .305, .33, math.sin(a) * .305), E, '#fff4e0' if k % 2 else '#3da2d8', (1, 1, 1), seg=10)
    for k in range(6):
        a = k * math.pi / 3
        s.tube([(math.cos(a) * r, .31 + y, math.sin(a) * r) for r, y in ((.12, .265), (.2, .215), (.255, .14))], .007, E, GOLD, 5, n=2)
    return s


WOOD = ('#c8925a', '#b87f48', '#d6a56c')


def crate():
    s, R = Shape(), np.random.default_rng(4)
    q = .56
    for y in (.12, .36, .6, .84):
        for e in (1, -1):
            for ax in (0, 1):
                c = WOOD[int(R.integers(3))]
                j = float(R.uniform(-1.2, 1.2))
                s.box(1.12 if ax else .045, .18, .045 if ax else 1.12, (0 if ax else q * e, y, q * e if ax else 0), RUBBER, c, (0, 0, j) if ax else (j, 0, 0), bevel=.012)
    for x in (1, -1):
        for z in (1, -1):
            s.box(.1, 1.0, .1, (x * .53, .5, z * .53), RUBBER, '#a87040', bevel=.014)
            for y in (.12, .36, .6, .84):
                s.ball(.014, (x * .53, y, z * .592), CHROME, '#ffffff', seg=6)
    s.box(1.06, .5, 1.06, (0, .56, 0), RUBBER, '#5a3a22')
    for k in range(150):
        x, z, a = R.uniform(-.48, .48), R.uniform(-.48, .48), R.uniform(0, 6.28)
        l = R.uniform(.08, .2)
        s.tube([(x - math.cos(a) * l, .84 + R.uniform(0, .05), z - math.sin(a) * l), (x, .9 + R.uniform(0, .07), z), (x + math.cos(a) * l, .84 + R.uniform(0, .05), z + math.sin(a) * l)], .009, RUBBER, ('#e8c86a', '#d8b050', '#f2dc90')[k % 3], 4, n=2, close=False)
    for x, z, r, c in ((-.2, .18, .17, '#ffb52e'), (.2, .22, .16, '#f29a2e'), (.02, -.2, .18, '#ffc84a'), (.3, -.16, .15, '#e8b03a'), (-.32, -.2, .14, '#a8c04a')):
        s.ball(r, (x, .92, z), E, c, (1, .86, 1.2), seg=18, rot=(0, x * 200, 12))
        s.cyl(.012, .05, (x, .92 + r * .88, z - .03), RUBBER, '#5a3a22', (20, 0, 0), seg=6)
    return s


def basket():
    s = Shape()
    n = 44
    rows = []
    for i in range(23):
        t = i / 22
        r = .44 + .14 * t + .018 * math.sin(t * 3)
        rows.append([(math.cos(a) * (r + (.012 if (i + j) % 2 else -.006)), .02 + t * .8, math.sin(a) * (r + (.012 if (i + j) % 2 else -.006))) for j, a in enumerate(np.linspace(0, 2 * math.pi, n, endpoint=False))])
    s.grid(rows, wrap=True, flip=True, pick=lambda i, j: (RUBBER, '#d8432e' if i in (6, 7, 14, 15) and (i + j) % 2 else '#c89a55' if (i + j) % 2 else '#a87a3c'))
    s.ring(.585, .04, (0, .83, 0), RUBBER, '#8a5a2c', 'y', 40, 8)
    s.cyl(.56, .1, (0, .72, 0), RUBBER, '#5a3a22', seg=30)
    R = np.random.default_rng(9)
    for k in range(38):
        a, r = R.uniform(0, 6.28), .46 * math.sqrt(R.uniform(0, 1))
        c = ('#ff8a3a', '#ffd23a', '#ff5a7a', '#fff0c8')[k % 4]
        p = (math.cos(a) * r, .8 + (.46 - r) * .32, math.sin(a) * r)
        s.ball(.085, p, RUBBER, c, (1, .62, 1), seg=12)
        s.ball(.04, (p[0], p[1] + .045, p[2]), RUBBER, '#fff4c8' if k % 2 else '#e8641e', seg=8)
    return s


def matchbox():
    s = Shape()
    s.box(.46, .16, .34, (0, .2, 0), E, RED, bevel=.012)
    s.box(.3, .012, .22, (0, .285, 0), E, GOLD, bevel=.004)
    s.box(.468, .1, .02, (0, .2, .17), RUBBER, '#5a3a2e')
    s.box(.468, .1, .02, (0, .2, -.17), RUBBER, '#5a3a2e')
    s.box(.16, .12, .3, (.28, .2, 0), RUBBER, '#e8d4a8', bevel=.006)
    for k in range(5):
        s.box(.16, .02, .02, (.36, .25, -.1 + k * .05), RUBBER, '#f2dcb0')
        s.ball(.02, (.45, .25, -.1 + k * .05), E, RED, (1.4, 1, 1), seg=8)
    s.ball(.05, (0, .29, 0), E, RED, (1, .3, 1), seg=12)
    return s


def rocket():
    s = Shape()
    s.cyl(.1, .4, (0, .42, 0), E, '#3da2d8', seg=22)
    for y in (.27, .42, .57):
        s.cyl(.104, .04, (0, y, 0), E, GOLD, seg=22)
    s.cyl(.13, .2, (0, .72, 0), E, RED, r2=.004, seg=22)
    s.cyl(.012, .62, (.09, .2, 0), RUBBER, '#d8b070', seg=8)
    for k in range(3):
        a = k * 2.094
        s.box(.16, .16, .014, (math.cos(a) * .12, .28, math.sin(a) * .12), E, RED, (0, -math.degrees(a), 0), bevel=.005)
    return s


def chappal():
    s = Shape()
    for e in (1, -1):
        rows = []
        for i in range(13):
            z = -.26 + i * .52 / 12
            w = .075 + .025 * math.sin(max(0, (i - 4) / 8) * math.pi) + .02 * math.cos(i / 12 * math.pi)
            w *= min(1, .45 + min(i, 12 - i) * .4)
            rows.append([(.14 * e + x * w, y, z) for x, y in ((-1, .1), (-.9, .15), (0, .155), (.9, .15), (1, .1), (.9, .07), (0, .065), (-.9, .07))])
        s.grid(rows, E, '#3da2d8' , wrap=True, flip=False)
        o = s.verts([p for p in rows[0]] + [p for p in rows[-1]])
        s.face([o + i for i in range(8)], E, '#3da2d8')
        s.face([o + 8 + i for i in range(8)][::-1], E, '#3da2d8')
        s.tube([(.14 * e, .16, .14), (.14 * e - .05, .22, .05), (.14 * e - .09, .15, -.06)], .018, E, WHITE, 8)
        s.tube([(.14 * e, .16, .14), (.14 * e + .05, .22, .05), (.14 * e + .09, .15, -.06)], .018, E, WHITE, 8)
    for e in (1, -1):
        plate(s, [(-.3, .16), (-.12, .2), (-.2, .3), (-.34, .34), (-.28, .26), (-.42, .27), (-.34, .2)], .02, WHITE, (.27 * e, 0, 0))
    return s


def ball():
    s = Shape()
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=.24)
    g = (1 + 5 ** .5) / 2
    V = [np.array(v, float) / math.sqrt(1 + g * g) for v in [(0, a, b * g) for a in (1, -1) for b in (1, -1)] + [(a, b * g, 0) for a in (1, -1) for b in (1, -1)] + [(a * g, 0, b) for a in (1, -1) for b in (1, -1)]]
    bm.verts.index_update()
    o = s.verts([(v.co.x, v.co.y + .3, v.co.z) for v in bm.verts])
    for f in bm.faces:
        c = np.array(f.calc_center_median())
        c /= np.linalg.norm(c)
        d = max(float(c @ v) for v in V)
        s.face([o + v.index for v in f.verts], E, INK if d > .935 else WHITE)
    bm.free()
    return s


def mango():
    s = Shape()
    s.ball(.2, (0, .32, 0), E, '#ffb52e', (1, 1.18, .92), seg=26, rot=(0, 0, 14))
    s.ball(.12, (.09, .4, .06), E, '#ff7a3a', (1, 1.1, .9), seg=18)
    s.cyl(.014, .08, (-.05, .58, 0), RUBBER, '#5a3a22', (0, 0, 12), seg=8)
    plate(s, [(-.05, .58), (.04, .67), (.17, .69), (.27, .62), (.16, .58), (.05, .56)], .014, '#4fae4a', axis='z')
    return s


def mosaic(s, w, y, a, b, c, n=9):
    """A border of small painted tiles and a leaf in every corner, on a flat top of width w."""
    q = w / n
    for i in range(n):
        for j in range(n):
            if i in (0, n - 1) or j in (0, n - 1):
                s.box(q * .9, .02, q * .9, (-w / 2 + q * (i + .5), y, -w / 2 + q * (j + .5)), RUBBER, (a, b, c)[(i + j) % 3], bevel=.004, seg=1)
    for k in range(4):
        x, z = math.cos(math.pi / 4 + k * math.pi / 2), math.sin(math.pi / 4 + k * math.pi / 2)
        for t in (-24, 0, 24):
            s.ball(.1, (x * w * .47, y - .012, z * w * .47), RUBBER, a if t else c, (.42, .3, 1.15), seg=10, rot=(0, 45 + k * -90 + t + 90 * 0, 0))


def pillar():
    """A brick pillar with posters and a flower pot on top: the lane."""
    s, R = Shape(), np.random.default_rng(2)
    for y in range(9):
        for e in (1, -1):
            for ax in (0, 1):
                for k in range(3):
                    o = (k - 1) * .39 + (.1 if y % 2 else -.1)
                    if abs(o) > .5:
                        o = math.copysign(.44, o)
                    c = ('#b8563a', '#c8674a', '#a84a30', '#d07a58')[int(R.integers(4))]
                    s.box(.37 if ax else .07, .115, .07 if ax else .37, (o if ax else .56 * e, .14 + y * .13, .56 * e if ax else o), RUBBER, c, bevel=.01, seg=1)
    s.box(1.1, 1.24, 1.1, (0, .66, 0), RUBBER, '#d8c4a4')
    s.box(1.34, .12, 1.34, (0, .06, 0), RUBBER, '#8f8078', bevel=.02)
    s.box(1.34, .13, 1.34, (0, 1.32, 0), RUBBER, '#e4d4b4', bevel=.025)
    for (x, y, z, w, h, c, r) in ((.05, .72, .615, .5, .62, '#ffcf4a', 3), (-.32, .55, .61, .3, .4, '#3da2d8', -5)):
        s.box(w, h, .012, (x, y, z), RUBBER, c, (0, 0, r))
        s.cyl(w * .28, .006, (x, y + h * .1, z + .008), RUBBER, RED, (90, 0, 0), seg=18)
        for k in range(2):
            s.box(w * .7, h * .05, .006, (x, y - h * (.25 + k * .1), z + .008), RUBBER, WHITE, (0, 0, r))
    mosaic(s, 1.24, 1.392, '#2f7f8f', '#f6ead0', '#c8503a')
    s.cyl(.25, .3, (0, 1.53, 0), RUBBER, '#c8603a', r2=.33, seg=22)
    s.ring(.32, .035, (0, 1.68, 0), RUBBER, '#d87048', 'y', 26, 8)
    s.cyl(.28, .04, (0, 1.66, 0), RUBBER, '#4a3020', seg=20)
    for k in range(46):
        a, r, h = R.uniform(0, 6.28), .3 * math.sqrt(R.uniform(0, 1)), R.uniform(1.75, 2.02)
        p = (math.cos(a) * r, h - r * .35, math.sin(a) * r)
        s.ball(R.uniform(.06, .1), p, RUBBER, ('#3f8f3a', '#5aae44', '#2f7f38')[k % 3], (1.2, .6, 1.2), seg=8)
        if k % 3 == 0:
            s.ball(.05, (p[0] * 1.1, p[1] + .05, p[2] * 1.1), RUBBER, ('#ff5a7a', '#ffd23a', '#fff0d8')[k // 3 % 3], (1, .7, 1), seg=8)
    return s


def tank():
    """A water tank of the roofs."""
    s = Shape()
    for x in (1, -1):
        for z in (1, -1):
            s.box(.16, .22, .16, (x * .4, .11, z * .4), RUBBER, '#b8563a', bevel=.01)
    s.box(1.2, .08, 1.2, (0, .25, 0), RUBBER, '#cfc4b0', bevel=.02)
    rows = [(.0, .29), (.5, .29), (.55, .34), (.55, .5), (.57, .53), (.57, .57), (.55, .6), (.55, .8), (.57, .83), (.57, .87), (.55, .9), (.55, 1.1), (.52, 1.18), (.36, 1.3), (.2, 1.34), (.2, 1.4), (0, 1.41)]
    s.grid([[(math.cos(a) * r, y, math.sin(a) * r) for a in np.linspace(0, 2 * math.pi, 36, endpoint=False)] for r, y in rows], wrap=True, flip=True, pick=lambda i, j: (E, '#2a2e3a' if i < 14 else '#3a4050'))
    s.cyl(.03, .5, (.5, .6, .32), CHROME, '#ffffff', seg=10)
    s.tube([(.5, .82, .32), (.5, .95, .32), (.42, .98, .27)], .03, CHROME, '#ffffff', 10)
    s.cyl(.05, .03, (.5, .5, .37), E, RED, (90, 0, 0), seg=12)
    s.box(.44, .22, .012, (0, .75, .555), RUBBER, WHITE)
    s.box(.3, .05, .014, (0, .79, .558), RUBBER, '#3da2d8')
    s.box(.2, .04, .014, (0, .71, .558), RUBBER, RED)
    return s


def sacks():
    """Jute sacks from the river."""
    s, R = Shape(), np.random.default_rng(7)
    n = 0
    for y, l in ((.2, ((-.3, -.3), (.3, -.3), (-.3, .3), (.3, .3))), (.56, ((-.26, 0), (.28, .04))), (.88, ((0, .02),))):
        for x, z in l:
            w, d = (.3, .3) if y < .3 else (.27, .5) if y < .6 else (.44, .28)
            c = ('#c8a670', '#b8925a', '#d6b884')[n % 3]
            st = [(-d, 0, .02, .02), (-d * .9, 0, w * .8, .13), (-d * .4, 0, w * 1.02, .2), (d * .4, 0, w * 1.02, .2), (d * .9, 0, w * .8, .13), (d, 0, .02, .02)]
            q = loft([(a * 1.02, b, e * 1.02, f) for a, b, e, f in st], lambda u, a: '#b8322a' if .42 < u < .46 or .54 < u < .58 else c, n=20, seg=26, pw=2.9)
            q.k = [RUBBER] * len(q.k)
            s.join(q, (x, y, z))
            s.tube([(x - .06, y + .02, z + d * 1.0), (x, y + .1, z + d * 1.02), (x + .06, y + .02, z + d)], .01, RUBBER, '#8a6a3a', 5)
            n += 1
    s.ring(.17, .022, (.05, 1.08, 0), RUBBER, '#d8c090', 'y', 24, 6)
    s.ring(.13, .022, (.05, 1.11, 0), RUBBER, '#c8b080', 'y', 24, 6)
    return s


def press():
    """A machine of the tin works, with two gears."""
    s = Shape()
    s.box(1.26, .2, 1.26, (0, .1, 0), RUBBER, '#4a4e5a', bevel=.03)
    s.box(1.0, .9, .9, (0, .64, 0), E, '#2f8f86', bevel=.05)
    s.box(1.1, .1, 1.0, (0, 1.12, 0), E, GOLD, bevel=.025)
    for k in range(5):
        s.box(.12, .11, .012, (-.4 + k * .2, 1.12, .5), E, INK, (0, 0, 30))
    for x, y, r, n, c in ((-.18, .68, .24, 12, GOLD), (.24, .52, .16, 9, RED)):
        s.cyl(r, .07, (x, y, .5), E, c, (90, 0, 0), seg=26, bevel=.01)
        for k in range(n):
            a = k * 2 * math.pi / n
            s.box(.06, .06, .07, (x + math.cos(a) * (r + .015), y + math.sin(a) * (r + .015), .5), E, c, (0, 0, math.degrees(a)), bevel=.008, seg=1)
        s.cyl(r * .3, .1, (x, y, .51), CHROME, '#ffffff', (90, 0, 0), seg=16, bevel=.01)
        for k in range(5):
            a = k * 1.2566
            s.cyl(r * .16, .075, (x + math.cos(a) * r * .62, y + math.sin(a) * r * .62, .502), E, INK, (90, 0, 0), seg=10)
    for k in range(9):
        for e in (1, -1):
            s.box(.1, .012, .1, (-.44 + k * .11, 1.176, .4 * e), E, INK if k % 2 else '#fff4e0', bevel=.003, seg=1)
    s.cyl(.1, .4, (.25, 1.35, -.15), E, '#c8d0d8', seg=18)
    s.cyl(.13, .07, (.25, 1.55, -.15), E, RED, seg=18, bevel=.012)
    s.cyl(.14, .05, (-.24, 1.2, .1), CHROME, '#ffffff', seg=20, bevel=.01)
    s.ball(.1, (-.24, 1.24, .1), TAIL, '#ff9a3a', (1, .7, 1), seg=16)
    rivets(s, [(x * .45, y, .456) for x in (1, -1) for y in (.28, .98)], .024)
    return s


def gate():
    """The way out: a painted wooden door in an arch of marigolds."""
    s = Shape()
    for e in (1, -1):
        s.box(.16, 1.5, .2, (.56 * e, .75, 0), E, '#2f8f78', bevel=.03)
    s.box(1.4, .16, .24, (0, 1.55, 0), E, RED, bevel=.03)
    for k in range(29):
        a = math.pi * k / 28
        c = '#ff8a1f' if k % 2 else '#ffd23a'
        s.ball(.085, (math.cos(a) * .68, 1.5 + math.sin(a) * .42, .04), RUBBER, c, (1, 1, .8), seg=10)
    for e in (1, -1):
        for k in range(9):
            s.ball(.065, (.68 * e, 1.44 - k * .11, .1), RUBBER, '#ff8a1f' if k % 2 else '#ffd23a', seg=8)
    return s


def leaf():
    """One half of the door. It turns around x = 0."""
    s = Shape()
    s.box(.47, 1.4, .07, (.245, .73, 0), E, '#ffb52e', bevel=.02)
    for y in (.38, 1.02):
        s.box(.31, .46, .09, (.245, y, 0), E, RED, bevel=.02)
        s.box(.19, .3, .11, (.245, y, 0), E, '#ffd45e', bevel=.02)
        s.ball(.05, (.245, y, .055), E, '#2f8f78', (1, 1, .4), seg=12)
    for e in (1, -1):
        s.ring(.05, .014, (.43, .7, .06 * e), CHROME, '#ffffff', 'z', 18, 6)
    return s


TOYS = dict(mouse=mouse, frog=frog, rooster=rooster, tortoise=tortoise, goat=goat, robot=robot, croc=croc, tiger=tiger, elephant=elephant)
THINGS = dict(key=the_key, spring=spring, cracker=cracker, crate=crate, basket=basket, matchbox=matchbox, rocket=rocket, chappal=chappal, ball=ball, mango=mango, pillar=pillar, tank=tank, sacks=sacks, press=press, gate=gate, leaf=leaf)

if __name__ == '__main__':
    out = sys.argv[1]
    look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
    names = [a for a in sys.argv[2:] if a in TOYS or a in THINGS] or [*TOYS, *THINGS]
    os.makedirs(out, exist_ok=True)
    for n in names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.world = bpy.data.worlds.new('w')
        if n in TOYS:
            s, k = TOYS[n]()
            o = save(s, f'{out}/{n}.bin', angle=40, tris=7000, more={'at': [k]}, reach=.5)
        else:
            s = THINGS[n]()
            o = save(s, f'{out}/{n}.bin', angle=40, tris=dict(crate=3400, basket=3600, sacks=3600).get(n, 5200), reach=.5)
        if look:
            q = max(np.abs(np.array(s.v)).max(), .5)
            picture([o], f'{look}/{n}.jpg', eye=(q * 2.6, q * 1.9, q * 3.4), look=(0, q * .42, 0), size=(420, 380), lens=55, clear=False)
