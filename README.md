# Gamma PDF — introductory film

**Current cut: `Story169-en`** (`remotion/src/films/Story.tsx`), 1:32, narrated (male voice, edge-tts `en-US-AndrewMultilingualNeural`), captions that follow the voice; music and picture fade out from 89.6 s and are silent and blank by 92.0 s, just before the track's outro. **`Story169-zh`** is the same picture in Chinese: its own script (written in Chinese, not translated line by line), voice (edge-tts `zh-CN-YunxiNeural`), captions and on-screen words (`remotion/src/strings/story-zh.ts`); the recordings of Gamma keep its English interface. `Story169-en-music` / `Story169-zh-music` are the cuts with music only and the same captions. Earlier cuts are in the history: the 47 s story cut at tag `v9`, the recording-based 47 s `Hero169-en` (with its plan, `PLAN.md`) at `v10`, the whole-track version at `v3`.

| Time | Narration (en) | Narration (zh) | On screen |
|---|---|---|---|
| 0–14.7 s | When you're exploring a new field, you read paper after paper. Read a paper. Ask a chatbot. Paste the answer into your notes. A week later, you need that answer again. Now, where did it go? Sound familiar? | 刚接触一个新领域，论文一篇接一篇。读论文，截图问 AI，再把回答贴进笔记。一周后，又要用这个回答。可它去哪了？是不是很熟悉？ | Drawn, "the lost answer": papers rain in and pile up; one opens and a sentence is highlighted; three screenshots of it (Ctrl+C each) are pasted into a chat (Ctrl+V) with a question; the answer is copied (Ctrl+C) into a notes app (Ctrl+V, on the 8.27 hit); a calendar flips a week, a search across the apps finds nothing, the trail breaks, the apps fall into a pile. |
| 14.7–20.3 s | Meet Gamma PDF. Papers, notes, and chat sessions, all linked. | 认识一下 Gamma PDF。论文、笔记和 AI 对话，全都连在一起。 | Drawn: the pile lands as one Gamma window and holds; the sentence links to the note quoting it, the AI answer's p. 2 to the line it cites; it grows into the real app. |
| 20.3–28.6 s | Paste a link to a paper. Gamma downloads the PDF, and fetches the metadata. | 贴上论文链接，Gamma 自动下载 PDF，标题、作者、期刊也一并补全。 | Real, `f13-paste-nature`: + → the paper's Nature link → Gamma downloads the PDF from nature.com and the DOI lookup fills the title, authors, journal, year, volume and pages. |
| 28.6–48 s | Ask about any text or figure. The answer cites the page. Click a highlight, and ask about the papers it cites. Gamma reads them, and answers your questions. Every step is shown, and you never leave the page. | 选中文字或图表，直接提问。回答会注明出处页码。点一下高亮，就能追问它引用的论文。Gamma 会逐篇读完，再回答你的问题。每一步都看得见，不用离开这一页。 | Real, `f11-ai-demo`: a figure asked about, the cited answer, one click back (the cited passage holds 2 s); a highlighted claim citing refs 3–5: three searches and three arXiv fetches, a comparison table, every step expanded. |
| 48–59 s | In your notes, equations render as you type, also with AI-native editing. | 笔记里的公式，所见即所得，AI 也能直接帮你改笔记。 | Real, `f12-notes-flow`: the formula editor, then the AI writes the slide's equation into the note after Allow. |
| 59–69.2 s | Add a page, and draw on it, and collaborate with others in real time. | 加一页，拿笔就画。还能多人实时协作。 | iPad: `/page`, the pen draws the Rabi curve; edit together. |
| 69.2–78.4 s | It works with the apps you already use. Bring in your whole Zotero library. Collections become folders, and tags become labels. | 常用的工具，它都能接上。Zotero 文献库，整个导进来。分类变成文件夹，标签也原样保留。 | Zotero, Obsidian, Logseq, Notion and the formats; real, `f14-zotero-import`: a Zotero RDF export (`tools/make-zotero-export.py`, ten real papers) imported: the review, then the library with three new folders and the papers' labels. |
| 78.4–84 s | With Gamma, AI agents can read your library, too. | 通过 Gamma，AI 智能体也能读你的文献库。 | ChatGPT asking Gamma over MCP while Gamma searches and reads. |
| 84–87.6 s | It's free and open source, and you can host it yourself. | 免费、开源，还能自己部署。 | A light terminal runs `docker run … ghcr.io/tim4431/gamma`; Free · Open source (AGPL-3.0) · Self-hosted, each as the voice says it. |
| 87.6–92 s | Read papers, keep what you learn. Gamma PDF. | 读懂论文，留住所学。Gamma PDF。 | End card: the mark, the tagline, Available on, gammapdf.com and the GitHub repo, the music credit; it fades out. |

Pacing: the narration leads; each sentence starts on what it describes and has a pause of at least 0.45 s before the next. Camera moves take 0.45 s, card crossfades 0.4 s, and every stop holds. In `f11-ai-demo` pointer moves play at 1.15× and streamed answers at 2.2× (an anchor's `rate`).

`f14-zotero-import` was recorded over a read-only copy of the current `frontend/dist` (the readme-media build predates the import review's folder format); every other take uses the readme-media build.

**The AI shots (`f11-ai-demo`, `f12-notes-flow`) were recorded with a scripted model** (`tools/record/mock/*.mjs`): Gamma's own tools ran for real (three live paper searches and three arXiv fetches run as batches, the note edit with its approval card); only the model's words were written in advance, each claim checked against the text Gamma fetched for that paper. The model chip reads "demo-model" / "scripted-notes". Before publishing, re-record them with a real model:

```
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f11-ai-demo.mjs
GAMMA_E2E_DIST='D:/Codes/Github/gamma/artifacts/readme-media/dist' GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=<key> node tools/record/f12-notes-flow.mjs
.venv/Scripts/python tools/sync-footage.py   # then re-render; the edit is keyed to the recorders' marks
```

App and platform marks are the ones Gamma itself ships (`tools/gen-brands.py`: Simple Icons, CC0; Zotero's app icon; gammapdf.com's download-button paths).

Captions always sit at the bottom; each scene change gets a 0.27 s warm-white flash over the crossfade.

**Narration.** The script is `beats/story-92s.csv`: start time, what is on screen, the English line, and the Chinese line with its own start where its words need one (`t_zh`); `|` marks a caption break, `[+18%]` a line's own rate. It reads as one story: exploring a new field, the answer that gets lost between apps, Gamma (papers, notes and chats linked), adding a paper, the AI reading with you, notes, iPad, collaboration, the other apps and agents, free and self-hosted, the tagline and the name. Generate and sync it:

```
.venv/Scripts/python tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural --rate +8% --lead 0 --gap 0.45 --tail 0.05 --end 92 --beats beats/story-92s.csv --out audio/vo/story-en
.venv/Scripts/python tools/tts.py --lang zh --voice zh-CN-YunxiNeural --rate +5% --lead 0 --gap 0.45 --tail 0.05 --end 92 --beats beats/story-92s.csv --out audio/vo/story-zh
.venv/Scripts/python tools/sync-footage.py
.venv/Scripts/python tools/music-bed.py   # the music for the narrated cuts
```

`fit.md` in `audio/vo/story-<lang>/` shows each line's window and slack (the run fails if a line overruns). The captions are the narration's own pieces, timed from its word boundaries (`lines.json`); Chinese captions drop the sentence punctuation, as Chinese subtitles do; the end card carries none. The music does not duck: it holds one level under the voice and between its lines. Under a voice it is `track-bed.wav` (`tools/music-bed.py`: the track with a static −5 dB dip around 2.5 kHz, where the words live) at 0.42; the music-only cuts play the track at 0.9. The Chinese voice gets +1.3 dB to match the English one.

The MCP scene is drawn, not recorded: the user guide says any MCP client can search and read the library (Codex and Claude Code have the plugin); ChatGPT reaches it as a custom MCP connector.

Clicks in the recordings get an amber ripple (positions found by `tools/find-clicks.py`, which locates the capture's arrow cursor at each click mark). Segments, takes and camera framings: `remotion/src/story/segments.ts`; the story cut's timing: `remotion/src/story/real.ts`.

Edit list and camera: `remotion/src/story/real.ts`. Text: `remotion/src/strings/story-en.ts`, `story-zh.ts`. Output: `out/story-169-en.master.mp4`, `out/story-169-zh.master.mp4`.


## Pipeline

| Step | Command (repo root unless noted) | Output |
|---|---|---|
| Music grid | `python tools/analyze-music.py "audio/music/<track>.mp3" --end 47 --anchors 11.03,22.11,33.18,44.26` (Gamma's backend venv; the whole track's analysis in `audio/music/full/` keeps the same period and phase to 1:32) | `audio/music/beatgrid.json`, `energy.png` |
| Narration | `.venv/Scripts/python tools/tts.py --lang en --voice en-US-AndrewMultilingualNeural … --end 92 --beats beats/story-92s.csv --out audio/vo/story-en` (and `--lang zh --voice zh-CN-YunxiNeural … --out audio/vo/story-zh`) | `audio/vo/<dir>/` (vo.wav, words.json, lines.json, envelope.json, fit.md) |
| Footage | `node tools/record/<shot>.mjs` (needs Gamma's private build and demo export; see [footage/SHOTLIST.md](footage/SHOTLIST.md)) | `footage/<shot>/frames/`, `timing.json` |
| Sync | `.venv/Scripts/python tools/sync-footage.py` | `remotion/public/footage/`, `remotion/src/data/*.json` |
| Preview | `cd remotion && npm run studio` | — |
| Music bed | `.venv/Scripts/python tools/music-bed.py` | `remotion/public/audio/music/track.mp3`, `track-bed.wav` |
| Render | `cd remotion && npx remotion render Story169-en ../out/story-169-en.mp4 --codec h264 --crf 17` (and `Story169-zh ../out/story-169-zh.mp4`) | `out/` |
| Master | `.venv/Scripts/python tools/master.py out/story-169-<lang>.mp4` | `out/story-169-<lang>.master.mp4` (−14 LUFS) |
| Check | `.venv/Scripts/python tools/contact.py out/story-169-en.master.mp4 --n 24 --cols 6 --out out/sheet.png` | contact sheet |

`.venv` is this repo's venv (edge-tts, numpy, imageio-ffmpeg, Pillow). Node 24
via fnm.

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
