"""Master a rendered film's audio to −14 LUFS integrated, −1.5 dBTP (two-pass loudnorm); video is copied.

    python tools/master.py out/hero-169-en.mp4            # writes out/hero-169-en.master.mp4
"""
import json, re, subprocess, sys
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
src = sys.argv[1]
dst = sys.argv[2] if len(sys.argv) > 2 else re.sub(r"\.mp4$", ".master.mp4", src)
target = "I=-14:TP=-1.5:LRA=11"

r = subprocess.run([FF, "-hide_banner", "-i", src, "-af", f"loudnorm={target}:print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True, encoding="utf-8", errors="replace")
m = json.loads(r.stderr[r.stderr.rindex("{"): r.stderr.rindex("}") + 1])
second = (f"loudnorm={target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run([FF, "-y", "-v", "error", "-i", src, "-c:v", "copy", "-af", second, "-ar", "48000", "-c:a", "aac", "-b:a", "256k",
                "-movflags", "+faststart", dst], check=True)
r = subprocess.run([FF, "-hide_banner", "-i", dst, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                   capture_output=True, text=True, encoding="utf-8", errors="replace")
o = json.loads(r.stderr[r.stderr.rindex("{"): r.stderr.rindex("}") + 1])
print(f"{src}: {m['input_i']} LUFS, {m['input_tp']} dBTP  ->  {dst}: {o['input_i']} LUFS, {o['input_tp']} dBTP")
