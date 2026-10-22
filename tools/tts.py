r"""Generate the narration, check it fits the beat windows, and build the timeline
VO track, word timings and a loudness envelope for Remotion. Two engines:
edge-tts (--engine edge, the default: --voice a Microsoft voice) and IndexTTS-2.5
(--engine indextts: a local model that reads every line in the voice of a
reference clip, --ref; the Chinese narration, cloning Yunxi from
voices/yunxi.wav). IndexTTS gives no word timings: each line's are read
back with faster-whisper (word timestamps, primed with the line's own text).
A few words are spelled for the model the way it says them best (SPOKEN; the
captions keep the script's words). For an even delivery every line is read at
one rate (--cps, syllables per second: each line's natural take is measured and
read again at the duration_factor that brings it there), and its pauses are set
by the script's punctuation: each pause the model makes is matched to the mark it
belongs to and given that mark's length (a "|" caption break --break-pause, a
comma --comma-pause, a 、 or a full stop inside a line their own), a pause where
the script has none is closed, and a "|" break the model ran through gets one.
A line that still overruns its window is read a little faster (down to 0.72 of
its natural length).

Setup (a venv of this repo, not Gamma's):
    python -m venv .venv && .venv\Scripts\pip install edge-tts numpy imageio-ffmpeg
List voices:   .venv\Scripts\edge-tts --list-voices | findstr /i "en-US zh-CN"

Run from the film's folder (videos/<film>; paths are relative to it):
    ..\..\.venv\Scripts\python ../../tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural --rate +8% --lead 0 --gap 0.45 --tail 0.05 --beats beats/story-92s.csv --out audio/vo/story-en
    ..\..\.venv\Scripts\python ../../tools/tts.py --lang zh --engine indextts --ref ../../voices/yunxi.wav --lead 0 --gap 0.45 --tail 0.05 --beats beats/story-92s.csv --out audio/vo/story-zh
      (IndexTTS: `uv` on PATH, the model in .tts/index-tts at the repo root, ffmpeg on PATH for it; faster-whisper in .venv)

Reads the --beats script (columns t_in, vo_<lang>; an optional t_<lang>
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
ap.add_argument("--engine", default="edge", choices=["edge", "indextts"])
ap.add_argument("--voice", default="", help="edge-tts voice")
ap.add_argument("--ref", default="", help="indextts: the reference clip whose voice reads the lines")
ap.add_argument("--cps", type=float, default=0.0, help="indextts: one speaking rate for every line, in syllables per second (0: the model's own)")
ap.add_argument("--break-pause", type=float, default=0.45, help="indextts: the pause at a | caption break (s)")
ap.add_argument("--comma-pause", type=float, default=0.2, help="indextts: the pause at a comma that is no caption break (s)")
ap.add_argument("--rate", default="+0%")
ap.add_argument("--lead", type=float, default=0.25)
ap.add_argument("--gap", type=float, default=0.30)
ap.add_argument("--tail", type=float, default=0.15, help="silence after the last line")
ap.add_argument("--beats", required=True, help="the film's script, e.g. beats/story-92s.csv")
ap.add_argument("--end", type=float, default=92.0)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--loudness", type=float, default=-21.0, help="vo.wav integrated loudness (LUFS), peaks limited to -1 dBFS")
ap.add_argument("--out", default="", help="output folder (default audio/vo/<lang>)")
args = ap.parse_args()

import difflib, imageio_ffmpeg
if args.engine == "edge":
    if not args.voice: sys.exit("--voice is required with --engine edge")
    import edge_tts
elif not args.ref: sys.exit("--ref is required with --engine indextts")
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
# ---- IndexTTS: every line in one model run, then word timings read back from the audio ----
# how the model reads a few words best (tested by ear and with Whisper); only what is spoken, never the captions
SPOKEN = {"zh": [(re.compile(r"\bmcp\b"), "MCP"), (re.compile(r"\bZotero\b"), "ZOTERO")]}
def spoken(text):
    t = text.replace("|", "").replace("  ", " ").strip()
    for pat, rep_ in SPOKEN.get(args.lang, []): t = pat.sub(rep_, t)
    return t

def indextts(jobs):
    import shutil, tempfile
    uv = shutil.which("uv")
    if not uv: sys.exit("indextts: put uv on PATH (the model's environment is the uv project .tts/index-tts)")
    jf = os.path.join(tempfile.mkdtemp(), "jobs.json")
    json.dump(jobs, open(jf, "w", encoding="utf-8"), ensure_ascii=False)
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
    subprocess.run([uv, "run", "--project", os.path.join(root, ".tts", "index-tts"), "python", os.path.join(root, "tools", "indextts-synth.py"), jf, os.path.abspath(args.ref)], check=True, env=env)

_whisper = None
def words_of(y, text):
    """Word timings (ms, in the take y at 48 kHz) read back from the audio: faster-whisper word timestamps, primed with
    the line. The prompt sometimes sends Whisper off (a short line heard as "中文字幕…"): when what it heard doesn't
    match the line, it listens again without the prompt, then with half a second of silence either side."""
    global _whisper
    from faster_whisper import WhisperModel
    if _whisper is None: _whisper = WhisperModel("small", device="cpu", compute_type="int8")
    y16 = np.ascontiguousarray(y[::3], dtype=np.float32)
    script, best = norm(text), None
    for prompt, pad in ((text.replace("|", ""), 0), (None, 0), (text.replace("|", ""), 8000), (None, 8000)):
        yy = np.concatenate([np.zeros(pad, np.float32), y16, np.zeros(pad, np.float32)]) if pad else y16
        segs, _ = _whisper.transcribe(yy, language=args.lang, word_timestamps=True, initial_prompt=prompt, beam_size=5)
        off = pad / 16
        words = [{"text": w.word.strip(), "startMs": max(0.0, w.start * 1000 - off), "endMs": max(0.0, w.end * 1000 - off)} for sg in segs for w in (sg.words or []) if w.word.strip()]
        heard = [c for w in words for c in norm(w["text"])]
        found = sum(b.size for b in difflib.SequenceMatcher(None, script, heard, autojunk=False).get_matching_blocks())
        if best is None or found > best[0]: best = (found, words)
        if found >= 0.85 * len(script): break
    return best[1]

PAUSE_AT = {"，": "comma", "；": "comma", "：": "comma", ",": "comma", ";": "comma", ":": "comma",
            "、": 0.1, "␣": 0.3, "。": 0.3, "？": 0.3, "！": 0.3, "?": 0.3, "!": 0.3, ".": 0.3}
OTHER_PAUSE = 0.04  # a pause the script has no mark for: closed to a breath of silence

def norm(text):
    """A line's spoken characters, for lining the script up with what Whisper heard: Latin letters and digits
    (lower-cased) and Chinese characters; punctuation and spaces left out."""
    return [c for c in text.lower() if c.isascii() and c.isalnum() or "\u4e00" <= c <= "\u9fff"]

_heard = {}
def mark_times(y, text):
    """Where each spot between two characters of the line falls in the take, read from Whisper's word timings: for the
    script's character index c, (end of character c-1, start of character c) in seconds. None when Whisper's words
    don't line up with the script (fewer than 70 % of its characters found)."""
    key = (len(y), float(np.abs(y[::97]).sum()))
    if key not in _heard: _heard[key] = words_of(y, text)
    chars, times = [], []  # Whisper's characters, each with its share of its word's time
    for w in _heard[key]:
        cs = norm(w["text"])
        for n, c in enumerate(cs):
            a = w["startMs"] + (w["endMs"] - w["startMs"]) * n / len(cs)
            chars.append(c); times.append((a / 1000, a / 1000 + (w["endMs"] - w["startMs"]) / len(cs) / 1000))
    script = norm(text)
    to = {}
    for blk in difflib.SequenceMatcher(None, script, chars, autojunk=False).get_matching_blocks():
        for n in range(blk.size): to[blk.a + n] = blk.b + n
    if len(to) < 0.7 * len(script): return None
    def at(c):
        prev = next((to[k] for k in range(c - 1, -1, -1) if k in to), None)
        nxt = next((to[k] for k in range(c, len(script)) if k in to), None)
        lo = times[prev][1] if prev is not None else 0.0
        hi = times[nxt][0] if nxt is not None else len(y) / SR
        return (lo, max(lo, hi))
    return at

def shape(y, text):
    """An IndexTTS take's pauses set by the script's punctuation. Each mark is found in the take by Whisper's word
    timings (mark_times; failing that, by the share of the line's syllables before it against the share of voiced
    time); the pause the model made there (a quiet run of 50 ms or more) gets the mark's length (a "|" break
    --break-pause, a comma --comma-pause, 、 0.1 s, a full stop inside the line 0.3 s), a pause with no mark is closed,
    and a "|" break the model ran through gets its pause at the quietest moment there. Returns the take and its
    caption breaks: (end of a piece, start of the next) in seconds."""
    if args.engine != "indextts": return y, []
    if text.startswith("[") and "]" in text: text = text[text.index("]") + 1:].strip()
    hop = SR // 100
    rms = np.array([np.sqrt((y[k:k + hop] ** 2).mean()) for k in range(0, len(y) - hop + 1, hop)])
    quiet = rms < max(rms.max() * 0.04, 1e-4)
    runs, k = [], 0  # inner pauses: [first frame, end frame)
    while k < len(quiet):
        j = k
        while j < len(quiet) and quiet[j] == quiet[k]: j += 1
        if quiet[k] and k > 0 and j < len(quiet) and j - k >= 5: runs.append([k, j])
        k = j
    voiced = np.cumsum(~quiet); total_v = max(1, voiced[-1])
    at = lambda f: voiced[min(f, len(voiced) - 1)] / total_v  # share of the voice before frame f
    # the line's marks, in order, each with the share of its syllables and the count of its characters before it; a space
    # between two Chinese characters is the script asking for a light breath there (␣ in PAUSE_AT)
    marked = re.sub(r"(?<=[\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])", "␣", text)
    marks, n_before, total_s, c_before = [], 0, max(1, syllables(text)), 0
    for tok in re.findall(r"\||[A-Za-z0-9]+|[\u4e00-\u9fff]|[，；：,;:、␣。？！?!.]", marked):
        if tok == "|":
            if marks and marks[-1]["c"] == c_before: marks[-1]["brk"] = True
            else: marks.append({"pos": n_before / total_s, "c": c_before, "len": args.break_pause, "brk": True})
        elif tok in PAUSE_AT:
            ln = PAUSE_AT[tok]
            marks.append({"pos": n_before / total_s, "c": c_before, "len": args.comma_pause if ln == "comma" else ln, "brk": False})
        else:
            n_before += syllables(tok); c_before += len(norm(tok))
    marks = [m for m in marks if 0 < m["pos"] < 1]  # the line's own last mark ends it: no inner pause
    for m in marks:
        if m["brk"]: m["len"] = args.break_pause
    heard = mark_times(y, text)
    # each mark's place in the take, as a span of frames: between the characters either side of it (Whisper), else
    # near its share of the voice
    for m in marks:
        if heard:
            lo, hi = heard(m["c"]); m["span"] = (int(lo * 100) - 6, int(hi * 100) + 6)
        else:
            f = lambda share: int(np.searchsorted(voiced, share * total_v))
            m["span"] = (f(m["pos"] - 0.06), f(m["pos"] + 0.06))
    # match: each mark takes the longest unused pause inside its span, else none
    target = {}  # run index -> seconds
    done = 0  # the frame the last matched pause ends at: the marks take the pauses in order
    for m in marks:
        lo, hi = m["span"]; lo = max(lo, done)
        near = [r for r, (a, b) in enumerate(runs) if a >= done and a < hi and b > lo]
        if near:
            best = max(near, key=lambda r: runs[r][1] - runs[r][0])
            target[best] = m["len"]; done = runs[best][1]; m["run"] = best
        elif m["brk"]:  # the model ran through a caption break: its pause goes in at the quietest frame there
            lo, hi = max(1, lo + 4), min(len(rms) - 1, max(lo + 5, hi - 4))
            f = lo + int(np.argmin(rms[lo:hi]))
            runs.append([f, f]); target[len(runs) - 1] = m["len"]; m["run"] = len(runs) - 1; done = f
    order = sorted(range(len(runs)), key=lambda r: runs[r][0])
    fade = np.linspace(0, 1, hop, dtype=np.float32)
    out, pos, t_out, brk_runs = [], 0, 0.0, {m["run"] for m in marks if m["brk"] and "run" in m}
    breaks = []
    for r in order:
        a, b = runs[r]
        seg = y[pos * hop: a * hop].copy()
        if len(seg) > 2 * hop:
            if pos: seg[:hop] *= fade
            seg[-hop:] *= fade[::-1]
        out.append(seg); t_out += len(seg) / SR
        gap = target.get(r, OTHER_PAUSE)
        if r in brk_runs: breaks.append((t_out, t_out + gap))
        out.append(np.zeros(int(gap * SR), dtype=np.float32)); t_out += gap
        pos = b
    seg = y[pos * hop:].copy()
    if pos and len(seg) > hop: seg[:hop] *= fade
    out.append(seg)
    return np.concatenate(out), breaks

def chunks_by_breaks(text, dur, start, breaks):
    """IndexTTS lines: each caption piece from its break to the next (shape() placed them)."""
    if text.startswith("[") and "]" in text: text = text[text.index("]") + 1:].strip()
    parts = [p.strip() for p in text.split("|") if p.strip()]
    edges = [(0.0, 0.0)] + breaks[:len(parts) - 1] + [(dur, dur)]
    while len(edges) < len(parts) + 1: edges.insert(-1, edges[-2])  # a break shape() could not place: the pieces share it
    return [{"text": caption(p), "startMs": round((start + edges[n][1]) * 1000), "endMs": round((start + edges[n + 1][0]) * 1000)} for n, p in enumerate(parts)]

def syllables(text):
    """Spoken length in syllables: a Chinese character 1, a capitalised abbreviation one per letter, another Latin word
    one per vowel group; punctuation none (its pause is apart)."""
    n = 0
    for m in re.findall(r"[A-Za-z]+|[\u4e00-\u9fff]", spoken(text)):
        n += 1 if len(m) == 1 and not m.isascii() else len(m) if m.isupper() else max(1, len(re.findall(r"[aeiouy]+", m.lower())))
    return n

def speech(y):
    """Seconds of voice in a take: its frames above the quiet threshold (the rate leaves pauses out)."""
    hop = SR // 100
    rms = np.array([np.sqrt((y[k:k + hop] ** 2).mean()) for k in range(0, len(y) - hop + 1, hop)])
    return max(0.1, (rms >= max(rms.max() * 0.04, 1e-4)).sum() / 100)

factors = [1.0] * len(windows)
rates = [""] * len(windows)
if args.engine == "indextts":
    # Takes are kept while their words, the voice and the factor stay the same (lines/NN.json; the natural take
    # lines/NN.nat.json): a retime keeps them all. Each line: its natural take (factor 1) measured, then, with --cps,
    # read at the factor that brings its voice to that rate; a take that overruns its window is read again, faster.
    paths = [os.path.abspath(os.path.join(out_dir, "lines", f"{i:02d}.wav")) for i in range(len(windows))]
    nats = [p_[:-4] + ".nat.wav" for p_ in paths]
    voice = f"{os.path.basename(args.ref)}:{os.path.getsize(args.ref)}"
    def kept(path, text, factor):
        kp = path[:-4] + ".json"
        k = json.load(open(kp, encoding="utf-8")) if os.path.exists(kp) and os.path.exists(path) else {}
        return k.get("text") == spoken(text) and k.get("voice") == voice and abs(k.get("factor", -1) - factor) < 0.005
    def keep(path, text, factor):
        json.dump({"text": spoken(text), "voice": voice, "factor": round(factor, 3)}, open(path[:-4] + ".json", "w", encoding="utf-8"), ensure_ascii=False)
    def run(jobs):
        jobs = [j for j in jobs if not kept(j["path"], j["line"], j["factor"])]
        if jobs: indextts([{"text": spoken(j["line"]), "path": j["path"], "factor": round(j["factor"], 3)} for j in jobs])
        for j in jobs: keep(j["path"], j["line"], j["factor"])
    run([{"line": t, "path": nats[i], "factor": 1.0} for i, (_, _, t) in enumerate(windows)])
    natural = [syllables(t) / speech(decode(nats[i])[0]) for i, (_, _, t) in enumerate(windows)]
    if args.cps:
        factors = [min(1.1, max(0.72, nat / args.cps)) for nat in natural]
    run([{"line": t, "path": paths[i], "factor": factors[i]} for i, (_, _, t) in enumerate(windows)])
    redo = []
    for i, (start, end, text) in enumerate(windows):
        dur = len(shape(decode(paths[i])[0], text)[0]) / SR
        if dur > end - start and factors[i] > 0.72:
            factors[i] = max(0.72, factors[i] * (end - start) / dur * 0.97)
            redo.append({"line": text, "path": paths[i], "factor": factors[i]})
    run(redo)
    for i, (_, _, t) in enumerate(windows):
        rates[i] = f"{natural[i]:.1f} → {syllables(t) / speech(decode(paths[i])[0]):.1f} syl/s"

for i, (start, end, text) in enumerate(windows):
    if args.engine == "edge":
        path = os.path.join(out_dir, "lines", f"{i:02d}.mp3")
        words = asyncio.run(synth(text, path))
    else:
        path = os.path.join(out_dir, "lines", f"{i:02d}.wav")
    y, trimmed = decode(path)
    if args.engine == "indextts":
        (y, breaks), trimmed = shape(y, text), 0.0  # word times read from the shaped take itself
        words = words_of(y, text)
    dur = len(y) / SR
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
        line_info.append({"startMs": round(start * 1000), "endMs": round((start + dur) * 1000), "text": caption(text.split("]", 1)[-1].replace("|", "").replace("  ", " ").strip() if text.startswith("[") else text.replace("|", "").replace("  ", " ").strip()), "chunks": chunks_of(text, placed) if args.engine == "edge" else chunks_by_breaks(text, dur, start, breaks)})
    report.append(f"| {i:02d} | {start:5.2f}–{end:5.2f} | {end - start:4.2f} | {dur:4.2f} | {slack:+.2f} | {verdict}{'' if factors[i] == 1 else f' (x{factors[i]:.2f})'}{' · ' + rates[i] if rates[i] else ''} | {text} |")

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

who = args.voice + f", rate {args.rate}" if args.engine == "edge" else f"IndexTTS-2.5 cloning {os.path.basename(args.ref)}, {args.cps or 'own'} syl/s, pauses {args.break_pause}/{args.comma_pause} s"
hdr = f"# VO fit — {args.lang}, {who}, lead {args.lead}s, gap {args.gap}s\n\n| # | window (s) | avail | spoken | slack | verdict | text |\n|---|---|---|---|---|---|---|\n"
open(os.path.join(out_dir, "fit.md"), "w", encoding="utf-8").write(hdr + "\n".join(report) + "\n")
print(hdr + "\n".join(report))
sys.exit(1 if overrun else 0)
