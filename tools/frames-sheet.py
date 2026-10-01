"""Contact sheet straight from a capture's frames dir (frames.json timestamps).

    python tools/frames-sheet.py <frames_dir> --times 1,2,3 --out sheet.png [--crop x,y,w,h in CSS px] [--w 480]
"""
import argparse, bisect, json, os
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("--times", required=True); ap.add_argument("--out", required=True)
ap.add_argument("--crop", default=""); ap.add_argument("--w", type=int, default=480); ap.add_argument("--cols", type=int, default=4); ap.add_argument("--scale", type=float, default=2)
a = ap.parse_args()
fj = json.load(open(os.path.join(a.dir, "frames.json"))); ts = [f["t"] for f in fj["frames"]]
tiles = []
for t in [float(x) for x in a.times.split(",")]:
    i = max(0, bisect.bisect_right(ts, t) - 1); im = Image.open(os.path.join(a.dir, fj["frames"][i]["file"])).convert("RGB")
    if a.crop: x, y, w, h = [float(v) * a.scale for v in a.crop.split(",")]; im = im.crop((int(x), int(y), int(x + w), int(y + h)))
    im = im.resize((a.w, int(im.height * a.w / im.width))); d = ImageDraw.Draw(im); d.rectangle([0, 0, 64, 16], fill="#000"); d.text((3, 2), f"{t:.2f}s", fill="#fff"); tiles.append(im)
W, H = tiles[0].size; rows = (len(tiles) + a.cols - 1) // a.cols
sheet = Image.new("RGB", (W * a.cols, H * rows), "white")
for k, im in enumerate(tiles): sheet.paste(im, ((k % a.cols) * W, (k // a.cols) * H))
sheet.save(a.out); print(a.out, sheet.size)
