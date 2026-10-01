"""Analyze the film's music and write audio/music/beatgrid.json + energy.png.

Usage (repo root, Gamma's backend venv has numpy, Pillow, imageio-ffmpeg):

    python tools/analyze-music.py "audio/music/<track>.mp3" --end 47 --fade 1.4 \
        --anchors 11.03,22.11,33.18,44.26 \
        --sections "0.88:intro downbeat,8.27:intro hit,11.03:lift A,22.11:lift B,33.18:lift C,44.26:break,47.95:chorus (outside film)"

beatgrid.json is the single source of truth for music-locked timing in
remotion/src/timeline.ts: bpm, beat period, every beat up to --end, the
section anchors, the strong onsets, the film end and the fade-out start.
Swap the track, re-run, and the film retimes from data.

--anchors: times you have confirmed by ear to be beats (phrase onsets). The
grid (period, phase) is least-squares fitted through them; without anchors
it is fitted through the strong onsets near the autocorrelation grid.
Pure numpy; no librosa / scipy.
"""
import argparse, json, os, subprocess, tempfile, wave
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("--end", type=float, default=47.0, help="film length in seconds")
ap.add_argument("--fade", type=float, default=1.4, help="music fade-out length before --end")
ap.add_argument("--anchors", default="", help="comma list of times known to be beats")
ap.add_argument("--sections", default="", help="comma list of t:label")
ap.add_argument("--min-jump-db", type=float, default=4.5, help="auto section threshold")
args = ap.parse_args()

import imageio_ffmpeg
ff = imageio_ffmpeg.get_ffmpeg_exe()
tmp = os.path.join(tempfile.gettempdir(), "gamma-ad-music.wav")
subprocess.run([ff, "-y", "-i", args.src, "-ac", "1", "-ar", "22050", tmp], capture_output=True, check=True)
w = wave.open(tmp); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
dur = len(x) / sr

hop, win = 512, 2048
nfr = 1 + (len(x) - win) // hop
frames = np.lib.stride_tricks.as_strided(x, shape=(nfr, win), strides=(x.strides[0] * hop, x.strides[0]))
S = np.abs(np.fft.rfft(frames * np.hanning(win).astype(np.float32), axis=1))
t = np.arange(nfr) * hop / sr
db = 20 * np.log10(np.sqrt((frames ** 2).mean(1)) + 1e-6)
L = np.log1p(S * 100)
flux = np.concatenate([[0], np.maximum(L[1:] - L[:-1], 0).sum(1)])
flux = np.convolve(flux, np.ones(3) / 3, mode="same")

# strong onsets: local maxima above the 92nd percentile, ≥ 150 ms apart
thr = np.percentile(flux[t < args.end + 3], 92)
onsets = []
for i in range(1, len(flux) - 1):
    if t[i] > args.end + 3: break
    if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1]:
        if not onsets or t[i] - onsets[-1][0] > 0.15: onsets.append((float(t[i]), float(flux[i])))

# tempo: autocorrelation of the onset envelope over the first 60 s
m = t < min(60, dur); f = flux[m] - flux[m].mean()
ac = np.correlate(f, f, "full")[len(f) - 1:]
bpm = max(((ac[int(round(60 / b * sr / hop))] + 0.5 * ac[min(int(round(120 / b * sr / hop)), len(ac) - 1)], b)
           for b in np.arange(60, 200, 0.5)), key=lambda p: p[0])[1]
period = 60 / float(bpm)
phase = max(((flux[(np.arange(ph, min(60, dur), period) * sr / hop).astype(int)].sum(), ph)
             for ph in np.arange(0, period, 0.01)), key=lambda p: p[0])[1]

def fit(times):
    """Least-squares (period, phase) through times assumed to sit on beats."""
    p, ph = period, phase
    for _ in range(3):
        ks = np.round((np.array(times) - ph) / p)
        A = np.vstack([ks, np.ones_like(ks)]).T
        p, ph = np.linalg.lstsq(A, np.array(times), rcond=None)[0]
    return float(p), float(ph)

anchors = [float(a) for a in args.anchors.split(",") if a]
if len(anchors) >= 2:
    period, phase = fit(anchors)
else:
    top = sorted(onsets, key=lambda o: -o[1])[: max(6, len(onsets) // 3)]
    near = [o for o, _ in top if abs((o - phase) / period - round((o - phase) / period)) < 0.12]
    if len(near) >= 3: period, phase = fit(near)
phase = phase % period
bpm = 60 / period
beats = [round(float(b), 3) for b in np.arange(phase, args.end, period)]

# sections: manual labels, plus automatic energy jumps ≥ --min-jump-db not within 1 s of a manual one
secs = np.array([db[(t >= s) & (t < s + 1)].mean() for s in range(int(dur) - 1)])
sections = []
for item in filter(None, args.sections.split(",")):
    tt, lab = item.split(":", 1); sections.append({"t": float(tt), "label": lab.strip()})
for i in range(len(secs) - 1):
    d, s = secs[i + 1] - secs[i], i + 1
    if d < args.min_jump_db or s > args.end + 2: continue
    cands = [o for o, _ in onsets if abs(o - s) < 1.2]
    if not cands: continue
    tt = round(min(cands, key=lambda o: abs(o - s)), 2)
    if all(abs(tt - sec["t"]) > 1.0 for sec in sections): sections.append({"t": tt, "label": f"energy +{d:.1f} dB"})
sections.sort(key=lambda s: s["t"])

out = {
    "source": os.path.basename(args.src), "duration_s": round(dur, 2), "film_end_s": args.end,
    "fade_out_from_s": round(args.end - args.fade, 2), "bpm": round(bpm, 2), "beat_period_s": round(period, 4),
    "first_beat_s": round(phase, 3), "beats_s": beats, "anchors_s": anchors, "sections": sections,
    "strong_onsets": [{"t": round(o, 2), "strength": round(s)} for o, s in onsets if o <= args.end + 3],
    "energy_db_per_s": [round(float(v), 1) for v in secs[: int(args.end) + 3]],
}
dst = os.path.join(os.path.dirname(args.src), "beatgrid.json")
json.dump(out, open(dst, "w", encoding="utf-8"), indent=1, ensure_ascii=False)

# picture: dB (ink) and onset strength (amber), beat ticks, sections (blue), film end and fade (red)
W, H = 1410, 320; img = Image.new("RGB", (W, H), "#f6f4ef"); d = ImageDraw.Draw(img)
span = args.end + 3; X = lambda s: int(s / span * W)
for b in beats: d.line([(X(b), H - 40), (X(b), H - 30)], fill="#b8b4aa")
for i in range(0, int(span) + 1):
    d.line([(X(i), H - 28), (X(i), H - 22)], fill="#7a7870"); d.text((X(i) - 4, H - 20), str(i), fill="#7a7870")
sel = t < span
dbn = (db[sel] - db[sel].min()) / (db[sel].max() - db[sel].min() + 1e-6)
fl = flux[sel] / (flux[sel].max() + 1e-6)
d.line([(X(tt), int(H - 50 - fl[i] * 200)) for i, tt in enumerate(t[sel])], fill="#e8a020", width=1)
d.line([(X(tt), int(H - 50 - dbn[i] * 200)) for i, tt in enumerate(t[sel])], fill="#1a1a18", width=2)
for s in sections:
    d.line([(X(s["t"]), 10), (X(s["t"]), H - 40)], fill="#2563eb", width=2)
    d.text((X(s["t"]) + 3, 10 + 12 * (sections.index(s) % 3)), f'{s["label"]} {s["t"]}', fill="#2563eb")
d.rectangle([X(args.end - args.fade), 0, X(args.end), H], outline="#dc2626")
d.line([(X(args.end), 0), (X(args.end), H)], fill="#dc2626", width=3); d.text((X(args.end) + 4, 40), f"film end {args.end}s", fill="#dc2626")
img.save(os.path.join(os.path.dirname(args.src), "energy.png"))

summary = {k: v for k, v in out.items() if k not in ("beats_s", "strong_onsets", "energy_db_per_s")}
print(json.dumps(summary, ensure_ascii=False, indent=1))
print("beats:", beats)
print("wrote", dst, "and energy.png")
