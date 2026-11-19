r"""A film's music, one entry per track in its audio/music/tracks.json: the track at full level for the music-only
cuts, and the bed for the narrated ones: the track with a wide, static dip around 2.5 kHz (-5 dB), where the voice's
words live, so the voice reads clearly over the music at one steady level (no ducking, nothing moves).

    cd videos/<film> && ..\..\.venv\Scripts\python ../../tools/music-bed.py   ->  remotion/public/audio/music/<name>.wav + <name>-bed.wav, 48 kHz

tracks.json: {"film": <film length, s>, "tracks": {<name>: {"src": <file in audio/music/>, "repeat": [a, b], "lufs": L}}}.
`repeat` (optional) lengthens a track shorter than the film: it plays to b, jumps back to a and plays on to its end, with
an 80 ms crossfade centred on the jump (pick two beats that sound alike). `skip` (optional, [a, b] with a < b) shortens
a track longer than the film and keeps its own ending: it plays to a, jumps ahead to b and plays on to its end, with the
same crossfade. `lufs` (optional) brings the track to that integrated loudness over the film's length.
The tracks are not in git: put them in the film's audio/music/.
"""
import json, os, re, subprocess
import imageio_ffmpeg

ROOT = os.getcwd()  # the film's folder
MUSIC = os.path.join(ROOT, "audio", "music")
DST = os.path.join(ROOT, "remotion", "public", "audio", "music")
if not os.path.exists(os.path.join(MUSIC, "tracks.json")): raise SystemExit("run from a film's folder with audio/music/tracks.json")
CONFIG = json.load(open(os.path.join(MUSIC, "tracks.json"), encoding="utf-8"))
FF = imageio_ffmpeg.get_ffmpeg_exe()
FILM = CONFIG["film"]
BED = "equalizer=f=2500:t=o:w=1.6:g=-5"
XF = 0.08  # the splice's crossfade
TRACKS = CONFIG["tracks"]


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
    full = os.path.join(DST, f"{name}.wav")
    if "repeat" not in t and "skip" not in t:
        run("-i", src, "-ar", "48000", "-c:a", "pcm_s16le", full)
    else:
        # play to `upto`, then on from `resume`: back for a repeat, ahead for a skip
        resume, upto = t["repeat"] if "repeat" in t else t["skip"][::-1]
        # to upto (and half the crossfade past it), then from resume (half the crossfade before it) on: the overlap centres on the beats
        graph = (f"[0:a]atrim=0:{upto + XF / 2},asetpts=PTS-STARTPTS[x];[0:a]atrim={resume - XF / 2},asetpts=PTS-STARTPTS[y];"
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
