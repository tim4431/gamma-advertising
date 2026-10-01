# Gamma PDF — introductory film

**Current cut: `Story169-en`** (`remotion/src/films/Story.tsx`), 47 s, music only, no voice.

| Music | On screen |
|---|---|
| 0–11 s | Abstract, look-alike apps (a reference manager, an AI chat app, a dark notes app): every paper goes into a new chat; which chat was it in?; the notes live in another app; it all piles up. |
| 11–14 s | Abstract: the pile snaps into one Gamma window, paper, notes and AI linked by threads; it grows into the real app. |
| 14–22 s | Real: ask about the paper, the answer cites the page, one click back to the source. Slot for the reference-fetch shot (`f6-reference`); the figure shot stands in until it is recorded. |
| 22–33 s | Real: a highlight becomes a note; the formula editor; a pasted picture resized; AI-native note editing. |
| 33–41 s | Real flashes: live collaboration, pen on iPad, the Gamma Connector saving a paper from the publisher page, and Claude Code / Codex reading the library over MCP. |
| 41–47 s | Promises (own AI model, free & open source, host it yourself), then the end card with Available on Windows · macOS · Linux. |

Clicks in the recordings get an amber ripple (positions found by `tools/find-clicks.py`, which locates the capture's arrow cursor at each click mark). Segments, takes and camera framings: `remotion/src/story/segments.ts`; the 47 s cut's timing: `remotion/src/story/real.ts`.

Edit list and camera: `remotion/src/story/real.ts`. Text: `remotion/src/strings/story-en.ts`. Output: `out/story-169-en.master.mp4`.

**Long cut: `Story169-en-full`** (`remotion/src/story/real-full.ts`), the whole track (100 s), output `out/story-169-en_full.master.mp4`. The first 33 s match the 47 s cut; then collaboration, pages to write on, iPad, phone, library search; paste a link (the break); the Connector, Ctrl+P, the agent saving papers, MCP, translate (slot; library search stands in until `f7-translate` is recorded), bring your own AI, import/export, self-host; an eight-word recap montage; five promises; the end card through the final lift. Beat grid of the full track: `audio/music/full/beatgrid.json`.

The earlier screen-recording cut (`Hero169-en`, narrated) is kept as a product demo.

A 47 s film cut to the first 47 s of 笼中鸟 *Caged Wings* (HOYO-MiX), built in
Remotion from real recordings of the app. The plan is in [PLAN.md](PLAN.md);
the beat sheet in [beats/hero-47s.csv](beats/hero-47s.csv).

## Pipeline

| Step | Command (repo root unless noted) | Output |
|---|---|---|
| Music grid | `python tools/analyze-music.py "audio/music/<track>.mp3" --end 47 --anchors 11.03,22.11,33.18,44.26` (Gamma's backend venv) | `audio/music/beatgrid.json`, `energy.png` |
| Narration | `.venv/Scripts/python tools/tts.py --lang en --voice en-US-AndrewNeural` | `audio/vo/en/` (vo.wav, words.json, envelope.json, fit.md) |
| Footage | `node tools/record/<shot>.mjs` (needs Gamma's private build and demo export; see [footage/SHOTLIST.md](footage/SHOTLIST.md)) | `footage/<shot>/frames/`, `timing.json` |
| Sync | `.venv/Scripts/python tools/sync-footage.py` | `remotion/public/footage/`, `remotion/src/data/*.json` |
| Preview | `cd remotion && npm run studio` | — |
| Render | `cd remotion && npx remotion render Story169-en ../out/story-169-en.mp4 --codec h264 --crf 17` | `out/` |
| Master | `.venv/Scripts/python tools/master.py out/story-169-en.mp4` | `out/story-169-en.master.mp4` (−14 LUFS) |
| Check | `.venv/Scripts/python tools/contact.py out/hero-169-en.mp4 --n 24 --cols 6 --out out/sheet.png` | contact sheet |

`.venv` is this repo's venv (edge-tts, numpy, imageio-ffmpeg, Pillow). Node 24
via fnm. The narration is TTS (edge-tts, en-US-AndrewNeural).

## Where things live in the code

- `remotion/src/timeline.ts`: every music-locked time.
- `remotion/src/edit.ts`: the edit list per shot (which capture moment shows when), the camera keys, the caption cues.
- `remotion/src/films/Hero.tsx`: the film's layers.
- `remotion/src/scenes/`: built scenes (devices, self-host terminal and folder, lockup).
- `remotion/src/strings/en.ts`: on-screen English text.

Captures always play at 1×. An anchor either holds just before an event so it
lands on its beat, or cuts a wait. Shots switch inside fast, motion-blurred
camera moves.
