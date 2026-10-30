"""The speech the AI takes play, from Windows' own speech synthesizer
(System.Speech, offline). The film plays no sound from a take: the voices only
move Gamma's live waveforms and give the recording real audio; the scripted
model answers each transcription with these same words.

- footage/n4-dictate-edit/dictation.wav: DICTATION, for Chromium's fake
  microphone (0.4 s of silence before it and 3 s after: the fake device plays
  the file once, `%noloop`), 48 kHz mono PCM.
- footage/n5-transcribe/lecture.webm: LECTURE, the recording n5 transcribes
  (Opus in WebM, what the browser's recorder writes), and lecture.json, the
  timed segments the scripted whisper-1 answers with: each sentence's start
  and end in the file.

    ../../.venv/Scripts/python tools/record/speech-audio.py
"""
import json, os, subprocess, tempfile, wave
import imageio_ffmpeg

DICTATION = 'Rewrite this paragraph as three short bullet points.'
LECTURE = [
    'Today we look at Rabi oscillations.',
    'A two-level atom in a resonant field cycles between its ground and excited states.',
    'The rate of that cycling is the Rabi frequency, and it grows with the strength of the field.',
    'Detune the field, and the oscillation gets faster, but it never fully reaches the excited state.',
    'On the Bloch sphere, the state vector simply rotates about the axis set by the drive.',
    'A pulse of area pi takes the atom from the ground state all the way up, and that is how we flip a qubit.',
    'Next week, we add decay, and the oscillations damp out.',
]
HERE = os.path.dirname(os.path.abspath(__file__))
FOOTAGE = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'footage')
FF = imageio_ffmpeg.get_ffmpeg_exe()

def speak(text, out):
    ps = ("Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
          f"$s.Rate = 1; $s.SetOutputToWaveFile('{out}'); $s.Speak('{text}'); $s.Dispose()")
    subprocess.run(['powershell', '-NoProfile', '-Command', ps], check=True)
    with wave.open(out) as w: return w.getnframes() / w.getframerate()

tmp = tempfile.gettempdir()
os.makedirs(os.path.join(FOOTAGE, 'n4-dictate-edit'), exist_ok=True)
raw = os.path.join(tmp, 'n4-dictation-sapi.wav')
speak(DICTATION, raw)
subprocess.run([FF, '-y', '-i', raw, '-af', 'adelay=400,apad=pad_dur=3', '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le',
                os.path.join(FOOTAGE, 'n4-dictate-edit', 'dictation.wav')], check=True, capture_output=True)

# The lecture: the sentences one after another, 0.5 s apart, timed as they fall.
os.makedirs(os.path.join(FOOTAGE, 'n5-transcribe'), exist_ok=True)
parts, segments, t = [], [], 0.3
for i, line in enumerate(LECTURE):
    p = os.path.join(tmp, f'n5-lecture-{i}.wav')
    d = speak(line, p)
    parts.append(p)
    segments.append({'id': i, 'start': round(t, 2), 'end': round(t + d, 2), 'text': ' ' + line})
    t += d + 0.5
inputs = sum([['-i', p] for p in parts], [])
chain = ''.join(f'[{i}:a]aresample=48000,apad=pad_dur={0.5 if i < len(parts) - 1 else 0.8}[a{i}];' for i in range(len(parts)))
chain += ''.join(f'[a{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1[c];[c]adelay=300[out]'
subprocess.run([FF, '-y', *inputs, '-filter_complex', chain, '-map', '[out]', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k',
                os.path.join(FOOTAGE, 'n5-transcribe', 'lecture.webm')], check=True, capture_output=True)
json.dump({'duration': round(t + 0.3, 2), 'segments': segments}, open(os.path.join(FOOTAGE, 'n5-transcribe', 'lecture.json'), 'w'), indent=1)
print('dictation.wav, lecture.webm', round(t, 2), 's,', len(segments), 'segments')
