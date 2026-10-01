"""Find where each click happened in a capture, for the film's click ripples.

The capture runtime (gamma/tools/readme-media/runtime.mjs addCursor) draws an
arrow cursor (path M4 2.5v16.2l4.3-3.9 2.9 6.4 3-1.3-2.8-6.3h5.9z, dark fill,
white outline) whose tip is the pointer. At a named mark this finds the arrow by
masked template matching and writes `clicks: [{mark, t, x, y}]` (seconds into
the capture, CSS px of the pointer tip) into the shot's timing.json.

    python tools/find-clicks.py footage/f2-paste-link add_click meta_open
    python tools/find-clicks.py footage/ai-notes allowed --dt -0.05

`--dt` shifts the sampled frame from the mark (a mark is often logged just after
the press). Prints each match score; a weak score means the arrow was not found.
"""
import argparse, bisect, json, os
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("shot"); ap.add_argument("marks", nargs="+")
ap.add_argument("--dt", type=float, default=-0.03)
ap.add_argument("--min-score", type=float, default=0.55)
a = ap.parse_args()
tp = os.path.join(a.shot, "timing.json"); tj = json.load(open(tp, encoding="utf-8"))
fdir = tj.get("frames_dir") or os.path.join(a.shot, "frames")
fj = json.load(open(os.path.join(fdir, "frames.json"))); ts = [f["t"] for f in fj["frames"]]
scale = tj.get("scale", 2)

# the arrow at 1 CSS px = 1 template px (frames are downscaled to CSS size); tip at (4, 2.5)
PATH = [(4, 2.5), (4, 18.7), (8.3, 14.8), (11.2, 21.2), (14.2, 19.9), (11.4, 13.6), (17.3, 13.6)]
S = 3  # supersample the template, then downsample
def template():
    big = Image.new("L", (24 * S, 24 * S), 128); m = Image.new("L", (24 * S, 24 * S), 0)
    pts = [(x * S, y * S) for x, y in PATH]
    d = ImageDraw.Draw(big); dm = ImageDraw.Draw(m)
    d.polygon(pts, fill=255, outline=255); d.line(pts + [pts[0]], fill=255, width=int(1.7 * S)); d.polygon(pts, fill=24)
    dm.polygon(pts, fill=255); dm.line(pts + [pts[0]], fill=255, width=int(2.6 * S))
    return (np.asarray(big.resize((24, 24), Image.BILINEAR), dtype=np.float64) / 255,
            (np.asarray(m.resize((24, 24), Image.BILINEAR), dtype=np.float64) / 255 > 0.5).astype(np.float64))
T, M = template()

def match(img):
    """Masked normalised cross-correlation of T over img (both in [0,1]); returns (score, x, y) of the best top-left."""
    H, W = img.shape; h, w = T.shape
    F = lambda x: np.fft.rfft2(x, s=(H, W))
    IF = lambda x: np.fft.irfft2(x, s=(H, W))
    n = M.sum()
    Mr, Tm = M[::-1, ::-1], (M * T)[::-1, ::-1]
    fI, fI2 = F(img), F(img * img)
    s1 = IF(fI * F(Mr)); s2 = IF(fI2 * F(Mr)); sIT = IF(fI * F(Tm))
    tm = (M * T).sum() / n; tv = ((M * (T - tm) ** 2).sum())
    num = sIT - tm * s1
    den = np.sqrt(np.maximum(s2 - s1 * s1 / n, 1e-9) * tv)
    ncc = num / den
    ncc[: h - 1, :] = -1; ncc[:, : w - 1] = -1  # partial overlaps
    k = int(np.argmax(ncc)); y, x = divmod(k, W)
    return float(ncc[y, x]), x - (w - 1), y - (h - 1)

clicks = [c for c in tj.get("clicks", []) if c.get("mark") not in a.marks]
for name in a.marks:
    t = tj["marks"].get(name)
    if t is None: print(f"{name}: no such mark"); continue
    i = max(0, bisect.bisect_right(ts, t + a.dt) - 1)
    im = Image.open(os.path.join(fdir, fj["frames"][i]["file"])).convert("L")
    css = im.resize((im.width // scale, im.height // scale), Image.BILINEAR)
    score, x, y = match(np.asarray(css, dtype=np.float64) / 255)
    tip = (x + 4, y + 2.5)
    ok = score >= a.min_score
    print(f"{name} @ {t:.2f} (frame {ts[i]:.2f}): arrow tip ({tip[0]:.0f}, {tip[1]:.0f}) css, score {score:.2f}{'' if ok else '  WEAK, skipped'}")
    if ok: clicks.append({"mark": name, "t": round(t, 3), "x": round(tip[0], 1), "y": round(tip[1], 1)})
tj["clicks"] = sorted(clicks, key=lambda c: c["t"])
json.dump(tj, open(tp, "w", encoding="utf-8"), indent=1)
