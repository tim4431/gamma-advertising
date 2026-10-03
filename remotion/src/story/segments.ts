// A film's real-footage part as a list of segments. Each segment is one recording (or a built scene)
// in a slot of the music: which capture moment plays at which film time, how the camera frames it,
// and its caption. Shared by the 47 s cut and the _full cut.
import { Anchor, frameBox, has, mark } from '../footage/shots';
import { Key } from '../stage/Camera';
import { Box, Cam, HOME, clearCaption, focus, pad, union } from '../stage/geom';
import { Easing } from 'remotion';

export type SegKind = 'card' | 'ipad' | 'phone' | 'full' | 'scene';
export type Edit = { dt: number; src: number; hold?: boolean; rate?: number };
export type Shot = { dt: number; c: Cam; jump?: boolean };
export type Seg = {
  kind: SegKind; shot: string; at: number; end: number;
  edit: Edit[]; cam?: Shot[]; caption?: string; captionTop?: boolean;
  /** ease the camera in from the previous framing instead of cutting */
  glide?: boolean;
};

export const anchorsOf = (s: Seg): Anchor[] => s.edit.map((e) => ({ at: s.at + e.dt, src: e.src, hold: e.hold, rate: e.rate }));
export const activeSeg = (segs: Seg[], t: number, kinds: SegKind[]) => segs.find((s) => kinds.includes(s.kind) && t >= s.at && t < s.end) ?? null;

const MOVE = 0.45; // a camera move: quick and decisive, cubic in-out; between moves the camera holds still
const cubic = Easing.inOut(Easing.cubic);

export const XFADE = 0.4; // card-to-card transition: an eased camera move with a crossfade
export const FADE = 0.3; // a card fading in or out next to a scene or a device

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
    edit: len >= m(s, 'end', 5.4) - 0.2
      ? [{ dt: 0, src: m(s, 'start', 0.05) + 0.1 }] // the whole take at its own speed
      : [
        { dt: 0, src: m(s, 'paste', 1.5) - 0.5 },
        { dt: Math.min(1.2, len * 0.33), src: m(s, 'resize_start', 3.5) - 0.15 }, // cut the commit click
      ],
    // the presence bar, the peer's line and the whole picture, all above the caption
    cam: [{ dt: 0, c: (() => {
      const pic = b(s, 'picture_pasted', { x: 270, y: 400, width: 900, height: 465 });
      return clearCaption(z(union(b(s, 'presence', { x: 22, y: 106, width: 1326, height: 20 }), pic, b(s, 'peer_block', { x: 30, y: 200, width: 900, height: 60 })), 0.92, 1.1), pic.y + pic.height + 8);
    })() }],
  };
};

/** Add a paper by its link (f13): + → the Nature link pasted → Enter; Gamma downloads the PDF itself and the DOI lookup
 *  fills in its details (the title turns from the file name into the paper's; the (i) record: authors, year, journal). */
export const takePasteNature = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f13-paste-nature';
  const M = (n: string, fb: number) => m(s, n, fb);
  const enter = M('enter', 3.77), opened = M('opened', 8.12), pdf = M('pdf_open', 10.23), metaOpen = M('meta_open', 12.04);
  const pop = b(s, 'add_popover', { x: 1058, y: 44, width: 220, height: 193 });
  const meta = b(s, 'meta_popover', { x: 1060, y: 122, width: 340, height: 328 });
  const t1 = 0.66 + (enter - 2.16) + 0.28; // a moment after Enter: the "Opening PDF…" wait is cut
  const t2 = t1 + 0.75; // the viewer opens; the wait for the first page is cut
  const tMeta = t2 + (metaOpen - (pdf - 0.28)); // the (i) record opens
  return {
    shot: s,
    edit: [
      { dt: 0, src: M('add_click', 2.16) - 0.66 }, // the pointer on its way to +
      { dt: t1, src: opened - 0.22 },
      { dt: t2, src: pdf - 0.28 }, // the PDF appears; the title becomes the paper's
    ],
    cam: [
      { dt: 0, c: HOME }, // from the bridge, which grows into the card at its normal framing
      { dt: 0.6, c: z(pad(pop, 220, 90), 0.9, 1.6) }, // the link pasted into the + box
      { dt: t1, c: HOME, jump: true },
      { dt: tMeta + 0.55, c: z(pad(meta, 140, 50), 0.9, 1.75) }, // the record Gamma filled in
    ].filter((k) => k.dt < len),
  };
};

/** A Zotero library comes in (f14): the .zip chosen, the review shows the library after the import (collections as
 *  folders), Import to library, then the library with the new folders and the papers' labels. */
export const takeZoteroImport = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f14-zotero-import';
  const M = (n: string, fb: number) => m(s, n, fb);
  const choose = M('choose', 7.61), review = M('review_ready', 8.31), click = M('import_click', 11.52), lib = M('library', 16.58);
  const dlg = b(s, 'review_dialog', { x: 160, y: 83, width: 1120, height: 733 });
  const tree = b(s, 'review_tree', { x: 728, y: 292, width: 535, height: 370 });
  const tClick = Math.max(2.4, len * 0.42); // the review holds, then Import to library
  const tLib = tClick + 0.65; // the import's progress, then the library
  return {
    shot: s,
    edit: [
      { dt: 0, src: choose - 0.36 }, // Choose .zip… — the archive uploads and is read
      { dt: tClick - 0.35, src: click - 0.35 }, // onto Import to library
      { dt: tLib, src: lib - 0.15 }, // the library: three new folders, ten papers with their labels
    ],
    cam: [
      { dt: 0, c: z(pad(dlg, 20, 20), 0.95, 1.2) },
      { dt: review - choose + 0.36 + 0.5, c: z(pad(tree, 30, 30), 0.92, 1.55) }, // the folders the collections become
      { dt: tClick - 0.35, c: z(pad(dlg, 20, 20), 0.95, 1.2), jump: true },
      { dt: tLib, c: z({ x: 0, y: 186, width: 1440, height: 400 }, 0.96, 1.3), jump: true },
    ],
  };
};

/** The library: a search across every PDF lists matching lines in each; one result opens the paper at the passage. */
export const takeLibrary = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'library';
  const pop = b(s, 'popover', { x: 662, y: 45, width: 691, height: 507 });
  const mk = b(s, 'mark', { x: 554, y: 127, width: 173, height: 25 });
  const open = m(s, 'mOpen', 12.9), mark = m(s, 'mMark', 14.42);
  const cut = Math.max(2.6, len - (mark - open + 0.6) - 1.0); // the results hold, then the pointer clicks one
  return {
    shot: s,
    edit: [
      { dt: 0, src: 1.45 }, // the search opens and types; matches in every PDF
      { dt: cut, src: open - 0.6 }, // a result, clicked: the paper opens at the passage, the words marked
    ],
    cam: [
      { dt: 0, c: HOME }, // from the bridge, which grows into the card at its normal framing
      { dt: 0.55, c: z(pad(pop, 30, 20), 0.92, 1.35) },
      { dt: cut, c: HOME, jump: true },
      { dt: cut + (mark - open + 0.6) + 0.3, c: z(pad(mk, 300, 190), 0.9, 1.6) },
    ],
  };
};

/** On iPad, the same notes page: a new block becomes a page to write on, and the pen draws the Rabi curve (f10). */
export const takeIpadPage = (len = 2.8): Pick<Seg, 'shot' | 'edit'> => {
  const s = 'f10-ipad-page';
  if (!has(s)) return { shot: 'f4-ipad-ink', edit: [{ dt: 0, src: m('f4-ipad-ink', 'ink_start', 0.82) - 0.4 }] };
  return {
    shot: s,
    edit: len >= m(s, 'end', 5.1) - m(s, 'tap', 0.69) + 0.4
      ? [{ dt: 0, src: m(s, 'tap', 0.69) - 0.1 }] // the whole take at its own speed: the tap, "/page", the pen's curve
      : [
        { dt: 0, src: m(s, 'type_start', 0.91) - 0.05 }, // "/page" types, "Page to write on" is picked, the sheet opens
        { dt: 0.8, src: m(s, 'draw_start', 2.0) - 0.05 }, // the pen draws the axes and the Rabi curve (2.1 s, real time)
      ],
  };
};

// ---- the AI demo (f11): figure → cited answer → back to the source; then a highlight's three cited papers, compared ----
// Built from the take's marks, so a re-record (another model's timing) still cuts on the same moments. Pointer moves play
// a little fast (1.2–1.3×), the answers' streaming at 2.2×; the stops (the passage, the pills, the table) hold.
export type AiTimes = { send1: number; cite1: number; partB: number; hl: number; send2: number; search: number; answer: number; done: number; expand: number };
/** Pace of the AI take: how fast pointer moves and streamed text play, and how long each stop holds. */
export type AiPace = { lead: number; move: number; stream: number; hover: number; passage: number; chip: number; search: number; fetch: number; table: number };
export const AI_PACE: AiPace = { lead: 0.3, move: 1.15, stream: 1.8, hover: 0.75, passage: 1.4, chip: 0.5, search: 0.85, fetch: 0.75, table: 1.2 };
export const takeAiDemo = (len: number, P: AiPace = AI_PACE): Pick<Seg, 'shot' | 'edit' | 'cam'> & { times: AiTimes } => {
  const lead = P.lead;
  const s = 'f11-ai-demo';
  const M = (n: string, fb: number) => m(s, n, fb);
  if (!has(s)) return { ...takeAsk(0.1, 2.8, 5.0), times: { send1: 2.8, cite1: 5.0, partB: 6.3, hl: 7.5, send2: 10.2, search: 10.35, answer: 11.8, done: 13.9, expand: len - 2.25 } };
  const typeStart = M('type_start', 3.88), typed = M('ask_typed', 4.71), sent = M('ask_sent', 5.75);
  const a1 = M('answer1_start', 6.59), a1done = M('answer1_done', 9.58), cite = M('cite1_click', 12.6);
  const inView = M('claim_in_view', 15.18), hlClick = M('hl_click', 16.62);
  const type2 = M('type2_start', 18.38), typed2 = M('ask2_typed', 19.82), sent2 = M('ask2_sent', 20.89);
  const search = M('search_pill', 21.95), fetch = M('fetch_pill', 23.4), fetchDone = M('fetch_done', 23.73);
  const a2 = M('answer2_start', 24.34), a2done = M('answer2_done', 28.92), expanded = M('steps_expanded', 31.16), wheel2 = M('chat_wheel2', 31.78);
  // film times inside the slot
  const t = {} as AiTimes;
  // `lead`: the first frame holds (the voice finishes its line over the real app), then the drag plays at 1.4×
  const drag0 = M('drag_start', 1.56) - 0.13;
  const tType = lead + (M('drop', 2.51) - drag0) / P.move + 0.18; // the figure has dropped into the chat; the question types at its own speed
  const tTyped = tType + (typed - (typeStart - 0.06));
  t.send1 = tTyped + (sent - typed) / P.move;
  const tA = t.send1 + 0.15;
  const tAdone = tA + (a1done - a1 + 0.05) / P.stream;
  const tHover = tAdone + 0.25; // the p. 2 chip, hovered: its quote shows
  t.cite1 = tHover + P.hover;
  t.partB = t.cite1 + P.passage; // the passage holds, zoomed
  t.hl = t.partB + (hlClick - inView + 0.1) / P.move;
  const tType2 = t.hl + P.chip;
  const tTyped2 = tType2 + (typed2 - (type2 - 0.06));
  t.send2 = tTyped2 + (sent2 - typed2) / P.move;
  t.search = t.send2 + 0.15;
  const tFetch = t.search + P.search;
  t.answer = tFetch + P.fetch;
  t.done = t.answer + (a2done - a2 + 0.05) / P.stream;
  t.expand = Math.max(t.done + P.table, len - 3.2);
  const edit: Edit[] = [
    ...(lead > 0 ? [{ dt: 0, src: drag0, hold: true }] : []), // the paper and the chat, side by side
    { dt: lead, src: drag0, rate: P.move }, // part A: Ctrl+drag the figure into the chat
    { dt: tType, src: typeStart - 0.06 }, // the question types in
    { dt: tTyped, src: typed, rate: P.move }, // onto Send
    { dt: tA, src: a1 - 0.05, rate: P.stream }, // cut the model's wait; the answer streams
    { dt: tHover, src: cite - P.hover }, // the p. 2 chip's preview; the click; the PDF jumps to the passage
    { dt: t.partB, src: inView - 0.1, rate: P.move }, // part B: up on the abstract, the pointer goes to the yellow highlight
    { dt: tType2, src: type2 - 0.06 }, // its passage is in the chat; the question types in
    { dt: tTyped2, src: typed2, rate: P.move },
    { dt: t.search, src: search - 0.04 }, // "Searching papers, 3 queries…", held so it can be read
    { dt: t.search + 0.3, src: search + 0.26, hold: true },
    { dt: tFetch, src: fetch - 0.06 }, // "Fetching 3 documents…"
    { dt: tFetch + 0.3, src: Math.min(fetch + 0.24, fetchDone - 0.05), hold: true },
    { dt: t.answer, src: a2 - 0.05, rate: P.stream }, // the comparison streams
    { dt: t.done, src: a2done, hold: true }, // the table, held
    { dt: t.expand, src: expanded - 0.3 }, // the steps pill, clicked: every call
    { dt: t.expand + 0.9, src: wheel2 - 0.03, rate: 1.3 }, // the chat brings the table back up under them
    { dt: t.expand + 1.3, src: wheel2 + 0.6, hold: true },
  ];
  const fig = b(s, 'figure', { x: 406, y: 335, width: 339, height: 174 });
  const passage = b(s, 'cited_passage', { x: 405, y: 127, width: 307, height: 23 });
  const claim = b(s, 'claim', { x: 288, y: 422, width: 453, height: 48 });
  const chip = b(s, 'passage_chip', { x: 810, y: 774, width: 615, height: 47 });
  const chatLow: Box = { x: 796, y: 430, width: 644, height: 470 }; // the question, the pills, the answer as it streams
  const c0 = b(s, 'composer', { x: 803, y: 761, width: 629, height: 131 });
  const composer = c0.y + c0.height + 6; // the message box's bottom edge
  const chatEnd = union(b(s, 'steps_expanded', { x: 807, y: 391, width: 621, height: 131 }), b(s, 'answer2_expanded', { x: 803, y: 359, width: 629, height: 444 }));
  return {
    shot: s,
    edit,
    cam: [
      { dt: 0, c: HOME }, // from the bridge, which grows into the card at its normal framing
      // the figure and the chat, its composer clear of the caption (the question types there)
      { dt: lead + 0.5, c: clearCaption(z(union(fig, { x: 794, y: 300, width: 646, height: 600 }), 0.95, 1.25), composer) },
      { dt: t.cite1 + 0.5, c: z(pad(passage, 90, 70), 0.75, 2.2) }, // after the click: onto the cited passage
      { dt: t.partB, c: clearCaption(z(pad(union(claim, chip), 30, 40), 0.95, 1.3), composer), jump: true }, // the highlight and the chat, together
      { dt: t.send2 + 0.45, c: clearCaption(z(chatLow, 0.95, 1.5), composer - 40) }, // onto the chat: the agent's steps, then its answer
      { dt: t.expand + 1.3, c: clearCaption(z(pad(chatEnd, 10, 10), 0.95, 1.5), chatEnd.y + chatEnd.height + 8) },
    ],
    times: t,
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
