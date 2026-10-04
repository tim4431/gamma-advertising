r"""The film's music, one entry per track in TRACKS: the track at full level for the music-only cuts, and the bed for
the narrated ones: the track with a wide, static dip around 2.5 kHz (-5 dB), where the voice's words live, so the
voice reads clearly over the music at one steady level (no ducking, nothing moves).

    .venv\Scripts\python tools/music-bed.py   ->  remotion/public/audio/music/piano.wav + piano-bed.wav, 48 kHz

The piano track (84.0 s) is shorter than the film (92 s): it plays to `repeat[1]`, jumps back to `repeat[0]` and plays
on to its end, 93.97 s in all, so its own close falls under the film's fade-out (90.2-92). The jump is 12 of its beats
(0.8277 s, 72.5 bpm) between two places that sound alike (chroma 0.99), on beats, with an 80 ms crossfade. It is then
brought to -15.1 LUFS over the film's 92 s, the level the film's first track (HOYO-MiX's "Caged Wings", up to v14)
had, so voice and music sit as they did.
The tracks are not in git: put them in audio/music/.
"""
import os, re, shutil, subprocess
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = os.path.join(ROOT, "audio", "music")
DST = os.path.join(ROOT, "remotion", "public", "audio", "music")
FF = imageio_ffmpeg.get_ffmpeg_exe()
FILM = 92.0
BED = "equalizer=f=2500:t=o:w=1.6:g=-5"
XF = 0.08  # the splice's crossfade
TRACKS = {
    # "Minimal Piano" by leberch (Pixabay): one passage repeated, at the loudness the film's music has had
    "piano": {"src": "leberch-minimal-piano-590996.mp3", "repeat": (23.955, 33.888), "lufs": -15.1},
}


def lufs(path, upto=FILM):
    """Integrated loudness of the first `upto` seconds."""
    err = subprocess.run([FF, "-v", "info", "-t", str(upto), "-i", path, "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


def run(*args):
    subprocess.run([FF, "-v", "error", "-y", *args], check=True)


os.makedirs(DST, exist_ok=True)
for name, t in TRACKS.items():
    src = os.path.join(MUSIC, t["src"])
    if not os.path.exists(src):
        raise SystemExit(f"put the track in audio/music/: {t['src']} (it is not in git)")
    if "repeat" not in t:
        full = os.path.join(DST, f"{name}.mp3")
        shutil.copy2(src, full)
    else:
        a, b = t["repeat"]
        full = os.path.join(DST, f"{name}.wav")
        # to b (and half the crossfade past it), then from a (half the crossfade before it) on: the overlap centres on the beats
        graph = (f"[0:a]atrim=0:{b + XF / 2},asetpts=PTS-STARTPTS[x];[0:a]atrim={a - XF / 2},asetpts=PTS-STARTPTS[y];"
                 f"[x][y]acrossfade=d={XF}:c1=qsin:c2=qsin,aresample=48000[o]")
        run("-i", src, "-filter_complex", graph, "-map", "[o]", "-c:a", "pcm_s16le", full)
    if "lufs" in t:
        gain = t["lufs"] - lufs(full)
        tmp = full + ".tmp.wav"
        run("-i", full, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.891:attack=3:release=60:level=disabled", "-ar", "48000", "-c:a", "pcm_s16le", tmp)
        os.replace(tmp, full)
        print(f"{name}: {gain:+.2f} dB to {t['lufs']} LUFS")
    run("-i", full, "-af", BED, "-ar", "48000", "-c:a", "pcm_s16le", os.path.join(DST, f"{name}-bed.wav"))
    print(f"{name}: {os.path.basename(full)}, {name}-bed.wav ->", DST)
