"""Encode a screencast capture into a constant-frame-rate MP4 for Remotion.

Gamma's capture (tools/readme-media/runtime.mjs startCapture) writes JPEGs
only when the page changes, with a timestamp per frame in frames.json. This
holds each frame until the next one's timestamp, so the MP4's time t shows
exactly what was on screen at capture time t: the marks in timing.json stay
valid as seconds into the MP4.

    python tools/encode-footage.py videos/<film>/footage/<shot>            # frames/ + timing.json inside
    python tools/encode-footage.py videos/<film>/footage/<shot> --frames D:/path/to/frames --crf 14

Writes footage/<shot>/shot.mp4 (H.264, yuv420p, 30 fps, GOP 15 for cheap
seeks) and copies it to the film's remotion/public/footage/<shot>/shot.mp4.
"""
import argparse, json, os, shutil, subprocess, tempfile
import imageio_ffmpeg

ap = argparse.ArgumentParser()
ap.add_argument("shot")
ap.add_argument("--frames", help="frames dir (default <shot>/frames)")
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--crf", type=int, default=14)
ap.add_argument("--width", type=int, default=0, help="scale to this width (0 = native)")
args = ap.parse_args()

shot = os.path.abspath(args.shot)
frames_dir = os.path.abspath(args.frames or os.path.join(shot, "frames"))
meta = json.load(open(os.path.join(frames_dir, "frames.json")))
frames = meta["frames"]
end = frames[-1]["t"] + 1.0
timing_path = os.path.join(shot, "timing.json")
if os.path.exists(timing_path):
    marks = json.load(open(timing_path)).get("marks", {})
    if marks: end = max(end, max(marks.values()) + 0.5)

# concat list: the first frame also covers [0, t0); each frame lasts until the next timestamp
lines = []
for i, fr in enumerate(frames):
    start = 0.0 if i == 0 else fr["t"]
    stop = frames[i + 1]["t"] if i + 1 < len(frames) else end
    p = os.path.join(frames_dir, fr["file"]).replace("\\", "/")
    lines += [f"file '{p}'", f"duration {max(stop - start, 0.001):.6f}"]
lines.append(f"file '{os.path.join(frames_dir, frames[-1]['file']).replace(chr(92), '/')}'")
lst = os.path.join(tempfile.gettempdir(), f"concat-{os.path.basename(shot)}.txt")
open(lst, "w", encoding="utf-8").write("\n".join(lines) + "\n")

out = os.path.join(shot, "shot.mp4")
vf = [f"fps={args.fps}"]
if args.width: vf.append(f"scale={args.width}:-2:flags=lanczos")
vf.append("format=yuv420p")
cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst,
       "-vf", ",".join(vf), "-c:v", "libx264", "-preset", "slow", "-crf", str(args.crf),
       "-g", "15", "-movflags", "+faststart", "-t", f"{end:.3f}", out]
subprocess.run(cmd, check=True)

pub = os.path.join(os.path.dirname(os.path.dirname(shot)), "remotion", "public", "footage", os.path.basename(shot))
os.makedirs(pub, exist_ok=True)
shutil.copy2(out, os.path.join(pub, "shot.mp4"))
print(f"{out}: {len(frames)} source frames, {end:.2f} s at {args.fps} fps, {os.path.getsize(out) / 2**20:.1f} MiB")
