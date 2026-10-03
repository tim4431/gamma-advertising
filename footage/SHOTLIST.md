# Footage shot list (v2, for the 47 s music-locked cut)

Real recordings of the real app, captured with Gamma's media runtime
(`D:\Codes\Github\gamma\tools\readme-media\runtime.mjs`: `launchRetina()`,
`startCapture()` → 2880 × 1800 JPEG frames at about 30 fps, eased pointer,
press rings). Recorders live here in `tools/record/<shot>.mjs` and import
the runtime by relative path. Read `gamma/tools/readme-media/README.md` and
`WORKFLOW.md` first; the existing recorders named below are the starting
points.

Rules carried over from Gamma: isolated server (e2e harness or a port
≥ 9100 with its own `GAMMA_DATA_DIR`); never ports 9001 / 5173 / 9002; the
curated demo workspace export (`export-demo.py`, password from project
memory or ask); never commit credentials, cookies or the export; verify the
demonstrated action persisted after a reload; light English UI; no
speed-ups; GPU compositing on.

Per shot, write into `footage/<shot>/`:

- `frames/0001.jpg …` raw captures (do **not** run `compose.py`; Remotion frames them)
- `timing.json`: `{ "fps": 30, "marks": { "<name>": seconds, ... } }`
- `pointer.json`: `[{ "t": s, "x": px, "y": px, "down": bool }, ...]`
- `shot.mp4`: `ffmpeg -framerate 30 -i frames/%04d.jpg -c:v libx264 -crf 12 -pix_fmt yuv420p -g 15 shot.mp4`
  (short GOP keeps OffthreadVideo seeks cheap; ffmpeg lives at
  `%LOCALAPPDATA%\ms-playwright\ffmpeg-1011\ffmpeg-win64.exe` or via
  `imageio_ffmpeg.get_ffmpeg_exe()` in the backend venv)

Window 1440 × 900 at 2×, interface size 130 % where the beat needs large
text (Settings → Appearance), as `record-notes.mjs` already does.

## Budget per shot

The film gives each recorded action a fixed number of beats (0.923 s). The
recorder must finish the action inside that budget at real speed, or the
action is shortened (fewer characters typed, shorter prompt). Since v8 the
edit may play pointer moves at up to 1.3× and streamed AI text at up to 2.2×
(an anchor's `rate`); typing plays at 1×.

| Shot | What happens | Budget | Marks (s from capture start) | Start from |
|---|---|---|---|---|
| **F1 highlight-to-block** | Curated paper (Bluvstein et al. 2022, CC-BY) open with Notes docked right, interface 130 %. Select "robust quantum information storage" → yellow → the block appears. Under it type **only** the display equation `$$N(t)=N_0 e^{-\Gamma t}$$` with autocomplete (no prose line: the budget is one bar). Click the highlight block → the PDF scrolls back to the line. | select 1 beat · pop 1 · typing 4 beats (3.7 s; measure, trim the equation if needed) · render hold 1 · click + jump 1 | `select_start`, `highlight_done`, `block_appear`, `type_start`, `eq_typed`, `eq_rendered`, `click_block`, `jump_done` | `record-ink.mjs --annotate` (selection + comment) and `record-notes.mjs` (typing, autocomplete) |
| **F2 paste-link** | Library view. Click **+** / Add (1 beat), paste `https://arxiv.org/abs/2112.03923` (same paper, open access), Enter (1 beat). The row appears with the PDF cover (1 beat), then title / authors / year / folder chip `qc/neutral-atom` fill (2 beats). Hold 2 beats. Pre-warm the fetch once so the recording is not waiting on arXiv; the render may cut the wait between `enter` and `pdf_open`. | 7 beats | `add_click`, `paste`, `enter`, `pdf_open`, `meta_filled`, `folder_set` | `record-library.mjs`, `record-metadata.mjs` |
| **F3 ask-figure** | Open on Figure 1 (p. 2). Ctrl+drag panels c/d into the chat (1 beat). Type **"What do panels c and d show?"** (28 chars; at the recorder's cadence ≈ 1.9 s = 2 beats). Send. Answer streams with `p.2` chips (4 beats shown; the model wait is cut). Click a chip → PDF jumps (1 beat). Then the second prompt "find the two most-cited papers that build on this one and save them" is typed **before** the shot's second segment starts (it is shown already typed), Send (1 beat), tool steps + approval card (2 beats), **Allow in this chat** → two pages land (1 beat). Fresh suite workspace each run. | 15 beats across two segments | `drag_start`, `drop`, `ask_typed`, `send`, `answer_start`, `answer_done`, `cite_click`, `cite_jump`, `agent_ask_sent`, `approval_card`, `allow`, `pages_landed` | `record-native-agentic.mjs` (already writes a timing manifest; add these names and the short prompt) |
| **F4 ipad-ink** | iPad framing: Chromium with an iPad Pro 11" viewport (834 × 1194 CSS, 2×, touch on). Same paper. Pen input via CDP with `pointerType: 'pen'` and pressure: circle "non-local connectivity" (2 beats); the ink block appears in Notes (1 beat). The desktop card in the film shows F1's Notes with the new ink block: record F4 with Notes open so the block's appearance is in the same frames, or composite the block in Remotion from F4's `ink_block` frame. | 3 beats | `ink_start`, `ink_end`, `ink_block` | `record-ink.mjs` (pen path), `record-notes.mjs` (CDP pen) |
| **F4b phone** | Phone framing: 390 × 844 CSS at 3×. Open the same page; Notes shows the block, the equation and the ink block; scroll position matches. Two seconds, still. | 1 beat + hold | `open`, `settled` | new, trivial |
| F5 search-3000 (clip only) | Paper open. Ctrl+F, type `3000`; "3,000-qubit" is marked across a line break; Enter steps once. Then Ctrl+P, type `quntum computng` → label match → open. | clip | `find_open`, `find_typed`, `match`, `step`, `palette_open`, `palette_match` | `record-search.mjs` |
| F7 collab (clip) | Two browser contexts in one shared workspace page; cursors and edits live. | clip | `peer_join`, `peer_types`, `merge` | `record-collab.mjs` |
| F8 mcp (clip) | Claude Code with the Gamma plugin: `@Gamma, in the Rydberg arrays paper, how is the blockade radius measured?` → answer with the page reference. Capture a real transcript and replay it through the Remotion Terminal actor if driving Claude Code in Playwright is awkward. | clip | `prompt_sent`, `answer_done` | new |
| **F11 ai-demo** (v8) | Part A as F3. Part B: off camera the abstract clause citing refs 3–5 is made a yellow highlight; in the take the PDF scrolls up to it, one plain click puts its quote in the chat ("PDF passage"), the user types **"Read refs 3–5 and compare what each one showed."** (30 ms per key). The agent (scripted words, Gamma's real tools) runs three `search_papers` at once ("Searching papers, 3 queries…"), then three `fetch_paper` ("Fetching 3 documents…"), and answers with a three-row table citing each reference on p. 6; the steps pill is expanded. | 17 s slot, see `takeAiDemo` | `drag_start` … `ask_sent`, `answer1_start/done`, `cite1_click`, `claim_in_view`, `hl_click`, `passage_chip`, `type2_start`, `ask2_typed`, `ask2_sent`, `search_pill`, `fetch_pill`, `answer2_start/done`, `steps_expanded`, `chat_wheel2` | `tools/record/f11-ai-demo.mjs --mock` |
| F9 translate (clip) | Translate a page in place with the free Microsoft service; figures untouched. | clip | `translate_click`, `page_redrawn` | new |

Not footage (built in Remotion from README text): the `docker run`
terminal, the folder of files, the export arrows, the lockup.

## Chinese UI variant (optional, v2)

Gamma ships a Chinese interface catalog
(`frontend/src/shared/i18n/locales/zh.json`; Settings → Language). The v1
Chinese film uses Chinese captions and narration over the English UI, which
is normal for software demos. If the Chinese version should show a Chinese
UI, re-record F1 and F3 with the recorder's `--lang zh` switch (set the
language in the demo account before capture) into `footage/<shot>-zh/`;
the marks keep the same names so `timeline.ts` needs no change.

## Capture checklist per shot

1. `npm --prefix ../gamma/frontend run build -- --outDir ../artifacts/readme-media/dist` once; point `GAMMA_E2E_DIST` at it (never replace the dev build).
2. `MEDIA_SCRATCH=footage/<shot>` and `DEMO_EXPORT` to the exported demo zip.
3. Run the recorder; it must reload and assert the saved state at the end.
4. Open `frames/` as a contact sheet (`shoot-stills.mjs` or Pillow) and check: cursor visible, no dev-only UI, no credentials, light theme, English.
5. Check `timing.json` marks against the beat budget above; an action that overruns its beats is shortened and re-recorded, never sped up.
6. Encode `shot.mp4`; copy it into `remotion/public/footage/<shot>/`.
