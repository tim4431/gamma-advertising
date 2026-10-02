// A film's real-footage part as a list of segments. Each segment is one recording (or a built scene)
// in a slot of the music: which capture moment plays at which film time, how the camera frames it,
// and its caption. Shared by the 47 s cut and the _full cut.
import { Anchor, frameBox, has, mark } from '../footage/shots';
import { Key } from '../stage/Camera';
import { Box, Cam, HOME, focus, pad, union } from '../stage/geom';
import { Easing } from 'remotion';

export type SegKind = 'card' | 'ipad' | 'phone' | 'full' | 'scene';
export type Edit = { dt: number; src: number; hold?: boolean };
export type Shot = { dt: number; c: Cam; jump?: boolean };
export type Seg = {
  kind: SegKind; shot: string; at: number; end: number;
  edit: Edit[]; cam?: Shot[]; caption?: string; captionTop?: boolean;
  /** ease the camera in from the previous framing instead of cutting */
  glide?: boolean;
};

export const anchorsOf = (s: Seg): Anchor[] => s.edit.map((e) => ({ at: s.at + e.dt, src: e.src, hold: e.hold }));
export const activeSeg = (segs: Seg[], t: number, kinds: SegKind[]) => segs.find((s) => kinds.includes(s.kind) && t >= s.at && t < s.end) ?? null;

const MOVE = 0.6; // a camera move: short and decisive, cubic in-out; between moves the camera holds still
const cubic = Easing.inOut(Easing.cubic);

export const XFADE = 0.5; // card-to-card transition: an eased camera move with a crossfade
export const FADE = 0.35; // a card fading in or out next to a scene or a device

export const prevSeg = (segs: Seg[], s: Seg) => segs.find((p) => Math.abs(p.end - s.at) < 1e-3) ?? null;
export const nextSeg = (segs: Seg[], s: Seg) => segs.find((p) => Math.abs(p.at - s.end) < 1e-3) ?? null;
const lastCam = (s: Seg) => (s.cam?.length ? s.cam[s.cam.length - 1].c : HOME);

/** Camera keys for the card segments: each shot holds its framing; a cut from another card shot is a short eased move
 *  (with a crossfade, see StoryFilm); any move within a shot is one short eased move. */
export const camKeys = (segs: Seg[]): Key[] => {
  const keys: Key[] = [{ t: 0, ...HOME }];
  for (const s of segs) {
    if (s.kind !== 'card') continue;
    const cams = s.cam?.length ? s.cam : [{ dt: 0, c: HOME }];
    const prev = prevSeg(segs, s);
    if (s.glide) keys.push({ t: s.at, ...cams[0].c, e: cubic });
    else if (prev?.kind === 'card') {
      keys.push({ t: s.at, ...lastCam(prev), e: cubic });
      keys.push({ t: s.at + XFADE, ...cams[0].c, e: cubic });
    } else keys.push({ t: s.at, ...cams[0].c, jump: true });
    for (let i = 1; i < cams.length; i++) {
      if (cams[i].jump) { keys.push({ t: s.at + cams[i].dt, ...cams[i].c, jump: true }); continue; } // a cut inside the take
      keys.push({ t: s.at + cams[i].dt - MOVE, ...cams[i - 1].c, e: cubic }); // hold until the move starts
      keys.push({ t: s.at + cams[i].dt, ...cams[i].c, e: cubic });
    }
  }
  return keys.sort((a, b) => a.t - b.t);
};

// ---------------------------------------------------------------------------------------------
// Takes: one recording's edit and framing, relative to its slot's start. Times from the recorders.
const m = (shot: string, n: string, fb: number) => mark(shot, n, fb);
const b = (shot: string, n: string, fb: Box) => frameBox(shot, n, fb);
const z = (box: Box, fill = 0.86, zmax = 1.45, dy = 0) => focus(box, fill, zmax, 1, 0, dy);

const FIG = b('f3-ask-figure', 'figure', { x: 406, y: 335, width: 339, height: 174 });
const PASSAGE = b('f3-ask-figure', 'passage', { x: 405, y: 127, width: 307, height: 23 });
const CHAT3: Box = { x: 800, y: 80, width: 640, height: 820 };

export const REF_SHOT = has('f6-reference') ? 'f6-reference' : 'f3-ask-figure';

/** The AI reading with you: ask (16.6 s of capture into ~8.3 s), the cited answer, one click back. */
export const takeAsk = (ask: number, send: number, cite: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  if (REF_SHOT === 'f6-reference') {
    const s = 'f6-reference';
    return {
      shot: s,
      edit: [
        { dt: 0, src: m(s, 'select_start', 1) - 0.3 },
        { dt: ask, src: m(s, 'type_start', 4) - 0.1 },
        { dt: send - 0.25, src: m(s, 'ask_sent', 7) - 0.25 },
        { dt: send + 0.5, src: m(s, 'working_pill', 8) - 0.1 },
        { dt: send + 1.6, src: m(s, 'answer_start', 15) - 0.1 },
        { dt: cite - 0.55, src: m(s, 'cite_click', 25) - 0.55 },
      ],
      cam: [{ dt: 0, c: HOME }, { dt: 1.4, c: { x: 1150, y: 560, z: 1.18 } }, { dt: cite + 1.0, c: z(b(s, 'cited', { x: 300, y: 300, width: 500, height: 60 }), 0.7, 1.75) }],
    };
  }
  const s = 'f3-ask-figure';
  return {
    shot: s,
    edit: [
      { dt: 0, src: 2.84 - ask }, // the Ctrl+drag box is drawn by `ask`
      { dt: ask, src: m(s, 'boxReady', 4.72) }, // the figure is in the composer; the question types
      { dt: send - 0.25, src: m(s, 'pdfSent', 8.09) - 0.25 }, // Send on the beat
      { dt: send + 0.45, src: m(s, 'streamStart', 12.38) - 0.1 }, // cut the model's wait
      { dt: cite - 0.55, src: m(s, 'citationClick', 22.53) - 0.55 }, // the p. 2 chip, clicked on the beat
    ],
    // two slow moves: onto the figure and the chat together, then onto the cited passage
    // the passage sits near the card's top edge: zoom far enough (2.5) that `contain` lets it sit near the frame's centre
    cam: [{ dt: 0, c: HOME }, { dt: 1.3, c: z(union(FIG, CHAT3), 0.95, 1.2) }, { dt: cite + 1.0, c: z(pad(PASSAGE, 90, 70), 0.75, 2.5) }], // after the click: onto the cited passage
  };
};

export const takeHighlight = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'f1-highlight',
  edit: [
    { dt: 0, src: m('f1-highlight', 'select_start', 0.87) + 0.9 - 0.15 }, // the drag starts on the hit
    { dt: 0.62, src: m('f1-highlight', 'block_appear', 3.52) - 0.3 }, // the block lands one beat later
  ],
  // it follows the bridge, which grows into the card at its normal framing: start there, then one short move in
  cam: [{ dt: 0, c: HOME }, { dt: 0.75, c: z(union(b('f1-highlight', 'sentence', { x: 438, y: 571, width: 252, height: 17 }), b('f1-highlight', 'note', { x: 1069, y: 201, width: 349, height: 85 })), 0.86, 1.4, 50) }], // dy: the sentence and its toolbar clear the caption, the note and the paper title stay in frame
});

export const takeMath = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'notes-latex',
  edit: len > 5
    ? [{ dt: 0, src: 9.0 }, { dt: len - 1.1, src: 19.55, hold: true }]
    : [{ dt: 0, src: 9.2 }, { dt: 1.85, src: 13.9 }, { dt: 2.85, src: 19.55, hold: true }],
  cam: [{ dt: 0, c: z({ x: 10, y: 140, width: 900, height: 200 }, 0.86, 1.5) }],
});

export const takePicture = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'f5-picture',
  edit: [
    { dt: 0, src: m('f5-picture', 'paste', 0.66) - 0.25 },
    { dt: 0.6, src: m('f5-picture', 'resize_start', 3.6) - 0.05 },
  ],
  cam: [{ dt: 0, c: z({ x: 150, y: 200, width: 1150, height: 640 }, 0.86, 1.3) }],
});

export const takeAiNotes = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'ai-notes';
  const approval = b(s, 'approval', { x: 1051, y: 358, width: 377, height: 309 });
  const inserted = b(s, 'inserted', { x: 56, y: 247, width: 955, height: 98 });
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'pasted', 3.73) - 0.35 }, // the slide is in the chat
      { dt: 0.7, src: m(s, 'sent', 7.08) - 0.35 }, // the request, sent
      { dt: 1.4, src: m(s, 'approval', 10.32) - 0.1 }, // the approval card
      { dt: 2.25, src: m(s, 'allowed', 13.82) - 0.4 }, // Allow once: the equation lands in the note
    ],
    // one framing that holds the note and the chat; a slow drift towards the card
    cam: [{ dt: 0, c: z(union(inserted, approval, { x: 1040, y: 760, width: 400, height: 140 }), 0.95, 1.15) }],
  };
};

export const takeCollab = (src = 5.6): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'collab',
  edit: [{ dt: 0, src }],
  cam: [{ dt: 0, c: z(union(b('collab', 'presence', { x: 22, y: 106, width: 1326, height: 20 }), b('collab', 'questions', { x: 30, y: 329, width: 1388, height: 80 })), 0.9, 1.35) }],
});

export const takeSearch = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'search',
  edit: [{ dt: 0, src: 2.2 }],
  cam: [{ dt: 0, c: z(pad(union(b('search', 'find', { x: 936, y: 45, width: 380, height: 57 }), b('search', 'match', { x: 834, y: 569, width: 49, height: 20 })), 40, 40), 0.8, 1.4) }],
});

export const takePasteLink = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'f2-paste-link',
  edit: [
    { dt: 0, src: m('f2-paste-link', 'paste', 3.0) - 0.3 },
    { dt: 1.1, src: m('f2-paste-link', 'title_visible', 4.48) + 0.05 },
  ],
  cam: [{ dt: 0, c: z(union(b('f2-paste-link', 'add_popover', { x: 1058, y: 44, width: 220, height: 193 }), b('f2-paste-link', 'notes_header', { x: 1037, y: 82, width: 307, height: 116 })), 0.55, 1.6) }],
});

/** The Connector composition (already framed: publisher page, popup, saved), full frame. */
export const takeConnector = (len: number): Pick<Seg, 'shot' | 'edit'> => ({
  shot: 'connector',
  edit: len > 4
    ? [{ dt: 0, src: 0.6 }, { dt: 1.4, src: 3.2 }, { dt: len * 0.45, src: 9.0 }, { dt: len * 0.72, src: 12.1 }]
    : [{ dt: 0, src: 3.2 }, { dt: 0.59, src: 9.2 }, { dt: 1.24, src: 12.25 }],
});

/** Edit together: you paste a picture and size it while a collaborator types (f8); the README collab capture until it exists. */
export const takeCollabPicture = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam' | 'captionTop'> => {
  const s = 'f8-collab-picture';
  if (!has(s)) return takeCollab(4.4);
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'paste', 1.5) - 0.5 },
      { dt: Math.min(1.2, len * 0.33), src: m(s, 'resize_start', 3.5) - 0.15 }, // cut the commit click
    ],
    cam: [{ dt: 0, c: z(union(b(s, 'presence', { x: 22, y: 106, width: 1326, height: 20 }), b(s, 'picture_pasted', { x: 270, y: 400, width: 900, height: 465 }), b(s, 'peer_block', { x: 30, y: 200, width: 900, height: 60 })), 0.92, 1.3) }],
    captionTop: true, // the pasted picture fills the lower half of the page; the header above it is empty
  };
};

/** On iPad, the same notes page: a new block becomes a page to write on, and the pen draws the Rabi curve (f10). */
export const takeIpadPage = (): Pick<Seg, 'shot' | 'edit'> => {
  const s = 'f10-ipad-page';
  if (!has(s)) return { shot: 'f4-ipad-ink', edit: [{ dt: 0, src: m('f4-ipad-ink', 'ink_start', 0.82) - 0.4 }] };
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'type_start', 0.91) - 0.05 }, // "/page" types, "Page to write on" is picked, the sheet opens
      { dt: 0.8, src: m(s, 'draw_start', 2.0) - 0.05 }, // the pen draws the axes and the Rabi curve (2.1 s, real time)
    ],
  };
};

// ---- the AI demo (f11): figure → cited answer → back to the source; then a cited paper read by the agent ----
// `B` = film-time offsets inside the slot (seconds from the slot start), set by real.ts from the music.
export type AiBeats = { send1: number; cite1: number; partB: number; chip: number; send2: number; fetch: number; expand: number };
export const takeAiDemo = (B: AiBeats): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f11-ai-demo';
  if (!has(s)) return takeAsk(0.1, B.send1, B.cite1); // the README capture stands in until f11 is recorded
  const chat = b(s, 'chat', { x: 794, y: 47, width: 646, height: 853 });
  const fig = b(s, 'figure', { x: 406, y: 335, width: 339, height: 174 });
  const passage = b(s, 'cited_passage', { x: 405, y: 127, width: 307, height: 23 });
  const claim = b(s, 'claim', { x: 288, y: 422, width: 453, height: 48 });
  return {
    shot: s,
    // the capture is 80 s (the real search took 30 s); each anchor is a cut on the music, captures play at 1×
    edit: [
      { dt: 0, src: m(s, 'drag_start', 1.54) - 0.11 }, // part A: Ctrl+drag the figure into the chat
      { dt: 1.1, src: m(s, 'ask_typed', 5.72) - 0.7 }, // the short question finishes typing
      { dt: B.send1 - 0.12, src: m(s, 'ask_sent', 6.72) - 0.12 }, // sent on the beat
      { dt: B.send1 + 0.18, src: m(s, 'answer1_start', 8.07) + 1.2 }, // cut the model's wait; the answer streams
      { dt: B.cite1 - 0.65, src: m(s, 'cite1_click', 17.6) - 0.65 }, // hover the p. 2 chip: its quote; the click on the beat
      { dt: B.partB, src: m(s, 'passage_chip', 22.71) - (B.chip - B.partB) }, // part B: select the clause citing ref. 5 …
      { dt: B.chip + 0.1, src: m(s, 'ask2_typed', 27.81) - 0.5 }, // … it lands in the chat on the strongest hit; the question
      { dt: B.send2 - 0.25, src: m(s, 'ask2_sent', 28.86) - 0.25 }, // sent
      // the real tools are fast (the pills show for 0.3–0.5 s): each pill is held a moment so it can be read
      { dt: B.send2 + 0.2, src: m(s, 'search_pill', 30.39) - 0.05 }, // "Searching papers for …"
      { dt: B.send2 + 0.55, src: m(s, 'search_pill', 30.39) + 0.3, hold: true },
      { dt: B.fetch - 0.3, src: m(s, 'fetch_pill', 32.09) - 0.25 }, // "1 step · searched online", then "Fetching arxiv:1908.06101…"
      { dt: B.fetch + 0.15, src: m(s, 'fetch_pill', 32.09) + 0.2, hold: true },
      { dt: B.fetch + 0.5, src: m(s, 'answer2_start', 33.58) - 0.05 }, // cut the reading: the explanation streams
      { dt: B.expand - 0.25, src: m(s, 'steps_expanded', 47.15) - 0.25 }, // every step, expanded
    ],
    cam: [
      { dt: 0, c: z(union(fig, { x: 794, y: 300, width: 646, height: 600 }), 0.95, 1.25) },
      { dt: B.cite1 + 0.6, c: z(pad(passage, 90, 70), 0.75, 2.2) }, // after the click: onto the cited passage
      { dt: B.partB, c: z({ x: 280, y: 400, width: 1160, height: 500 }, 0.95, 1.3), jump: true }, // the clause and the chat, together
    ],
  };
};

// ---- the notes flow (f12): the formula editor, then the AI writes the slide's equation into the note ----
export type NotesBeats = { paste: number; send: number; approval: number; allow: number };
export const takeNotesFlow = (len: number, B: NotesBeats): Pick<Seg, 'shot' | 'edit' | 'cam'> | null => {
  const s = 'f12-notes-flow';
  if (!has(s)) return null;
  const eq = b(s, 'equation_block', { x: 30, y: 150, width: 980, height: 120 });
  const chat = b(s, 'chat', { x: 1040, y: 95, width: 400, height: 805 });
  return {
    shot: s,
    edit: [
      // the formula's second half types in continuously (four autocomplete menus, the live preview) and renders on the beat
      { dt: 0, src: m(s, 'eq_rendered', 7.29) + 0.06 - B.paste },
      { dt: B.paste, src: m(s, 'slide_pasted', 9) - 0.15 }, // the slide goes into the chat
      { dt: B.send - 0.3, src: m(s, 'ask_sent', 12) - 0.3 },
      { dt: B.approval - 0.1, src: m(s, 'approval', 14) - 0.1 }, // the approval card
      { dt: B.allow - 0.35, src: m(s, 'allowed', 16) - 0.35 }, // Allow once: the equation lands
    ],
    cam: [
      { dt: 0, c: z(pad(eq, 40, 90), 0.86, 1.45) },
      { dt: B.paste + 0.2, c: z(union(eq, chat), 0.98, 1.1) }, // the note and the chat together
    ],
  };
};
