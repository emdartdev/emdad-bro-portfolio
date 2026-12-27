"""python e2e/pick.py <folder with JPGs> <game>-<picture>=<cover|story|play|tips> ...   Makes the pictures of the arcade (640 x 480) and of the guides (480 x 270)."""
import sys
from PIL import Image, ImageFilter
for a in sys.argv[2:]:
    src, to = a.split('=')
    to, _, cut = to.partition('@')  # `cover@0.45,0.4,1.2` zooms in 1.2 times around that point
    game = src.rsplit('-', 1)[0]
    im = Image.open(f'{sys.argv[1]}/{src}.jpg').convert('RGB')
    size, out = ((640, 480), f'public/games/{game}.webp') if to == 'cover' else ((480, 270), f'public/games/guide/{game}-{to}.webp')
    if cut:
        cx, cy, k = map(float, cut.split(','))
        w, h = im.size
        a, b = w / k, h / k
        x, y = min(max(cx * w - a / 2, 0), w - a), min(max(cy * h - b / 2, 0), h - b)
        im = im.crop((round(x), round(y), round(x + a), round(y + b)))
    w, h = im.size
    r = size[0] / size[1]
    if w / h > r:
        k = round(h * r)
        im = im.crop(((w - k) // 2, 0, (w - k) // 2 + k, h))
    else:
        k = round(w / r)
        im = im.crop((0, (h - k) // 2, w, (h - k) // 2 + k))
    im = im.resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.6, 45, 2))
    im.save(out, quality=84 if to == 'cover' else 78, method=6)
    print(out)
