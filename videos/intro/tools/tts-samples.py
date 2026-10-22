r"""Chinese narration samples to choose a voice by ear: the same lines (the ones that say "AI", and two without)
read by each candidate edge-tts voice, and by the current voice with "AI" written different ways. Each sample is
one mp3 (the lines with a short pause between them); out/tts-samples/index.html plays them side by side, with
what speech recognition heard (faster-whisper), as a first check of how "AI" comes out.

    ..\..\.venv\Scripts\python tools/tts-samples.py            ->  out/tts-samples/
"""
import asyncio, html, json, os, subprocess, sys
import numpy as np, edge_tts, imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "out", "tts-samples"); os.makedirs(OUT, exist_ok=True)
FF = imageio_ffmpeg.get_ffmpeg_exe(); SR = 24000

LINES = [
    "刚接触一个新领域，论文一篇接一篇。",
    "截图问 {AI}，再把回答贴进笔记。",
    "论文、笔记和 {AI} 对话，全都连在一起。",
    "支持{AI}原生编辑，提升效率。",
    "通过 Gamma，{AI} 智能体也能读取你的文献库。",
    "试试 Gamma PDF。",
]
# (file id, label, voice, rate, how "AI" is written)
SAMPLES = [
    ("yunxi", "Yunxi (current), AI", "zh-CN-YunxiNeural", "+5%", "AI"),
    ("yunxi-ai-spaced", "Yunxi, written A I", "zh-CN-YunxiNeural", "+5%", "A I"),
    ("yunxi-ai-fullwidth", "Yunxi, written ＡＩ (full-width)", "zh-CN-YunxiNeural", "+5%", "ＡＩ"),
    ("yunxi-ai-ei", "Yunxi, AI said as 诶爱 (ēi-ài, as Mandarin speakers say it; captions still show AI)", "zh-CN-YunxiNeural", "+5%", "诶爱"),
    ("yunyang", "Yunyang (news anchor)", "zh-CN-YunyangNeural", "+5%", "AI"),
    ("yunyang-ai-spaced", "Yunyang, written A I", "zh-CN-YunyangNeural", "+5%", "A I"),
    ("yunyang-ai-ei", "Yunyang, AI said as 诶爱", "zh-CN-YunyangNeural", "+5%", "诶爱"),
    ("yunjian", "Yunjian (energetic)", "zh-CN-YunjianNeural", "+0%", "AI"),
    ("andrew-ml", "Andrew Multilingual (the English voice) in Chinese", "en-US-AndrewMultilingualNeural", "+5%", "AI"),
    ("brian-ml", "Brian Multilingual in Chinese", "en-US-BrianMultilingualNeural", "+5%", "AI"),
    ("william-ml", "William Multilingual (AU) in Chinese", "en-AU-WilliamMultilingualNeural", "+5%", "AI"),
    ("hyunsu-ml", "Hyunsu Multilingual (KR) in Chinese", "ko-KR-HyunsuMultilingualNeural", "+5%", "AI"),
]


async def synth(text, voice, rate, path):
    await edge_tts.Communicate(text, voice, rate=rate).save(path)


def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32); nz = np.where(np.abs(y) > 0.002)[0]
    return y[nz[0]: nz[-1] + 1] if len(nz) else y


def main():
    if "--heard" in sys.argv:  # the samples are made; only (re)run the recognition
        rows = json.load(open(os.path.join(OUT, "samples.json"), encoding="utf-8")); return finish(rows)
    rows = []
    for sid, label, voice, rate, ai in SAMPLES:
        parts, gap = [], np.zeros(int(0.55 * SR), np.float32)
        try:
            for k, line in enumerate(LINES):
                tmp = os.path.join(OUT, f"_{sid}_{k}.mp3")
                asyncio.run(synth(line.replace("{AI}", ai), voice, rate, tmp))
                parts += [decode(tmp), gap]; os.remove(tmp)
        except edge_tts.exceptions.NoAudioReceived:
            print(f"{sid}: the voice gave no audio, skipped"); continue
        y = np.concatenate(parts); y = y / (np.abs(y).max() or 1) * 0.8
        wav = os.path.join(OUT, f"{sid}.wav")
        subprocess.run([FF, "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "2", wav[:-4] + ".mp3"], input=y.tobytes(), check=True)
        rows.append({"id": sid, "label": label, "voice": voice, "rate": rate, "ai": ai, "file": f"{sid}.mp3", "seconds": round(len(y) / SR, 1)})
        print(f"{sid:20s} {len(y) / SR:5.1f}s")
    json.dump(rows, open(os.path.join(OUT, "samples.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    finish(rows)


def finish(rows):
    # what speech recognition hears: a first check of "AI"
    try:
        from faster_whisper import WhisperModel
        model = WhisperModel("small", device="cpu", compute_type="int8")
        for r in rows:
            raw = subprocess.run([FF, "-v", "error", "-i", os.path.join(OUT, r["file"]), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
            segs, _ = model.transcribe(np.frombuffer(raw, dtype=np.float32), language="zh", beam_size=5)
            r["heard"] = " / ".join(s.text.strip() for s in segs)
            print(r["id"], "->", r["heard"])
    except Exception as e:  # recognition is a convenience; the samples stand without it
        print("no recognition:", e)
    json.dump(rows, open(os.path.join(OUT, "samples.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    lines = "".join(f"<li>{html.escape(l.replace('{AI}', 'AI'))}</li>" for l in LINES)
    body = "".join(
        f"<tr><td><b>{html.escape(r['label'])}</b><br><code>{r['voice']} {r['rate']}</code></td>"
        f"<td><audio controls preload=none src=\"{r['file']}\"></audio></td>"
        f"<td>{html.escape(r.get('heard', ''))}</td></tr>" for r in rows)
    open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(
        "<!doctype html><meta charset=utf-8><title>Gamma PDF · Chinese voice samples</title>"
        "<style>body{font:15px system-ui,'Microsoft YaHei';margin:32px;max-width:1200px}td{padding:8px 12px;border-bottom:1px solid #ddd;vertical-align:top}</style>"
        f"<h2>Chinese narration samples</h2><p>Each sample reads:</p><ol>{lines}</ol>"
        f"<table><tr><th>Voice</th><th>Listen</th><th>What speech recognition heard</th></tr>{body}</table>")
    print(os.path.join(OUT, "index.html"))


if __name__ == "__main__":
    main()
