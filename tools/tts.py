r"""Generate the narration with edge-tts, check it fits the beat windows, and
build the timeline VO track, word timings and a loudness envelope for Remotion.

Setup (a venv of this repo, not Gamma's):
    python -m venv .venv && .venv\Scripts\pip install edge-tts numpy imageio-ffmpeg
List voices:   .venv\Scripts\edge-tts --list-voices | findstr /i "en-US zh-CN"

Run:
    .venv\Scripts\python tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural --rate +8% --lead 0 --gap 0.45 --tail 0.05 --out audio/vo/story-en
    .venv\Scripts\python tools/tts.py --lang zh --voice zh-CN-YunxiNeural --rate +5% --lead 0 --gap 0.45 --tail 0.05 --out audio/vo/story-zh

Reads beats/story-92s.csv (columns t_in, vo_<lang>; an optional t_<lang>
column moves that language's line, where its words need another start). A "|"
in a line marks a caption break (not spoken): lines.json gives each piece its
own timing, for captions that follow the voice. A caption shows the line
exactly as the script writes it (only the "|" breaks go). A VO line starts
at its row's t_in minus --lead (default 0.25 s, so the key word lands just
after the hit) and must end 0.30 s before the next VO line starts (or by
film end). Writes to --out (default audio/vo/<lang>/):
    lines/NN.mp3          one file per line
    vo.wav                48 kHz mono, lines placed on the timeline
    words.json            [{text, startMs, endMs}] on the timeline (edge-tts WordBoundary)
    lines.json            [{startMs, endMs, text, chunks: [{text, startMs, endMs}]}], one per line
    envelope.json         VO loudness 0..1 per frame at 30 fps, 50 ms attack / 350 ms release
    fit.md                table: line, window, measured duration, slack, verdict
Exit code 1 if any line overruns its window: shorten the text or raise the
rate, globally with --rate or per line with a leading tag "[+8%] text" (stay
≤ +15 %; never retime the film, it is locked to the music).
"""
import argparse, asyncio, csv, json, os, subprocess, sys, wave
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--lang", required=True, choices=["en", "zh"])
ap.add_argument("--voice", required=True)
ap.add_argument("--rate", default="+0%")
ap.add_argument("--lead", type=float, default=0.25)
ap.add_argument("--gap", type=float, default=0.30)
ap.add_argument("--tail", type=float, default=0.15, help="silence after the last line")
ap.add_argument("--beats", default="beats/story-92s.csv")
ap.add_argument("--end", type=float, default=92.0)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--loudness", type=float, default=-21.0, help="vo.wav integrated loudness (LUFS), peaks limited to -1 dBFS")
ap.add_argument("--out", default="", help="output folder (default audio/vo/<lang>)")
args = ap.parse_args()

import edge_tts, imageio_ffmpeg
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
out_dir = args.out or os.path.join("audio", "vo", args.lang); os.makedirs(os.path.join(out_dir, "lines"), exist_ok=True)

rows = list(csv.DictReader(open(args.beats, encoding="utf-8")))
col = f"vo_{args.lang}"
tcol = f"t_{args.lang}"
lines = [(float((r.get(tcol) or "").strip() or r["t_in"]), r[col].strip()) for r in rows if (r.get(col) or "").strip()]
windows = []
for i, (t_in, text) in enumerate(lines):
    start = max(0.0, t_in - args.lead)
    if i + 1 < len(lines):
        end = lines[i + 1][0] - args.lead - args.gap
    else:
        end = args.end - args.tail          # nothing follows the last line
    windows.append((start, end, text))

async def synth(text, path):
    # a line may override the rate with a leading tag, e.g. "[+8%] Gamma PDF: ..."
    rate = args.rate
    if text.startswith("[") and "]" in text:
        rate, text = text[1:text.index("]")], text[text.index("]") + 1:].strip()
    com = edge_tts.Communicate(text.replace("|", " ").replace("  ", " "), args.voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(path, "wb") as fh:
        async for chunk in com.stream():
            if chunk["type"] == "audio": fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"text": chunk["text"], "startMs": chunk["offset"] / 10_000, "endMs": (chunk["offset"] + chunk["duration"]) / 10_000})
    return words

def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32)
    nz = np.where(np.abs(y) > 0.002)[0]          # trim leading/trailing silence the service adds
    if not len(nz): return y, 0.0
    return y[nz[0]: nz[-1] + 1], nz[0] / SR      # audio, seconds trimmed from the start

timeline = np.zeros(int(args.end * SR) + SR, dtype=np.float32)
all_words, report, overrun = [], [], False
line_info = []

import re
PUNCT = re.compile(r"[\s\W_]+", re.UNICODE)  # what the word boundaries leave out: spaces and punctuation
def caption(text):
    """The words as a caption shows them: the script's own, punctuation and all."""
    return text.strip()

def chunks_of(text, words):
    """The caption pieces of a line ("|"-separated) with the times of their first and last spoken words."""
    if text.startswith("[") and "]" in text: text = text[text.index("]") + 1:].strip()
    parts = [p.strip() for p in text.split("|") if p.strip()]
    if args.lang == "zh":  # no spaces between words: walk the boundaries' characters until each piece is covered
        out, k = [], 0
        for p in parts:
            need, got, first = len(PUNCT.sub("", p)), 0, k
            while k < len(words) and got < need:
                got += len(PUNCT.sub("", words[k]["text"])); k += 1
            ws = words[first:k] or words[-1:]
            out.append({"text": caption(p), "startMs": ws[0]["startMs"], "endMs": ws[-1]["endMs"]})
        return out
    counts = [len(p.split()) for p in parts]
    out, k = [], 0
    for p, n in zip(parts, counts):
        ws = words[k: k + n] if k < len(words) else words[-1:]
        k += n
        if not ws: ws = words[-1:]
        out.append({"text": p, "startMs": ws[0]["startMs"], "endMs": ws[-1]["endMs"]})
    return out
for i, (start, end, text) in enumerate(windows):
    path = os.path.join(out_dir, "lines", f"{i:02d}.mp3")
    words = asyncio.run(synth(text, path))
    y, trimmed = decode(path); dur = len(y) / SR
    slack = (end - start) - dur
    verdict = "ok" if slack >= 0 else "OVERRUN"
    overrun |= slack < 0
    s0 = int(start * SR); timeline[s0: s0 + len(y)] += y[: len(timeline) - s0]
    placed = []
    for wd in words:
        off = start * 1000 - trimmed * 1000
        placed.append({"text": wd["text"], "startMs": max(0, round(off + wd["startMs"])), "endMs": round(off + wd["endMs"])})
    all_words.extend(placed)
    if placed:
        line_info.append({"startMs": round(start * 1000), "endMs": round((start + dur) * 1000), "text": caption(text.split("]", 1)[-1].replace("|", "").replace("  ", " ").strip() if text.startswith("[") else text.replace("|", "").replace("  ", " ").strip()), "chunks": chunks_of(text, placed)})
    report.append(f"| {i:02d} | {start:5.2f}–{end:5.2f} | {end - start:4.2f} | {dur:4.2f} | {slack:+.2f} | {verdict} | {text} |")

peak = np.abs(timeline).max() or 1.0
timeline = timeline / peak * 0.7                 # headroom; the loudness is set next
# Every voice to one loudness (--loudness, EBU R128 integrated), so a language's narration sits at the same level in the
# mix whatever its voice; a gentle limiter keeps the peaks a raised voice may reach under -1 dBFS.
def lufs(y):
    r = subprocess.run([FF, "-hide_banner", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"],
                       input=y.astype(np.float32).tobytes(), capture_output=True)
    return float(r.stderr.decode("utf-8", "replace").rsplit("I:", 1)[1].split("LUFS")[0])
gain_db = args.loudness - lufs(timeline)
raw = subprocess.run([FF, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                      "-af", f"volume={gain_db:.2f}dB,alimiter=limit=0.891:attack=3:release=60:level=disabled",
                      "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], input=timeline.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
timeline = np.frombuffer(raw, dtype=np.float32)[: len(timeline)].copy()
print(f"vo.wav: {gain_db:+.1f} dB to {args.loudness:.1f} LUFS (now {lufs(timeline):.1f}), peak {20 * np.log10(np.abs(timeline).max() or 1):.1f} dBFS")
with wave.open(os.path.join(out_dir, "vo.wav"), "wb") as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
    wf.writeframes((np.clip(timeline[: int(args.end * SR)], -1, 1) * 32767).astype(np.int16).tobytes())

# envelope at fps: RMS per frame, normalised, asymmetric smoothing (fast attack, slow release)
hop = SR // args.fps
n = int(args.end * args.fps)
rms = np.array([np.sqrt((timeline[k * hop:(k + 1) * hop] ** 2).mean()) for k in range(n)])
rms = rms / (rms.max() or 1.0)
env = np.zeros_like(rms); a_att, a_rel = np.exp(-1 / (0.05 * args.fps)), np.exp(-1 / (0.35 * args.fps))
for k in range(n):
    coef = a_att if rms[k] > env[k - 1] else a_rel
    env[k] = coef * env[k - 1] + (1 - coef) * rms[k] if k else rms[k]
json.dump([round(float(v), 3) for v in env], open(os.path.join(out_dir, "envelope.json"), "w"))
json.dump(all_words, open(os.path.join(out_dir, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump(line_info, open(os.path.join(out_dir, "lines.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

hdr = f"# VO fit — {args.lang}, {args.voice}, rate {args.rate}, lead {args.lead}s, gap {args.gap}s\n\n| # | window (s) | avail | spoken | slack | verdict | text |\n|---|---|---|---|---|---|---|\n"
open(os.path.join(out_dir, "fit.md"), "w", encoding="utf-8").write(hdr + "\n".join(report) + "\n")
print(hdr + "\n".join(report))
sys.exit(1 if overrun else 0)
