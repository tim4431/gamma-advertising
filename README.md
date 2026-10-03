# Gamma PDF — introductory film

**Current cut: `Story169-en`** (`remotion/src/films/Story.tsx`), 1:33.6, narrated (male voice, edge-tts `en-US-AndrewMultilingualNeural`), captions that follow the voice; the music (笼中鸟 *Caged Wings*) fades from 91.9 s as its outro starts. `Story169-en-music` is the same cut with music only and the same captions. The 47 s cut is in the history at tag `v9`.

| Time | Narration | On screen |
|---|---|---|
| 0–14.7 s | When you're exploring a new field, you read paper after paper. Read a paper. Ask a chatbot. Paste the answer into your notes. A week later, you need that answer again. Now, where did it go? Sound familiar? | Drawn, "the lost answer": papers rain in and pile up; one opens and a sentence is highlighted; three screenshots of it (Ctrl+C each) are pasted into a chat (Ctrl+V) with a question; the answer is copied (Ctrl+C) into a notes app (Ctrl+V, on the 8.27 hit); a calendar flips a week, a search across the apps finds nothing, the trail breaks, the apps fall into a pile. |
| 14.7–20.3 s | Meet Gamma PDF. Papers, notes and chat sessions, all linked. | Drawn: the pile lands as one Gamma window and holds; the same sentence, the note quoting it and the AI answer citing p. 2 link up as they are named; it grows into the real app. |
| 20.3–28.6 s | Paste a link to a paper. Gamma downloads the PDF, and fills in the details. | Real, `f13-paste-nature`: + → the paper's Nature link → Gamma downloads the PDF from nature.com and the DOI lookup fills the title, authors, journal, year, volume and pages. |
| 28.6–48 s | Ask about any text or figure. The answer cites the page. Click a highlight, and ask about the papers it cites. Gamma reads them, and answers your questions. Every step is shown, and you never leave the page. | Real, `f11-ai-demo`: a figure asked about, the cited answer, one click back; a highlighted claim citing refs 3–5: three searches and three arXiv fetches, a comparison table, every step expanded. |
| 48–59 s | In your notes, equations render as you type, also with AI-native editing. | Real, `f12-notes-flow`: the formula editor, then the AI writes the slide's equation into the note after Allow. |
| 59–70 s | Add a page, and draw on it, and collaborate with others in real time. | iPad: `/page`, the pen draws the Rabi curve; edit together. |
| 70.1–79.3 s | It works with the apps you already use. Bring in your whole Zotero library. Collections become folders, and tags become labels. | Zotero, Obsidian, Logseq, Notion and the formats; real, `f14-zotero-import`: a Zotero RDF export (`tools/make-zotero-export.py`, ten real papers) imported: the review, then the library with three new folders and the papers' labels. |
| 79.3–84.9 s | With Gamma, AI agents can read your library, too. | ChatGPT asking Gamma over MCP while Gamma searches and reads. |
| 84.9–88.6 s | It's free and open source, and you can host it yourself. | A light terminal runs `docker run … ghcr.io/tim4431/gamma`; Free · Open source (AGPL-3.0) · Self-hosted. |
| 88.6–93.6 s | Read papers, keep what you learn. Gamma PDF. | End card: the mark, the tagline, Available on, gammapdf.com and the GitHub repo, the music credit. |

Pacing: the narration leads; each sentence starts on what it describes and has a pause of at least 0.45 s before the next. Camera moves take 0.45 s, card crossfades 0.4 s, and every stop holds. In `f11-ai-demo` pointer moves play at 1.15× and streamed answers at 1.8× (an anchor's `rate`).

`f14-zotero-import` was recorded over a read-only copy of the current `frontend/dist` (the readme-media build predates the import review's folder format); every other take uses the readme-media build.

**The AI shots (`f11-ai-demo`, `f12-notes-flow`) were recorded with a scripted model** (`tools/record/mock/*.mjs`): Gamma's own tools ran for real (three live paper searches and three arXiv fetches run as batches, the note edit with its approval card); only the model's words were written in advance, each claim checked against the text Gamma fetched for that paper. The model chip reads "demo-model" / "scripted-notes". Before publishing, re-record them with a real model:

```
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f11-ai-demo.mjs
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f12-notes-flow.mjs
.venv/Scripts/python tools/sync-footage.py   # then re-render; the edit is keyed to the recorders' marks
```

The long version (whole track) was dropped; it is in the history at tag `v3`.

App and platform marks are the ones Gamma itself ships (`tools/gen-brands.py`: Simple Icons, CC0; Zotero's app icon; gammapdf.com's download-button paths).

Captions always sit at the bottom; each scene change gets a 0.27 s warm-white flash over the crossfade.

**Narration.** The script is `beats/story-93s.csv` (start time, what is on screen, the line; `|` marks a caption break, `[+18%]` a line's own rate). It reads as one story: exploring a new field, the answer that gets lost between apps, Gamma (papers, notes and chats linked), the library, the AI reading with you, notes, iPad, collaboration, the other apps and agents, free and self-hosted, the tagline and the name. Generate and sync it:

```
.venv/Scripts/python tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural --rate +8% --lead 0 --gap 0.45 --tail 0.05 --end 93.6 --beats beats/story-93s.csv --out audio/vo/story-en
.venv/Scripts/python tools/sync-footage.py
```

`fit.md` in `audio/vo/story-en/` shows each line's window and slack (the run fails if a line overruns). The captions are the narration's own pieces, timed from its word boundaries (`lines.json`); the end card carries none. The music ducks about 7.5 dB under the voice, held through pauses under 1.6 s.

The MCP scene is drawn, not recorded: the user guide says any MCP client can search and read the library (Codex and Claude Code have the plugin); ChatGPT reaches it as a custom MCP connector.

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
| Narration | `.venv/Scripts/python tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural … --end 93.6 --beats beats/story-93s.csv --out audio/vo/story-en` (the story cut; `Hero169-en` keeps `audio/vo/en`) | `audio/vo/<dir>/` (vo.wav, words.json, lines.json, envelope.json, fit.md) |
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
