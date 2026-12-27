"""The animals of Rickshaw & Raptors: python beasts.py <beasts.dat> [names]"""
import math, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import Animal, Clay, HORN, FEATHER, noise, rgb

IV, IV2, DARK = '#e9dcc0', '#fff8e8', '#2a2026'


def coat(back, side, belly, mark, stripes=9.0, line=1.0, low=.72, wide=.34, dots=0.0, face=None):
    """Dark back, light belly, bars across the back that break up like real ones."""
    B, S, L, M = rgb(back), rgb(side), rgb(belly), rgb(mark)
    def paint(P, N):
        n1, n2 = noise(P, 7, 1), noise(P, 24, 2)
        up = np.clip((N[:, 1] + .25 + (n1 - .5) * .7) * 1.1, 0, 1)[:, None]
        C = S + (B - S) * up
        under = np.clip((-N[:, 1] - .18 + (n1 - .5) * .5) * 2.4, 0, 1) * np.clip((P[:, 1] / line - low * .45) * 5, 0, 1)
        C = C + (L - C) * under[:, None]
        bar = np.sin(P[:, 2] * stripes + (n1 - .5) * 3.2 + np.abs(P[:, 0]) * 6)
        on = np.clip((bar - wide) * 4, 0, 1) * np.clip((N[:, 1] + .45) * 2.2, 0, 1) * np.clip((P[:, 1] / line - .5) * 4, 0, 1)
        C = C + (M - C) * (on * (.72 + .28 * n2))[:, None]
        if dots:
            C = C + (M - C) * (np.clip((n2 - (1 - dots)) * 9, 0, 1) * np.clip(N[:, 1] + .7, 0, 1))[:, None]
        return np.clip(C * (.86 + .28 * n2)[:, None], 0, 1)
    return paint


def mouth(base, inside='#8a3040'):
    I = rgb(inside)
    def paint(P, N):
        C = base(P, N)
        return C + (I - C) * np.clip((N[:, 1] - .35) * 3, 0, 1)[:, None]
    return paint


def legs2(c, s=1.0, thick=1.0):
    """Two running legs. Returns the bones."""
    J = {'thigh': (.15, 1.0, -.08), 'shin': (.2, .66, .15), 'shank': (.19, .38, -.17), 'foot': (.19, .085, -.02)}
    a, b, d, e = J['thigh'], J['shin'], J['shank'], J['foot']
    c.ell('thigh', (.165, .86, .0), (.085 * thick, .22, .165), (-32, 0, 0), .08, True).cap('thigh', (.17, .9, .02), b, .115 * thick, .066 * thick, .06, both=True)
    c.cap('shin', b, d, .068 * thick, .036 * thick, .03, both=True).ell('shin', (.196, .57, .05), (.052 * thick, .13, .07 * thick), (48, 0, 0), .05, True)
    c.cap('shank', d, e, .037 * thick, .034 * thick, .03, both=True).ell('foot', (.19, .06, .0), (.05 * thick, .04, .065), k=.03, both=True)
    for w, l in ((-20, .16), (0, .19), (20, .16)):
        t = math.radians(w)
        c.cap('foot', (.19 + math.sin(t) * .03, .045, .02), (.19 + math.sin(t) * l, .024, math.cos(t) * l), .029 * thick, .019 * thick, .014, both=True)
    return J


def claws2(a, col=DARK, thick=1.0):
    for w, l in ((-20, .16), (0, .19), (20, .16)):
        t = math.radians(w)
        a.cone('foot', (.19 + math.sin(t) * l, .028, math.cos(t) * l), (.19 + math.sin(t) * (l + .065), .006, math.cos(t) * (l + .065)), .016 * thick, col, bend=(0, .012, 0), both=True)


def raptor():
    c = Clay()
    J = legs2(c)
    c.ell('body', (0, 1.02, -.12), (.145, .17, .28), (6, 0, 0)).ell('body', (0, 1.0, .18), (.15, .2, .3), (-8, 0, 0)).ell('body', (0, 1.05, .4), (.115, .15, .15))
    c.cap('neck', (0, 1.08, .42), (0, 1.27, .63), .118, .084).cap('neck2', (0, 1.27, .63), (0, 1.5, .7), .084, .072)
    c.ell('head', (0, 1.565, .79), (.075, .078, .12), k=.05).cap('head', (0, 1.555, .84), (0, 1.522, 1.1), .062, .036, .03, .86).cap('head', (.046, 1.606, .78), (.03, 1.582, .96), .02, .012, .02).cap('head', (-.046, 1.606, .78), (-.03, 1.582, .96), .02, .012, .02).ell('head', (.05, 1.54, .77), (.035, .05, .07), k=.03).ell('head', (-.05, 1.54, .77), (.035, .05, .07), k=.03)
    T = [(1.03, -.36, .115), (1.03, -.66, .084), (1.04, -.96, .06), (1.07, -1.26, .042), (1.11, -1.56, .028), (1.16, -1.86, .013)]
    for i in range(5):
        c.cap(f'tail{i + 1}', (0, T[i][0], T[i][1]), (0, T[i + 1][0], T[i + 1][1]), T[i][2], T[i + 1][2], .06)
    c.cap('arm', (.12, 1.02, .42), (.19, .82, .32), .048, .032, .05, both=True).cap('fore', (.19, .82, .32), (.17, .76, .52), .031, .022, .02, both=True)
    for x in (-.022, .006, .034):
        c.cap('fore', (.17, .76, .52), (.17 + x, .72, .6), .013, .009, .01, both=True)
    jaw = Clay().cap('jaw', (0, 1.452, .76), (0, 1.443, 1.075), .038, .025, .02, 1.25).ell('jaw', (0, 1.46, .75), (.052, .034, .05), k=.03)
    a = Animal({'body': ('', (0, 1.0, 0)), 'neck': ('body', (0, 1.08, .42)), 'neck2': ('neck', (0, 1.27, .63)), 'head': ('neck2', (0, 1.51, .72)), 'jaw': ('head', (0, 1.48, .75)), **{f'tail{i + 1}': (f'tail{i}' if i else 'body', (0, T[i][0], T[i][1])) for i in range(5)},
                'thigh': ('body', J['thigh']), 'shin': ('thigh', J['shin']), 'shank': ('shin', J['shank']), 'foot': ('shank', J['foot']), 'arm': ('body', (.12, 1.02, .42)), 'fore': ('arm', (.19, .82, .32))})
    p = coat('#3f6b4a', '#6f9a58', '#e8d9a8', '#22352f', 11)
    a.lump(c, .02, 6200, p); a.lump(jaw, .012, 700, mouth(p)); claws2(a)
    a.cone('foot', (.15, .075, .03), (.145, .1, .115), .02, DARK, bend=(0, .045, 0), both=True) # the big one that never touches the ground
    for x in (-.022, .006, .034):
        a.cone('fore', (.17 + x, .72, .6), (.17 + x * 1.2, .675, .64), .011, DARK, bend=(0, .008, .008), both=True)
    for i in range(8):
        z = .87 + i * .028
        a.cone('head', (.047 - i * .0032, 1.505 - i * .001, z), (.046 - i * .0032, 1.463, z + .004), .0085, IV2, seg=5, rows=2, both=True).cone('jaw', (.042 - i * .0026, 1.468, z + .01), (.041 - i * .0026, 1.5, z + .012), .007, IV2, seg=5, rows=2, both=True)
    a.ball('head', (.063, 1.58, .83), .021, '#ffc12e', look=(1, 0, .35))
    for i in range(7): # a crest, and feathers on the arms and at the end of the tail
        a.leaf('head' if i < 4 else 'neck2', (0, 1.635 - i * .035, .76 - i * .022), (0, 1.76 - i * .05, .56 - i * .03), .022, '#c8452e', '#ffb13d', up=(1, 0, 0))
    for i in range(6):
        t = i / 5
        a.leaf('fore', (.19 - .02 * t, .82 - .05 * t, .32 + .18 * t), (.26 - .03 * t, .62 - .02 * t, .1 + .2 * t), .024, '#35584a', '#c8452e', up=(1, .3, 0), both=True)
        a.leaf('tail5', (0, 1.13 + .008 * i, -1.62 - .045 * i), (.13 - .02 * i, 1.16 + .012 * i, -1.86 - .05 * i), .022, '#35584a', '#c8452e', both=True)
    return a, 1.0


def rex():
    c = Clay()
    J = legs2(c, thick=1.5)
    c.ell('body', (0, 1.04, -.12), (.2, .24, .3), (6, 0, 0)).ell('body', (0, 1.0, .2), (.215, .27, .33), (-6, 0, 0)).ell('body', (0, 1.1, .4), (.17, .2, .18))
    c.cap('neck', (0, 1.13, .42), (0, 1.33, .6), .175, .142).cap('neck2', (0, 1.33, .6), (0, 1.5, .7), .142, .122)
    c.ell('head', (0, 1.54, .8), (.125, .125, .17), k=.06).cap('head', (0, 1.545, .88), (0, 1.5, 1.2), .108, .07, .04, .82).ell('head', (.082, 1.5, .8), (.055, .085, .11), k=.05).ell('head', (-.082, 1.5, .8), (.055, .085, .11), k=.05)
    for s in (1, -1):
        c.ell('head', (s * .072, 1.632, .86), (.028, .026, .055), k=.03).cap('head', (s * .04, 1.6, .95), (s * .03, 1.565, 1.16), .022, .014, .02)
    T = [(1.06, -.36, .17), (1.05, -.64, .13), (1.05, -.92, .096), (1.07, -1.2, .066), (1.1, -1.48, .04), (1.14, -1.76, .016)]
    for i in range(5):
        c.cap(f'tail{i + 1}', (0, T[i][0], T[i][1]), (0, T[i + 1][0], T[i + 1][1]), T[i][2], T[i + 1][2], .07)
    c.cap('arm', (.16, .97, .5), (.19, .88, .5), .034, .024, .04, both=True).cap('fore', (.19, .88, .5), (.18, .86, .58), .023, .017, .015, both=True)
    jaw = Clay().cap('jaw', (0, 1.375, .74), (0, 1.372, 1.17), .07, .046, .03, 1.2).ell('jaw', (0, 1.385, .73), (.095, .055, .07), k=.04)
    a = Animal({'body': ('', (0, 1.0, 0)), 'neck': ('body', (0, 1.13, .42)), 'neck2': ('neck', (0, 1.33, .6)), 'head': ('neck2', (0, 1.49, .7)), 'jaw': ('head', (0, 1.43, .73)), **{f'tail{i + 1}': (f'tail{i}' if i else 'body', (0, T[i][0], T[i][1])) for i in range(5)},
                'thigh': ('body', J['thigh']), 'shin': ('thigh', J['shin']), 'shank': ('shin', J['shank']), 'foot': ('shank', J['foot']), 'arm': ('body', (.16, .97, .5)), 'fore': ('arm', (.19, .88, .5))})
    p = coat('#7a2f28', '#b0563a', '#efcf9a', '#3a1a1e', 8, dots=.2)
    a.lump(c, .021, 8200, p); a.lump(jaw, .015, 900, mouth(p)); claws2(a, thick=1.6)
    for x in (-.012, .016):
        a.cone('fore', (.18 + x, .86, .59), (.18 + x, .825, .63), .012, DARK, both=True)
    for i in range(9):
        z, h = .86 + i * .039, (.06, .075, .068, .078, .062, .07, .06, .05, .045)[i]
        a.cone('head', (.09 - i * .0045, 1.462 - i * .001, z), (.088 - i * .0045, 1.462 - h, z + .006), .0145, IV, tip_c=IV2, seg=6, rows=2, both=True).cone('jaw', (.082 - i * .0042, 1.408, z + .014), (.082 - i * .0042, 1.408 + h * .8, z + .017), .012, IV, tip_c=IV2, seg=6, rows=2, both=True)
    a.ball('head', (.106, 1.597, .9), .02, '#ffd23a', look=(1, 0, .4))
    for i in range(15): # a low saw along the back
        z = .5 - i * .13
        y = float(np.interp(z, [-1.4, -.9, -.36, 0, .3, .55], [1.13, 1.14, 1.22, 1.27, 1.26, 1.35])) - .01
        b = 'neck' if z > .42 else 'body' if z > -.36 else f'tail{min(5, int((-.36 - z) / .28) + 1)}'
        a.cone(b, (0, y - .03, z), (0, y + .055 - abs(i - 5) * .003, z - .05), .035, '#5a2622', kind=HORN, tip_c='#2a1416', flat=.4)
    return a, 1.98


def trike():
    c = Clay()
    H = {'thigh': (.24, .86, -.38), 'shin': (.27, .5, -.22), 'shank': (.26, .22, -.36), 'foot': (.26, .075, -.32)}
    A = {'arm': (.24, .74, .4), 'fore': (.3, .46, .3), 'wrist': (.27, .2, .4), 'paw': (.27, .075, .42)}
    c.ell('body', (0, .92, -.2), (.31, .33, .46), (4, 0, 0), .1).ell('body', (0, .84, .2), (.31, .3, .42), (-6, 0, 0), .1).ell('body', (0, .72, 0), (.29, .22, .5), k=.1)
    c.cap('neck', (0, .88, .5), (0, .92, .74), .21, .17, .08)
    c.ell('head', (0, .9, .88), (.17, .17, .22), k=.07).cap('head', (0, .87, 1.0), (0, .8, 1.24), .125, .075, .05, .85).ell('head', (.12, .84, .9), (.07, .08, .12), k=.05).ell('head', (-.12, .84, .9), (.07, .08, .12), k=.05)
    c.ell('head', (0, 1.16, .66), (.44, .4, .055), (-34, 0, 0), .06).ell('head', (0, 1.08, .74), (.16, .2, .07), (-34, 0, 0), .08)
    for J in (H, A):
        n = list(J); a, b, d, e = J.values()
        c.cap(n[0], a, b, .155 if J is H else .115, .1 if J is H else .082, .09, both=True).cap(n[1], b, d, .095 if J is H else .08, .074, .05, both=True).cap(n[2], d, e, .078, .08, .04, both=True).ell(n[3], (e[0], .05, e[2] + .03), (.095, .055, .115), k=.04, both=True)
    c.ell('thigh', (.23, .74, -.32), (.1, .22, .19), (-20, 0, 0), .09, True)
    T = [(.92, -.6, .2), (.82, -.86, .14), (.72, -1.1, .09), (.64, -1.32, .05), (.6, -1.5, .02)]
    for i in range(4):
        c.cap(f'tail{i + 1}', (0, T[i][0], T[i][1]), (0, T[i + 1][0], T[i + 1][1]), T[i][2], T[i + 1][2], .08)
    jaw = Clay().cap('jaw', (0, .735, .92), (0, .7, 1.16), .075, .045, .03, 1.1)
    a = Animal({'body': ('', (0, .88, 0)), 'neck': ('body', (0, .88, .5)), 'head': ('neck', (0, .92, .74)), 'jaw': ('head', (0, .78, .9)), **{f'tail{i + 1}': (f'tail{i}' if i else 'body', (0, T[i][0], T[i][1])) for i in range(4)},
                **{k: (([''] + list(H))[i] or 'body', v) for i, (k, v) in enumerate(H.items())}, **{k: (([''] + list(A))[i] or 'body', v) for i, (k, v) in enumerate(A.items())}})
    q = coat('#4d4a78', '#7a739c', '#e6d8bc', '#2e2b50', 6, dots=.24)
    fr, fo = rgb('#e2833a'), rgb('#f2d9a0')
    def p(P, N):
        C = q(P, N)
        r = np.hypot(P[:, 0] / .44, (P[:, 1] - 1.16) / .36)
        on = (P[:, 1] > 1.02) & (P[:, 2] < .86) & (P[:, 2] > .3) & (N[:, 2] > -.1)
        ring = np.clip(1 - np.abs(r - .68) * 5, 0, 1) * on
        spot = np.clip(1 - np.hypot((np.abs(P[:, 0]) - .19) / .1, (P[:, 1] - 1.24) / .1), 0, 1) * on * 2
        C = C + (fr - C) * np.clip(ring, 0, .9)[:, None]
        return C + (fo - C) * np.clip(spot, 0, 1)[:, None]
    a.lump(c, .024, 8000, p); a.lump(jaw, .018, 500, mouth(q))
    a.cone('head', (.105, 1.02, .92), (.21, 1.28, 1.42), .052, '#cbb58e', bend=(0, -.05, .02), tip_c=IV2, seg=10, rows=6, both=True).cone('head', (0, .97, 1.12), (0, 1.13, 1.22), .042, '#cbb58e', tip_c=IV2, seg=9, rows=4)
    a.cone('head', (0, .83, 1.24), (0, .7, 1.33), .066, '#4a4038', bend=(0, .02, .03), tip_c='#2a2422', seg=10, rows=4, flat=.8)
    a.ball('head', (.158, .97, .98), .021, '#ff9a2e', look=(1, 0, .3))
    for i in range(13): # small horns around the shield
        t = math.radians(-24 + i * 19)
        r = np.array([math.cos(t) * .43, math.sin(t) * .385, 0])
        w = np.array([r[0], r[1] * math.cos(math.radians(34)), -r[1] * math.sin(math.radians(34))])
        o = np.array([0, 1.16, .66])
        a.cone('head', o + w * .97, o + w * 1.16, .035, '#a8966e', tip_c=IV2, seg=6, rows=2)
    for n, J in (('foot', H), ('paw', A)):
        for w in (-.055, 0, .055):
            e = J[n]
            a.cone(n, (e[0] + w, .04, e[2] + .115), (e[0] + w * 1.15, .012, e[2] + .17), .03, '#5a4c40', seg=6, rows=2, both=True)
    return a, 1.12


def kumir():
    c = Clay()
    H = {'thigh': (.2, .34, -.5), 'shin': (.36, .3, -.42), 'shank': (.38, .14, -.54), 'foot': (.38, .045, -.5)}
    A = {'arm': (.2, .32, .42), 'fore': (.35, .28, .36), 'wrist': (.37, .13, .46), 'paw': (.37, .045, .48)}
    c.ell('body', (0, .32, -.25), (.24, .155, .45), k=.08).ell('body', (0, .32, .2), (.25, .16, .45), k=.08).cap('neck', (0, .33, .55), (0, .34, .82), .15, .125, .07, 1.25)
    c.ell('head', (0, .355, .94), (.155, .08, .17), k=.06).cap('head', (0, .345, 1.04), (0, .322, 1.56), .082, .042, .05, 1.35).ell('head', (0, .335, 1.55), (.062, .036, .05), k=.03).ell('head', (.07, .425, .96), (.032, .03, .045), k=.02).ell('head', (-.07, .425, .96), (.032, .03, .045), k=.02).ell('head', (.02, .365, 1.56), (.015, .014, .02), k=.012).ell('head', (-.02, .365, 1.56), (.015, .014, .02), k=.012)
    T = [(.32, -.62, .15), (.3, -.92, .12), (.28, -1.22, .095), (.26, -1.5, .07), (.25, -1.78, .046), (.25, -2.04, .018)]
    for i in range(5):
        c.cap(f'tail{i + 1}', (0, T[i][0], T[i][1]), (0, T[i + 1][0], T[i + 1][1]), T[i][2], T[i + 1][2], .06, .72)
    for J in (H, A):
        n = list(J); a, b, d, e = J.values()
        c.cap(n[0], a, b, .085, .06, .06, both=True).cap(n[1], b, d, .056, .04, .03, both=True).cap(n[2], d, e, .04, .034, .02, both=True).ell(n[3], (e[0], .03, e[2] + .05), (.055, .024, .08), k=.03, both=True)
    jaw = Clay().cap('jaw', (0, .255, .86), (0, .25, 1.53), .055, .032, .03, 1.7).ell('jaw', (0, .262, .84), (.13, .048, .09), k=.04)
    a = Animal({'body': ('', (0, .32, 0)), 'neck': ('body', (0, .33, .55)), 'head': ('neck', (0, .34, .82)), 'jaw': ('head', (0, .3, .84)), **{f'tail{i + 1}': (f'tail{i}' if i else 'body', (0, T[i][0], T[i][1])) for i in range(5)},
                **{k: (([''] + list(H))[i] or 'body', v) for i, (k, v) in enumerate(H.items())}, **{k: (([''] + list(A))[i] or 'body', v) for i, (k, v) in enumerate(A.items())}})
    p = coat('#4a5238', '#7c7d4e', '#dfd2a0', '#262c22', 10, line=.4, dots=.25)
    a.lump(c, .018, 7000, p); a.lump(jaw, .014, 900, mouth(p, '#d99a8a'))
    for i in range(13):
        z, h = 1.0 + i * .045, .03 + .014 * (i % 3)
        w = float(np.interp(z, [1.0, 1.3, 1.56], [.104, .072, .055]))
        a.cone('head', (w, .3 + .004 * (i % 2), z), (w + .006, .3 - h, z), .0105, IV2, seg=5, rows=2, both=True).cone('jaw', (w - .012, .27, z + .02), (w - .002, .27 + h, z + .02), .009, IV2, seg=5, rows=2, both=True)
    a.ball('head', (.082, .435, .985), .02, '#ffd84a', look=(1, .1, .5))
    for i in range(30): # armour in rows
        z = .72 - i * .092
        y = float(np.interp(z, [-2, -1.2, -.6, -.2, .3, .72], [.29, .37, .465, .475, .475, .45])) - .012
        b = 'neck' if z > .55 else 'body' if z > -.62 else f'tail{min(5, int((-.62 - z) / .29) + 1)}'
        for x in ((.05, .13) if z > -.62 else (.028,) if z > -1.5 else (0,)):
            a.cone(b, (x, y - (.02 if x > .1 else 0), z), (x * 1.08, y + .05 - (.02 if x > .1 else 0), z - .035), .034, '#3a4030', tip_c='#6a6c48', seg=5, rows=2, both=x > 0, flat=.55)
    for n, J in (('foot', H), ('paw', A)):
        for w in (-.035, 0, .035):
            e = J[n]
            a.cone(n, (e[0] + w, .025, e[2] + .12), (e[0] + w * 1.3, .006, e[2] + .17), .014, DARK, seg=5, rows=2, both=True)
    return a, 1.15


if __name__ == '__main__':
    all_ = {'raptor': raptor, 'rex': rex, 'trike': trike, 'kumir': kumir}
    tmp = tempfile.mkdtemp()
    for n in sys.argv[2:] or all_:
        a, k = all_[n]()
        a.save(f'{tmp}/{n}.bin', k)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cars', 'pack.py'), tmp, sys.argv[1]], check=True)
