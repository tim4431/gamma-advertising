# Hero film script: 60 s, 16:9, English

Narration is the explanation layer; captions are the headline layer and must
carry the film muted. Record line by line with 0.45 s breaths, measure the
durations before locking `remotion/src/timeline.ts`. Beat keys point at
**bold** words. Word count about 125 (about 2.1 words/s including holds).

| t | Caption (burned in, Inter 600) | Narration |
|---|---|---|
| 0.0 | — | Highlight a sentence in a paper. |
| 1.6 | **A highlight is a note.** | It's already a **note**. |
| 4.0 | Notes with live math | Write under it: markdown, LaTeX, **rendered** as you type. |
| 8.2 | — | Click the note: the paper **jumps** back to the line. |
| 10.6 | **Notes and papers never drift apart.** | They never drift apart. |
| 13.0 | — | Paste an arXiv link or a DOI. |
| 15.2 | — | Gamma **fetches** the PDF, fills the metadata, |
| 16.8 | **Paste a link. Filed.** | and files it. |
| 19.6 | Ask about a figure | Ask about a **figure**. |
| 24.4 | — | Answers **cite** the page. |
| 29.2 | — | Ask the agent to find follow-up papers; |
| 30.6 | **It asks before it saves anything.** | it **asks** before it saves anything. |
| 33.6 | **AI that lives in your library.** | — |
| 35.6 | — | Open it on the **iPad**, draw with the Pencil: the ink is a note too. |
| 39.2 | **Any device. Offline copy syncs.** | Read on your phone: your place follows you, and offline copies **sync** themselves. |
| 42.6 | **Search every PDF and note.** | Search every PDF, note and highlight at **once**. |
| 47.0 | **One Docker command.** | One Docker command on your own **server**. |
| 50.0 | **Your files. Your server.** | Your data is **files** in one folder. |
| 52.0 | **Free · open source · AGPL** | Free, open source, and it exports to Obsidian, Logseq or Zotero whenever you like. |
| 56.0 | **Gamma PDF — Read papers. Keep what you learn.** gammapdf.com · github.com/tim4431/Gamma · Microsoft Store | Gamma PDF. Read papers. Keep what you learn. |

Small print (bottom-left, only where true): at 19.6 s "Anthropic · OpenAI ·
or sign in with ChatGPT"; at 36.8 s "iPad shown as a Safari web app"; at
47 s the full command exactly as in the README.

Truth check: every line above is a claim in the README or the user guide
(highlight → block; live KaTeX; click → jump; arXiv / DOI fetch + metadata +
folders; Ctrl+drag a figure; page citations; agent search / save with
approval cards and no delete; Pencil ink as a block; position follows the
account; offline copies sync; search across PDFs, notes and highlights; one
docker command; files in one folder; AGPL; export to Obsidian / Logseq /
Zotero).

---

## 30 s vertical cut (9:16): beats

The desktop UI does not fit a phone frame. Three framing tactics, chosen per
beat: (a) crop + camera follow on the 2880 × 1800 footage; (b) caption in
the top third, cropped app in the bottom two thirds; (c) the iPad / phone
footage, which is portrait already.

| t | Beat | Framing | Caption |
|---|---|---|---|
| 0–3 | highlight → block | (a) tight on the sentence, then pan right to the block | A highlight is a note. |
| 3–8 | type + equation renders | (a) on the block | Live math |
| 8–15 | Ctrl+drag figure → answer with p.2 chip | (b) | Ask about a figure. Answers cite the page. |
| 15–21 | iPad Pencil ink → block; phone | (c) | Any device. Offline copy syncs. |
| 21–26 | docker run + folder of files | built, portrait layout | Free. Open source. Self-hosted. |
| 26–30 | fold into the mark, lockup | built | Read papers. Keep what you learn. |

Narration for the vertical reuses the hero's lines for those beats.
Captions ≥ 40 px.

## 15 s teaser (16:9)

0–4 hook (highlight → block, hold) · 4–8 click → PDF jumps · 8–11 "Ask
about a figure" answer with chip · 11–15 fold into the mark + lockup + URL.
One line of VO at 11 s: "Gamma PDF. Read papers. Keep what you learn."
Alternative teaser: concept B's forgetting curve resetting on each beat.

---

## Clip series (15–25 s each; same template `films/Clip.tsx`)

| Clip | Footage | Caption | One-line VO |
|---|---|---|---|
| ask-figure | F3 | Ask about a figure. Answers cite the page. | "Drag a figure into the chat. The answer cites the page; one click takes you there." |
| mcp | F8 | @Gamma from Claude Code or Codex | "Your assistant can read your library: papers, notes, highlights. Read-only, for the workspace you approve." |
| paste-link | F2 | Paste a link. Filed. | "arXiv, DOI or a publisher page: the PDF, the metadata and the folder, in one paste." |
| collab | demo-collab recorder | Edit together. | "A shared lab library: two people in the same page, cursors live, edits merge." |
| translate | F9 | Translate a page in place. | "Redraw a page in your language, figures untouched. Free, with no setup." |
| pencil | F4 | Ink is a note. | "Circle a claim with the Pencil. The stroke is a block, linked to its place on the page." |

## Post copy skeleton

**X / Twitter (hero post):**
> I built Gamma PDF: one library for every paper and every note on it. Highlights are notes, LaTeX renders live, an AI cites pages and files papers for you, it opens on any device, and it runs from one Docker command on your own box. Free, AGPL. 🧵
> gammapdf.com · demo.gammapdf.com · github.com/tim4431/Gamma

**Show HN:** "Show HN: Gamma PDF – self-hosted PDF annotator where highlights are outliner notes, with an in-library AI agent" (text post; the hero sits on the landing page).

**Reddit:** r/selfhosted (lead with Docker + AGPL + files in a folder), r/PhD and r/GradSchool (lead with paste-a-link and the AI citing pages), r/ObsidianMD and r/logseq (lead with import / export), r/ClaudeAI (the MCP clip).

**Hashtags:** #selfhosted #opensource #academictwitter #phdlife #researchtools #pdf #obsidian #zotero #claudecode (per platform; at most 3 on X).
