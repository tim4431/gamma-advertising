"""IndexTTS-2.5 synthesis for tools/tts.py --engine indextts, run inside the IndexTTS environment (.tts/index-tts, a uv
project: https://github.com/index-tts/index-tts with its IndexTeam/IndexTTS-2.5 checkpoints). The model loads once and
reads every job in the voice of the reference clip (zero-shot cloning).

    uv run --project .tts/index-tts python tools/indextts-synth.py <jobs.json> <reference.wav>

jobs.json: [{"text": ..., "path": ".../NN.wav", "factor": 1.0}, ...]; `factor` is IndexTTS's duration_factor (below 1:
the line is read faster, to fit its window).
"""
import json, os, sys, time

jobs_path, ref = sys.argv[1], os.path.abspath(sys.argv[2])
root = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".tts", "index-tts")
os.chdir(root)  # the model's config refers to files beside it
sys.path.insert(0, root)
from indextts.infer_v2_5 import IndexTTS2  # noqa: E402

jobs = json.load(open(jobs_path, encoding="utf-8"))
tts = IndexTTS2(cfg_path="checkpoints/config.yaml", model_dir="checkpoints", use_bf16=True)
for job in jobs:
    t0 = time.time()
    tts.infer(spk_audio_prompt=ref, text=job["text"], output_path=os.path.abspath(job["path"]), lang="ZH", duration_factor=job.get("factor", 1.0))
    print(f"indextts: {os.path.basename(job['path'])} ({time.time() - t0:.1f} s)", flush=True)
