r"""The music bed for the narrated cuts: the track with a wide, static dip around 2.5 kHz (-5 dB), where the voice's
words live, so the voice reads clearly over the music at one steady level (no ducking, nothing moves).

    .venv\Scripts\python tools/music-bed.py   ->  remotion/public/audio/music/track.mp3 (the track as is, for the
                                                  music-only cuts) and track-bed.wav (the carved bed, 48 kHz)
"""
import glob, os, shutil, subprocess
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sorted(glob.glob(os.path.join(ROOT, "audio", "music", "*.mp3")))
if not src: raise SystemExit("put the music track in audio/music/ (an .mp3; it is not in git)")
dst = os.path.join(ROOT, "remotion", "public", "audio", "music"); os.makedirs(dst, exist_ok=True)
shutil.copy2(src[0], os.path.join(dst, "track.mp3"))
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y", "-i", src[0], "-af", "equalizer=f=2500:t=o:w=1.6:g=-5",
                "-ar", "48000", "-c:a", "pcm_s16le", os.path.join(dst, "track-bed.wav")], check=True)
print("track.mp3, track-bed.wav ->", dst)
