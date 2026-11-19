"""Tile stills into one sheet: python tools/tile.py out.png a.png b.png ... [--cols 2] (each labelled with its file's time)."""
import sys, os, re
from PIL import Image, ImageDraw
args = sys.argv[1:]
cols = 2
if '--cols' in args:
    i = args.index('--cols'); cols = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
sheet = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)), 'white')
for i, (f, im) in enumerate(zip(files, ims)):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, 120, 22], fill='black'); d.text((6, 4), re.findall(r'-([\d.]+)\.png$', f)[0] + ' s', fill='white')
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out); print(out, sheet.size)
