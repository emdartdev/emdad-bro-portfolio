"""Same soft glow, grade and grain for every picture, then WebP in the sizes the site uses."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).parent / "out"; WEB = Path(__file__).parents[2] / "apps/web/public/room"
SIZES = {"high": 1.0, "low": .62}

def finish(name):
    im = Image.open(OUT / f"{name}.png").convert("RGB"); a = np.asarray(im, "f4") / 255; w = im.width
    lum = a.max(2, keepdims=True); hot = a * np.clip((lum - .72) / .28, 0, 1) ** 1.5
    src = Image.fromarray((hot * 255).astype("u1")); glow = sum(np.asarray(src.filter(ImageFilter.GaussianBlur(w * r)), "f4") / 255 * k for r, k in ((.003, .30), (.012, .34), (.035, .30)))
    a = 1 - (1 - a) * (1 - np.clip(glow, 0, 1) * .8)
    g = a.mean(2, keepdims=True); a = g + (a - g) * 1.10                      # a little more colour
    a = a + np.array([.010, .006, .016]) * (1 - a)                            # nothing is pure black
    a += np.random.default_rng(3).normal(0, .006, a.shape[:2] + (1,)); im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1"))
    WEB.mkdir(parents=True, exist_ok=True)
    for s, k in SIZES.items(): im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(WEB / f"{name}_{s}.webp", quality=80 if s == "high" else 76, method=6)
    print(name, *[(WEB / f"{name}_{s}.webp").stat().st_size // 1024 for s in SIZES], "KB")

for n in sys.argv[1:]: finish(n)
