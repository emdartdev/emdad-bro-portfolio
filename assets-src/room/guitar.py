"""The red electric guitar on the wall between the pictures and the corner. To take it away: remove guitar() from build() in scene.py and its hotspot in RoomCanvas.tsx."""
import math
import bmesh
from mathutils import Vector
import scene as S

GX, GZ = 2.245, 1.36   # middle of the body on the wall; further right the desk picture would cut it off

def smooth(P, n=7):
    """A closed soft curve through the points."""
    out = []; P = [Vector(p) for p in P]; k = len(P)
    for i in range(k):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % k], P[(i + 2) % k]
        for j in range(n): t = j / n; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out

def slab(name, P, back, front, m, bev=.002, seg=3, **k):
    """A flat shape cut out of a board. back and front are distances from the wall."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((GX + p[0], -back, GZ + p[1])) for p in P])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert): v.co.y = -front
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = S.new(name, bm, m, **k); return S.bevel(o, bev, seg) if bev else o

def guitar():
    red = S.mat("g_red", "#a3161c", .16, vary=.05, scale=3, coat=1); cream = S.mat("g_cream", "#efe6cf", .35, vary=.03, coat=.3); maple = S.mat("g_maple", "#c99a5b", .35, vary=.1, coat=.4)
    rose = S.mat("g_rose", "#3a2016", .5, vary=.15); black = S.mat("g_black", "#17161a", .35); steel = S.mat("silver"); wood = S.mat("g_hold", "#6b4426", .45, wood="z")
    k, d = dict(spot="guitar"), dict(export=False)
    slab("g_body", smooth([(0, -.200), (.07, -.196), (.127, -.165), (.156, -.11), (.150, -.05), (.122, 0), (.110, .045), (.122, .09), (.136, .128), (.124, .156), (.098, .146), (.066, .108), (.030, .096), (-.030, .110), (-.056, .112), (-.076, .140), (-.098, .168), (-.121, .181), (-.143, .158), (-.137, .110), (-.119, .05), (-.121, 0), (-.147, -.05), (-.161, -.11), (-.134, -.165), (-.07, -.197)]), .034, .076, red, .009, 5, **k)
    slab("g_guard", smooth([(-.030, .098), (-.075, .104), (-.098, .060), (-.090, .0), (-.074, -.050), (-.020, -.058), (.036, -.064), (.062, -.110), (.098, -.142), (.116, -.112), (.108, -.050), (.092, 0), (.090, .060), (.106, .118), (.078, .104), (.030, .088)]), .0755, .0782, cream, .0008, 2)
    B, L = -.078, .648; nut = B + L; fz = lambda n: B + L / 2 ** (n / 12)
    slab("g_neck", [(-.028, .075), (.028, .075), (.021, nut + .004), (-.021, nut + .004)], .060, .083, maple, .004, 3, **k)
    slab("g_board", [(-.0278, .086), (.0278, .086), (.0208, nut), (-.0208, nut)], .083, .0875, rose, .0008, 2)
    slab("g_head", smooth([(-.021, nut - .004), (-.026, nut + .022), (-.040, nut + .040), (-.045, nut + .070), (-.040, nut + .118), (-.030, nut + .155), (-.006, nut + .172), (.020, nut + .160), (.026, nut + .138), (.016, nut + .118), (.022, nut + .060), (.021, nut - .004)]), .064, .078, maple, .002, 3, **k)
    at = lambda x, z, y: (GX + x, -y, GZ + z)
    S.box("g_nut", (.043, .006, .004), at(0, nut + .002, .0865), cream, bev=.0008, **d)
    for n in range(1, 22): u = (nut - fz(n)) / L; S.box("g_fret", (.0416 + .0145 * u, .0014, .0014), at(0, fz(n), .0878), steel, bev=0, **d)
    for n in (3, 5, 7, 9, 12, 15, 17, 19):
        z = (fz(n) + fz(n - 1)) / 2
        for x in ((-.010, .010) if n == 12 else (0,)): S.cyl("g_dot", .0032, .0008, at(x, z, .0877), cream, (math.pi / 2, 0, 0), n=16, bev=0, **d)
    for z, r in ((.070, 0), (.016, 0), (-.036, .17)):
        S.box("g_pick", (.084, .008, .017), at(0, z, .0800), black, (0, r, 0), .0035, 3)
        for i in range(6): x = (i - 2.5) * .0104; S.cyl("g_pole", .0023, .001, at(x * math.cos(r), z - x * math.sin(r), .0843), steel, (math.pi / 2, 0, 0), n=12, bev=0, **d)
    S.box("g_bridge", (.084, .007, .034), at(0, B - .010, .0785), steel, bev=.0015)
    for i in range(6): S.box("g_saddle", (.0092, .006, .020), at((i - 2.5) * .0104, B - .004, .0840), steel, bev=.001, **d)
    for x, z in ((.072, -.062), (.088, -.092), (.092, -.124)): S.cyl("g_knob", .0105, .013, at(x, z, .0835), black, (math.pi / 2, 0, 0), r2=.0088, n=28, bev=.001)
    S.tube("g_switch", [at(.074, -.030, .078), at(.078, -.026, .090)], .0016, cream, smooth=False, **d); S.ball("g_tip", .0034, at(.0785, -.0255, .091), cream, n=12, **d)
    for i in range(6):
        px, pz = -.0285 + .0050 * i, nut + .034 + .0205 * i; x0, x1 = (i - 2.5) * .0104, (i - 2.5) * .0069; hx = -.044 + (.004 * max(0, i - 2))
        S.cyl("g_post", .0030, .012, at(px, pz, .083), steel, (math.pi / 2, 0, 0), n=14, bev=0, **d); S.cyl("g_ring", .0055, .002, at(px, pz, .0785), steel, (math.pi / 2, 0, 0), n=18, bev=0, **d)
        S.cyl("g_stem", .0018, .020, at(hx - .006, pz, .070), steel, (0, math.pi / 2, 0), n=10, bev=0, **d); S.ball("g_peg", .0075, at(hx - .019, pz, .070), steel, (1, .45, .8), n=16)
        S.tube("g_string", [at(x0, B, .0885), at(x1, nut + .002, .0900), at(px + .003, pz, .0830)], .00062 - .00007 * i, steel, smooth=False, **d)
    S.box("g_plate", (.060, .016, .110), (GX, -.009, GZ + nut + .002), wood, bev=.004)
    for s in (-1, 1): S.tube("g_arm", [(GX + s * .010, -.015, GZ + nut - .010), (GX + s * .031, -.040, GZ + nut - .010), (GX + s * .032, -.098, GZ + nut - .008), (GX + s * .032, -.104, GZ + nut + .006)], .0048, black)
