# Gamma PDF — introductory video: plan and production architecture (v2)

Status: v2, 2026-09-30. Decisions taken; nothing rendered yet. Source of
truth for the product is `D:\Codes\Github\gamma` (README,
`docs/user_guide.md`, `design/brand/`, `tools/readme-media/`).

## Direction change (2026-09-30, from user review)

Less technical detail and fewer screen recordings; abstract animation instead; open on the problems with today's tools; centre on the AI; no voice. Built as `Story169-en` (see README). The sections below describe the first, recording-based cut (`Hero169-en`), kept as a demo.

## Progress (English version, 2026-09-30)

| Milestone | State |
|---|---|
| 1 Narration fit (EN) | done: edge-tts `en-US-AndrewNeural`, 13 lines, all fit (`audio/vo/en/fit.md`) |
| 2 Animatic | skipped: went straight to footage, since Gamma's recorders made real captures cheap |
| 3 Footage | F1 highlight, F2 paste-link recorded new (`tools/record/`); F3 reuses the README's AI capture; F4 iPad pen ink and F4b phone recorded new |
| 4 Scenes | built in `remotion/src`: edit list, camera, devices, self-host terminal and folder, lockup, captions, mix |
| 5 Finish | English 16:9 master rendered: `out/hero-169-en.master.mp4` (1080p30, −14.1 LUFS, −1.3 dBTP) |
| Chinese version | not started (by request: English first) |

## Decisions (2026-09-30)

| Topic | Decision |
|---|---|
| Renderer | Remotion is the master timeline and renderer. OneTake supplies method and checks only. |
| Concept | A, "One block": a single highlight block is the protagonist and carries every boundary. |
| Music | `audio/music/笼中鸟 Caged Wings.mp3` (HOYO-MiX), first 47 s. The film is exactly 47.00 s and cut to its beat grid. The user confirms HOYO-MiX music may be used freely. |
| Voice | TTS. Drafts and final with edge-tts voices (see §6). |
| Languages | English and Chinese versions, same timeline, same footage, different captions and narration. |
| Product status | Gamma is free software; OneTake's noncommercial license is not a problem, so its scripts may be used for verification. |

Files in this folder:

| File | What |
|---|---|
| `PLAN.md` | this document |
| `beats/hero-47s.csv` | the beat sheet: 33 beats, music cue, moving / still, carry survivor, footage mark, captions EN/ZH, VO EN/ZH |
| `script/hero-47s.md` | narration windows and lines in both languages, captions, the 9:16 framing plan, teaser, clip series, post copy |
| `footage/SHOTLIST.md` | the real-app recordings, each with a beat budget and marks |
| `audio/music/beatgrid.json` | the analyzed grid: bpm, beats, sections, onsets, film end, fade start; imported by Remotion |
| `audio/music/energy.png` | the track's loudness (ink) and onset strength (amber) over the first 50 s, sections and film end marked |
| `tools/analyze-music.py` | regenerates the two files above from any track |
| `tools/tts.py` | synthesizes the narration per line, checks every line fits its window, builds `vo.wav`, `words.json`, `envelope.json` |
| `beats/archive/`, `script/archive/` | the 60 s v1 drafts, superseded |

---

## 1. What Gamma is, in one breath

Gamma PDF is a self-hosted, open-source (AGPL) PDF annotator with outliner
notes for people who read papers. A highlight in the PDF *is* a note block;
notes render Markdown and LaTeX live; an AI chat and a library agent live
inside the library (ask about a figure, cite pages, find and save follow-up
papers, write into notes, always asking before changing anything); the
library opens in any browser (desktop, iPad with Pencil, phone), keeps
offline copies that sync; it searches the full text of every PDF and note;
it runs from one Docker command or the desktop app; it imports from and
exports to Zotero, Obsidian, Logseq and Markdown; Claude Code / Codex can
read it through MCP.

Positioning: **One library for every paper and every note you take on
them, with AI that lives inside it. Open it from anywhere. Free, open
source, yours to host.** Brand line, kept: **Read papers. Keep what you
learn.** / **读论文，留住所学。**

Brand kit (`design/brand/tokens.json`, `design/brand/README.md`):

| Token | Value | Use |
|---|---|---|
| paper | `#f6f4ef` | ground |
| ink | `#1a1a18` (plate `#1e1e1c`) | headlines, logo plate |
| amber | `#e8a020` | the one accent: PDF wordmark, cursor ring, carry lines, export arrows |
| warm foreground | `#eeebe4` | text on dark |
| muted | `#7a7870` | small print |
| card edge | `#e3e0d8` | app card border, soft shadow (as in the README demos) |
| type | Inter 400 / 600 / 700; Noto Sans SC 500 / 700 for Chinese captions | wordmark: 700 "Gamma" + 400 amber "PDF" |
| mark | `design/brand/marks/favicon.svg` | the Γ in a standing wave; end-card lockup |

---

## 2. Eye-catching points, ranked for social media

Ranked by: understandable in ≤ 3 s muted, distinct from Zotero / Notion /
Obsidian, provable with real footage. Marked ● are in the 47 s hero, ○ are
clips.

1. ● **A highlight is a note.** Drag across a sentence → yellow → a block
   with the quote appears in the notes. Click the block → the PDF jumps
   back to the line. The thesis of the product and the 2-second hook.
2. ● **Ask about a figure; the answer cites the page.** Ctrl+drag panels
   into the chat; `p. 2` chip; click → jump. Then the agent finds follow-up
   papers and asks before saving them.
3. ● **Paste a link, it is filed.** arXiv / DOI → PDF, title, authors,
   year, BibTeX, folder chip.
4. ● **Live LaTeX with autocomplete.** The equation renders as you type.
5. ● **Any device, Pencil included, offline copies that sync.**
6. ○ **Search that forgives.** "3000" finds "3,000-qubit" across a line
   break. (Was in the 60 s cut; moved to a clip for 47 s.)
7. ● **One Docker command, files in one folder, AGPL, exports to
   Obsidian / Logseq / Zotero.**
8. ○ **Claude Code / Codex read your library over MCP.**
9. ○ **Edit together** with live cursors.
10. ○ **Translate a page in place**, figures untouched (Chinese audience).

---

## 3. Concept A, "One block" (chosen)

- **Idea.** A single highlight block is born from a highlight at t = 0,
  grows a live equation, is clicked and sends the PDF back to its line, is
  folded into a library row that fills itself from a pasted link, is asked
  about by the AI, travels to an iPad and a phone, sits in a folder of files
  on a server, and folds into the Γ mark at the end.
- **Hook frame.** t = 0: a real paper, the cursor already moving. No logo,
  no title card. By 1.8 s the highlight has become a block.
- **Carry.** The block or its page is on screen at every boundary; the
  camera pulls out, pushes in or whips, never cuts, except one hit burst
  (metadata landing) and the end card.
- **Excludes.** Menus, settings, anything the block does not touch.
- **Look.** The README's: paper ground, the app on a rounded card with a
  fine edge and soft shadow, amber as the only accent, Inter; about 70 %
  ground, small UI, big captions. The "anywhere" beat mirrors the README's
  `gamma-anywhere-light.svg` (desktop, iPad, phone side by side, flat).

The two alternatives (B "forgetting curve", C "three screens") are kept in
`script/hero-47s.md` only as the optional teaser idea and the flat device
layout respectively.

---

## 4. The music and how the film sits on it

Track: 笼中鸟 *Caged Wings*, HOYO-MiX, 103.4 s, 48 kHz stereo 320 kbps.
Analysis (`tools/analyze-music.py`, numpy only; grid anchored on the four
phrase onsets heard at 11.03, 22.11, 33.18 and 44.26 s):

| Measure | Value |
|---|---|
| tempo | 65.0 BPM (feels like 130 in the 8th notes); beat 0.923 s; first beat 0.878 s |
| phrase length | 12 beats = 11.08 s; the phrases start at 11.03, 22.11, 33.18, 44.26 s |
| strongest hits in the film | 8.27 s (biggest in the intro), 22.11 s (biggest overall), 11.03, 12.86, 16.58, 33.18, 35.04, 37.80, 40.10 |
| quietest stretch | 45.0–46.9 s (−28 dB), after the break at 44.26 |
| what comes next | the chorus enters at 47.95 s, +6 dB, outside the film |

Film structure on the music:

| Music | Film | Beats |
|---|---|---|
| 0–11.03 intro, sparse | hook: highlight → block; equation; click → jump | 0–11.03 |
| 11.03–22.11 lift A | library: pull out; paste link; burst; filed; open paper; drag figure; type question | 11.03–22.11 |
| 22.11–33.18 lift B (biggest hit) | AI: send on the hit; answer cites p. 2; jump; agent; approval; pages land | 22.11–33.18 |
| 33.18–44.26 lift C | anywhere: iPad ink, phone; self-host: terminal, folder, exports | 33.18–44.26 |
| 44.26–47.00 break, quiet | fold into the mark; end card; music fades 45.6 → 47.0 | 44.26–47.00 |

Ending at 47.00 s puts the end card in the track's own breath before the
chorus; the fade (1.4 s, exponential) hides the pickup at 47.04. The grid is
data: `beatgrid.json` feeds `remotion/src/timeline.ts`, so a different
track or a different end time is a re-run of the script, not a re-edit.

---

## 5. The hero film: 47 s

Full beat sheet: `beats/hero-47s.csv` (33 rows). Every beat boundary is a
beat of the music; every hit of the music lands on a visual event:

| Hit (s) | Visual |
|---|---|
| 1.80 | the block pops out of the highlight |
| 7.34 | the equation renders |
| 8.27 | click → the PDF scrolls back to the line |
| 11.03 | camera pulls out to the library |
| 12.86 / 13.80 | paste / Enter |
| 14.73 → 16.11 | metadata burst on the 8th-note grid (0.46 s steps) |
| 16.58 | hold on the filled row |
| 22.11 | Send; the answer starts streaming |
| 25.80 | click the p. 2 chip → jump |
| 28.58 / 32.72 | agent prompt sent / two pages land |
| 33.18 | the anywhere layout opens |
| 35.04 / 36.87 / 37.80 | ink stroke / phone slides in / hold |
| 40.10 | Enter on the docker command |
| 41.50 / 42.42 / 43.34 | export arrows land |
| 44.26 | everything folds into the Γ mark |

Rhythm check v2 (from the CSV):

| Measure | v2 | Target | Status |
|---|---|---|---|
| beats | 33 over 47.00 s | — | — |
| shortest / longest | 0.88 s / 3.69 s (burst sub-hits 0.46 s) | ratio ≥ 4:1 | pass (4.2) |
| coefficient of variation | 0.55 | ≥ 0.25 | pass |
| fully still (HOLD rows) | 11.0 s = 23 % | ≥ 33 % | under; 43 % counting near-still typing and streaming |

The holds are where the three payoffs land (1.8 s each after "jumps back",
"filed", "cites the page") plus the 1.8 s end card. If the animatic feels
breathless, drop the phone beat (36.88–37.80, its claim stays as a
caption) and the folder beat (40.57–41.50) first.

Social-first rules:

- Action at frame 0; no logo until the end card.
- Works muted: every beat carries a caption of ≤ 6 words (EN) / ≤ 8
  characters (ZH). Captions are the headline layer; narration explains.
- Text the narration names is ≥ 26 px tall at 1080p, ≥ 40 px on 9:16; the
  camera pushes in on footage rather than showing the whole app.
- Footage is never sped up; model waits are cut on a hold.
- Only open-access papers on screen (the curated demo paper, Bluvstein et
  al. 2022 Nature, is CC-BY).

---

## 6. Narration and TTS

**Pipeline.** `tools/tts.py --lang en --voice <voice>` reads the beat
sheet, synthesizes each line with edge-tts, trims the service's silence,
measures it against its window (line start = row t_in − 0.25 s, end = next
line − 0.30 s), places it on the 47 s timeline, and writes:

| Output | Used by |
|---|---|
| `audio/vo/<lang>/vo.wav` | `<Audio>` in `Mix.tsx` |
| `audio/vo/<lang>/words.json` | word-timed subtitles (`@remotion/captions` `Caption` shape: `text`, `startMs`, `endMs`); edge-tts WordBoundary events, no Whisper needed |
| `audio/vo/<lang>/envelope.json` | music ducking: VO loudness per frame, 50 ms attack / 350 ms release, already smoothed so Remotion only multiplies |
| `audio/vo/<lang>/fit.md` | the fit table; the script exits 1 on any overrun |

**Fit rule.** A line that overruns is shortened or sped up by at most
+15 %. The film never retimes: it is locked to the music. The script
already names the three places where two one-beat rows should be merged
into one line (agent, docker + folder, lockup).

**Voices.** edge-tts neural voices; confirm names with `--list-voices`.
EN: `en-US-AndrewNeural` (warm male) or `en-US-AvaNeural`. ZH:
`zh-CN-YunxiNeural` (male) or `zh-CN-XiaoxiaoNeural`. One gender for both
languages so the two films read as one campaign. If a licensed source is
ever wanted, Azure Speech's free tier offers the same voice names with the
same timings, so the swap is a flag.

**Chinese version.** Written natively to the same windows (118 characters,
about 3.7 chars/s). Captions in Noto Sans SC 500 (`@remotion/google-fonts/NotoSansSC`),
the wordmark and UI stay Latin. The English UI stays under the Chinese
captions in v1; Gamma has a Chinese interface catalog, so F1 and F3 can be
re-recorded with the Chinese UI later without touching the timeline
(`footage/SHOTLIST.md`, "Chinese UI variant").

**Mix.** Music at −18 LUFS alone, narration at −16; music ducked to 25 %
(−12 dB) under speech by the envelope; fade 45.6 → 47.0 s. Master each
render to −14 LUFS integrated, −2 dBTP (the social platforms' normalization
target) with a two-pass ffmpeg `loudnorm`. SFX: at most four events, one
material set (the block pop, the burst ticks, the approval card, the fold),
CC0 or synthesized; the music carries the rest.

---

## 7. Production architecture

### 7.1 Remotion assembles, OneTake disciplines

| | OneTake (`comp.html` + Playwright) | Remotion |
|---|---|---|
| Model | one HTML, pure `f(t)`, `window.__seek(t)` | React, pure `f(frame)`, `useCurrentFrame()` |
| Footage | JPEG sequences with `mark` frames | `<OffthreadVideo>` frame-accurate, `trimBefore` |
| Motion blur | real 180° shutter, N captures averaged | `@remotion/motion-blur` `<CameraMotionBlur shutterAngle samples>` |
| Multi-format | one comp per size | one `<Composition>` per size and language sharing scenes |
| Audio | separate Python scoring | `<Audio volume={f}>`, captions from `words.json` |
| QA | `probe.py`, `verify_promo.py` | boundary stills; OneTake's `verify_promo.py` / `frame_diff.py` on the MP4 |

Remotion owns the timeline because we need four formats × two languages
from one scene set, lean on footage, and need captions aligned to TTS.
OneTake's rules are adopted as written: three concepts (done), named
carries, shot-length variation, holds, "cause is visible" (the cursor), no
particles, fewer sound events than beats, legibility ≥ 26 px.

### 7.2 Footage: Gamma's recorders, raw frames

`gamma/tools/readme-media/runtime.mjs` already records the real app in an
isolated server at 2× (2880 × 1800 JPEG frames, ~30 fps, eased pointer,
press rings). We take the raw frames, not the composed WebP, and encode
`shot.mp4` (libx264 crf 12, GOP 15) per shot with `timing.json` marks and
`pointer.json`. Each recorded action has a beat budget; see
`footage/SHOTLIST.md`. Recorders live in `tools/record/*.mjs` here and
import the runtime by relative path; Gamma's rules apply (no ports 9001 /
5173 / 9002, isolated data dir, no credentials in this repo).

### 7.3 Remotion project

Setup:

```powershell
cd D:\Codes\Github\gamma-advertising
npx create-video@latest remotion          # choose: Blank, TypeScript
cd remotion
npm i @remotion/motion-blur @remotion/captions @remotion/fonts @remotion/google-fonts zod
# footage and audio are copied into public/ (gitignored)
```

Layout:

```
remotion/
  public/
    footage/<shot>/shot.mp4
    audio/vo/en/vo.wav  audio/vo/zh/vo.wav  audio/music/track.mp3  audio/sfx/*.wav
    fonts/Inter-Variable.woff2            (from gamma/frontend node_modules/@fontsource-variable/inter)
    brand/mark.svg  brand/logo.svg
  src/
    Root.tsx            compositions (table below)
    timeline.ts         beat constants from ../../audio/music/beatgrid.json
    brand.ts            tokens
    strings/en.ts  strings/zh.ts      caption and small-print tables keyed by beat
    films/Hero.tsx      the film; props { lang, aspect }
    films/Teaser.tsx    optional 15 s
    films/Clip.tsx      parametrised single-feature clip
    stage/Camera.tsx    stage transform from keyframes; wraps moving stretches in CameraMotionBlur
    stage/Card.tsx      app card with edge and shadow
    stage/Devices.tsx   flat desktop / iPad / phone frames for the anywhere beat
    footage/Footage.tsx <OffthreadVideo> placed by (shot, mark, at), optional crop
    footage/timing.ts   imports ../../footage/*/timing.json
    actors/Block.tsx    the protagonist block: over footage, detached, flying, folding
    actors/Cursor.tsx   synthetic cursor + amber press ring from pointer.json for zoomed crops
    actors/Terminal.tsx docker run paste + return
    actors/Folder.tsx   users.db · workspace folders · PDFs; export arrows
    actors/Lockup.tsx   Γ mark + wordmark fold-in
    text/Caption.tsx    headline captions (Inter 600 / Noto Sans SC 500), spring in, 6-frame out
    text/Subtitles.tsx  optional word-timed subtitles from words.json
    audio/Mix.tsx       VO + music with envelope ducking and the end fade
```

Compositions:

| id | size | fps | frames | use |
|---|---|---|---|---|
| `Hero169-en`, `Hero169-zh` | 1920 × 1080 | 30 | 1410 | X, LinkedIn, YouTube, Bilibili, landing page |
| `Hero916-en`, `Hero916-zh` | 1080 × 1920 | 30 | 1410 | Shorts, Reels, TikTok, 小红书 |
| `Hero11-en`, `Hero11-zh` | 1080 × 1080 | 30 | 1410 | feeds (optional) |
| `Teaser169-en/zh` | 1920 × 1080 | 30 | 450 | optional first post, website loop |
| `Clip-<name>-<lang>` | 1920 × 1080 / 1080 × 1920 | 30 | 450–750 | clip series |

30 fps throughout (the footage is 30 fps); 4K is a `--scale 2` render of
the 16:9 master.

Code sketches (the shape, not the final code):

```ts
// timeline.ts — every time in the film comes from here
import grid from '../../audio/music/beatgrid.json';
export const FPS = 30;
export const END = grid.film_end_s;                       // 47
export const beat = (k: number) => grid.first_beat_s + k * grid.beat_period_s;
export const f = (s: number) => Math.round(s * FPS);      // seconds → frame
export const EIGHTH = grid.beat_period_s / 2;             // 0.46 s burst step
export const FADE_FROM = grid.fade_out_from_s;            // 45.6
export const T = {
  SELECT: beat(0), BLOCK_POP: beat(1), HOLD_1: beat(2), TYPE_EQ: beat(3), EQ_RENDER: beat(7),
  CLICK_BLOCK: beat(8), HOLD_2: beat(9), LIBRARY_OUT: beat(11), ADD_CLICK: beat(12), PASTE: beat(13),
  ENTER: beat(14), BURST: beat(15), FILED_HOLD: beat(17), OPEN_PAPER: beat(19), DRAG_FIG: beat(20),
  TYPE_Q: beat(21), SEND: beat(23), CITE_CLICK: beat(27), HOLD_3: beat(28), AGENT_SEND: beat(30),
  APPROVAL: beat(31), ALLOW: beat(33), HOLD_4: beat(34), ANYWHERE: beat(35), INK: beat(36),
  PHONE: beat(39), HOLD_5: beat(40), TERMINAL: beat(41), DOCKER: beat(42), FOLDER: beat(43),
  EXPORTS: beat(44), FOLD: beat(47), LOCKUP: beat(48),
};
```

```tsx
// Root.tsx
const schema = z.object({ lang: z.enum(['en', 'zh']), aspect: z.enum(['16:9', '9:16', '1:1']) });
for (const lang of ['en', 'zh'] as const) {
  <Composition id={`Hero169-${lang}`} component={Hero} schema={schema}
    defaultProps={{ lang, aspect: '16:9' }} width={1920} height={1080} fps={FPS} durationInFrames={f(END)} />
  <Composition id={`Hero916-${lang}`} component={Hero} schema={schema}
    defaultProps={{ lang, aspect: '9:16' }} width={1080} height={1920} fps={FPS} durationInFrames={f(END)} />
}
```

```tsx
// footage/Footage.tsx — a footage segment starts at film time `at`, showing the shot from `mark` − `lead`
export const Footage = ({ shot, mark, at, lead = 0, crop }: Props) => {
  const { fps } = useVideoConfig();
  const from = timing[shot].marks[mark] - lead;           // seconds into the shot
  return (
    <Sequence from={f(at)} layout="none">
      <div style={cropStyle(crop)}>
        <OffthreadVideo src={staticFile(`footage/${shot}/shot.mp4`)}
          trimBefore={Math.round(from * fps)} muted toneMapped={false} />
      </div>
    </Sequence>
  );
};
// A cut model wait = two Footage segments from the same shot with the card still between them.
```

```tsx
// stage/Camera.tsx — keyframes {t, x, y, s, ease}; sine in-out for follows, expo in-out for whips
export const Camera = ({ keys, children }: Props) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const { x, y, s, moving } = sample(keys, t);          // piecewise interpolate() with per-segment Easing
  const stage = <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: '0 0' }}>{children}</AbsoluteFill>;
  return moving ? <CameraMotionBlur shutterAngle={180} samples={6}>{stage}</CameraMotionBlur> : stage;
};
```

```tsx
// audio/Mix.tsx
const env = envelopes[lang];                               // audio/vo/<lang>/envelope.json, 0..1 per frame
<Audio src={staticFile(`audio/vo/${lang}/vo.wav`)} />
<Audio src={staticFile('audio/music/track.mp3')} trimAfter={f(END)}
  volume={(fr) => {
    const duck = interpolate(env[fr] ?? 0, [0, 1], [1, 0.25]);
    const fade = interpolate(fr, [f(FADE_FROM), f(END)], [1, 0], { extrapolateLeft: 'clamp', easing: Easing.in(Easing.quad) });
    return MUSIC_GAIN * duck * fade;
  }} />
```

Authoring rules (OneTake's, in Remotion terms):

- Everything is `f(useCurrentFrame())`; seeded `random()` only; no state.
- No `@remotion/transitions`. Carry is done by persistent elements
  (`Block`, `Card`, `Camera`) that straddle `<Sequence>` boundaries.
- Easing set: `Easing.out(Easing.exp)` snaps, `spring({ damping: 14, stiffness: 120 })`
  pops, `Easing.inOut(Easing.sin)` follows, `Easing.inOut(Easing.exp)` whips.
- Any stage move of ≥ 80 px/frame runs inside `CameraMotionBlur` (samples
  6; the doc's default 10 is for finals).
- Captions: `strings/<lang>.ts`, one per beat, Inter 600 64 px at 1080p
  (76 px on 9:16), Noto Sans SC 500 for ZH; spring in over 8 frames, out
  over 6; placed on the ground, never over the UI's text.
- Footage is never time-stretched.

Render:

```powershell
npx remotion studio                                                 # scrub and tune
npx remotion render Hero169-en out/hero-169-en-draft.mp4 --crf 22   # drafts
npx remotion render Hero169-en out/hero-169-en.mp4 --codec h264 --crf 17
npx remotion render Hero169-zh out/hero-169-zh.mp4 --codec h264 --crf 17
npx remotion render Hero916-en out/hero-916-en.mp4
npx remotion render Hero916-zh out/hero-916-zh.mp4
npx remotion render Hero169-en out/hero-169-en-4k.mp4 --scale 2 --crf 16   # final only
npx remotion still  Hero169-en out/stills/hit-22_11.png --frame 663
# loudness, two-pass loudnorm, video copied:
ffmpeg -i out/hero-169-en.mp4 -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null -   # measure
ffmpeg -i out/hero-169-en.mp4 -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=…:measured_TP=…:measured_LRA=…:measured_thresh=…:linear=true" -c:v copy out/hero-169-en.final.mp4
```

Expect a 1410-frame 1080p draft to render in a few minutes on this machine;
the motion-blur stretches (about 15 % of frames × 6 samples) dominate.

---

## 8. Verification before anyone else sees it

1. **Music sync.** `npx remotion still` at every hit frame in §5's table
   (±2 frames): the visual event must be on the hit, not after it.
2. **Carry.** Stills at every beat boundary ±3 frames; the CSV's
   `carry_survivor` must be visible on both sides. Exceptions: the burst
   and the end card.
3. **Rhythm.** `python <onetake>/scripts/verify_promo.py out/hero-169-en-draft.mp4 --shots <boundary times from the CSV>`
   for shot-length CV, stillness and strobing.
4. **VO fit.** `audio/vo/*/fit.md` has no OVERRUN; narration key words land
   within 0.3 s after their hit.
5. **Legibility.** Any text the narration names ≥ 26 px at 1080p, ≥ 40 px
   at 9:16; check on a phone at 400 px wide.
6. **Muted pass**, both languages.
7. **Bilingual parity.** Stills of `Hero169-en` and `Hero169-zh` at ten
   frames differ only inside the caption boxes (`frame_diff.py` or a
   Pillow diff with the caption regions masked).
8. **Truth pass.** Every claim is in the README or user guide; every UI
   state shown was recorded; the paper is open access; the docker command
   is the README's.

---

## 9. Deliverables and posting

| Asset | Length | Format | Where |
|---|---|---|---|
| Hero EN / ZH | 47 s | 16:9 1080p (+ 4K) | X pinned, LinkedIn, YouTube, Bilibili, gammapdf.com, release notes, Product Hunt |
| Hero vertical EN / ZH | 47 s | 9:16 | Shorts, Reels, TikTok, 小红书 |
| Teaser (optional) | 15 s | 16:9 | first post; website loop |
| Clips: ask-figure, search, mcp, paste-link, collab, translate, pencil | 15–25 s | 16:9 (+ 9:16) | thread replies, subreddits, Bilibili |
| Stills | — | 1920 × 1080, 1200 × 630 | thumbnails, OG image, Show HN |

Cadence: teaser or hero on day 0 with the X thread and Show HN; one clip
every 2–3 days for two weeks; the Chinese hero and vertical on Bilibili and
小红书 in the same week. Every post ends with gammapdf.com ·
demo.gammapdf.com · github.com/tim4431/Gamma. Copy per platform and
language is in `script/hero-47s.md`.

---

## 10. Risks and notes

| Risk | Note |
|---|---|
| Music | HOYO-MiX music may be used freely per the user. YouTube's Content ID may still attach a claim automatically; if it does, dispute with the permission. The beat grid is data, so a track change would be a re-run, not a re-edit. |
| TTS terms | edge-tts uses Microsoft Edge's read-aloud service unofficially. Azure Speech's free tier has the same voices if a licensed path is preferred. |
| Model nondeterminism in F3 | The AI answer and the found papers differ per run; record in a fresh workspace, keep the take whose answer is short and whose chips point at p. 2; the render shows four beats of streaming only. |
| Beat budgets | Typing the equation in four beats and the question in two depends on the recorder's cadence; measure first, shorten the text if needed. |
| Chinese fonts | Noto Sans SC via `@remotion/google-fonts`; verify the subset loads before the first ZH render (`loadFont` promise awaited in `Caption`). |
| Stillness 23 % | Under OneTake's 33 %; accepted for a 47 s music cut, with the two named beats to drop if the animatic feels busy. |

---

## 11. Milestones

| # | Milestone | Done when |
|---|---|---|
| 1 | **Narration fit.** Install edge-tts in `.venv`, run `tools/tts.py` for en and zh, resolve overruns (merge the three named line pairs). | both `fit.md` clean; `vo.wav`, `words.json`, `envelope.json` for both languages |
| 2 | **Animatic.** Remotion skeleton: brand, fonts, `timeline.ts` from `beatgrid.json`, `Caption`, `Camera`, `Mix`, grey boxes with mark labels for footage. | 47 s plays in Studio with music, VO and captions; hits land; it reads muted |
| 3 | **Footage.** F1–F4b recorded within their beat budgets, encoded, marks checked. | each shot asserts its saved state; marks within 0.2 s of the budget |
| 4 | **Scenes.** Footage replaces the boxes; `Block`, `Devices`, `Terminal`, `Folder`, `Lockup`; draft renders EN and ZH. | §8 checks 1–4 pass |
| 5 | **Finish.** Legibility and muted passes, SFX, loudness; 16:9, 9:16, 4K; posters; copy. | §8 all pass; everything in `out/` |
| 6 | **Clips.** F5, F7, F8, F9 recorded; `Clip.tsx` renders in both languages. | — |
| 7 | Publish per §9. | — |

Open items for the user: voice gender (one for both languages); whether the
Chinese version should later show the Chinese UI (re-record F1, F3); any
paper beyond the CC-BY demo paper that may appear on screen.
