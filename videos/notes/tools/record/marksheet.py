"""A contact sheet of a take at its marks: footage/<shot>/marks.png (each frame labelled with its mark).

    ../../.venv/Scripts/python tools/record/marksheet.py <shot> [--cols 4]
"""
import json, os, sys
from PIL import Image, ImageDraw
shot = sys.argv[1]
cols = int(sys.argv[sys.argv.index('--cols') + 1]) if '--cols' in sys.argv else 4
d = os.path.join('footage', shot)
tj = json.load(open(os.path.join(d, 'timing.json'), encoding='utf-8'))
fj = json.load(open(os.path.join(d, 'frames', 'frames.json')))
marks = sorted(tj['marks'].items(), key=lambda kv: kv[1])
w = 600
cells = []
for name, t in marks:
    f = max((f for f in fj['frames'] if f['t'] <= t + 0.2), key=lambda f: f['t'], default=fj['frames'][0])
    im = Image.open(os.path.join(d, 'frames', f['file'])).convert('RGB')
    im = im.resize((w, round(im.height * w / im.width)))
    ImageDraw.Draw(im).rectangle([0, 0, w, 22], fill='black')
    ImageDraw.Draw(im).text((6, 4), f'{name}  {t:.2f}s', fill='white')
    cells.append(im)
h = cells[0].height
sheet = Image.new('RGB', (w * cols, h * ((len(cells) + cols - 1) // cols)), 'white')
for i, im in enumerate(cells): sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(os.path.join(d, 'marks.png'))
print(os.path.join(d, 'marks.png'), len(cells))
