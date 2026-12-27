"""Printed patterns used in the scene. All drawn here from scratch."""
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).parent / "out" / "tex"

def petal(d, cx, cy, a, r0, r1, w, **k):
    pts = []
    for i in range(21):
        t = i / 20
        r = r0 + (r1 - r0) * t
        o = math.sin(math.pi * t) * w
        pts.append((cx + math.cos(a) * r - math.sin(a) * o, cy + math.sin(a) * r + math.cos(a) * o))
    for i in range(20, -1, -1):
        t = i / 20
        r = r0 + (r1 - r0) * t
        o = -math.sin(math.pi * t) * w
        pts.append((cx + math.cos(a) * r - math.sin(a) * o, cy + math.sin(a) * r + math.cos(a) * o))
    d.polygon(pts, **k)

def stitches(d, pts, color, w=4, on=14, off=9):
    """Running stitch along a polyline."""
    run, pen = 0.0, True
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0)
        s = 0.0
        while s < L:
            step = min((on if pen else off) - run, L - s)
            if pen:
                d.line([(x0 + (x1 - x0) * s / L, y0 + (y1 - y0) * s / L),
                        (x0 + (x1 - x0) * (s + step) / L, y0 + (y1 - y0) * (s + step) / L)], fill=color, width=w)
            s += step; run += step
            if run >= (on if pen else off) - 1e-6: run, pen = 0.0, not pen

def ring(cx, cy, r, n=90, wob=0, k=0):
    return [(cx + (r + wob * math.sin(k * a)) * math.cos(a), cy + (r + wob * math.sin(k * a)) * math.sin(a))
            for a in (2 * math.pi * i / n for i in range(n + 1))]

def quilt():
    """Indigo kantha: rows of cream running stitch, small flowers and a rust border."""
    S = 2048; im = Image.new("RGB", (S, S), "#34425f"); d = ImageDraw.Draw(im); cream, rust, gold = "#e6d9bf", "#a4553a", "#c9974a"
    for y in range(8, S, 22): stitches(d, [(0, y), (S, y)], "#53627f", 3, 13, 10)
    for gx in range(8):
        for gy in range(8):
            x, y = 250 + gx * 212 + (gy % 2) * 106, 250 + gy * 212
            if x > S - 230: continue
            for i in range(4): petal(d, x, y, i * math.pi / 2 + math.pi / 4, 7, 34, 8, fill="#cfc4ad")
            d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=gold)
    for a, b, c in ((0, 74, rust), (74, 82, cream), (150, 156, cream)): d.rectangle([a, a, S - 1 - a, S - 1 - a], outline=c, width=b - a)
    for m, c in ((38, cream), (116, gold)): stitches(d, [(m, m), (S - m, m), (S - m, S - m), (m, S - m), (m, m)], c, 6, 22, 14)
    im.save(OUT / "quilt.png")

def cushion_plain():
    im = Image.new("RGB", (1024, 768), "#e4dac4"); d = ImageDraw.Draw(im)
    for m, c, w in ((70, "#a4553a", 6), (88, "#a4553a", 3)): d.rectangle([m, m, 1023 - m, 767 - m], outline=c, width=w)
    im.save(OUT / "cushion_a.png")

def cushion_block():
    S = 1024; im = Image.new("RGB", (S, S), "#bd8636"); d = ImageDraw.Draw(im)
    for gx in range(7):
        for gy in range(8):
            x, y = 90 + gx * 150 + (gy % 2) * 75, 60 + gy * 130
            for i in (-1, 0, 1): petal(d, x, y + 28, -math.pi / 2 + i * .7, 4, 62, 13, fill="#efe0bd")
            d.ellipse([x - 7, y + 24, x + 7, y + 38], fill="#8c3a2e")
    im.save(OUT / "cushion_b.png")

def curtain():
    W, H = 1024, 2048; im = Image.new("RGB", (W, H), "#ddd0b6"); d = ImageDraw.Draw(im); rust = "#9c4a32"
    for y in range(0, H, 6): d.line([(0, y), (W, y)], fill="#d6c8ac", width=2)
    d.rectangle([0, H - 190, W, H - 60], fill=rust)
    for y in (H - 222, H - 206, H - 44): d.rectangle([0, y, W, y + 6], fill=rust)
    for i in range(16): x = 32 + i * 64; d.polygon([(x, H - 158), (x + 20, H - 125), (x, H - 92), (x - 20, H - 125)], fill="#e6d2a6")
    im.save(OUT / "curtain.png")

def cane():
    """Open cane weave, as on old teak chairs."""
    W, H = 2560, 768; im = Image.new("RGB", (W, H), "#6d4c2b"); d = ImageDraw.Draw(im); a, b, g = "#d3ab6d", "#c0965a", 32
    for k in range(-H, W + H, g): d.line([(k, 0), (k + H, H)], fill=b, width=5); d.line([(k, H), (k + H, 0)], fill=b, width=5)
    for x in range(0, W, g): d.line([(x - 4, 0), (x - 4, H)], fill=a, width=4); d.line([(x + 4, 0), (x + 4, H)], fill=a, width=4)
    for y in range(0, H, g): d.line([(0, y - 4), (W, y - 4)], fill=a, width=4); d.line([(0, y + 4), (W, y + 4)], fill=a, width=4)
    im.save(OUT / "cane.png")

def calendar():
    im = Image.new("RGB", (700, 1000), "#efe6d2"); d = ImageDraw.Draw(im)
    from PIL import ImageFont
    f = lambda s: ImageFont.truetype("arialbd.ttf", s)
    d.rectangle([0, 0, 700, 520], fill="#1f5c6b")
    d.ellipse([430, 70, 580, 220], fill="#f2b544")
    for i, c in enumerate(("#2f7a5b", "#24634b", "#184a3a")):
        pts = [(0, 520)] + [(x, 330 + i * 55 + 22 * math.sin(x / 70 + i * 2)) for x in range(0, 701, 10)] + [(700, 520)]
        d.polygon(pts, fill=c)
    d.polygon([(180, 440), (420, 440), (380, 478), (225, 478)], fill="#5a2c1c"); d.polygon([(300, 250), (300, 430), (190, 430)], fill="#d8453f")
    d.text((350, 580), "JULY 2002", font=f(64), fill="#a5243d", anchor="mm")
    for i, n in enumerate("SMTWTFS"): d.text((80 + i * 90, 660), n, font=f(34), fill="#333", anchor="mm")
    for k in range(1, 32):                               # 1 July 2002 was a Monday
        p = k; x, y = 80 + (p % 7) * 90, 715 + (p // 7) * 58
        if k == 12: d.ellipse([x - 30, y - 30, x + 30, y + 30], outline="#a5243d", width=6)
        d.text((x, y), str(k), font=f(32), fill="#a5243d" if p % 7 == 5 else "#333", anchor="mm")
    im.save(OUT / "calendar.png")

def facade(seed):
    """Lit windows for the buildings outside. Red channel = glow."""
    random.seed(seed); im = Image.new("RGB", (512, 512), "#5b6788"); d = ImageDraw.Draw(im)
    for y in range(16, 512, 62):
        d.rectangle([0, y + 48, 512, y + 54], fill="#707ca0")
        for x in range(14, 512, 50):
            c = random.choice(["#1a2236"] * 5 + ["#ffcf7a", "#ffb65c", "#bfe4ff", "#ffe2a8"])
            d.rectangle([x, y + 8, x + 26, y + 40], fill=c); d.line([x + 13, y + 8, x + 13, y + 40], fill="#151b2a", width=2)
    im.filter(ImageFilter.GaussianBlur(.8)).save(OUT / f"facade{seed}.png")

def build():
    OUT.mkdir(parents=True, exist_ok=True)
    quilt(); cushion_plain(); cushion_block(); curtain(); cane(); calendar()
    for s in range(3): facade(s)

if __name__ == "__main__": build()
