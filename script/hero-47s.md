# Hero film script: 47 s, music-locked, English + Chinese

The film is locked to the first 47 s of 笼中鸟 *Caged Wings* (65 BPM, beat
0.923 s; grid in `audio/music/beatgrid.json`). Narration never moves a
beat: a line that does not fit its window is shortened or sped up by at
most 15 %. Captions are the headline layer and carry the film muted;
narration explains. Chinese lines are written, not translated, to the same
windows.

Window = line start (row t_in − 0.25 s) to 0.30 s before the next line.
`tools/tts.py` measures every line and writes `audio/vo/<lang>/fit.md`.

| # | Window (s) | Avail | Caption EN | Caption ZH | VO EN (words) | VO ZH (chars) |
|---|---|---|---|---|---|---|
| 00 | 0.00–1.55 | 1.6 | — | — | Highlight a sentence. (3) | 划一句话， (4) |
| 01 | 1.55–3.40 | 1.9 | **A highlight is a note.** | **划线即笔记** | It's already a note. (4) | 它已经是一条笔记。 (8) |
| 02 | 3.40–7.71 | 4.3 | Live math | 公式实时渲染 | LaTeX renders as you type. (5) | LaTeX 边写边渲染。 (6) |
| 03 | 8.01–11.41 | 3.4 | **Notes and papers never drift apart.** (from 9.19) | **笔记与论文永不脱节** | Click it: the paper jumps back. (6) | 点一下，论文跳回原句。 (9) |
| 04 | 11.71–14.18 | 2.5 | — | — | Paste a link. (3) | 粘贴一个链接， (6) |
| 05 | 14.48–18.79 | 4.3 | **Paste a link. Filed.** (from 16.57) | **粘贴链接，自动归档** | The PDF, the metadata, the folder: filed. (7) | PDF、元数据、文件夹，一步归档。 (12) |
| 06 | 19.09–21.56 | 2.5 | Ask about a figure. | 问它一张图 | Ask about a figure. (4) | 问它一张图， (5) |
| 07 | 21.86–28.02 | 6.2 | Answers cite the page. | 答案标注页码 | Answers cite the page. (4) | 回答标注页码。 (6) |
| 08 | 28.32–28.95 | 0.6 | — | — | The agent finds follow-up papers, (5) | 让它去找后续论文—— (7) |
| 09 | 29.25–32.64 | 3.4 | **It asks before it saves anything.** | **保存前先问你** | and asks before saving. (4) | 保存前，它会先问你。 (8) |
| — | 32.27–33.19 | — | **AI that lives in your library.** | **AI 就在你的文库里** | — | — |
| 10 | 33.86–36.33 | 2.5 | — | — | On the iPad, ink is a note too. (7) | iPad 上落笔，笔迹也是笔记。 (10) |
| 11 | 36.63–39.10 | 2.5 | **Any device. Offline copies sync.** | **任何设备，离线同步** | Any device. Offline copies sync. (5) | 任何设备，离线副本自动同步。 (12) |
| 12 | 39.40–40.02 | 0.6 | **One Docker command.** | **一条 Docker 命令** | One Docker command, on your own server. (7) | 一条 Docker 命令，跑在你自己的服务器上。 (16) |
| 13 | 40.32–40.95 | 0.6 | Your files. Your server. | 数据就在你手里 | Your data: files in one folder. (6) | 数据就是一个文件夹里的文件。 (12) |
| 14 | 41.25–43.72 | 2.5 | **Free · open source · AGPL** | **免费 · 开源 · AGPL** | Free, open source. (3) | 免费、开源。 (4) |
| 15 | 44.02–44.64 | 0.6 | — | — | Gamma PDF. (2) | Gamma PDF： (0) |
| 16 | 44.94–47.00 | 2.1 | **Read papers. Keep what you learn.** | **读论文，留住所学。** | Read papers. Keep what you learn. (6) | 读论文，留住所学。 (8) |

Known tight spots (the fit check will confirm): lines 08, 12, 13 and 15
have windows under a second because the next line follows on the next
beat. Fix in this order: merge 08 + 09 into one line starting at 28.32
("The agent finds follow-up papers and asks before saving." / 「让它去找后续论文，保存前先问你。」),
merge 12 + 13 starting at 39.40 ("One Docker command on your own server; your data is files in one folder." / 「一条 Docker 命令跑在你的服务器上，数据就是一个文件夹里的文件。」),
and merge 15 + 16 starting at 44.02 ("Gamma PDF. Read papers. Keep what you learn." / 「Gamma PDF：读论文，留住所学。」).
The CSV keeps them split so each beat row shows its own cue; `tts.py`
treats consecutive rows whose text ends without a period as one line
(todo in the script; until then, merge by hand in the CSV).

Totals: EN 75 words over about 32 s of speech (2.3 words/s, comfortable);
ZH 118 characters (about 3.7 chars/s, comfortable).

Voices (edge-tts names; confirm with `--list-voices`): EN
`en-US-AndrewNeural` (warm male) or `en-US-AvaNeural` (female); ZH
`zh-CN-YunxiNeural` (male) or `zh-CN-XiaoxiaoNeural` (female). Pick one
gender for both languages so the two versions feel like one campaign.

Small print (bottom-left, only where true): at 19.3 s "Anthropic · OpenAI ·
or sign in with ChatGPT" / 「Anthropic · OpenAI · 或用 ChatGPT 账号登录」; at
34.1 s "iPad: Safari web app" / 「iPad：Safari 网页应用」; at 39.7 s the full
command exactly as in the README.

Truth check: every claim above is in the README or the user guide:
highlight → block; live KaTeX; click → jump; arXiv / DOI fetch, metadata,
folders; Ctrl+drag a figure; page citations; agent search / save with
approval cards; Pencil ink as a block; position follows the account;
offline copies sync; one docker command; files in one folder; AGPL; export
to Obsidian / Logseq / Zotero (shown as arrows, not spoken).

## English narration as built (2026-09-30)

Voice `en-US-AndrewNeural` (edge-tts), rate +0 % except the closing line (+12 %). Every line fits its window (`audio/vo/en/fit.md`). LaTeX is spelled "Lay-tek" for the voice only. Where this table and the draft table above differ, this one is what the film uses.

| # | Starts (s) | Spoken (s) | Line |
|---|---|---|---|
| 00 | 0.00 | 0.83 | Highlight a sentence. |
| 01 | 1.55 | 0.80 | It's already a note. |
| 02 | 3.40 | 1.41 | LaTeX renders as you type. |
| 03 | 8.01 | 1.73 | Click it: the paper jumps back. |
| 04 | 11.71 | 0.58 | Paste a link. |
| 05 | 14.48 | 3.20 | The PDF, the metadata, the folder: filed. |
| 06 | 19.09 | 0.79 | Ask about a figure. |
| 07 | 21.86 | 1.13 | Answers cite the page. |
| 08 | 28.32 | 3.24 | The agent finds follow-up papers and asks before saving. |
| 09 | 33.86 | 1.98 | On the iPad, ink is a note too. |
| 10 | 36.63 | 2.26 | Any device. Offline copies sync. |
| 11 | 39.40 | 3.52 | One Docker command on your own server. Free and open source. |
| 12 | 44.02 | 2.72 | Gamma PDF: read papers, keep what you learn. |

---

## 9:16 vertical (same 47 s, same audio master)

The desktop UI does not fit a phone frame. Three framing tactics, chosen per
beat: (a) crop + camera follow on the 2880 × 1800 footage; (b) caption in the
top third, cropped app in the bottom two thirds; (c) the iPad / phone
footage, which is portrait already. Captions ≥ 40 px, Noto Sans SC for ZH.

| t | Beat | Framing |
|---|---|---|
| 0–11 | highlight → block; equation; click → jump | (a) tight on the sentence, pan right to the block, back on the click |
| 11–19 | paste link; burst; filed | (b) library rows cropped to the new row |
| 19–33 | figure → chat; answer; approval; pages land | (b) chat panel fills the bottom two thirds |
| 33–39 | iPad ink; phone | (c) |
| 39–44 | terminal; folder; exports | built, portrait layout |
| 44–47 | fold; lockup | built |

## 15 s teaser (optional, 16:9)

Music 0–15 s: the intro's big hit at 8.27 s is the logo reveal. 0–4 hook
(highlight → block, hold) · 4–8.27 click → the PDF jumps · 8.27 fold into
the mark · 8.27–13 lockup + URL · 13–15 fade. One VO line at 9 s: "Gamma
PDF. Read papers. Keep what you learn." / 「Gamma PDF：读论文，留住所学。」

## Clip series (15–25 s each; `films/Clip.tsx`; music optional, a quiet
loop from the intro)

| Clip | Footage | Caption EN / ZH | One-line VO EN / ZH |
|---|---|---|---|
| ask-figure | F3 | Ask about a figure. Answers cite the page. / 问图，答案标注页码 | Drag a figure into the chat. The answer cites the page; one click takes you there. / 把图拖进对话框，回答标注页码，一点即达。 |
| search | F5 | Search every PDF and note. / 全库全文搜索 | "3000" finds "3,000-qubit" across a line break; Ctrl+P jumps anywhere, typos forgiven. / 搜 3000 能找到跨行的 3,000-qubit；Ctrl+P 跳到任何页面，拼错也行。 |
| mcp | F8 | @Gamma from Claude Code or Codex / 在 Claude Code 里 @Gamma | Your assistant can read your library: papers, notes, highlights. Read-only, for the workspace you approve. / 让你的 AI 助手读你的文库：论文、笔记、高亮，只读，只开放你授权的工作区。 |
| paste-link | F2 | Paste a link. Filed. / 粘贴链接，自动归档 | arXiv, DOI or a publisher page: the PDF, the metadata and the folder, in one paste. / arXiv、DOI 或期刊页面：PDF、元数据、文件夹，一次粘贴。 |
| collab | demo-collab recorder | Edit together. / 一起编辑 | A shared lab library: two people in the same page, cursors live, edits merge. / 课题组共享文库：两人同页编辑，光标实时，改动自动合并。 |
| translate | F9 | Translate a page in place. / 原位翻译整页 | Redraw a page in your language, figures untouched. Free, no setup. / 把整页重绘成你的语言，图表不动。免费，零配置。 |
| pencil | F4 | Ink is a note. / 笔迹即笔记 | Circle a claim with the Pencil. The stroke is a block, linked to its place on the page. / 用 Pencil 圈出一个结论，这一笔就是一条笔记，链接回原文位置。 |

## Post copy

**X (hero post, EN):**
> I built Gamma PDF: one library for every paper and every note on it. Highlights are notes, LaTeX renders live, an AI cites pages and files papers for you, it opens on any device, and it runs from one Docker command on your own box. Free, AGPL. 🧵
> gammapdf.com · demo.gammapdf.com · github.com/tim4431/Gamma

**Show HN:** "Show HN: Gamma PDF – self-hosted PDF annotator where highlights are outliner notes, with an in-library AI agent" (text post; the hero sits on the landing page).

**Reddit:** r/selfhosted (Docker + AGPL + files in a folder), r/PhD and r/GradSchool (paste-a-link, AI citing pages), r/ObsidianMD and r/logseq (import / export), r/ClaudeAI (the MCP clip).

**Bilibili / 小红书 (ZH):**
> 我做了一个开源的论文阅读器 Gamma PDF：所有论文和笔记放在一个文库里。划线即笔记，公式实时渲染，AI 回答标注页码、还能帮你找论文归档；电脑、iPad、手机随处打开，一条 Docker 命令部署在自己的服务器上。免费、AGPL 开源。
> gammapdf.com · demo.gammapdf.com · github.com/tim4431/Gamma
> 标签：#论文 #科研工具 #开源 #自部署 #PDF #Obsidian #Zotero #读博

**Hashtags EN:** #selfhosted #opensource #academictwitter #phdlife #researchtools #pdf #obsidian #zotero #claudecode (per platform; at most 3 on X).
