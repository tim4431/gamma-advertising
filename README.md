# Gamma PDF — films

Promotional films for Gamma PDF, one folder per film, with what they share kept outside them.

```
kit/            @gamma-film/kit: shared Remotion code (brand tokens and Inter, timing helpers, the stage and camera,
                recorded footage with click ripples, captions, the Γ mark, the Gamma window, third-party marks)
tools/          shared Python tools: narration (tts.py), music grid and bed, footage sync and encoding, click finding,
                mastering, contact sheets, the marks (gen-brands.py) and the cover library (covers.py)
voices/         reference voice clips for IndexTTS (yunxi.wav)
videos/<film>/  one film: README, script (beats/), audio/, footage/ and its recorders (tools/record/), design/,
                remotion/ (its compositions, a workspace that depends on the kit), out/ (renders, not in git)
```

Films:

- [`videos/intro`](videos/intro/README.md), the 1:32 introductory film (English and Chinese) and its Bilibili covers.
- [`videos/notes`](videos/notes/README.md), the 1:11 notes film (Chinese and English, music only): Markdown, Obsidian and Notion,
  Notability notes shared from an iPad, AI on handwriting, dictation and recordings, self-hosting.
- [`videos/agent`](videos/agent/README.md), the 1:18 agent film (English and Chinese, music only): Meet Gamma PDF; why a
  LaTeX project stays on your disk (its figures come from a simulation only your computer can run); comments on the
  .tex, the PDF and a figure sent to Codex on your computer, its answers in the Inbox; an iPad on your own server sending
  work to that computer; Overleaf beside Gamma.

## Setup

- Node 24 (fnm), then `npm install` once at the repo root: npm workspaces link `kit/` into every film's `remotion/`.
- `.venv` at the repo root: `python -m venv .venv && .venv\Scripts\pip install edge-tts numpy imageio-ffmpeg Pillow fonttools brotli resvg-py` (faster-whisper for the Chinese narration's word timings; Hershey-Fonts for the notes film's handwriting; matplotlib for the agent film's paper, with TeX Live's latexmk on PATH).
- IndexTTS (Chinese voice): the uv project `.tts/index-tts` at the repo root, `uv` and ffmpeg on PATH.
- The recorders drive a build of Gamma from its repo, checked out beside this one (`../gamma`).

## Conventions

- Run the shared tools from the film's folder: they read and write its `beats/`, `audio/`, `footage/` and `remotion/`
  (e.g. `cd videos/intro && ../../.venv/Scripts/python ../../tools/sync-footage.py`).
- A film imports shared components from `@gamma-film/kit`; anything only one film needs stays in its `remotion/src/`.
  The kit's assets (Inter, the Zotero icon) are imported, so a film's `public/` holds only its own footage and audio.
- A film registers its recordings with the kit (`registerShots`, in its `src/shots.ts`) before any take reads a mark.

## A new film

1. Copy `videos/intro/remotion/{package.json,remotion.config.ts,tsconfig.json}` to `videos/<film>/remotion/`, rename
   the package (`@gamma-film/<film>`), and run `npm install` at the root.
2. Write `src/index.ts` (import `./shots` first, then `registerRoot`), `src/shots.ts` and `src/Root.tsx` with the film's
   compositions; build the scenes from the kit.
3. Script in `beats/`, then narration, footage, sync and render as in the intro film's pipeline table; music settings
   in `audio/music/tracks.json` for `tools/music-bed.py`.
