"""The animals of the village: python farm.py <farm.dat> [names]
Cow, goat, dog, hen, rooster and duck. Same clay and bones as the raptors."""
import math, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import Animal, Clay, FEATHER, HORN, noise, rgb

HOOF = '#2e2622'


def fur(main, belly, patch=None, amount=.5, size=2.6, points=None, muzzle=None, nose=None, seed=3):
    """Short hair: a main colour, a lighter belly, soft patches, and darker feet and muzzle."""
    A, B = rgb(main), rgb(belly)
    def paint(P, N):
        n1, n2, n3 = noise(P, size, seed), noise(P, 26, 2), noise(P * np.array([1, .3, 1]), 60, 5)
        C = np.tile(A, (len(P), 1))
        if patch:
            C = C + (rgb(patch) - C) * np.clip((n1 - (1 - amount)) * 14, 0, 1)[:, None]
        under = np.clip((-N[:, 1] - .25 + (n2 - .5) * .3) * 2.2, 0, 1)
        C = C + (B - C) * (under * .8)[:, None]
        if points:
            C = C + (rgb(points) - C) * np.clip((.2 - P[:, 1]) * 9, 0, 1)[:, None]
        if muzzle:
            at, r, c = muzzle
            C = C + (rgb(c) - C) * np.clip((r - np.linalg.norm(P - np.array(at), axis=1)) * 22, 0, 1)[:, None]
        if nose:
            at, r, c = nose
            C = C + (rgb(c) - C) * np.clip((r - np.linalg.norm(P - np.array(at), axis=1)) * 40, 0, 1)[:, None]
        return np.clip(C * (.9 + .12 * n2 + .12 * n3)[:, None], 0, 1)
    return paint


def four(c, H, A, t=1.0, both=True):
    """Four legs with real joints."""
    for J, hind in ((H, True), (A, False)):
        n = list(J); a, b, d, e = J.values()
        c.cap(n[0], a, b, (.115 if hind else .095) * t, .062 * t, .07 * t, both=True)
        c.cap(n[1], b, d, .06 * t, .038 * t, .04 * t, both=True)
        c.cap(n[2], d, e, .036 * t, .036 * t, .03 * t, both=True).ell(n[3], (e[0], .04 * t, e[2] + .012), (.045 * t, .042 * t, .058 * t), k=.02 * t, both=True)
    return c


def frame(body, neck, head, jaw, tail, H, A):
    b = {'body': ('', body), 'neck': ('body', neck), 'head': ('neck', head), 'jaw': ('head', jaw)}
    for i, p in enumerate(tail):
        b[f'tail{i + 1}'] = (f'tail{i}' if i else 'body', p)
    for J in (H, A):
        u = 'body'
        for k, v in J.items():
            b[k] = (u, v); u = k
    return b


def cow():
    c = Clay()
    H = {'thigh': (.15, .84, -.46), 'shin': (.17, .56, -.34), 'shank': (.17, .33, -.52), 'foot': (.17, .06, -.46)}
    A = {'arm': (.14, .76, .36), 'fore': (.16, .52, .31), 'wrist': (.16, .29, .37), 'paw': (.16, .06, .37)}
    c.ell('body', (0, .9, -.4), (.2, .215, .26), (8, 0, 0), .1).ell('body', (0, .82, -.04), (.235, .27, .44), (-3, 0, 0), .1).ell('body', (0, .86, .3), (.185, .26, .24), k=.1)
    c.ell('body', (0, 1.13, .3), (.065, .1, .13), (-14, 0, 0), .09) # the hump of a Bengali cow
    for s in (1, -1):
        c.ell('body', (s * .13, 1.0, -.44), (.05, .05, .08), k=.08)
    c.cap('neck', (0, .97, .42), (0, 1.14, .72), .135, .092, .09).ell('neck', (0, .8, .52), (.022, .17, .17), (24, 0, 0), .07)
    c.ell('head', (0, 1.175, .8), (.088, .1, .11), (18, 0, 0), .05).cap('head', (0, 1.14, .84), (0, .985, 1.07), .076, .05, .05, 1.0).ell('head', (0, .972, 1.09), (.06, .05, .05), (30, 0, 0), .03)
    for s in (1, -1):
        c.ell('head', (s * .15, 1.17, .76), (.085, .026, .045), (0, 0, -s * 16), .03).ell('head', (s * .062, 1.17, .87), (.03, .03, .04), k=.03)
    c.ell('body', (0, .6, -.24), (.1, .075, .11), k=.06)
    for x in (.045, -.045):
        for z in (-.28, -.2):
            c.cap('body', (x, .56, z), (x * 1.15, .5, z), .016, .012, .02)
    four(c, H, A)
    T = [(1.0, -.64), (.78, -.72), (.52, -.72)]
    c.cap('tail1', (0, *T[0]), (0, *T[1]), .034, .022, .05).cap('tail2', (0, *T[1]), (0, *T[2]), .022, .016, .02).ell('tail3', (0, .44, -.72), (.034, .11, .036), k=.03)
    jaw = Clay().cap('jaw', (0, 1.07, .83), (0, .935, 1.045), .04, .03, .03, 1.1)
    a = Animal(frame((0, .86, 0), (0, .97, .42), (0, 1.14, .74), (0, 1.09, .82), [(0, *t) for t in T], H, A))
    f = fur('#b5683a', '#e8cfa8', '#f6ead2', .44, 2.1, '#f0e2c8', ((0, .97, 1.1), .1, '#e8c8b0'), ((0, .985, 1.135), .045, '#5a3a34'))
    def p(P, N):
        C = f(P, N)
        C = C + (rgb('#e8a8a0') - C) * np.clip((.115 - np.linalg.norm((P - np.array([0, .58, -.24])) * np.array([1, 1, .9]), axis=1)) * 30, 0, 1)[:, None]
        C = C + (rgb('#3a2620') - C) * np.clip((.13 - np.linalg.norm(P - np.array([0, .42, -.72]), axis=1)) * 14, 0, 1)[:, None]
        return C
    a.lump(c, .018, 7000, p); a.lump(jaw, .013, 500, fur('#e8c8b0', '#f0e2c8'))
    a.cone('head', (.05, 1.255, .765), (.115, 1.44, .82), .024, '#cbb58e', bend=(.045, 0, -.03), tip_c='#3a302a', seg=8, rows=5, both=True)
    a.ball('head', (.079, 1.176, .895), .025, '#140c0a')
    for n, J in (('foot', H), ('paw', A)):
        for w in (-.02, .02):
            e = J[n]
            a.cone(n, (e[0] + w, .055, e[2] + .01), (e[0] + w, .0, e[2] + .075), .034, HOOF, seg=7, rows=2, both=True)
    return a, 1.05


def goat():
    c = Clay()
    H = {'thigh': (.1, .52, -.26), 'shin': (.11, .36, -.18), 'shank': (.11, .21, -.3), 'foot': (.11, .035, -.26)}
    A = {'arm': (.09, .48, .2), 'fore': (.1, .33, .17), 'wrist': (.1, .18, .2), 'paw': (.1, .035, .2)}
    c.ell('body', (0, .56, -.22), (.115, .13, .16), k=.06).ell('body', (0, .53, -.02), (.14, .155, .25), k=.06).ell('body', (0, .55, .17), (.11, .15, .14), k=.06)
    c.cap('neck', (0, .62, .24), (0, .8, .4), .08, .052, .05).ell('head', (0, .835, .45), (.05, .056, .066), k=.03).cap('head', (0, .82, .47), (0, .75, .6), .044, .027, .03).ell('head', (0, .745, .608), (.03, .025, .025), k=.015)
    for s in (1, -1):
        c.ell('head', (s * .085, .83, .42), (.058, .013, .026), (0, 0, -s * 22), .015)
    four(c, H, A, .56)
    c.cap('tail1', (0, .64, -.36), (0, .7, -.44), .022, .014, .03)
    jaw = Clay().cap('jaw', (0, .785, .47), (0, .725, .588), .022, .017, .015)
    a = Animal(frame((0, .55, 0), (0, .62, .24), (0, .82, .41), (0, .8, .46), [(0, .64, -.36)], H, A))
    p = fur('#2c2622', '#5a463a', '#f2e8d8', .3, 5.5, '#4a3a30', ((0, .735, .62), .05, '#b8a08c'), ((0, .752, .636), .022, '#2a1a18'), 8)
    a.lump(c, .0105, 4200, p); a.lump(jaw, .008, 300, fur('#b8a08c', '#c8b49c'))
    a.cone('head', (.024, .88, .43), (.05, .995, .355), .015, '#8a7658', bend=(0, .012, -.02), tip_c='#3a302a', seg=7, rows=5, both=True).cone('jaw', (0, .725, .575), (0, .63, .575), .014, '#4a3c34', kind=FEATHER, seg=6, rows=3)
    a.ball('head', (.04, .844, .492), .0165, '#d8a03a', look=(1, 0, .35))
    for n, J in (('foot', H), ('paw', A)):
        e = J[n]
        a.cone(n, (e[0], .036, e[2] + .004), (e[0], 0, e[2] + .045), .023, HOOF, seg=6, rows=2, both=True)
    return a, 1.0


def dog():
    c = Clay()
    H = {'thigh': (.075, .43, -.23), 'shin': (.08, .27, -.15), 'shank': (.08, .14, -.27), 'foot': (.08, .03, -.23)}
    A = {'arm': (.075, .4, .17), 'fore': (.08, .27, .13), 'wrist': (.08, .14, .17), 'paw': (.08, .03, .18)}
    c.ell('body', (0, .45, -.2), (.08, .095, .14), k=.05).ell('body', (0, .45, .0), (.085, .095, .2), k=.06).ell('body', (0, .44, .15), (.092, .125, .13), k=.05)
    c.cap('neck', (0, .5, .22), (0, .6, .33), .07, .05, .04).ell('head', (0, .64, .37), (.055, .055, .066), k=.03).cap('head', (0, .625, .4), (0, .604, .49), .038, .028, .025).ell('head', (0, .615, .502), (.02, .017, .016), k=.01)
    four(c, H, A, .5)
    c.cap('tail1', (0, .5, -.32), (0, .6, -.42), .022, .018, .03).cap('tail2', (0, .6, -.42), (0, .73, -.41), .018, .014, .02).cap('tail3', (0, .73, -.41), (0, .78, -.33), .014, .008, .02)
    jaw = Clay().cap('jaw', (0, .594, .4), (0, .578, .48), .024, .018, .015)
    a = Animal(frame((0, .45, 0), (0, .5, .22), (0, .61, .34), (0, .6, .4), [(0, .5, -.32), (0, .6, -.42), (0, .73, -.41)], H, A))
    p = fur('#c08a50', '#f0dcb8', '#8a5a30', .28, 5, '#f0dcb8', ((0, .585, .505), .07, '#f0dcb8'), ((0, .618, .518), .02, '#1c1412'), 5)
    a.lump(c, .0095, 3800, p); a.lump(jaw, .007, 260, fur('#e8d0a8', '#f0dcb8'))
    a.cone('head', (.036, .672, .352), (.066, .7, .4), .03, '#a8743e', kind=FEATHER, bend=(.008, .045, -.01), tip_c='#6a4424', seg=7, rows=5, flat=.5, both=True).ball('head', (.034, .656, .414), .0145, '#1a0e0a')
    return a, 1.0


def bird(kind):
    """Hen, rooster and duck: a round body, real wings and a fan of tail feathers."""
    duck, cock = kind == 'duck', kind == 'rooster'
    k = 1.12 if cock else 1.0
    J = {'thigh': (.045, .19, -.02), 'shin': (.05, .13, .025), 'shank': (.05, .07, -.025), 'foot': (.05, .012, 0)}
    if duck:
        J = {'thigh': (.05, .13, -.02), 'shin': (.055, .095, .015), 'shank': (.055, .055, -.02), 'foot': (.055, .012, 0)}
    y = .22 if duck else .27
    c = Clay()
    c.ell('body', (0, y, -.03), (.088, .085, .135 if not duck else .16), (-14 if not duck else -5, 0, 0), .03).ell('body', (0, y - .005, .055), (.078, .082, .085), k=.04).ell('body', (0, y + .045, -.12), (.05, .05, .07), (30, 0, 0), .04)
    if duck:
        c.cap('neck', (0, y + .03, .1), (0, y + .13, .13), .042, .03, .04).cap('neck2', (0, y + .13, .13), (0, y + .2, .12), .03, .03, .02).ell('head', (0, y + .225, .14), (.036, .036, .046), k=.02)
        top, eye, beak = y + .225, (.03, y + .236, .158), (0, y + .215, .175)
    else:
        c.cap('neck', (0, y + .04, .09), (0, y + .135, .135), .048, .03, .04).cap('neck2', (0, y + .135, .135), (0, y + .18, .14), .03, .027, .02).ell('head', (0, y + .2, .15), (.028, .029, .034), k=.015)
        top, eye, beak = y + .2, (.0235, y + .208, .164), (0, y + .196, .178)
    c.ell('thigh', (J['thigh'][0] * .82, J['thigh'][1] + .012, .004), (.03, .05, .046), k=.06, both=True).cap('shin', J['thigh'], tuple(np.array(J['shin']) * .75 + np.array(J['shank']) * .25), .03, .012, .03, both=True)
    jaw = Clay().cap('jaw', (0, beak[1] - .012, beak[2] - .015), (0, beak[1] - .016, beak[2] + (.038 if duck else .012)), .009, .007, .006, 1.7 if duck else 1.0)
    a = Animal({'body': ('', (0, y, 0)), 'neck': ('body', (0, y + .035, .09)), 'neck2': ('neck', (0, y + .13, .13)), 'head': ('neck2', (0, top - .02, .135)), 'jaw': ('head', (0, beak[1] - .01, beak[2] - .015)), 'tail1': ('body', (0, y + .05, -.13)),
                'thigh': ('body', J['thigh']), 'shin': ('thigh', J['shin']), 'shank': ('shin', J['shank']), 'foot': ('shank', J['foot']), 'arm': ('body', (.078, y + .045, .05))})
    main, neck, wing, tail, tip = {'hen': ('#a8582c', '#c87a3a', '#7a3a1e', '#4a2616', '#1e1614'), 'rooster': ('#8a2e1c', '#e8a030', '#b04a22', '#1f4a3a', '#123028'), 'duck': ('#f6f0e2', '#fffaf0', '#e4dccb', '#f2ead8', '#d8ceb8')}[kind]
    f = fur(main, main if duck else '#c88a50', None)
    def p(P, N):
        C = f(P, N); q = np.clip((P[:, 1] - (y + .05)) * 14, 0, 1) * np.clip((P[:, 2] - .04) * 22, 0, 1)
        C = C + (rgb(neck) - C) * q[:, None]
        w = np.sin(P[:, 2] * 190 + np.abs(P[:, 0]) * 40) * np.sin(P[:, 1] * 170)
        return np.clip(C * (1 + .13 * w * (.5 if duck else 1))[:, None], 0, 1)
    a.lump(c, .0065, 2400, p); a.lump(jaw, .004, 120, fur('#f0a030' if duck else '#d8a850', '#e09028'))
    for i in range(9): # wings: rows of feathers that lie on the side
        r, j = divmod(i, 5)
        z = .055 - j * .034 - r * .01
        a.leaf('arm', (.082 - j * .003, y + .055 - r * .03 - j * .003, z), (.09 - j * .009, y + .015 - r * .02 - j * .002, z - .085), .021, wing, tip if not duck else '#cfc4ae', up=(1, .35, 0), both=True)
    n = 7 if not duck else 5
    for i in range(n): # tail
        s = (i / (n - 1) - .5) * 2
        if cock:
            a.leaf('tail1', (s * .012, y + .06, -.15), (s * .05, y + .25 - abs(s) * .05, -.26 - (1 - abs(s)) * .06), .019, tail, tip, up=(1, 0, 0)).leaf('tail1', (s * .012, y + .25 - abs(s) * .05, -.25 - (1 - abs(s)) * .05), (s * .055, y + .2 - abs(s) * .06, -.36), .017, tip, tail, up=(1, 0, 0))
        else:
            a.leaf('tail1', (s * .018, y + .05, -.15), (s * .06, y + (.15 if not duck else .1) - abs(s) * .02, -.25), .022, tail, tip, up=(1, 0, 0) if not duck else (1, .4, 0))
    if not duck:
        b = 1.5 if cock else .9
        for i in range(7): # comb and wattles
            z = .118 + i * .0095
            a.cone('head', (0, top + .018, z), (0, top + (.031 + .013 * math.sin((i + .6) * .5) - .008 * (i % 2)) * b, z - .003), .0125 * b, '#d8281e', kind=FEATHER, seg=6, rows=2, flat=.5)
        a.cone('jaw', (.007, beak[1] - .016, beak[2] - .014), (.009, beak[1] - .016 - .026 * b, beak[2] - .014), .007 * b, '#d8281e', kind=FEATHER, seg=6, rows=2, both=True)
        a.cone('head', (0, beak[1], beak[2] - .004), (0, beak[1] - .007, beak[2] + .028), .0105, '#e0b050', seg=7, rows=2, tip_c='#c08a30')
    else:
        a.cone('head', (0, beak[1] - .002, beak[2] - .004), (0, beak[1] - .012, beak[2] + .058), .017, '#f2a02c', seg=9, rows=4, flat=1.15, tip_c='#e08820')
    a.ball('head', eye, .0098 if not duck else .0095, '#f0a020' if not duck else '#120c0a', look=(1, 0, .1) if not duck else None)
    lc = '#e0a83a' if not duck else '#f08a24'
    for bone, u, v, r in (('shin', J['shin'], J['shank'], .0085), ('shank', J['shank'], J['foot'], .0075)):
        a.cone(bone, u, tuple(q + (q - o) * .25 for o, q in zip(u, v)), r * 1.35, lc, seg=6, rows=2, both=True)
    for w, l in ((-26, .052), (0, .062), (26, .052)):
        t = math.radians(w)
        a.cone('foot', (J['foot'][0], .01, -.004), (J['foot'][0] + math.sin(t) * l, .003, math.cos(t) * l), .0085, lc, seg=5, rows=2, both=True)
    if duck:
        for w in (-13, 13):
            t = math.radians(w)
            a.leaf('foot', (J['foot'][0], .006, 0), (J['foot'][0] + math.sin(t) * .05, .004, math.cos(t) * .05), .014, lc, lc, both=True)
    else:
        a.cone('foot', (J['foot'][0], .01, 0), (J['foot'][0], .004, -.032), .0075, lc, seg=5, rows=2, both=True)
    return a, 1.55 * k


if __name__ == '__main__':
    all_ = {'cow': cow, 'goat': goat, 'dog': dog, 'hen': lambda: bird('hen'), 'rooster': lambda: bird('rooster'), 'duck': lambda: bird('duck')}
    tmp = tempfile.mkdtemp()
    for n in sys.argv[2:] or all_:
        a, k = all_[n]()
        a.save(f'{tmp}/{n}.bin', k)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cars', 'pack.py'), tmp, sys.argv[1]], check=True)
