"""The handwritten equation n3-latex writes with the pen: the generalized Rabi
formula, laid out from Hershey single-stroke glyphs (Hershey-Fonts: `scripts`
for the Latin letters and digits, `greeks` for Omega and Delta) with fractions,
a square root and brackets drawn as a hand would, each stroke a little uneven.

    P_e(t) = Omega^2 / (Omega^2 + Delta^2) * sin^2( sqrt(Omega^2 + Delta^2) / 2 * t )

    ../../.venv/Scripts/python tools/record/handwriting.py   # writes tools/record/rabi-ink.json and footage/rabi-ink.png

rabi-ink.json: {"width", "height", "strokes": [[[x, y], ...], ...]} in units
of one cap height (y down), strokes in writing order. The recorder scales it
to the sheet and writes each stroke with the pen.
"""
import json, math, os, random
from HersheyFonts import HersheyFonts

HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.dirname(os.path.dirname(HERE))
rng = random.Random(7)

fonts = {}
def font(name):
    if name not in fonts:
        f = HersheyFonts(); f.load_default_font(name); fonts[name] = f
    return fonts[name]

CAP = 21.0  # a Hershey cap height in font units
strokes = []

def glyph(ch, x, y, size=1.0, face='scripts', slant=0.12):
    """Draw one character with its baseline at y (cap heights), left at x; returns the x after it."""
    f = font(face)
    s = size / CAP
    lines = list(f.lines_for_text(ch))
    xs = [p[0] for l in lines for p in l]
    x0 = min(xs) if xs else 0
    adv = (max(xs) - x0) * s + 0.18 * size if xs else 0.5 * size
    # Hershey lines are segments; join consecutive segments into polylines
    polys = []
    for (a, b) in lines:
        if polys and polys[-1][-1] == a: polys[-1].append(b)
        else: polys.append([a, b])
    jitter = (rng.uniform(-0.03, 0.03) * size, rng.uniform(-0.03, 0.03) * size)
    for poly in polys:
        pts = []
        for (px, py) in poly:
            gx, gy = (px - x0) * s, (py - 9.0) * s   # y down, Hershey's baseline (9) at 0
            pts.append([x + gx - slant * gy + jitter[0], y + gy + jitter[1]])
        strokes.append(pts)
    return x + adv

def text(s, x, y, size=1.0, face='scripts', gap=0.0):
    for ch in s:
        if ch == ' ': x += 0.35 * size; continue
        x = glyph(ch, x, y, size, face) + gap * size
    return x

def line(x0, y0, x1, y1, n=8, wob=0.025):
    pts = []
    for i in range(n + 1):
        u = i / n
        pts.append([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + wob * math.sin(u * math.pi * 2 + rng.random())])
    strokes.append(pts)

def paren(x, y, h, right=False):
    """A hand-drawn bracket from y-h*0.85 to y+h*0.15, bulging outwards."""
    pts = []
    for i in range(11):
        u = i / 10
        dx = 0.16 * h * math.sin(u * math.pi) * (1 if right else -1)
        pts.append([x + dx, y - 0.85 * h + h * u])
    strokes.append(pts)

def omega2_plus_delta2(x, y, size):
    x = glyph('X', x, y, size, 'greeks') + 0.02
    x = glyph('2', x, y - 0.45 * size, 0.55 * size)
    x = text('+', x + 0.08, y, size, 'scripts') + 0.06
    x = glyph('D', x, y, size, 'greeks') + 0.02
    x = glyph('2', x, y - 0.45 * size, 0.55 * size)
    return x

base = 2.0
x = 0.0
x = glyph('P', x, base)
x = glyph('e', x - 0.05, base + 0.3, 0.55)
paren(x + 0.12, base, 1.15); x += 0.32
x = glyph('t', x, base); paren(x + 0.05, base, 1.15, right=True); x += 0.4
x = text('=', x + 0.1, base - 0.05) + 0.25
# Omega^2 over Omega^2 + Delta^2: the denominator first sets the bar's length
fx = x
n0 = len(strokes)
den_end = omega2_plus_delta2(fx + 0.05, base + 1.15, 1.0)
den = strokes[n0:]; del strokes[n0:]
num_w = 1.35
nx = glyph('X', fx + (den_end - fx - num_w) / 2, base - 0.85, 1.0, 'greeks'); glyph('2', nx + 0.02, base - 1.3, 0.55)
line(fx - 0.05, base - 0.42, den_end + 0.1, base - 0.45)
strokes.extend(den)
x = den_end + 0.4
x = text('sin', x, base - 0.05)
x = glyph('2', x + 0.02, base - 0.8, 0.55) + 0.3
# the big bracket; the root over Omega^2 + Delta^2, over 2; then t
paren(x, base + 0.95, 3.0); x += 0.3
rx = x
n0 = len(strokes)
rnum_end = omega2_plus_delta2(rx + 0.6, base - 0.55, 0.85)
rnum = strokes[n0:]; del strokes[n0:]
line(rx, base - 0.95, rx + 0.12, base - 0.85, n=2)           # the root's tick, then down, up and along
strokes[-1] += [[rx + 0.32, base - 0.42], [rx + 0.5, base - 2.05], [rnum_end + 0.15, base - 2.08]]
strokes.extend(rnum)
line(rx - 0.05, base - 0.3, rnum_end + 0.2, base - 0.33)
glyph('2', (rx + rnum_end) / 2 - 0.25, base + 1.05)
x = rnum_end + 0.45
x = glyph('t', x, base - 0.05)
paren(x + 0.2, base + 0.95, 3.0, right=True)

xs = [p[0] for s in strokes for p in s]; ys = [p[1] for s in strokes for p in s]
mx, my = min(xs), min(ys)
out = {"width": round(max(xs) - mx, 3), "height": round(max(ys) - my, 3),
       "strokes": [[[round(px - mx, 4), round(py - my, 4)] for px, py in s] for s in strokes]}
json.dump(out, open(os.path.join(HERE, 'rabi-ink.json'), 'w'))

from PIL import Image, ImageDraw
S = 90
im = Image.new('RGB', (int(out['width'] * S) + 80, int(out['height'] * S) + 80), 'white')
d = ImageDraw.Draw(im)
for s in out['strokes']:
    d.line([(40 + px * S, 40 + py * S) for px, py in s], fill='#1a3a8a', width=4, joint='curve')
os.makedirs(os.path.join(FILM, 'footage'), exist_ok=True)
im.save(os.path.join(FILM, 'footage', 'rabi-ink.png'))
print(len(out['strokes']), 'strokes', out['width'], 'x', out['height'])
