# Gamma PDF — introductory film

This film's folder (`videos/intro`). Run every command below from here: the shared tools are the repo's `tools/` (`../../tools/`), the shared Remotion components the `@gamma-film/kit` workspace (`../../kit`), the Python venv the repo's `.venv` (`../../.venv`). This film's own tools are in `tools/`: the recorders (`tools/record/`), the Zotero export, the voice auditions and the Bilibili covers (`tools/make-bilibili-covers.py`, in `design/bilibili/`, Chinese and, for the ring question, English: `cover-b-ring-question-en`). The music bed's settings are `audio/music/tracks.json`.

**Current cut: `Story169-en`** (`remotion/src/films/Story.tsx`), 1:32, narrated (male voice, edge-tts `en-US-AndrewMultilingualNeural`), captions that follow the voice; music and picture fade out from 90.2 s and are silent and blank by 92.0 s, as the piano closes. **`Story169-zh`** is the same picture in Chinese: its own script (written in Chinese, not translated line by line), voice (IndexTTS-2.5, a local open model from bilibili, reading every line in the voice of a short Yunxi clip, `voices/yunxi.wav` at the repo root: chosen by ear over edge-tts Yunxi and Yunyang, Qwen3-TTS and VoxCPM2; `tools/tts.py --engine indextts`, the model in `.tts/index-tts` at the repo root; every line read at one rate, 7 syllables a second, and its pauses set by the script's punctuation, each mark found in the take by Whisper's word timings: 0.45 s at a `|` caption break, 0.2 s at a comma, none where the script has no mark), captions and on-screen words (`remotion/src/strings/story-zh.ts`); the recordings of Gamma keep its English interface. `Story169-en-music` / `Story169-zh-music` are the cuts with music only and the same captions. The music is “Minimal Piano” by leberch (Pixabay, `audio/music/leberch-minimal-piano-590996.mp3`); the cuts keep the beat grid of the film's first track (HOYO-MiX's “Caged Wings”, up to v14; `remotion/src/data/beatgrid.json`), the piano has its own (72.5 bpm). Earlier cuts are in the history: the 47 s story cut at tag `v9`, the recording-based 47 s `Hero169-en` (with its plan, `PLAN.md`) at `v10`, the whole-track version at `v3`.

| Time | Narration (en) | Narration (zh) | On screen |
|---|---|---|---|
| 0–12 s | Ever had this happen? You read a paper, ask AI, and save the answer in your notes. A week later, where's that AI chat? Sounds familiar? | 你有没有过这样的经历？读论文，截图问 AI，再把回答存进笔记。过了一周，那段 AI 对话去哪了？似曾相识？ | Drawn, "the lost answer": seven papers rain in and pile up; one opens and a sentence is highlighted; three screenshots of it (Ctrl+C each) are pasted into a chat (Ctrl+V) with a question; the answer is copied (Ctrl+C) into a notes app (Ctrl+V, on the 6.42 beat); a week later (a tag over the search) a search across the apps finds nothing, the trail breaks, the apps fall into a pile. |
| 12–18.4 s | Meet Gamma PDF. Papers, notes, and chat sessions, all linked. | 试试 Gamma PDF。论文、笔记和 AI 对话，全都连在一起。 | Drawn: the pile lands as one Gamma window and holds; the sentence links to the note quoting it, the AI answer's p. 2 to the line it cites; it grows into the real app. |
| 18.4–25.8 s | Paste a link to a paper. Gamma downloads the PDF, and fetches the metadata. | 贴上论文链接，Gamma 自动下载 PDF，标题、作者、期刊也一并补全。 | Real, `f13-paste-nature`: + → the paper's Nature link → Gamma downloads the PDF from nature.com and the DOI lookup fills the title, authors, journal, year, volume and pages; the pointer moves little (a short glide to +, a short hop to (i)) and the record holds about 3 s. |
| 25.8–48 s | Ask about any text or figure. The answer cites the page. Click a highlight, and ask about the papers it cites. Gamma reads them, and answers your questions. Every step is shown, and you never leave the page. | 选中文字或图表，直接提问。回答会注明出处页码。点一下高亮，就能追问它引用的论文。Gamma 会阅读这些论文，再回答你的问题。每一步都看得见，不用离开这一页。 | Real, `f11-ai-demo`: the first frame holds about 1.2 s (the eye finds the paper and the chat), then a figure asked about, the cited answer, one click back (the cited passage holds 1 s); a highlighted claim citing refs 3–5: three searches and three arXiv fetches, a comparison table, every step expanded, held about 4 s into the notes. |
| 48–59 s | In your notes, equations render as you type. AI can help edit your notes, too. | 在笔记里写公式，所见即所得。支持AI原生编辑，提升效率。 | Real, `f12-notes-flow`: the formula editor, then the AI writes the slide's equation into the note after Allow. |
| 59–67.3 s | Add a page and sketch out an idea. Work together with others in real time. | 添一页，随手画下你的想法。还能多人实时协作。 | iPad, `f10-ipad-page`: `/note` turns a new block into a handwritten note, the pen draws the Rabi curve; then on the same iPad, `f15-collab-ipad`: Maya and Sam type while a finger sizes the pasted picture (a touch drag; a grey dot shows the touch), 3.7 s. |
| 67.3–77.5 s | It works with the apps you already use. Bring in your whole Zotero library. | 支持与常用笔记工具互相导入。可以直接导入 Zotero 文献库。 | Zotero, Obsidian, Logseq, Notion and the formats; real, `f14-zotero-import`: a Zotero RDF export (`tools/make-zotero-export.py`, ten real papers; the first one's PDF carries three highlights made in Zotero, with comments, embedded as the export's "Include Annotations" does) imported: the review, Import to library, the library with three new folders and the papers' labels; a double-click opens the first paper: its PDF with the highlights in Zotero's colours, and beside it their comments and its note. |
| 77.5–82.1 s | With Gamma, AI agents can read your library, too. | 通过 Gamma mcp，AI 助手也能读取你的文献库。 | ChatGPT asking Gamma over MCP while Gamma searches and reads. |
| 82.1–85.8 s | It's free and open source, and you can host it yourself. | 免费、开源，还能自己部署。 | A light terminal runs `docker run … ghcr.io/tim4431/gamma`; Free · Open source (AGPL-3.0) · Self-hosted, each as the voice says it. |
| 85.8–92 s | Read papers, keep what you learn. Gamma PDF. | 读懂论文，留住所学。Gamma PDF。 | End card: the mark, the tagline, Available on, gammapdf.com and the GitHub repo, the music credit, each easing in unhurried; it fades out from 90.2 s. |

Pacing: the narration leads; each sentence starts on what it describes and has a pause of at least 0.45 s before the next. Camera moves take 0.45 s and every stop holds. Every cut is the same 0.5 s crossfade, with no camera move before, during or after and nothing scaling: the outgoing shot plays on under the incoming one, each in its own framing (a cut inside a take holds its last frame as it fades); the scenes are fully laid out on their first frame. From the AI's second question to the cut to the notes the camera holds one framing. In `f11-ai-demo` pointer moves play at 1.15× and streamed answers at 2× (an anchor's `rate`).

The six takes in the film were recorded on 2026-10-05 against a build of Gamma's `dev` branch at 3894fcb3 (with the iPad editing bar; the iPad takes at a 100% interface size, so the slash menu fits above the bar), built into a scratch folder (`vite build --outDir <scratch>`, leaving `frontend/dist` alone) and passed as `GAMMA_E2E_DIST`.

**The AI shots (`f11-ai-demo`, `f12-notes-flow`) were recorded with a scripted model** (`tools/record/mock/*.mjs`): Gamma's own tools ran for real (three live paper searches and three arXiv fetches run as batches, the note edit with its approval card); only the model's words were written in advance, each claim checked against the text Gamma fetched for that paper. The model chip reads "demo-model" / "scripted-notes". Before publishing, re-record them with a real model:

```
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f11-ai-demo.mjs
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f12-notes-flow.mjs
../../.venv/Scripts/python ../../tools/sync-footage.py   # then re-render; the edit is keyed to the recorders' marks
```

App and platform marks are the ones Gamma itself ships (the repo's `tools/gen-brands.py`, into the shared kit: Simple Icons, CC0; Zotero's app icon; gammapdf.com's download-button paths).

Captions always sit at the bottom.

**Narration.** The script is `beats/story-92s.csv`: start time, what is on screen, the English line, and the Chinese line with its own start where its words need one (`t_zh`); `|` marks a caption break, `[+18%]` a line's own rate. It reads as one story: exploring a new field, the answer that gets lost between apps, Gamma (papers, notes and chats linked), adding a paper, the AI reading with you, notes, iPad, collaboration, the other apps and agents, free and self-hosted, the tagline and the name. Generate and sync it:

```
../../.venv/Scripts/python ../../tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural --rate +8% --lead 0 --gap 0.45 --tail 0.05 --end 92 --beats beats/story-92s.csv --out audio/vo/story-en
../../.venv/Scripts/python ../../tools/tts.py --lang zh --engine indextts --ref ../../voices/yunxi.wav --cps 7.0 --break-pause 0.45 --comma-pause 0.2 --lead 0 --gap 0.45 --tail 0.05 --end 92 --beats beats/story-92s.csv --out audio/vo/story-zh
../../.venv/Scripts/python ../../tools/sync-footage.py
../../.venv/Scripts/python ../../tools/music-bed.py   # the music for the narrated cuts
```

`fit.md` in `audio/vo/story-<lang>/` shows each line's window and slack (the run fails if a line overruns). The captions are the narration's own pieces, timed from its word boundaries (`lines.json`); a caption shows the line exactly as the script writes it (only the `|` breaks go); the end card carries none. The script's words are the author's: tools change only its times, in place (`tools/set-times.py`). `tools/music-bed.py` prepares every track (its `TRACKS`): the piano track is 84 s, so one passage of 12 of its beats (23.96–33.89 s, two places that sound alike) plays twice, with an 80 ms crossfade on the beat, which makes it 94 s and puts its own close under the film's fade-out; it is brought to −15.1 LUFS over the film (+1.5 dB), the level the first track had. The music does not duck: it holds one level under the voice and between its lines. Under a voice it is `piano-bed.wav` (`tools/music-bed.py`: the piano with a static −5 dB dip around 2.5 kHz, where the words live) at 0.42; the music-only cuts play `piano.wav` at 0.9. Every narration is brought to −21 LUFS (`tts.py --loudness`, peaks limited to −1 dBFS), so both voices sit the same over the music.

The MCP scene is drawn, not recorded: the user guide says any MCP client can search and read the library (Codex and Claude Code have the plugin); ChatGPT reaches it as a custom MCP connector.

Clicks in the recordings get an amber ripple (positions found by `tools/find-clicks.py`, which locates the capture's arrow cursor at each click mark). Segments, takes and camera framings: `remotion/src/story/segments.ts`; the story cut's timing: `remotion/src/story/real.ts`.

Edit list and camera: `remotion/src/story/real.ts`. Text: `remotion/src/strings/story-en.ts`, `story-zh.ts`. Output: `out/story-169-en.master.mp4`, `out/story-169-zh.master.mp4`.


## Pipeline

| Step | Command (repo root unless noted) | Output |
|---|---|---|
| Music grid | `python ../../tools/analyze-music.py "audio/music/<track>.mp3" --end 47 --anchors 11.03,22.11,33.18,44.26` (Gamma's backend venv; the whole track's analysis in `audio/music/full/` keeps the same period and phase to 1:32) | `audio/music/beatgrid.json`, `energy.png` |
| Narration | `../../.venv/Scripts/python ../../tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural … --end 92 --beats beats/story-92s.csv --out audio/vo/story-en` (and `--lang zh --engine indextts --ref ../../voices/yunxi.wav --cps 7.0 --break-pause 0.45 --comma-pause 0.2 … --out audio/vo/story-zh`; IndexTTS needs `uv` and ffmpeg on PATH) | `audio/vo/<dir>/` (vo.wav, words.json, lines.json, envelope.json, fit.md) |
| Footage | `node tools/record/<shot>.mjs` (needs Gamma's private build and demo export; see [footage/SHOTLIST.md](footage/SHOTLIST.md)) | `footage/<shot>/frames/`, `timing.json` |
| Sync | `../../.venv/Scripts/python ../../tools/sync-footage.py` | `remotion/public/footage/`, `remotion/src/data/*.json` |
| Preview | `cd remotion && npm run studio` | — |
| Music bed | `../../.venv/Scripts/python ../../tools/music-bed.py` | `remotion/public/audio/music/piano.wav`, `piano-bed.wav` |
| Render | `cd remotion && npx remotion render Story169-en ../out/story-169-en.mp4 --codec h264 --crf 17` (and `Story169-zh ../out/story-169-zh.mp4`) | `out/` |
| Master | `../../.venv/Scripts/python ../../tools/master.py out/story-169-<lang>.mp4` | `out/story-169-<lang>.master.mp4` (−14 LUFS) |
| Check | `../../.venv/Scripts/python ../../tools/contact.py out/story-169-en.master.mp4 --n 24 --cols 6 --out out/sheet.png` | contact sheet |

`.venv` (at the repo root) is the repo's venv (edge-tts, numpy, imageio-ffmpeg, Pillow). Node 24
via fnm; `npm install` once at the repo root (npm workspaces: this film's `remotion/` and the kit).

## Where things live in the code

- `remotion/src/timeline.ts`: the beat grid and the film's end and fade.
- `remotion/src/story/real.ts`: the cut: every scene's start on the beat, the takes, the narration per language.
- `remotion/src/story/segments.ts`: the takes (which capture moment shows when) and their camera framings.
- `remotion/src/story/StoryFilm.tsx`: the film's layers, the captions, the music and the fade-out.
- `remotion/src/story/`: the drawn scenes (the intro, the Gamma window, connections, MCP, free, end card).
- `remotion/src/strings/story-en.ts`, `story-zh.ts`: the words drawn on screen.

An anchor either holds just before an event so it lands on its beat, or cuts a
wait; a take may play faster (an anchor's `rate`). Camera moves are short and
eased, and every stop holds.
