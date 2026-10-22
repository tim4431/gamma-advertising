"""Copy a film's footage frames, narration data and beat grid into its Remotion project.

    cd videos/<film> && ../../.venv/Scripts/python ../../tools/sync-footage.py   # all shots and languages present

Paths below are relative to the film's folder (the current directory).

For each footage/<shot>/timing.json: the capture frames (footage/<shot>/frames,
or timing.json's "frames_dir") are copied to remotion/public/footage/<shot>/frames/
(skipped when already identical), and one entry is written to
remotion/src/data/shots.json:
    { w, h, scale, marks, framing, t: [frame timestamps], files: [jpg names] }
Also copies audio/music/beatgrid.json -> remotion/src/data/beatgrid.json and, per
language, audio/vo/<lang>/{words,envelope}.json -> remotion/src/data/vo-<lang>.json
and vo.wav -> remotion/public/audio/vo/<lang>/vo.wav.
"""
import json, os, shutil, glob
ROOT = os.getcwd()
if not os.path.isdir(os.path.join(ROOT, "remotion")): raise SystemExit("run from a film's folder (videos/<film>)")
R = os.path.join(ROOT, "remotion")
data = os.path.join(R, "src", "data"); os.makedirs(data, exist_ok=True)
shots = {}
for tp in sorted(glob.glob(os.path.join(ROOT, "footage", "*", "timing.json"))):
    shot = os.path.basename(os.path.dirname(tp))
    tj = json.load(open(tp, encoding="utf-8"))
    fdir = tj.get("frames_dir") or os.path.join(os.path.dirname(tp), "frames")
    if not os.path.exists(os.path.join(fdir, "frames.json")):
        print(f"{shot}: no frames, skipped"); continue
    fj = json.load(open(os.path.join(fdir, "frames.json")))
    dst = os.path.join(R, "public", "footage", shot, "frames"); os.makedirs(dst, exist_ok=True)
    copied = 0
    for fr in fj["frames"]:
        s, d = os.path.join(fdir, fr["file"]), os.path.join(dst, fr["file"])
        if not os.path.exists(d) or os.path.getsize(d) != os.path.getsize(s):
            shutil.copy2(s, d); copied += 1
    shots[shot] = {"w": tj.get("width", 1440), "h": tj.get("height", 900), "scale": tj.get("scale", 2),
                   "marks": tj.get("marks", {}), "framing": tj.get("framing", {}), "clicks": tj.get("clicks", []),
                   "t": [round(fr["t"], 4) for fr in fj["frames"]], "files": [fr["file"] for fr in fj["frames"]]}
    print(f"{shot}: {len(fj['frames'])} frames ({copied} copied), marks: {', '.join(tj.get('marks', {}))}")
json.dump(shots, open(os.path.join(data, "shots.json"), "w", encoding="utf-8"))
grid = os.path.join(ROOT, "audio", "music", "beatgrid.json")
if os.path.exists(grid): shutil.copy2(grid, os.path.join(data, "beatgrid.json"))
for vd in glob.glob(os.path.join(ROOT, "audio", "vo", "*")):
    lang = os.path.basename(vd)
    if not os.path.exists(os.path.join(vd, "vo.wav")): continue
    words = json.load(open(os.path.join(vd, "words.json"), encoding="utf-8"))
    env = json.load(open(os.path.join(vd, "envelope.json")))
    lp = os.path.join(vd, "lines.json")
    lines = json.load(open(lp, encoding="utf-8")) if os.path.exists(lp) else []
    json.dump({"words": words, "envelope": env, "lines": lines}, open(os.path.join(data, f"vo-{lang}.json"), "w", encoding="utf-8"), ensure_ascii=False)
    os.makedirs(os.path.join(R, "public", "audio", "vo", lang), exist_ok=True)
    shutil.copy2(os.path.join(vd, "vo.wav"), os.path.join(R, "public", "audio", "vo", lang, "vo.wav"))
    print(f"vo {lang}: {len(words)} words, {len(env)} envelope frames")
