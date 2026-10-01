"""Contact sheet of a video at given times (or N evenly spaced), labelled.

    python tools/contact.py footage/f3-ask-figure/shot.mp4 --times 1.7,4.7,8.1 --out x.png
    python tools/contact.py out/hero.mp4 --n 24 --cols 6 --out sheet.png
"""
import argparse, subprocess, io, json
import imageio_ffmpeg
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser()
ap.add_argument("video"); ap.add_argument("--times", default=""); ap.add_argument("--n", type=int, default=12)
ap.add_argument("--cols", type=int, default=4); ap.add_argument("--w", type=int, default=480); ap.add_argument("--out", required=True)
a = ap.parse_args()
ff = imageio_ffmpeg.get_ffmpeg_exe()
if a.times: ts = [float(x) for x in a.times.split(",")]
else:
    info = subprocess.run([ff, "-i", a.video], capture_output=True, text=True).stderr
    d = info.split("Duration: ")[1].split(",")[0]; h, m, s = d.split(":"); dur = int(h) * 3600 + int(m) * 60 + float(s)
    ts = [dur * (i + 0.5) / a.n for i in range(a.n)]
tiles = []
for t in ts:
    png = subprocess.run([ff, "-v", "error", "-ss", f"{t:.3f}", "-i", a.video, "-frames:v", "1", "-vf", f"scale={a.w}:-2", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
    im = Image.open(io.BytesIO(png)).convert("RGB"); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 70, 16], fill="#000"); d.text((4, 2), f"{t:.2f}s", fill="#fff"); tiles.append(im)
w, h = tiles[0].size; rows = (len(tiles) + a.cols - 1) // a.cols
sheet = Image.new("RGB", (a.cols * w, rows * h), "#fff")
for i, im in enumerate(tiles): sheet.paste(im, ((i % a.cols) * w, (i // a.cols) * h))
sheet.save(a.out); print(a.out, sheet.size)
