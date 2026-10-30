# Gamma PDF — the notes film

This film's folder (`videos/notes`). Run every command below from here: the shared tools are the repo's `tools/` (`../../tools/`), the shared Remotion components the `@gamma-film/kit` workspace (`../../kit`), the Python venv the repo's `.venv` (`../../.venv`). This film's recorders and their helpers are in `tools/record/`.

**The cut: `Notes169-zh` / `Notes169-en`** (`remotion/src/films/Notes.tsx`), 1:11, **music only, no narration**: on-screen words carry it (a caption per beat of the story and the drawn scenes' own titles), in Chinese or English (`remotion/src/strings/notes-<lang>.ts`); the recordings of Gamma keep its English interface. It is about Gamma as a place for notes: Markdown that renders as you type, Obsidian and Notion in and out, handwritten notes from Notability and GoodNotes that open and stay editable, AI that turns handwriting into LaTeX, rewrites a paragraph on a spoken request and transcribes recordings, and all of it open source and self-hosted.

The music is “Acoustic Upbeat Indie Corporate – Believer (short version)” by BreakzStudios (Pixabay, `audio/music/breakzstudios-acoustic-upbeat-indie-corporate-believer-short-version-537923.mp3`, 71.06 s, not in git): a steady acoustic groove at 132 bpm that runs at one level from 1.79 s and closes by itself from 67.2 s, so the film is the track, start to end, with no loop and no edit. `tools/music-bed.py` brings it to −15.1 LUFS (the intro's level; `audio/music/tracks.json`) and the film plays it at 0.9, as the intro's music-only cut plays its own. The grid (`audio/music/beatgrid.json`, `tools/analyze-music.py` with the anchors 1.79, 23.61, 41.79, 56.33) counts half-time beats of 0.909 s from 0.883 s; a bar (four quarter beats) starts at `bar(n) = beat(1 + 2n)` = 1.792 + 1.818·n s. Its sections (a novelty curve over chroma and band energy): the groove from 1.79, a new section at 23.61, a lift at 38.15 (brighter mids and highs to the end), 41.79, 49.06, 56.33, the close from 67.24. Every cut sits on a bar, and the story's turns on the sections.

| Time (bar) | Caption (zh) | Caption (en) | On screen |
|---|---|---|---|
| 0–9.06 (0–4) | 你的笔记，散落在各个 App 里 · 编辑要订阅，多设备同步也要订阅 | Your notes, scattered across apps · Pay to keep editing, pay to sync your devices | Drawn (`scenes/Hook.tsx`): note cards of three kinds (a handwritten page, a Markdown page, a page of blocks), each in its own app; padlocks drop on them (bar 1), each tagged with what holds that kind of app's notes: 订阅后才能继续编辑 / Subscribe to keep editing (the handwriting app), 多设备同步要订阅 / Sync across devices: subscribe (the Markdown app: Obsidian itself is free, its sync is the paid part), 数据锁在它的云上 / Your data lives on their cloud (the blocks app); the notes fly into one Gamma window (bar 3). |
| 9.06–19.97 (4–10) | 所见即所得的 Markdown 编辑 | Markdown that renders as you type | Real, `n1-markdown` (desktop card): a heading, **bold**, inline math, a `[[link]]`, a checked to-do with a ==highlight== and a display equation are typed into one block; each renders as the caret leaves its line; a click away renders the block whole. Typing plays at ~1.25×. |
| 19.97–23.61 (10–12) | 无损导入、导出 Obsidian 和 Notion | Obsidian and Notion, in and out, nothing lost | Drawn (`scenes/RoundTrip.tsx`): an Obsidian note (front matter, a callout, a wikilink, an embed, math, a task) and a Notion export go into Gamma and come back out; every line of the file out ticks against the file in. |
| 23.61–27.24 (12–14) | 在 Notability 导出 .ntb，直接分享到 Gamma | Export .ntb from Notability, share it to Gamma | Drawn on the iPad (`scenes/NotabilityScreen.tsx`): a handwritten note in a notes app (its own generic look; the name Notability in text, no logo); Export → File Format NTB → the share sheet → Gamma. |
| 27.24–38.15 (14–20) | 手写、文字、图片原样打开 · 继续编辑：擦除、旋转图片 · 也支持 GoodNotes | Handwriting, text and pictures, as they were · Keep editing: erase, turn a picture · GoodNotes too | Real, `n2-ntb-ipad` (the same iPad frame, the drawn screen crossfading into the recording): the shared `.ntb` opens the Notability review; Import; the summary (1 new page · 871 strokes · 8 pictures); the note in its notebook view, its typed text beside the pages; the eraser takes out a line under the pen (on its tap, 32.69, the caption changes); a finger turns a photo by its handle. |
| 38.15–45.42 (20–24) | AI 一键把手写公式转成 LaTeX | One click: handwritten math to LaTeX | Real, `n3-latex` (desktop card): the lasso around a handwritten equation (the generalized Rabi formula); its menu's More → Transcribe; the chat streams the LaTeX, rendered and as source, beside the ink; the camera moves in on it. |
| 45.42–52.70 (24–28) | 动动嘴，AI 帮你改写段落 | Say it, and AI rewrites the paragraph | Real, `n4-dictate-edit` (desktop card): a paragraph selected by a drag; the chat's mic listening; Stop, transcribe and send; the edit card with its word diff, Allow once; the paragraph becomes three bullet points. |
| 52.70–56.33 (28–30) | 录音自动转写成笔记 | Recordings, transcribed into notes | Real, `n5-transcribe` (desktop card): a lecture's recording card → its menu → Transcribe; the transcript lands under it as notes. |
| 56.33–63.61 (30–34) | 完全开源，自己部署 · 笔记再也不被付费软件绑架 | Open source, host it yourself · Your notes, never held hostage by paid software | Drawn (`scenes/OpenSource.tsx`): a terminal runs the README's `docker run … ghcr.io/tim4431/gamma`; Open source (AGPL-3.0) · Self-hosted (every device in sync, no subscription: they all use your server) · Your data; the opening's padlock opens (bar 32) and the formats the notes go out as (Markdown, Obsidian, Notability, PDF) fan out. |
| 63.61–71 (34–) | — | — | End card (`scenes/EndCard.tsx`): the mark, 你的笔记，永远属于你 / Notes that stay yours, gammapdf.com, the GitHub repo, the music credit; picture and music fade out from 69.2 s. |

Pacing: every hand-over a 0.5 s crossfade on a bar; camera moves 0.45 s, eased, and every stop holds; captions at the bottom, one at a time.

## Bilibili covers

`tools/make-bilibili-covers.py` (the shared `tools/covers.py`, the intro's look: paper, a three-line headline with its key words in amber, the picture on the right) writes `design/bilibili/cover-<name>.png` / `.svg` (lettering outlined) / `.editable.svg` (live text), each also as `-4x3` (1440 × 1080), and `out/bilibili/thumbnail-check.png` (all of them at 320 px):

- `cover-latex`: 手写公式 / 一键变 / LaTeX. The handwritten formula (the n3 take's strokes, `tools/record/rabi-ink.json`) flows through the Γ into the formula as KaTeX sets it (`design/bilibili/latex-rabi.png`, `node tools/render-latex.mjs`, Gamma's own KaTeX).
- `cover-ntb`: Notability / 免费开源 / 平替？ A `.ntb` file with handwriting goes into Gamma.
- `cover-lock`: 你的笔记 / 被订阅 / 绑架了？ An opened padlock, the formats the notes leave in under it.

No Notability or GoodNotes logo on any of them (the kit holds no licensed mark for either): the names are in words.

## Where things live in the code

- `remotion/src/timeline.ts`: the grid (`beat`, `bar`), the film's end and fade.
- `remotion/src/cut.ts`: every slot on its bar (`R`), the captions' times, the segments in order.
- `remotion/src/takes.ts`: each recording's edit list (which capture moment plays when, at what rate) and camera stops, keyed to the recorders' marks; retime a take here after recording it again.
- `remotion/src/NotesFilm.tsx`: the layers, the crossfades, the card and iPad framings, the captions, the music and the fade-out.
- `remotion/src/scenes/`: the drawn scenes. `remotion/src/strings/notes-zh.ts`, `notes-en.ts`: every word on screen.

## The recordings

Recorded on 2026-10-30 against a clean export of Gamma's `dev` branch at 705cdf9f (`git archive`, not the working checkout, which held uncommitted ink work), its frontend built into a scratch folder (`vite build --outDir <scratch>`), the backend run by Gamma's e2e harness on a free port with a throwaway data directory. The recorders take Gamma's root from `GAMMA_ROOT` (default `../gamma` beside this repo) and its build from `GAMMA_E2E_DIST`; an export needs `frontend/node_modules` and `backend/venv` (a junction to the checkout's will do):

```
GAMMA_ROOT=<gamma export> GAMMA_E2E_DIST=<its dist> node tools/record/<take>.mjs [--inspect]
../../.venv/Scripts/python ../../tools/sync-footage.py
../../.venv/Scripts/python tools/record/marksheet.py <take>   # footage/<take>/marks.png: a frame at each mark
```

`--inspect` runs a take without filming and leaves a screenshot per step. Each recorder writes `footage/<take>/frames/` and `timing.json` (its marks, the framing boxes, and what it verified after the take: the saved state, after a reload).

| Take | What it does | Verified |
|---|---|---|
| `n1-markdown` | desktop 1440 × 900 @2×, 130 %, Chat closed; types `BLOCKS` into one block (Enter is a new line; Enter on an empty list item ends the list), a `[[Bloch sphere]]` against a seeded page of that name | the block's Markdown (the link stored as the page's id), its rendering after a reload |
| `n2-ntb-ipad` | iPad 1194 × 834 @2×, touch, iPad Safari's UA, 100 %; the iPad app's host contract stubbed (`window.gammaNative` with `openFiles`; the `files` / `fileData` / `fileDone` replies serve the `.ntb`; `filesOpened` announces it), the exact path a file shared to the app takes (`frontend/src/transfers/openedFiles.js`); Import; the notebook view; the eraser with a pen (CDP, `pointerType: 'pen'`); a finger turns a photo by its rotate handle (CDP touch) | one page imported; one stroke fewer after the erase; the photo saved at −14°; after a reload |
| `n3-latex` | desktop, 115 %, Chat docked; off camera a Handwritten note and the equation written on it with a pen (`tools/record/rabi-ink.json`, from `handwriting.py`: Hershey single-stroke glyphs, `pip install Hershey-Fonts`); on camera the lasso, More, Transcribe | one request carrying the selection's picture; the strokes saved |
| `n4-dictate-edit` | desktop, 115 %, Chat docked; Chromium's fake microphone plays `dictation.wav`; drag-select, mic, Stop, transcribe and send, Allow once | the dictation uploaded; the edit a `selection` edit; the block holds the bullets after a reload |
| `n5-transcribe` | desktop, 130 %, Chat closed; a recording block seeded through the API (`lecture.webm` stored by `/api/upload-file`, named in the block's `recording`); its menu → Transcribe (the `transcribe` job) | one timed transcription; the transcript paragraphs under the recording, each with its `t0` |

- **The note.** `n2` imports `NTB_FILE`, by default Gamma's own test sample (`backend/tests/samples/notability/NTB Note Apr 26, 2026.ntb`, from nokcha0/Notability-notes-converter, **which states no licence**, and whose content is a feature test: “TEST Note”, a link to that repository, a photo of someone's dog). **Before publishing, record it again with a note of your own**: in Notability, a note's options → Export → File Format NTB, then `NTB_FILE=<that file> node tools/record/n2-ntb-ipad.mjs`. The recorder finds the eraser's line and the photo from the sample's layout (`erased`: the wide line under the title; `.pagePicture` first), so a new note may need those two picks adjusted.
- **The AI takes use a scripted model** (`tools/record/mock/notes-model.mjs`, an OpenAI-compatible server on 127.0.0.1 connected as an Other service): Gamma's own requests, tools, approval card, edit, dictation upload and transcript job run for real; only the model's words and the transcriptions' text are written in advance. The model chip reads “scripted-notes”. The speech (`dictation.wav`, `lecture.webm`, from `tools/record/speech-audio.py`) is Windows' offline speech synthesizer: the film plays no sound from a take, the voices only move Gamma's live waveforms and give the recording real audio. Before publishing, these takes can be recorded with a real model by connecting one in place of the mock.
- **What Gamma does not do.** OneNote has no importer in Gamma (only Notability and GoodNotes, and Markdown from Obsidian and Notion), so the film names GoodNotes beside Notability and no other app.

## Pipeline

| Step | Command (this folder) | Output |
|---|---|---|
| Music grid | `../../.venv/Scripts/python ../../tools/analyze-music.py "audio/music/<track>.mp3" --end 71 --fade 3.8 --anchors 1.79,23.61,41.79,56.33` | `audio/music/beatgrid.json`, `energy.png` |
| Speech, handwriting | `../../.venv/Scripts/python tools/record/speech-audio.py`, `tools/record/handwriting.py` | `footage/n4-dictate-edit/dictation.wav`, `footage/n5-transcribe/lecture.webm` + `lecture.json`; `tools/record/rabi-ink.json` |
| Footage | `node tools/record/<take>.mjs` (env above) | `footage/<take>/frames/`, `timing.json` |
| Sync | `../../.venv/Scripts/python ../../tools/sync-footage.py` | `remotion/public/footage/`, `remotion/src/data/shots.json`, `beatgrid.json` |
| Music | `../../.venv/Scripts/python ../../tools/music-bed.py` | `remotion/public/audio/music/believer.wav` |
| Preview | `cd remotion && npm run studio` | — |
| Render | `cd remotion && npx remotion render Notes169-zh ../out/notes-169-zh.mp4 --codec h264 --crf 17` (and `Notes169-en`) | `out/` |
| Master | `../../.venv/Scripts/python ../../tools/master.py out/notes-169-<lang>.mp4` | `out/notes-169-<lang>.master.mp4` (−14 LUFS) |
| Check | `../../.venv/Scripts/python ../../tools/contact.py out/notes-169-zh.master.mp4 --n 24 --cols 6 --out out/sheet-zh.png` | contact sheet |
