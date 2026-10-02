# Gamma PDF — introductory film

**Current cut: `Story169-en`** (`remotion/src/films/Story.tsx`), 47 s, music only, no voice.

| Music | On screen |
|---|---|
| 0–8 s | Abstract: today's apps (light Zotero, ChatGPT, Obsidian, Notion tiles): every paper goes into a new chat; which chat was it in?; the notes live in other apps, links broken; it all piles up. |
| 8–11 s | Abstract, from the intro's big hit: the pile snaps into one Gamma window, paper, notes and AI linked by threads; it grows into the real app. |
| 11–13 s | Real: annotate your PDF. |
| 13–28 s | Real, `f11-ai-demo`: ask about a figure, the answer cites p. 2, one click back to the source; then select a claim citing reference 5 and ask the AI to read it: "Searching papers…", "Fetching arxiv:1908.06101…", the explanation, every step expanded. |
| 28–33 s | Real, `f12-notes-flow`: the formula editor (autocomplete, live preview) runs into AI-native note editing (approval card, the equation lands). |
| 33–44 s | The same page on iPad: `/page`, the pen draws the Rabi curve; edit together; Gamma with Zotero, Obsidian, Logseq (both ways) and Notion (import) and the formats; Codex (light) reading the library over MCP. |
| 44–47 s | End card: Gamma PDF, the tagline, Available on Windows · macOS · Linux, gammapdf.com and github.com/tim4431/Gamma, the music credit. |

**The AI shots (`f11-ai-demo`, `f12-notes-flow`) were recorded with a scripted model** (`tools/record/mock/*.mjs`): Gamma's own tools ran for real (the live paper search, the arXiv fetch, the note edit with its approval card); only the model's words were written in advance, grounded in the papers' text. The model chip reads "demo-model" / "scripted-notes". Before publishing, re-record them with a real model:

```
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f11-ai-demo.mjs
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f12-notes-flow.mjs
.venv/Scripts/python tools/sync-footage.py   # then re-render; the edit is keyed to the recorders' marks
```

The long version (whole track) was dropped; it is in the history at tag `v3`.

App and platform marks are the ones Gamma itself ships (`tools/gen-brands.py`: Simple Icons, CC0; Zotero's app icon; gammapdf.com's download-button paths).

Captions always sit at the bottom; each scene change gets a 0.27 s warm-white flash over the crossfade.

Clicks in the recordings get an amber ripple (positions found by `tools/find-clicks.py`, which locates the capture's arrow cursor at each click mark). Segments, takes and camera framings: `remotion/src/story/segments.ts`; the 47 s cut's timing: `remotion/src/story/real.ts`.

Edit list and camera: `remotion/src/story/real.ts`. Text: `remotion/src/strings/story-en.ts`. Output: `out/story-169-en.master.mp4`.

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
