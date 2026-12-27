"""Joins the finished vehicles into one file for the website: python pack.py <folder with .bin files> <cars.dat>"""
import sys, glob, gzip, json, os, struct

src, dst = sys.argv[1:3]
parts, at, head = [], 0, {}
for f in sorted(glob.glob(f'{src}/*.bin')):
    b = gzip.decompress(open(f, 'rb').read())
    head[os.path.basename(f)[:-4]] = [at, len(b)]
    parts.append(b)
    at += len(b)
h = json.dumps(head).encode()
h += b' ' * (-(4 + len(h)) % 4)
z = gzip.compress(struct.pack('<I', len(h)) + h + b''.join(parts), 9)
open(dst, 'wb').write(z)
print(len(parts), 'vehicles and wheels,', round(len(z) / 1024), 'KB')
