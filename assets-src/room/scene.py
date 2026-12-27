"""Builds the whole room. Run through render.py. Units are metres; the back wall is y = 0."""
import json, math, random
from pathlib import Path
import bpy, bmesh
from mathutils import Vector, Matrix
import textures

HERE = Path(__file__).parent; OUT = HERE / "out"; TEX = OUT / "tex"
random.seed(7)
QUADS, SPOTS = {}, {}
NOEXPORT, FAR = set(), set()
LAMP, ACCENT = [], []        # (setter, on value, off value)

def rgb(h, k=1.0):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) * k for x in c) + (1.0,)

# ---------- materials
MATS = {}
def mat(name, color="#888888", rough=.6, metal=0, vary=.12, scale=12, bump=.0, bscale=60, wear=.0, image=None,
        emit=None, power=0, trans=0, coat=0, wood=None, sheen=0, uvscale=1):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    b = next(n for n in N if n.type == "BSDF_PRINCIPLED"); I = b.inputs
    I["Roughness"].default_value = rough; I["Metallic"].default_value = metal
    I["Transmission Weight"].default_value = trans; I["Coat Weight"].default_value = coat; I["Sheen Weight"].default_value = sheen
    co = N.new("ShaderNodeTexCoord")
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = scale; noise.inputs["Detail"].default_value = 6
    L.new(co.outputs["Object"], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); e = ramp.color_ramp.elements
    if image:
        im = N.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(str(TEX / image), check_existing=True)
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (uvscale,) * 3
        L.new(co.outputs["UV"], mp.inputs["Vector"]); L.new(mp.outputs[0], im.inputs["Vector"])
        base = im.outputs["Color"]
    else:
        if wood:
            w = N.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 3.2; w.inputs["Detail"].default_value = 9; w.inputs["Distortion"].default_value = .9
            mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = {"x": (.7, 9, 9), "y": (9, .7, 9), "z": (9, 9, .7)}[wood]
            L.new(co.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs[0], w.inputs["Vector"]); src = w.outputs[0]
            e[0].position, e[1].position = .34, .68; e[0].color, e[1].color = rgb(color, .38), rgb(color, 1.25)
        else:
            src = noise.outputs[0]; e[0].position, e[1].position = .3, .72
            e[0].color, e[1].color = rgb(color, 1 - vary * 1.6), rgb(color, 1 + vary)
        L.new(src, ramp.inputs[0]); base = ramp.outputs[0]
    if wear:                                             # lighter, scuffed edges
        g = N.new("ShaderNodeNewGeometry"); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .52; r.color_ramp.elements[1].position = .62
        r.color_ramp.elements[1].color = (wear, wear, wear, 1); L.new(g.outputs["Pointiness"], r.inputs[0])
        mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(r.outputs[0], mx.inputs[0]); L.new(base, mx.inputs[6]); mx.inputs[7].default_value = rgb("#d8c7a4"); base = mx.outputs[2]
    if emit:
        I["Base Color"].default_value = rgb(emit); I["Emission Color"].default_value = rgb(emit); I["Emission Strength"].default_value = power
    else: L.new(base, I["Base Color"])
    if not trans and not emit:
        mr = N.new("ShaderNodeMapRange"); mr.inputs[3].default_value = max(.03, rough - .12); mr.inputs[4].default_value = min(1, rough + .14)
        L.new(noise.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], I["Roughness"])
    if bump:
        n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = bscale; n2.inputs["Detail"].default_value = 5; L.new(co.outputs["Object"], n2.inputs["Vector"])
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .01
        L.new(n2.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], I["Normal"])
    MATS[name] = m; return m

def glow_mat(name, color, on, off, track):
    m = mat(name, emit=color, power=on); s = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]
    track.append((lambda v, s=s: setattr(s, "default_value", v), on, off)); return m

# ---------- shapes
def link(o, m, spot=None, export=True, far=False):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if spot: SPOTS.setdefault(spot, []).append(o)
    if not export: NOEXPORT.add(o.name)
    if far: FAR.add(o.name)
    return o

def new(name, bm, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False, **k):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me)
    o.location = loc; o.rotation_euler = rot
    if smooth: me.shade_smooth()
    return link(o, m, **k)

def bevel(o, w, seg=2):
    b = o.modifiers.new("b", "BEVEL"); b.width = w; b.segments = seg; b.limit_method = "ANGLE"; b.harden_normals = False; o.data.shade_smooth()
    o.modifiers.new("wn", "WEIGHTED_NORMAL"); return o

def box(name, size, loc, m, rot=(0, 0, 0), bev=.004, seg=2, taper=None, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        if taper and v.co.y > 0: v.co.x *= taper; v.co.z *= taper
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = new(name, bm, m, loc, rot, **k); return bevel(o, bev, seg) if bev else o

def cyl(name, r, h, loc, m, rot=(0, 0, 0), r2=None, n=32, bev=.0015, **k):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = new(name, bm, m, loc, rot, **k); return bevel(o, bev, 2) if bev else o

def ball(name, r, loc, m, scale=(1, 1, 1), n=24, **k):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r)
    o = new(name, bm, m, loc, smooth=True, **k); o.scale = scale; return o

def lathe(name, prof, loc, m, rot=(0, 0, 0), n=40, rib=0, **k):
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new(((r * (1 + rib * math.cos(i * math.pi))) * math.cos(2 * math.pi * i / n), (r * (1 + rib * math.cos(i * math.pi))) * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new(name, bm, m, loc, rot, smooth=True, **k)

def tube(name, pts, r, m, cyclic=False, smooth=True, res=6, **k):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 2; cu.resolution_u = res; cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER" if smooth else "POLY")
    P = sp.bezier_points if smooth else sp.points; P.add(len(pts) - 1)
    for p, q in zip(P, pts):
        if smooth: p.co = q; p.handle_left_type = p.handle_right_type = "AUTO"
        else: p.co = (*q, 1)
    sp.use_cyclic_u = cyclic
    return link(bpy.data.objects.new(name, cu), m, **k)

def text(s, size, loc, m, rot=(math.pi / 2, 0, 0), depth=.0004, align="CENTER", **k):
    cu = bpy.data.curves.new("t_" + s, "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.align_x = align; cu.align_y = "CENTER"
    o = bpy.data.objects.new("t_" + s, cu); o.location = loc; o.rotation_euler = rot; NOEXPORT.add(o.name); return link(o, m, **k)

def sheet(name, w, h, nx, ny, f, m, **k):
    """A cloth-like grid. f(u, v) gives the position."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); g = [[bm.verts.new(f(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            fc = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
            for l, (a, b) in zip(fc.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / nx, b / ny)
    return new(name, bm, m, smooth=True, **k)

def quad(name, c, w, h, rot=(0, 0, 0)):
    """Remembers a flat picture area the website fills. Corners: top left, top right, bottom right, bottom left."""
    R = Matrix.Translation(c) @ __import__("mathutils").Euler(rot).to_matrix().to_4x4()
    QUADS[name] = [list(R @ Vector((x * w / 2, 0, z * h / 2))) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))]

def fnoise(x, y=0, z=0):
    from mathutils import noise
    return noise.noise(Vector((x, y, z)))

# ---------- the room
def shell():
    wall = mat("wall", "#d0c39d", .88, vary=.07, scale=1.6, bump=.06, bscale=22); dado = mat("dado", "#7f8f78", .6, vary=.08, scale=2, bump=.05, bscale=26)
    W0, W1, Z0, Z1 = -.62, .28, 1.12, 2.1
    for n, x0, x1, z0, z1 in (("l", -2.35, W0, 0, 2.8), ("r", W1, 2.7, 0, 2.8), ("b", W0, W1, 0, Z0), ("t", W0, W1, Z1, 2.8)):
        box("wall_" + n, (x1 - x0, .16, z1 - z0), ((x0 + x1) / 2, .08, (z0 + z1) / 2), wall, bev=0)
    box("wall_left", (.1, 5, 2.8), (-2.35, -2.3, 1.4), wall, bev=0); box("wall_right", (.1, 5, 2.8), (2.7, -2.3, 1.4), wall, bev=0)
    box("dado", (5, .012, .9), (.17, -.004, .45), dado, bev=.002); box("dado_l", (.012, 4.6, .9), (-2.296, -2.3, .45), dado, bev=.002)
    box("rail", (5, .022, .03), (.17, -.01, .91), mat("rail", "#6b4023", .45, wood="x"), bev=.004)
    box("floor", (5.2, 5, .05), (.17, -2.3, -.025), mat("floor", "#7a3224", .22, vary=.14, scale=3, coat=.4), bev=0)
    box("ceiling", (5.2, 5, .05), (.17, -2.3, 2.82), mat("ceil", "#cfc6b2", .9), bev=0)
    # window
    wd = mat("shutter", "#6b4426", .45, wood="z", wear=.2); wx = mat("winx", "#6b4426", .45, wood="x", wear=.2)
    cx = (W0 + W1) / 2; w = W1 - W0; h = Z1 - Z0; cz = (Z0 + Z1) / 2
    for x in (W0, W1): box("jamb", (.05, .2, h + .1), (x, .04, cz), wd, bev=.006)
    box("lintel", (w + .104, .206, .05), (cx, .039, Z1 + .01), wx, bev=.006); box("sill", (w + .22, .3, .045), (cx, -.03, Z0 - .02), wx, bev=.01)
    box("mullion", (.035, .05, h), (cx, .07, cz), wd, bev=.005)
    iron = mat("iron", "#1c1e26", .45, metal=.8, wear=.3)
    for i in range(1, 12):
        if i != 6: cyl("bar", .0055, h, (W0 + w * i / 12, .115, cz), iron, n=10, bev=0)
    for z in (Z0 + .16, cz, Z1 - .16): box("cross", (w, .008, .018), (cx, .115, z), iron, bev=.001)
    for s in (-1, 1):
        c = (cx + s * w / 4, .108, cz + .16)
        tube("motif", [(c[0] + .075 * math.cos(a), c[1], c[2] + .075 * math.sin(a)) for a in [i * math.pi / 8 for i in range(16)]], .004, iron, cyclic=True, res=2)
        for i in range(6):
            a = i * math.pi / 3; tube("motif2", [(c[0], c[1], c[2]), (c[0] + .05 * math.cos(a + .35), c[1], c[2] + .05 * math.sin(a + .35)), (c[0] + .073 * math.cos(a), c[1], c[2] + .073 * math.sin(a))], .003, iron, res=3)
    # a matching pair of cotton curtains with a woven border, on a teak rod
    cot = mat("curtain", image="curtain.png", rough=.95, bump=.12, bscale=420, sheen=.35)
    for n, x0, x1 in (("curtain_l", W0 - .27, W0 + .03), ("curtain_r", W1 - .085, W1 + .13)):
        def cur(u, v, x0=x0, x1=x1):
            x = x0 + (x1 - x0) * u; drop = 1 - v
            return (x + .006 * math.sin(v * 5 + u * 9), -.212 + .022 * math.sin(u * (x1 - x0) * 150 + .5 * math.sin(v * 3)) * (.75 + .35 * drop) + .006 * fnoise(u * 4, v * 3, x0), Z1 + .10 - drop * 1.115)
        o = sheet(n, 1, 1, 84, 36, cur, cot); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .003
    cyl("rod", .011, 1.42, (W0 + .37, -.21, Z1 + .115), wx, (0, math.pi / 2, 0), n=16)
    for x in (W0 - .345, W0 + 1.085): ball("finial", .021, (x, -.21, Z1 + .115), wd, n=16)

def city():
    k = dict(export=True, far=True)
    sky = bpy.data.materials.new("sky"); sky.use_nodes = True; nt = sky.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial"); e = nt.nodes.new("ShaderNodeEmission"); r = nt.nodes.new("ShaderNodeValToRGB"); c = nt.nodes.new("ShaderNodeTexCoord"); s = nt.nodes.new("ShaderNodeSeparateXYZ")
    nz = nt.nodes.new("ShaderNodeTexNoise"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2, 9, 1); nz.inputs["Detail"].default_value = 7; nz.inputs["Scale"].default_value = 1.4
    ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = .34; L = nt.links
    L.new(c.outputs["UV"], mp.inputs[0]); L.new(mp.outputs[0], nz.inputs["Vector"]); L.new(c.outputs["UV"], s.inputs[0]); L.new(nz.outputs[0], ad.inputs[0]); L.new(s.outputs[1], ad.inputs[2]); L.new(ad.outputs[0], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = 2.6
    el = r.color_ramp.elements; el[0].position = .40; el[0].color = rgb("#f0a07a"); el[1].position = 1.0; el[1].color = rgb("#1b2c5e")
    for p, h in ((.55, "#d9748f"), (.68, "#8a6cab"), (.84, "#4c6fb3")): x = el.new(p); x.color = rgb(h)
    sheet("sky", 1, 1, 2, 2, lambda u, v: (-26 + 52 * u, 34, -8 + 26 * v), sky, **k)
    roof = mat("wetroof", "#4a5673", .12, vary=.4, scale=1.5); body = mat("concrete", "#76809c", .8, vary=.3, scale=1.2)
    fac = []
    for i in range(3):
        m = mat(f"facade{i}", image=f"facade{i}.png", rough=.7); n = m.node_tree; b = next(q for q in n.nodes if q.type == "BSDF_PRINCIPLED"); im = next(q for q in n.nodes if q.type == "TEX_IMAGE")
        rr = n.nodes.new("ShaderNodeSeparateColor"); mm = n.nodes.new("ShaderNodeMath"); mm.operation = "POWER"; mm.inputs[1].default_value = 1; mm.operation = "MULTIPLY"; mm.inputs[1].default_value = 2.4
        n.links.new(im.outputs[0], rr.inputs[0]); n.links.new(rr.outputs[0], mm.inputs[0]); n.links.new(mm.outputs[0], b.inputs["Emission Strength"]); n.links.new(im.outputs[0], b.inputs["Emission Color"]); fac.append(m)
    def tower(x, y, w, z1, f):
        z0 = -9
        sheet("front", 1, 1, 1, 1, lambda u, v: (x - w / 2 + w * u, y, z0 + (z1 - z0) * v), fac[f], **k)
        for l in bpy.data.objects[-1:]: pass
        box("tower", (w, 2, z1 - z0), (x, y + 1.02, (z0 + z1) / 2), body, bev=0, **k); box("roof", (w + .15, 2.2, .08), (x, y + 1, z1 + .04), roof, bev=0, **k); box("parapet", (w + .15, .07, .28), (x, y - .06, z1 + .16), body, bev=0, **k)
    tank = mat("tank", "#15171d", .35)
    for x, y, w, z in ((-5.2, 8, 3, 1.15), (-1.9, 7, 2.5, .2), (.7, 7.5, 2.1, .75), (3.2, 9, 2.8, 1.5), (-8, 13, 3.4, 1.9), (-3.7, 13, 2.6, 1.6), (-1, 16, 2.6, 1.7), (4.6, 14, 3, 2.3), (1.8, 19, 3, 2.6), (-6.5, 21, 3, 2.9), (7.4, 18, 3, 2.7), (-2.6, 24, 2.2, 3.2)):
        tower(x, y, w, z, random.randrange(3))
        if y < 14:
            tx = x + random.uniform(-w / 3, w / 3); cyl("tank", .34, .6, (tx, y + .9, z + .62), tank, n=20, bev=.03, **k); cyl("tankcap", .12, .1, (tx, y + .9, z + .96), tank, n=14, bev=0, **k)
            tube("aerial", [(x - w / 4, y + .4, z), (x - w / 4, y + .4, z + 1.3)], .015, body, smooth=False, **k)
            for q in range(4): tube("aer", [(x - w / 4 - .3 + q * .05, y + .4, z + .85 + q * .13), (x - w / 4 + .3 - q * .05, y + .4, z + .85 + q * .13)], .01, body, smooth=False, **k)
    # mosque dome and minaret
    dome = mat("dome", "#8fb7ad", .35, vary=.2); mz = 1.0; mx, my = -.75, 11
    box("mosque", (2.0, 1.6, 9), (mx, my, mz - 4.5), mat("mosque", "#a9aebb", .7), bev=0, **k)
    lathe("dome", [(.7, 0), (.78, .2), (.74, .48), (.52, .8), (.22, 1.0), (.05, 1.12), (.02, 1.4), (0, 1.42)], (mx, my, mz), dome, **k)
    for sx in (-1.15, 1.15):
        cyl("minaret", .13, 11, (mx + sx, my, mz - 3.7), MATS["mosque"], n=14, bev=0, **k); lathe("mincap", [(.2, 0), (.2, .06), (.13, .1), (.15, .3), (.06, .55), (0, .75)], (mx + sx, my, mz + 1.8), dome, n=16, **k)
        ball("minlight", .06, (mx + sx, my - .16, mz + 1.6), mat("minlight", emit="#7dffb0", power=14), n=10, **k)
    tube("wire", [(-6, 6, 2.2), (-1, 6, 1.75), (4, 6, 2.4)], .012, tank, **k); tube("wire2", [(-6, 6.2, 2.5), (0, 6.2, 2.05), (4, 6.2, 2.5)], .01, tank, **k)

def desk():
    top = mat("desk", "#8a5630", .36, wood="x", wear=.25, bump=.04, bscale=90, coat=.2); side = mat("deskz", "#744523", .42, wood="z", wear=.22)
    box("desktop", (2.9, .74, .04), (1.05, -.39, .76), top, bev=.007, seg=3)
    box("apron", (2.8, .03, .12), (1.05, -.72, .68), top, bev=.004)
    for x in (-.36, .32, 2.4): box("panel", (.035, .68, .74), (x, -.38, .37), side, bev=.004)
    br = mat("brass", "#a07a35", .35, metal=1)
    for i in range(3):
        z = .60 - i * .2; box("drawer", (.63, .03, .18), (-.02, -.735, z - .03), top, bev=.007); cyl("knob", .016, .03, (-.02, -.765, z - .03), br, (math.pi / 2, 0, 0), n=16)

def bed():
    """A teak bed against the wall: cane headboard, indigo kantha bedspread, plain pillows."""
    X0, X1, Y0, Y1, Z = -2.28, -.92, -2.2, -.09, .54
    q = mat("quilt", image="quilt.png", rough=.95, bump=.35, bscale=160, sheen=.35); side, rail = mat("deskz", wood="z"), mat("winx", wood="x")
    box("mattress", (X1 - X0 - .06, Y1 - Y0 - .02, .2), ((X0 + X1) / 2, (Y0 + Y1) / 2, Z - .13), mat("sheet", "#d8cfbd", .9), bev=.05, seg=4)
    box("bedbase", (X1 - X0, Y1 - Y0, .1), ((X0 + X1) / 2, (Y0 + Y1) / 2, .3), side, bev=.01)
    for x in (X0 + .03, X1 - .03): box("bedpost", (.05, .05, 1.06), (x, -.055, .53), side, bev=.012, seg=3)
    for z, h in ((1.02, .055), (.60, .05)): box("headrail", (X1 - X0 - .1, .036, h), ((X0 + X1) / 2, -.055, z), rail, bev=.008, seg=3)
    box("headmid", (.035, .032, .38), ((X0 + X1) / 2, -.055, .81), side, bev=.006)
    cane = mat("cane", image="cane.png", rough=.6, uvscale=1); sheet("cane", 1, 1, 2, 2, lambda u, v: (X0 + .05 + (X1 - X0 - .1) * u, -.052, .62 + .38 * v), cane)
    def f(u, v):
        x = X0 + (X1 - X0 + .34) * u; y = Y0 + (Y1 - Y0 - .03) * v; z = Z; over = x - (X1 + .005)
        if over > 0: z -= over * .98; x = X1 + .012 + .022 * min(1, over * 6) + .010 * math.sin(y * 15 + 2 * fnoise(y * 2)) * min(1, over * 4)
        else: z += .016 * min(1, -over * 8) + .007 * fnoise(x * 2.4, y * 2.1) + .003 * math.sin(y * 8 + x * 3)
        return (x, y, z)
    o = sheet("quilt", 1, 1, 110, 110, f, q); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = .012
    def pillow(name, loc, rot, m, sx, sy, fat=.08):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1); uv = bm.loops.layers.uv.new(); p = lambda t, e: math.copysign(abs(t) ** e, t)
        for v in bm.verts: x, y, z = v.co; v.co = Vector((p(x, .45) * sx / 2, p(y, .45) * sy / 2, z * fat * (1 + .2 * fnoise(x * 2, y * 2, loc[0]))))
        for fc in bm.faces:
            for l in fc.loops: l[uv].uv = (l.vert.co.x / sx + .5, l.vert.co.y / sy + .5)
        new(name, bm, m, loc, rot, smooth=True)
    a = mat("cush_a", image="cushion_a.png", rough=.95, bump=.15, bscale=260, sheen=.3); b = mat("cush_b", image="cushion_b.png", rough=.9, bump=.25, bscale=240, sheen=.3)
    pillow("pillow_a", (-1.92, -.21, Z + .20), (1.18, 0, .03), a, .56, .38); pillow("pillow_b", (-1.28, -.21, Z + .20), (1.16, 0, -.04), a, .56, .38)
    pillow("pillow_c", (-1.60, -.36, Z + .17), (1.02, 0, .05), b, .36, .36, .07)

def leaf(name, at, along, up, size, m):
    """One heart-shaped leaf, slightly folded along its middle."""
    y = Vector(along).normalized(); x = y.cross(Vector(up)).normalized(); n = x.cross(y); bm = bmesh.new(); at = Vector(at)
    P = lambda a, b, c: bm.verts.new(at + (x * a + y * b + n * c) * size)
    mid = [P(0, b, c) for b, c in ((0, 0), (.3, .05), (.65, .04), (1.05, -.10))]
    for s in (-1, 1):
        e = [P(s * a, b, c) for a, b, c in ((.24, -.12, .08), (.42, .16, .12), (.34, .58, .08))]
        for q in ((mid[0], mid[1], e[1], e[0]), (mid[1], mid[2], e[2], e[1]), (mid[2], mid[3], e[2])): bm.faces.new(q if s > 0 else q[::-1])
    o = new(name, bm, m, smooth=True); s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = 1; return o

def corner():
    """Bedside table with a money plant, a small plant on the sill, and a cane stool under the desk."""
    top, side = mat("desk", wood="x"), mat("deskz", wood="z"); x, y, H = -.655, -.22, .52; w, d = .37, .32
    box("bs_top", (w, d, .024), (x, y, H - .012), top, bev=.006, seg=3); box("bs_box", (w - .04, d - .04, .12), (x, y, H - .084), side, bev=.004); box("bs_drawer", (w - .06, .014, .09), (x, y - d / 2 + .016, H - .084), top, bev=.004)
    ball("bs_knob", .011, (x, y - d / 2, H - .084), mat("brass", "#a07a35", .35, metal=1), n=14)
    for a in (-1, 1):
        for b in (-1, 1): cyl("bs_leg", .010, H - .14, (x + a * (w / 2 - .035), y + b * (d / 2 - .035), (H - .14) / 2), side, r2=.017, n=16)
    clay = mat("clay", "#a8552f", .85, vary=.12, scale=9, bump=.08, bscale=120); soil = mat("soil", "#2a1c14", .95); g = [mat(f"leaf{i}", c, .38, vary=.25, scale=25, coat=.15) for i, c in enumerate(("#4d8a3c", "#6fa648", "#35702f"))]; stem = mat("stem", "#5f8f43", .6)
    def pot(px, py, pz, r, h):
        lathe("pot", [(0, 0), (r * .68, 0), (r * .95, h * .8), (r * 1.07, h * .8), (r * 1.1, h), (r * .96, h), (r * .9, h * .86), (0, h * .86)], (px, py, pz), clay, n=36); cyl("soil", r * .9, .004, (px, py, pz + h * .87), soil, n=24, bev=0)
        lathe("dish", [(0, 0), (r * .95, 0), (r * 1.15, .012), (r * 1.1, .013), (0, .005)], (px, py, pz), clay, n=36)
    px, py = x + .015, y + .01; pot(px, py, H, .068, .118); top_z = H + .105; R = random.Random(11)
    for i in range(15):
        a = i * 2.399; out = .05 + .085 * R.random(); hi = .06 + .15 * R.random() * (1.25 - out / .16); fall = i % 5 == 0
        mid = (px + math.cos(a) * out * .5, py + math.sin(a) * out * .45, top_z + hi); end = (px + math.cos(a) * out * 1.25, py + math.sin(a) * out * .8 - .015, top_z + hi * (.1 if fall else .82))
        tube("stem", [(px + math.cos(a) * .015, py + math.sin(a) * .015, top_z), mid, end], .0022, stem, res=4)
        for k, c in enumerate((mid, end)): leaf("leaf", c, (math.cos(a) * .8, math.sin(a) * .5 - .35, -.35 - .4 * k), (math.cos(a) * .2, -.8, .75), .052 + .026 * R.random(), g[(i + k) % 3])
    vine = [(px - .05, py - .05, top_z + .02), (px - .11, py - .13, top_z + .0), (px - .14, py - .185, H - .05), (px - .13, py - .19, H - .17), (px - .15, py - .185, H - .27)]
    tube("vine", vine, .0022, stem)
    for i in range(7):
        u = .4 + i * .58; k = min(3, int(u)); q = Vector(vine[k]).lerp(Vector(vine[k + 1]), u - k); s = -1 if i % 2 else 1; leaf("leaf", q, (s * .75, -.35, -.75), (s * .1, -1, .35), .050 - i * .002, g[i % 3])
    sx, sy, sz = .115, -.10, 1.1225; pot(sx, sy, sz, .040, .066); R = random.Random(5)      # snake plant
    for i in range(8):
        a = i * 2.4; hgt = .10 + .075 * R.random(); lean = Vector((math.cos(a) * .035, math.sin(a) * .02, 0)); b = Vector((sx + math.cos(a) * .012, sy + math.sin(a) * .012, sz + .056)); turn = R.uniform(-.5, .5)
        sheet("blade", 1, 1, 2, 8, lambda u, v: tuple(b + lean * v * v + Vector((math.cos(turn), math.sin(turn), 0)) * (u - .5) * .019 * (1 - v ** 3) + Vector((0, -.003 * (1 - abs(u - .5) * 2), hgt * v))), g[(2, 0, 2)[i % 3]])
    weave = mat("mora", image="cane.png", rough=.7, uvscale=2); cx, cy = 1.62, -.42                                       # cane stool (mora)
    sheet("mora", 1, 1, 48, 12, lambda u, v: (cx + math.cos(u * 6.2832) * (.165 - .055 * math.sin(math.pi * v)), cy + math.sin(u * 6.2832) * (.165 - .055 * math.sin(math.pi * v)), .02 + .38 * v), weave)
    for z in (.02, .40): tube("mring", [(cx + .165 * math.cos(i * math.pi / 8), cy + .165 * math.sin(i * math.pi / 8), z) for i in range(16)], .012, mat("bamboo", "#b98a4c", .5, wood="x"), cyclic=True, res=3)
    cyl("mseat", .160, .03, (cx, cy, .41), mat("mseat", "#9c4a32", .9, sheen=.3, vary=.08), n=40, bev=.012)

BEIGE = lambda: mat("beige", "#cfc09c", .5, vary=.14, scale=5, wear=.25, bump=.03, bscale=400)
DARK = lambda: mat("dark", "#23242b", .5, vary=.2, wear=.15)
PCX, PCY, DT = .82, -.40, .78

def computer():
    import sys, computer as model
    model.build(sys.modules[__name__])

def boombox():
    x, y, z = .09, -.24, DT + .145; m = mat("boom", "#2d3038", .4, vary=.15, wear=.3); s = mat("silver", "#a9adb5", .32, metal=.85, vary=.1); d = DARK(); fy = y - .075
    k = dict(spot="boombox")
    box("boom", (.54, .14, .25), (x, y, z), m, bev=.018, seg=4, **k); box("boomface", (.51, .01, .22), (x, fy + .003, z), s, bev=.006)
    for q in (-1, 1):
        cx = x + q * .163
        lathe("cone", [(.078, .012), (.074, .016), (.068, .004), (.034, -.018), (.026, -.02), (.024, -.008), (.012, -.002), (0, 0)], (cx, fy - .004, z - .016), d, (math.pi / 2, 0, 0))
        lathe("cring", [(.074, .012), (.083, .014), (.085, .006), (.085, 0)], (cx, fy - .004, z - .016), s, (math.pi / 2, 0, 0))
        for i in range(4): a = math.pi / 4 + i * math.pi / 2; ball("screw", .004, (cx + .08 * math.cos(a) * 1.0, fy - .013, z - .016 + .08 * math.sin(a)), s, n=8)
    box("deck", (.13, .012, .085), (x, fy - .003, z - .04), d, bev=.004); box("deckwin", (.1, .006, .04), (x, fy - .009, z - .036), mat("smoke", "#101218", .08, coat=1), bev=.002)
    for q in (-1, 1): cyl("reel", .012, .004, (x + q * .025, fy - .011, z - .036), MATS["silver"], (math.pi / 2, 0, 0), n=12, bev=0)
    for i in range(6): box("btn", (.018, .014, .012), (x - .052 + i * .021, fy - .006, z - .097), (s, s, s, s, s, mat("redbtn", "#c9303e", .4))[i], bev=.002)
    box("dial", (.22, .008, .032), (x, fy - .002, z + .078), mat("dialp", "#e9dfc6", .4), bev=.002); box("needle", (.002, .01, .026), (x + .03, fy - .003, z + .078), MATS["redbtn"], bev=0)
    for i in range(12): box("tick", (.0012, .009, .01), (x - .1 + i * .018, fy - .0025, z + .084), d, bev=0)
    for q in (-1, 1): cyl("knobb", .015, .016, (x + q * .145 + q * .055, fy - .01, z + .09), s, (math.pi / 2, 0, 0), n=24)
    box("vu", (.12, .006, .018), (x, fy - .003, z + .03), d, bev=.002); QUADS["vu"] = {"center": [x, fy - .0068, z + .03], "w": .11, "h": .012}
    tube("handle", [(x - .235, y, z + .11), (x - .235, y, z + .165), (x + .235, y, z + .165), (x + .235, y, z + .11)], .009, m, smooth=False); tube("ant", [(x + .2, y + .055, z + .131), (x - .12, y + .055, z + .131)], .0025, s, smooth=False); ball("antb", .005, (x - .12, y + .055, z + .131), s, n=10)

def small():
    d, b = DARK(), BEIGE(); ink = MATS["ink"]
    # alarm clock
    c = (.0, -.51, DT + .036); box("clock", (.15, .075, .068), c, d, (0, 0, .1), .008, 3, spot="clock"); R = Matrix.Rotation(.1, 3, "Z"); p = Vector(c) + R @ Vector((0, -.0385, .002))
    box("clockface", (.128, .003, .046), p, mat("clkf", "#1a0508", .1, coat=1), (0, 0, .1), .001); quad("clock", p + R @ Vector((0, -.0022, 0)), .118, .038, (0, 0, .1))
    # game controller
    g = mat("pad2", "#5a5f73", .45, vary=.1, wear=.2); gx, gy, gz = .24, -.63, DT + .02; r = .25; R = Matrix.Rotation(r, 3, "Z"); at = lambda a, e, z: Vector((gx, gy, gz)) + R @ Vector((a, e, z))
    box("pad", (.12, .055, .024), (gx, gy, gz), g, (.12, 0, r), .011, 4, spot="controller")
    for q in (-1, 1): ball("grip", .034, at(q * .055, -.008, 0), g, (1, 1.15, .5), spot="controller")
    for a, e in ((.03, .008), (.008, .03)): box("dpad", (a, e, .006), at(-.055, 0, .019), d, (.12, 0, r), .001)
    for i, col in enumerate(("#ff4f93", "#ffc94a", "#5fe0d0", "#7fa8ff")): a = i * math.pi / 2; cyl("pb", .0058, .008, at(.055 + .013 * math.cos(a), .013 * math.sin(a), .018), mat("pb" + col, col, .35), n=14, bev=.001)
    for q in (-1, 1): cyl("stick", .009, .012, at(q * .022, -.012, .017), d, n=16, bev=.002)
    tube("gcord", [at(0, .03, 0), at(.02, .09, -.013), at(-.05, .13, -.015), at(-.02, .22, -.015), at(.12, .3, -.013)], .0025, d)
    # floppies
    def floppy(l, rz, col, lab, tilt=0, sp=None):
        m = mat("fl" + col, col, .5); R = Matrix.Rotation(rz, 3, "Z"); o = Vector(l)
        box("floppy", (.09, .092, .0034), o, m, (tilt, 0, rz), .001, 1, spot=sp); box("lab", (.066, .046, .0004), o + R @ Vector((0, -.018, .002)), mat("card", "#eee7d8"), (tilt, 0, rz), 0); box("shut", (.042, .028, .0006), o + R @ Vector((.004, .031, .002)), mat("silver"), (tilt, 0, rz), 0)
        if lab: text(lab, .012, o + R @ Vector((0, -.018, .0026)), ink, (0, 0, rz))
    floppy((-.23, -.55, DT + .003), .06, "#24407a", "LOGO v9"); floppy((-.227, -.548, DT + .0066), .02, "#a5243d", "FINAL 2"); floppy((-.232, -.55, DT + .0102), .10, "#2f7a5b", "GAMES")
    # disk box
    bx, by = 1.36, -.55; mm = mat("dbox", "#d9d0b8", .4, vary=.08, wear=.2)
    for n, s, l in (("f", (.13, .006, .075), (0, -.085, .0375)), ("bk", (.13, .006, .1), (0, .085, .05)), ("l", (.006, .17, .085), (-.062, 0, .0425)), ("r", (.006, .17, .085), (.062, 0, .0425)), ("bt", (.13, .17, .006), (0, 0, .003))): box("db" + n, s, (bx + l[0], by + l[1], DT + l[2]), mm, bev=.002, spot="diskbox")
    for i in range(9): c = ("#24407a", "#2b2b33", "#a5243d", "#2f7a5b", "#d9962b")[i % 5]; box("dsk", (.09, .0034, .09), (bx, by - .06 + i * .0155, DT + .054), mat("fl" + c, c, .5), (-.16, 0, 0), .001, 1, spot="diskbox"); box("dl", (.066, .0006, .03), (bx, by - .0665 + i * .0155, DT + .079), MATS["card"], (-.16, 0, 0), 0)
    box("dblab", (.108, .001, .03), (bx, by - .0885, DT + .04), MATS["card"], bev=0); text("PROJECTS", .0185, (bx, by - .0895, DT + .04), mat("inkr", "#a5243d", .6))
    # books
    z = DT; bx, by = 1.38, -.2
    for i, (t, c, tc, h, w, rz) in enumerate((("GDS FOR HUMANS", "#1d5f73", "#f6e2be", .042, .25, .04), ("C IN 30 NIGHTS", "#a5243d", "#ffd98a", .034, .235, -.05), ("BANGLA TYPE", "#d9962b", "#2b1a10", .038, .22, .07), ("RIVER MAPS", "#2f5f43", "#f6e2be", .026, .21, -.02))):
        R = Matrix.Rotation(rz, 3, "Z"); o = Vector((bx, by, z + h / 2))
        box("pages", (w - .012, .16, h - .008), o + R @ Vector((0, .004, 0)), mat("pages", "#d9cba8", .9, vary=.15, scale=60), (0, 0, rz), .001, 1); cm = mat("cov" + t, c, .6, vary=.15, wear=.4)
        for q in (-1, 1): box("cover", (w, .17, .004), o + Vector((0, 0, q * (h / 2 - .002))), cm, (0, 0, rz), .001, 1)
        box("spine", (w, .006, h), o + R @ Vector((0, -.084, 0)), cm, (0, 0, rz), .002); text(t, h * .55, o + R @ Vector((0, -.0878, 0)), mat("tc" + tc, tc, .5), (math.pi / 2, 0, rz)); z += h
    ball("tball", .033, (bx - .03, by, z + .032), mat("tennis", "#c9dc4a", .95, bump=.6, bscale=300, sheen=.5))
    # tea glass
    tx, ty = 1.60, -.60; gl = mat("glass", "#ffffff", .03, trans=1); gl.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.35
    lathe("tea_glass", [(0, .003), (.024, .003), (.0265, .01), (.0285, .05), (.0335, .088), (.0315, .088), (.0265, .05), (.0245, .012), (0, .009)], (tx, ty, DT + .004), gl, rib=.018, n=36, spot="tea").visible_shadow = False
    lathe("tea", [(0, .0125), (.0238, .0125), (.0258, .05), (.0292, .072), (0, .072)], (tx, ty, DT + .004), glow_mat("teaM", "#c65a14", .16, .015, LAMP)); lathe("saucer", [(0, 0), (.03, 0), (.056, .008), (.057, .01), (.03, .004), (0, .003)], (tx, ty, DT), mat("china", "#e8e4da", .2, coat=.6))
    QUADS["steam"] = [tx, ty, DT + .085]
    # notepad and pen
    box("notepad", (.15, .2, .012), (1.86, -.58, DT + .006), mat("paper", "#eadfbe", .85), (0, 0, -.22), .002)
    for i in range(7): box("ln", (.12, .0009, .0002), Vector((1.86, -.58, DT + .0123)) + Matrix.Rotation(-.22, 3, "Z") @ Vector((0, .06 - i * .02, 0)), mat("pen", "#22306b"), (0, 0, -.22), 0)
    text("1. ship it  2. tea", .013, Vector((1.86, -.58, DT + .0124)) + Matrix.Rotation(-.22, 3, "Z") @ Vector((0, .072, 0)), MATS["pen"], (0, 0, -.22)); cyl("biro", .004, .14, (1.9, -.6, DT + .017), mat("biro", "#1d3f9a", .3), (math.pi / 2, 0, .5), n=12)

def lamp():
    m = mat("lampm", "#d9742b", .35, vary=.12, wear=.4, coat=.4); s = mat("silver"); x, y = 1.93, -.27; k = dict(spot="lamp")
    lathe("lbase", [(0, 0), (.085, 0), (.09, .006), (.086, .018), (.05, .028), (.014, .034), (.012, .05), (0, .05)], (x, y, DT), m, **k)
    A, B, C = Vector((x, y, DT + .045)), Vector((x + .09, y + .01, DT + .32)), Vector((x - .15, y - .07, DT + .53))
    for q in (-.009, .009): o = Vector((0, q, 0)); tube("arm1", [A + o, B + o], .0045, s, smooth=False, **k); tube("arm2", [B + o, C + o], .0045, s, smooth=False, **k)
    for p in (A, B, C): ball("joint", .013, p, m, n=16)
    aim = Vector((PCX + .05, -.62, DT + .02)); d = (aim - C).normalized(); q = d.to_track_quat("Z", "Y").to_euler()
    lathe("shade", [(.02, -.03), (.026, -.028), (.032, .01), (.05, .05), (.088, .125), (.09, .13), (.087, .13), (.048, .053), (.028, .012), (.02, 0)], C, m, q, **k)
    bm = glow_mat("bulb", "#ffb45c", 26, 0, LAMP); ball("bulb", .024, C + d * .07, bm, n=16)
    l = bpy.data.lights.new("lamp", "SPOT"); l.color = rgb("#ffb45c")[:3]; l.energy = 26; l.spot_size = 2.0; l.spot_blend = .55; l.shadow_soft_size = .035
    o = bpy.data.objects.new("lampL", l); o.location = C + d * .1; o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.collection.objects.link(o); LAMP.append((lambda v: setattr(l, "energy", v), 26, 0))
    l2 = bpy.data.lights.new("lampfill", "POINT"); l2.color = rgb("#ffb45c")[:3]; l2.energy = 20; l2.shadow_soft_size = .25; o = bpy.data.objects.new("lampF", l2); o.location = (1.5, -1.05, 1.75); bpy.context.scene.collection.objects.link(o); LAMP.append((lambda v: setattr(l2, "energy", v), 20, 0))

def wall_art():
    # Stretched canvases in thin floating frames. Each canvas has the exact shape of its picture (public/room/art).
    fr = [("wall_1", .788, 1.72, .58, .435, "#5b3a22"), ("wall_2", 1.309, 1.883, .30, .2515, "#1c1e26"), ("wall_3", 1.309, 1.557, .30, .2515, "#8a5a22"), ("wall_4", 1.775, 1.72, .47, .3525, "#5b3a22")]
    matte = mat("matte", "#e6e2d8", .9, vary=.03); gap = mat("gap", "#14110f", .9)
    for n, x, z, cw, ch, c in fr:
        m = mat("fr" + c, c, .4, wood="z" if c != "#1c1e26" else None, wear=.4); t = .012; w, h = cw + .038, ch + .038; rz = random.uniform(-.003, .003); R = Matrix.Rotation(rz, 3, "Y")
        for sx, sz, px, pz in ((w, t, 0, h / 2 - t / 2), (w, t, 0, -h / 2 + t / 2), (t, h, -w / 2 + t / 2, 0), (t, h, w / 2 - t / 2, 0)): box("frame", (sx, .036, sz), Vector((x, -.019 - (.0006 if sx == w else 0), z)) + R @ Vector((px, 0, pz)), m, (0, rz, 0), .003, 3, spot=n)
        box("back", (w - .02, .004, h - .02), (x, -.004, z), gap, (0, rz, 0), 0, spot=n); box("canvas", (cw, .026, ch), (x, -.019, z), matte, (0, rz, 0), .0025, 3, spot=n); quad(n, (x, -.0332, z), cw - .001, ch - .001, (0, rz, 0))
    # cloth hanging on a bamboo rod
    hx, hz, hw, hh = -1.30, 1.72, .54, .62; bam = mat("bamboo", "#b98a4c", .5, wood="x")
    cyl("hrod", .011, hw + .1, (hx, -.03, hz + hh / 2 + .01), bam, (0, math.pi / 2, 0), n=14, spot="hanging"); cyl("hrod2", .008, hw + .04, (hx, -.03, hz - hh / 2 - .005), bam, (0, math.pi / 2, 0), n=14)
    tube("hstr", [(hx - hw / 2, -.03, hz + hh / 2 + .015), (hx, -.012, hz + hh / 2 + .17), (hx + hw / 2, -.03, hz + hh / 2 + .015)], .002, bam, smooth=False)
    box("hcloth", (hw, .004, hh), (hx, -.027, hz), matte, bev=0, spot="hanging"); quad("hanging", (hx, -.0305, hz), hw - .03, hh - .03)
    for i in range(22): tube("tassel", [(hx - hw / 2 + .012 + i * hw / 22, -.03, hz - hh / 2), (hx - hw / 2 + .012 + i * hw / 22 + random.uniform(-.004, .004), -.03, hz - hh / 2 - .055)], .0028, mat("tas" + str(i % 3), ("#8c3a2e", "#e0d2b4", "#8c3a2e")[i % 3], .9), smooth=False)
    box("cal", (.17, .004, .243), (-1.80, -.006, 1.72), mat("cal", image="calendar.png", rough=.7), (0, 0, 0), 0); o = bpy.data.objects["cal"]; uv = o.data.uv_layers.new()
    for l in o.data.loops: v = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / .17 + .5, v.z / .243 + .5)
    # string lights
    g = glow_mat("fairy", "#ffc27a", 24, 0, LAMP); pts = []
    for i in range(4):                                   # four even swags over the pictures
        for t in range(8): u = t / 8; pts.append((.56 + (i + u) * .3875, -.035, 2.215 - .055 * math.sin(math.pi * u)))
    pts.append((2.11, -.035, 2.215)); tube("fwire", pts, .0018, DARK())
    for i, p in enumerate(pts):
        if i % 2: cyl("fcap", .004, .014, (p[0], p[1], p[2] - .008), DARK(), n=8, bev=0); ball("fbulb", .009, (p[0], p[1], p[2] - .021), g, (1, 1, 1.35), n=12)

def neon():
    """The doyel, on the window sill."""
    P = glow_mat("neonP", "#ff2478", 2.4, 3.6, ACCENT); T = glow_mat("neonT", "#12cdb8", 1.7, 2.6, ACCENT); ox, oy, oz, s = -.31, -.085, 1.15, .235
    at = lambda L: [(ox + x * s, oy, oz + z * s) for x, z in L]
    tube("n1", at([(.98, 1.02), (.80, 1.16), (.62, 1.06), (.55, .86), (.40, .66), (.12, .50), (-.10, .46), (.10, .34), (.38, .30), (.62, .42), (.76, .64), (.80, .90), (.98, 1.02)]), .0048, P)
    tube("n2", at([(.62, .74), (.44, .58), (.20, .47), (.42, .43), (.60, .56), (.62, .74)]), .0042, T, cyclic=True)
    tube("n3", at([(-.08, .48), (-.38, .74), (-.60, 1.08), (-.44, .66), (-.10, .40)]), .0042, T); tube("n4", at([(.40, .30), (.38, .12), (.48, .06)]), .0036, P); tube("n5", at([(.52, .34), (.52, .12), (.62, .06)]), .0036, P)
    ball("neye", .006, at([(.76, 1.02)])[0], T, n=10); tube("n6", at([(-.5, .05), (.1, .02), (.9, .05)]), .0042, T)
    d = DARK(); box("nbase", (.40, .05, .022), (ox + .04, oy + .01, 1.134), d, bev=.004)
    for x in (-.4, .8): tube("nst", [(ox + x * s, oy + .012, 1.14), (ox + x * s, oy + .012, 1.14 + .12)], .002, d, smooth=False)
    l = bpy.data.lights.new("neonL", "POINT"); l.color = rgb("#ff5c9c")[:3]; l.energy = 1.4; l.shadow_soft_size = .12; o = bpy.data.objects.new("neonL", l); o.location = (ox + .03, oy - .07, oz + .16); bpy.context.scene.collection.objects.link(o); ACCENT.append((lambda v: setattr(l, "energy", v), 1.4, 3))

def lights():
    def area(n, loc, rot, sx, sy, e, c, track=None, off=0):
        l = bpy.data.lights.new(n, "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y, l.energy, l.color = sx, sy, e, rgb(c)[:3]; o = bpy.data.objects.new(n, l); o.location = loc; o.rotation_euler = rot; o.visible_camera = False; bpy.context.scene.collection.objects.link(o)
        if track is not None: track.append((lambda v: setattr(l, "energy", v), e, off))
    area("dusk", (-.17, .45, 1.75), (-math.pi / 2 - .25, 0, 0), .9, 1.0, 40, "#8a90dc", ACCENT, 60)
    area("fill", (-.4, -3.9, 2.4), (1.05, 0, 0), 2.6, 1.2, 46, "#7d8cc8", ACCENT, 40)
    area("fairyL", (1.2, -.12, 2.14), (.5, 0, 0), 1.7, .06, 4.5, "#ffc27a", LAMP, 0)
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = rgb("#2b3f78"); bg.inputs[1].default_value = .6

# Camera level -> position, target, horizontal field of view of the picture, aspect, picture width
CAMS = {
    "room": ((.2, -3.7, 1.5), (.2, 0, 1.2), 80, 1.75, 2520),
    "desk": ((.82, -2.0, 1.28), (.82, 0, 1.13), 80, 1.6, 3200),
    "screen": ((PCX, PCY - .055 - .72, None), None, 74, .8, 2400),
}

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    textures.build()
    shell(); city(); desk(); bed(); corner(); computer(); boombox(); small(); lamp(); wall_art(); neon(); lights()
    from guitar import guitar; guitar()   # last, so that it changes nobody else's random numbers
    z = QUADS["crt"]["center"][2]; p = CAMS["screen"][0]
    CAMS["screen"] = ((p[0], p[1], z), (p[0], 0, z), *CAMS["screen"][2:])
    bpy.context.view_layer.update()

def set_lamp(on):
    for f, a, b in LAMP + ACCENT: f(a if on else b)

def export():
    dg = bpy.context.evaluated_depsgraph_get(); import numpy as np
    yup = lambda v: [round(v[0], 5), round(v[2], 5), round(-v[1], 5)]
    parts = {"near": ([], []), "far": ([], [])}; base = {"near": 0, "far": 0}
    for o in bpy.context.scene.objects:
        if o.type not in ("MESH", "CURVE") or o.name in NOEXPORT: continue
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); w = np.array(o.matrix_world)
        v = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]
        t = np.empty(len(me.loop_triangles) * 3, "i4"); me.loop_triangles.foreach_get("vertices", t); k = "far" if o.name in FAR else "near"
        parts[k][0].append(np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype("f4")); parts[k][1].append(t.astype("u4") + base[k]); base[k] += len(v); ev.to_mesh_clear()
    meta = {}
    for k, (v, t) in parts.items(): v = np.concatenate(v); t = np.concatenate(t); v.tofile(OUT / f"{k}.pos"); t.astype("u4").tofile(OUT / f"{k}.idx"); meta[k] = [len(v), len(t) // 3]
    cams = {}
    for n, (p, q, f, a, w) in CAMS.items(): cams[n] = {"position": yup(p), "target": yup(q), "hfov": f, "aspect": a}
    quads = {}
    for n, q in QUADS.items():
        if isinstance(q, dict): quads[n] = {**q, "center": yup(q["center"])}
        elif isinstance(q[0], (int, float)): quads[n] = yup(q)
        else: quads[n] = [yup(c) for c in q]
    spots = {}
    for n, os_ in SPOTS.items():
        P = [yup(o.matrix_world @ Vector(c)) for o in os_ for c in o.bound_box]; spots[n] = {"min": [min(p[i] for p in P) for i in range(3)], "max": [max(p[i] for p in P) for i in range(3)]}
    (OUT / "room.json").write_text(json.dumps({"cameras": cams, "quads": quads, "hotspots": spots})); print("export", meta)
