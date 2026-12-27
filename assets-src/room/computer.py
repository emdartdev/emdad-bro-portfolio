"""The EMDAD 486: monitor, tower, keyboard and mouse. Called by scene.py with the scene module as S."""
import math
import bpy, bmesh
from mathutils import Euler, Matrix, Vector

FRONT = math.pi / 2                                       # turns flat text and discs to face the room

def rr(w, h, r, n=6):
    """Points of a rounded rectangle, anticlockwise."""
    r = min(r, w / 2 - 1e-5, h / 2 - 1e-5); out = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(n + 1): t = math.radians(a + 90 * i / n); out.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    return out

def build(S):
    box, cyl, ball, lathe, tube, mat, new = S.box, S.cyl, S.ball, S.lathe, S.tube, S.mat, S.new
    x, y, DT = S.PCX, S.PCY, S.DT

    def plastic(name, color, rough=.46):
        """Aged moulded plastic: fine grain, scuffed edges and grime where parts meet."""
        m = mat(name, color, rough, vary=.10, scale=5, wear=.25, bump=.07, bscale=1100, coat=.04); nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); src = b.inputs["Base Color"].links[0].from_socket
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion"); ao.samples = 4; ao.inputs["Distance"].default_value = .012
        mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value = .25, .85, .55
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
        nt.links.new(ao.outputs["AO"], mr.inputs[0]); nt.links.new(src, mx.inputs[6]); nt.links.new(mr.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs["Base Color"]); return m

    b, b2, d = plastic("beige", "#d2c5a2"), plastic("beige2", "#b3a684", .5), S.DARK()
    black = mat("crtblack", "#0d0e13", .34, vary=.05); ink = mat("ink", "#2b2b33", .6); cream = mat("badgeink", "#f2e6c8", .5)
    stripes = [mat("st_pink", "#e0457f", .5), mat("st_gold", "#eab13a", .5), mat("st_teal", "#2fb3a4", .5)]
    green, amber = mat("led", emit="#59ff8a", power=9), mat("led_amber", emit="#ffb03a", power=7)

    def loft(name, rings, m, loc, front=False, back=False, n=6, **k):
        """Skins rounded rectangles together. ring = (width, height, corner, depth, rise)."""
        bm = bmesh.new(); R = [[bm.verts.new((p, yy, q + dz)) for p, q in rr(w, h, r, n)] for w, h, r, yy, dz in rings]
        for a, c in zip(R, R[1:]):
            for i in range(len(a)): j = (i + 1) % len(a); bm.faces.new((a[i], a[j], c[j], c[i]))
        if front: bm.faces.new(R[0])
        if back: bm.faces.new(R[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = new(name, bm, m, loc, smooth=True, **k); o.modifiers.new("wn", "WEIGHTED_NORMAL"); return o

    def panel(name, w, h, dep, at, m, r=.003, e=.0014, **k):
        """A raised plate facing the room. `at` is the middle of its back."""
        return loft(name, [(w, h, r, 0, 0), (w, h, r, -dep + e, 0), (w - e * .6, h - e * .6, r, -dep + e * .3, 0), (w - e * 2, h - e * 2, max(.0004, r - e), -dep, 0)], m, at, back=True, n=4, **k)

    def well(name, w, h, dep, at, r=.003, lip=.0022):
        """A sunk panel: a thin raised lip around a dark hollow."""
        loft(name + "_lip", [(w + lip * 2, h + lip * 2, r + lip, .001, 0), (w + lip * 1.8, h + lip * 1.8, r + lip, -.0011, 0), (w + lip * .5, h + lip * .5, r, -.0011, 0), (w, h, r, .0004, 0)], b, at, n=4)
        loft(name, [(w, h, r, -.0002, 0), (w * .999, h * .999, r, -.0003, 0)], d, at, back=True, n=4)

    word = lambda s, size, at, m=ink, **k: S.text(s, size, at, m, depth=.0002, **k)
    disc = lambda name, r, h, at, m, **k: cyl(name, r, h, at, m, (FRONT, 0, 0), **k)

    # ---------- tower, lying flat under the monitor
    W, H = .46, .13; cz = DT + .075; f = y - .188
    loft("case", [(W - .006, H - .006, .008, .012, 0), (W - .006, H - .006, .008, .408, 0), (W - .012, H - .012, .006, .413, 0)], b, (x, f, cz), back=True, spot="monitor")
    loft("fascia", [(W, H, .010, .010, 0), (W, H, .010, .004, 0), (W - .002, H - .002, .0095, .0014, 0), (W - .008, H - .008, .008, 0, 0)], b, (x, f, cz), back=True, spot="monitor")
    for q in (-1, 1):
        for yy in (.05, .36): cyl("pad", .014, .012, (x + q * .19, f + yy, DT + .005), d, n=20)
        for i in range(14): box("sidevent", (.0016, .0045, .07), (x + q * (W / 2 - .003), f + .07 + i * .011, cz), d, bev=0)
    box("groove", (.0016, .0012, H - .012), (x + .012, f, cz), d, bev=0); box("groove2", (W / 2 - .02, .0012, .0014), (x - W / 4 + .004, f, cz + .012), d, bev=0)

    bx, bz = x - .15, cz + .038                                   # badge
    panel("badge", .125, .027, .0022, (bx, f, bz), black, .003)
    word("EMDAD 486", .0165, (bx + .008, f - .0025, bz), cream)
    for i, m in enumerate(stripes): box("stripe", (.0032, .0006, .017), (bx - .054 + i * .0042, f - .0024, bz), m, bev=0)
    sx = x - .045; panel("mhz", .054, .027, .0018, (sx, f, bz), black, .003)      # clock speed in seven segments
    def digit(cx, on):
        s, t, z = .0042, .0014, f - .0021
        for i, (px, pz, ver) in enumerate(((0, 2, 0), (1, 1, 1), (1, -1, 1), (0, -2, 0), (-1, -1, 1), (-1, 1, 1), (0, 0, 0))):
            box("seg", (t, .0005, s * 1.7) if ver else (s * 1.7, .0005, t), (cx + px * s, z, bz + pz * s), green if i in on else d, bev=0)
    digit(sx - .012, (0, 2, 3, 4, 5, 6)); digit(sx + .003, (0, 2, 3, 4, 5, 6)); word("MHz", .0055, (sx + .0185, f - .002, bz - .0055), cream)

    pz = cz - .004                                                 # power, turbo, reset, lights
    disc("pring", .0125, .003, (x - .197, f - .001, pz), b2, n=36); disc("power", .0098, .008, (x - .197, f - .003, pz), b, n=36, bev=.0016)
    disc("pmark", .0034, .0006, (x - .197, f - .0071, pz), ink, n=24, bev=0); disc("pmark2", .0025, .0006, (x - .197, f - .0074, pz), b, n=24, bev=0); box("pmark3", (.0008, .0006, .004), (x - .197, f - .0077, pz + .002), ink, bev=0)
    for px, s in ((-.160, "TURBO"), (-.131, "RESET")):
        panel("push", .021, .0095, .0045, (x + px, f, pz + .002), b2, .002); word(s, .0048, (x + px, f - .0004, pz - .0075))
    for px, m, s in ((-.099, green, "PWR"), (-.081, amber, "HDD")):
        disc("lring", .0036, .002, (x + px, f - .0006, pz + .002), d, n=18, bev=0); ball("led", .0024, (x + px, f - .0018, pz + .002), m, n=12); word(s, .0044, (x + px, f - .0004, pz - .0075))
    disc("lock", .0082, .004, (x - .044, f - .001, pz), S.mat("silver2", "#b4b8bf", .25, metal=1), n=32, bev=.001); box("keyhole", (.0013, .001, .007), (x - .044, f - .0033, pz), black, (0, .5, 0), 0)
    for i in range(6): panel("louvre", .196, .0024, .0016, (x - .112, f, cz - .0245 - i * .0058), b2, .001, .0006); box("gap", (.196, .0012, .0022), (x - .112, f, cz - .0274 - i * .0058), black, bev=0)

    ex = x + .121                                                 # drives
    well("bay5", .188, .042, .002, (ex, f, cz + .033)); panel("drv5", .182, .036, .002, (ex, f, cz + .033), b2, .002)
    panel("slit5", .158, .0052, .0006, (ex, f - .002, cz + .038), black, .001, .0004); panel("latch", .011, .021, .0055, (ex, f - .002, cz + .034), b, .002)
    box("lamp5", (.007, .0008, .003), (ex - .079, f - .0023, cz + .0215), mat("led_red", emit="#ff4a3a", power=4), bev=0); word("1.2", .006, (ex + .078, f - .0022, cz + .0215))
    well("bay3", .188, .028, .002, (ex, f, cz - .009)); panel("drv3", .182, .022, .002, (ex, f, cz - .009), b2, .002)
    panel("slit3", .108, .0040, .0006, (ex - .012, f - .002, cz - .0055), black, .001, .0004); panel("thumb", .022, .0095, .0005, (ex - .012, f - .0026, cz - .0055), d, .002, .0003)
    panel("eject", .014, .0055, .0040, (ex + .066, f - .002, cz - .0135), b, .001, .0008); box("lamp3", (.006, .0008, .0025), (ex - .078, f - .0023, cz - .0145), green, bev=0); word("1.44", .006, (ex + .067, f - .0022, cz - .0045))
    well("blank", .188, .022, .002, (ex, f, cz - .042)); panel("blankp", .182, .016, .002, (ex, f, cz - .042), b2, .002)
    for i in range(3): box("rib", (.17, .0008, .001), (ex, f - .0021, cz - .046 + i * .004), d, bev=0)

    # ---------- monitor
    mz = DT + .14 + .235; mw, mh = .47, .41; sw, sh = .345, .259; fy = y - .055; F = fy - .0075; up = .02; sc = mz + up
    lathe("foot", [(0, 0), (.128, 0), (.132, .003), (.132, .007), (.127, .010), (.104, .013), (.100, .016), (.096, .017), (.090, .032), (.088, .040), (0, .040)], (x, y + .03, DT + .1395), b, n=72, spot="monitor")
    loft("bezel", [(mw - .006, mh - .006, .017, .058, 0), (mw, mh, .019, .055, 0), (mw, mh, .019, .009, 0), (mw - .0014, mh - .0014, .0187, .0045, 0), (mw - .005, mh - .005, .018, .0013, 0), (mw - .012, mh - .012, .015, 0, 0),
        (sw + .050, sh + .050, .026, 0, up), (sw + .0465, sh + .0465, .0245, .0011, up), (sw + .0435, sh + .0435, .0235, .0035, up), (sw + .0175, sh + .0175, .0165, .0165, up), (sw + .015, sh + .015, .0155, .0185, up), (sw + .015, sh + .015, .0155, .030, up)], b, (x, F, mz), n=10, spot="monitor")
    loft("gasket", [(sw + .0152, sh + .0152, .0156, .0195, up), (sw + .012, sh + .012, .0145, .0178, up), (sw + .008, sh + .008, .013, .0182, up), (sw - .003, sh - .003, .0105, .027, up), (sw - .003, sh - .003, .0105, .060, up)], black, (x, F, mz), n=10)
    loft("shell", [(mw - .014, mh - .014, .020, .050, 0), (mw - .014, mh - .014, .020, .168, 0), (mw - .018, mh - .018, .022, .174, 0), (mw - .060, mh - .050, .034, .196, 0), (mw - .078, mh - .062, .036, .206, 0), (mw - .150, mh - .120, .036, .345, -.012), (mw - .162, mh - .132, .032, .352, -.012)], b, (x, F, mz), back=True, n=8, spot="monitor")
    for i in range(9):
        yy = F + .072 + i * .0105; box("topvent", (.33, .0042, .0016), (x, yy, mz + (mh - .014) / 2), black, bev=0)
        for q in (-1, 1): box("sidevent", (.0016, .0042, .25), (x + q * (mw - .014) / 2, yy, mz + .02), black, bev=0)
    glow = S.glow_mat("crtglow", "#6f98f5", .5, .8, S.ACCENT)
    S.sheet("crt", 1, 1, 24, 18, lambda a, c: (x + (a - .5) * sw, fy + .018 + .032 * ((a - .5) ** 2 + (c - .5) ** 2), sc + (c - .5) * sh), glow, export=False)
    S.QUADS["crt"] = {"center": [x, fy + .018, sc], "w": sw, "h": sh, "bulge": .032}

    chin = mz - mh / 2 + .036                                     # badge, dials, power
    panel("mbadge", .092, .019, .0018, (x, F, chin), black, .003); word("EMDAD", .0125, (x + .008, F - .002, chin), cream)
    for i, m in enumerate(stripes): box("stripe", (.0026, .0006, .0115), (x - .038 + i * .0034, F - .002, chin), m, bev=0)
    word("SVGA COLOUR", .0075, (x - .165, F - .0002, chin + .002)); box("under", (.056, .0004, .0008), (x - .165, F - .0002, chin - .0048), stripes[0], bev=0)
    for px, half in ((.098, False), (.124, True)):                # brightness and contrast
        lathe("dial", [(.0092, 0), (.0092, .006), (.0084, .0074), (.0060, .0078), (0, .0070)], (x + px, F + .0005, chin + .002), b2, (FRONT, 0, 0), n=48, rib=.035)
        box("mark", (.0012, .0005, .0045), (x + px + (.002 if half else -.002), F - .0073, chin + .0055), ink, (0, .35 if half else -.35, 0), 0); disc("sun", .0018, .0004, (x + px, F - .0002, chin - .0125), ink, n=16, bev=0)
        for i in range(8 if not half else 0): a = i * math.pi / 4; box("ray", (.0004, .0004, .0012), (x + px + .003 * math.sin(a), F - .0002, chin - .0125 + .003 * math.cos(a)), ink, (0, a, 0), 0)
    disc("mled_r", .0036, .002, (x + .152, F - .0006, chin + .002), d, n=18, bev=0); ball("mled", .0024, (x + .152, F - .0018, chin + .002), green, n=12)
    panel("mpower", .030, .015, .0050, (x + .188, F, chin + .002), b2, .003, .0018); disc("mp1", .0030, .0005, (x + .188, F - .0050, chin + .002), ink, n=24, bev=0); disc("mp2", .0022, .0005, (x + .188, F - .0053, chin + .002), b2, n=24, bev=0); box("mp3", (.0007, .0005, .0036), (x + .188, F - .0056, chin + .0038), ink, bev=0)

    # polaroid, taped to the left edge
    pr = (0, -.09, 0); px, pz = x - mw / 2 - .012, mz - .03
    box("polaroid", (.082, .0015, .1), (px, fy - .0095, pz), mat("card", "#eee7d8", .6), pr, .0008, 1, spot="polaroid")
    S.quad("polaroid", (px + .0006, fy - .0108, pz + .008), .068, .068, pr)
    box("tape", (.045, .0008, .016), (px + .006, fy - .0112, pz + .052), mat("tape", "#d9c98f", .35), (0, .1, 0), 0)
    # sticky notes round the monitor: blank paper here, the site writes the links on them (notes.ts)
    paper = mat("note_m", "#eee7d8", .75); R_, L_ = x + mw / 2 - .012, x - mw / 2 + .012
    for i, (nx, dz, tilt, turn) in enumerate(((R_, .1275, .05, .05), (R_ + .004, .0565, .04, -.04), (R_ - .002, -.0145, .055, .03), (R_ + .003, -.0855, .045, -.05), (L_, .1320, .045, -.04), (L_ - .004, .0600, .05, .035), (L_ - .002, -.1140, .05, .04)), 1):
        at, rot = Vector((nx, fy - .0104, mz + dz)), (tilt, turn, 0); R = Euler(rot).to_matrix()
        box(f"note_{i}", (.067, .0010, .067), at, paper, rot, 0, spot=f"note_{i}"); S.quad(f"note_{i}", tuple(at + R @ Vector((0, -.0010, 0))), .067, .067, rot)

    # ---------- keyboard: 95 separate caps with legends
    kx, ky = x - .03, -.655; kr = (.075, 0, .015); base = Matrix.Translation((kx, ky, DT + .016)) @ Euler(kr).to_matrix().to_4x4()
    bm = bmesh.new(); R = []
    for w, h, r, z in ((.436, .162, .008, -.010), (.442, .168, .010, -.007), (.442, .168, .010, .004), (.438, .164, .009, .0075), (.432, .158, .007, .0085), (.418, .146, .004, .0085), (.417, .145, .004, .0045)): R.append([bm.verts.new(base @ Vector((p, q, z))) for p, q in rr(w, h, r)])
    for a, c in zip(R, R[1:]):
        for i in range(len(a)): j = (i + 1) % len(a); bm.faces.new((a[i], a[j], c[j], c[i]))
    bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); new("kb", bm, b, smooth=True).modifiers.new("wn", "WEIGHTED_NORMAL")
    U = .0220; caps = {0: bmesh.new(), 1: bmesh.new()}; ink2 = mat("legend", "#3a3630", .6); flat = Euler((kr[0], 0, kr[2]))
    def key(u, row, w, s="", grey=False):
        cx, cy = -.206 + (u + w / 2) * U, .0585 - row * .0226 - (.005 if row else 0); q = caps[1 if grey else 0]; kw, kh = w * U - .0014, .0212; L = []
        for sx_, sy_, z, r in ((1, 1, .0045, .002), (1, 1, .0068, .002), (-.0042, -.0040, .0160, .003), (-.0056, -.0054, .0168, .003), (-.0100, -.0096, .0162, .002)):
            a, c = (kw, kh) if sx_ == 1 else (kw + sx_, kh + sy_); L.append([q.verts.new(base @ Vector((cx + p, cy + .0008 * (z > .01) + t, z))) for p, t in rr(a, c, r, 2)])
        for a, c in zip(L, L[1:]):
            for i in range(len(a)): j = (i + 1) % len(a); q.faces.new((a[i], a[j], c[j], c[i]))
        q.faces.new(L[-1])
        if s: one = len(s) == 1; S.text(s, .0082 if one else .0046, base @ Vector((cx - (.0025 if one else 0), cy + (.0020 if one else .0008), .0170)), ink2, flat, depth=.0001)
    def run(row, items):
        u = 0
        for it in items:
            if isinstance(it, (int, float)): u += it; continue
            s, w, grey = it; key(u, row, w, s, grey); u += w
    ones = lambda s, g=False: [(c, 1, g) for c in s]
    run(0, [("Esc", 1, True), 1] + [(f"F{i}", 1, False) for i in range(1, 5)] + [.5] + [(f"F{i}", 1, True) for i in range(5, 9)] + [.5] + [(f"F{i}", 1, False) for i in range(9, 13)])
    run(1, ones("`1234567890-=") + [("Back", 2, True), .4, ("Ins", 1, True), ("Home", 1, True), ("PgUp", 1, True)])
    run(2, [("Tab", 1.5, True)] + ones("QWERTYUIOP[]") + [("\\", 1.5, False), .4, ("Del", 1, True), ("End", 1, True), ("PgDn", 1, True)])
    run(3, [("Caps", 1.75, True)] + ones("ASDFGHJKL;'") + [("Enter", 2.25, True)])
    run(4, [("Shift", 2.25, True)] + ones("ZXCVBNM,./") + [("Shift", 2.75, True), 1.4, ("^", 1, True)])
    run(5, [("Ctrl", 1.5, True), 1, ("Alt", 1.5, True), ("", 7, False), ("Alt", 1.5, True), 1, ("Ctrl", 1.5, True), .4, ("<", 1, True), ("v", 1, True), (">", 1, True)])
    km = plastic("key", "#e6dcc0", .42); kg = plastic("key2", "#b9ad8c", .45)
    for i, q in caps.items(): bmesh.ops.recalc_face_normals(q, faces=q.faces); new("keys", q, (km, kg)[i], smooth=True).modifiers.new("wn", "WEIGHTED_NORMAL")
    for i in range(3): ball("kled", .0019, base @ Vector((-.206 + (15.9 + i) * U, .0585, .0088)), green if i == 0 else d, n=10)

    # ---------- mouse
    box("mousepad", (.2, .17, .004), (x + .36, -.63, DT + .003), mat("pad", "#24407a", .9), (0, 0, -.1), .002)
    mc = Vector((x + .36, -.632, DT + .0135)); A, B, Cc = .030, .049, .0205; ball("mouse", 1, mc, b, (A, B, Cc), 48)
    skin = lambda p, q: mc + Vector((p, q, Cc * math.sqrt(max(0, 1 - (p / A) ** 2 - (q / B) ** 2)) + .0001))
    tube("mseam", [skin(-.0285 + .057 * i / 14, .010 - .004 * (1 - (i / 7 - 1) ** 2)) for i in range(15)], .0006, black); tube("mseam2", [skin(0, .006 + .042 * i / 10) for i in range(11)], .0007, black)
    cord = mat("cord", "#a99d7e", .55)
    tube("mcord", [(x + .36, -.584, DT + .012), (x + .345, -.52, DT + .006), (x + .30, -.42, DT + .006), (x + .27, -.30, DT + .006), (x + .245, -.18, DT + .01)], .0022, cord)
    tube("kcord", [(kx, -.575, DT + .012), (kx - .12, -.555, DT + .006), (x - .27, -.42, DT + .006), (x - .25, -.2, DT + .01)], .003, cord)
