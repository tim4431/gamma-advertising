// A film's real-footage part as a list of segments. Each segment is one recording (or a built scene)
// in a slot of the music: which capture moment plays at which film time, how the camera frames it,
// and its caption. Shared by the 47 s cut and the _full cut.
import { Anchor, frameBox, has, mark } from '../footage/shots';
import { Key } from '../stage/Camera';
import { Box, Cam, HOME, focus, pad, union } from '../stage/geom';
import { ease } from '../lib/anim';

export type SegKind = 'card' | 'ipad' | 'phone' | 'full' | 'scene';
export type Edit = { dt: number; src: number; hold?: boolean };
export type Shot = { dt: number; c: Cam };
export type Seg = {
  kind: SegKind; shot: string; at: number; end: number;
  edit: Edit[]; cam?: Shot[]; caption?: string; captionTop?: boolean;
  /** ease the camera in from the previous framing instead of cutting */
  glide?: boolean;
};

export const anchorsOf = (s: Seg): Anchor[] => s.edit.map((e) => ({ at: s.at + e.dt, src: e.src, hold: e.hold }));
export const activeSeg = (segs: Seg[], t: number, kinds: SegKind[]) => segs.find((s) => kinds.includes(s.kind) && t >= s.at && t < s.end) ?? null;

const PUSH = 1.035; // each cut drifts in this much over its slot: alive, never dizzy

/** Camera keys for the card segments: a cut (or glide) to each framing, a slow push, gentle eased moves within. */
export const camKeys = (segs: Seg[]): Key[] => {
  const keys: Key[] = [{ t: 0, ...HOME }];
  for (const s of segs) {
    if (s.kind !== 'card') continue;
    const cams = s.cam?.length ? s.cam : [{ dt: 0, c: HOME }];
    const first = cams[0].c;
    if (s.glide) keys.push({ t: s.at, ...first, e: ease.soft }); // eased in from the previous framing
    else keys.push({ t: s.at, ...first, z: first.z / PUSH, jump: true }); // a cut, slightly wide
    for (let i = 1; i < cams.length; i++) keys.push({ t: s.at + cams[i].dt, ...cams[i].c, e: ease.soft });
    if (cams.length === 1 && !s.glide) keys.push({ t: s.end - 0.001, ...first, e: ease.inOut }); // the slow push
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
      cam: [{ dt: 0, c: HOME }, { dt: 1.4, c: { x: 1150, y: 560, z: 1.18 } }, { dt: cite + 0.7, c: { x: 1100, y: 420, z: 1.2 } }],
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
    cam: [{ dt: 0, c: HOME }, { dt: 1.5, c: z(union(FIG, CHAT3), 0.95, 1.2) }, { dt: cite + 1.2, c: z(pad(union(PASSAGE, { x: 1300, y: 400, width: 140, height: 100 }), 40, 60), 0.9, 1.25) }],
  };
};

export const takeHighlight = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'f1-highlight',
  edit: [
    { dt: 0, src: m('f1-highlight', 'select_start', 0.87) + 0.9 - 0.15 }, // the drag starts on the hit
    { dt: 0.62, src: m('f1-highlight', 'block_appear', 3.52) - 0.3 }, // the block lands one beat later
  ],
  cam: [{ dt: 0, c: z(union(b('f1-highlight', 'sentence', { x: 438, y: 571, width: 252, height: 17 }), b('f1-highlight', 'note', { x: 1069, y: 201, width: 349, height: 85 })), 0.86, 1.4, 110) }],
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
    cam: [{ dt: 0, c: z(union(inserted, approval, { x: 1040, y: 760, width: 400, height: 140 }), 0.95, 1.12) }, { dt: 1.8, c: z(union(inserted, approval), 0.95, 1.2) }],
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

// ---- takes used by the _full cut --------------------------------------------------------------

/** The agent finds follow-up papers online and asks before saving them (the later half of f3). */
export const takeAgent = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f3-ask-figure';
  const approval = b(s, 'approval', { x: 807, y: 660, width: 621, height: 142 });
  const save = b(s, 'saveAnswer', { x: 803, y: 443, width: 629, height: 359 });
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'saveSent', 30.05) - 0.9 }, // the request is typed; sent
      { dt: len * 0.25, src: m(s, 'approval', 35.38) - 0.2 }, // cut the search: the approval card
      { dt: len * 0.5, src: m(s, 'allowed', 38.0) - 0.45 }, // Allow in this chat
      { dt: len * 0.66, src: m(s, 'saved1', 41.1) - 0.1 },
      { dt: len * 0.8, src: m(s, 'saved2', 44.62) - 0.05 },
    ],
    cam: [{ dt: 0, c: z(union(approval, save, CHAT3), 0.95, 1.2) }],
  };
};

export const takePages = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'notes-latex',
  edit: [{ dt: 0, src: 20.3 }, { dt: 0.75, src: m('notes-latex', 'drawAt', 21.74) - 0.1 }],
  cam: [{ dt: 0, c: z({ x: 150, y: 180, width: 1100, height: 700 }, 0.9, 1.25) }],
});

export const takePhone = (): Pick<Seg, 'shot' | 'edit'> => ({ shot: 'f4b-phone', edit: [{ dt: 0, src: 0.3 }] });

export const takeLibrarySearch = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'library',
  edit: [{ dt: 0, src: 2.0 }, { dt: len * 0.62, src: 14.1 }],
  cam: [{ dt: 0, c: z(b('library', 'popover', { x: 662, y: 45, width: 691, height: 507 }), 0.9, 1.4) }],
});

export const takeQuickOpen = (): Pick<Seg, 'shot' | 'edit' | 'cam'> => ({
  shot: 'quick-open',
  edit: [{ dt: 0, src: 2.2 }, { dt: 1.2, src: 6.1 }],
  cam: [{ dt: 0, c: z(pad(b('quick-open', 'palette', { x: 440, y: 108, width: 560, height: 212 }), 80, 60), 0.85, 1.45) }],
});

export const takePasteFull = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f2-paste-link';
  return {
    shot: s,
    edit: [
      { dt: 0, src: m(s, 'add_click', 2.12) - 0.55 },
      { dt: len * 0.62, src: m(s, 'meta_open', 6.29) - 0.1 }, // the metadata, fetched
    ],
    cam: [{ dt: 0, c: z(union(b(s, 'add_popover', { x: 1058, y: 44, width: 220, height: 193 }), b(s, 'meta_popover', { x: 1060, y: 122, width: 340, height: 329 })), 0.8, 1.55) }],
  };
};

export const takeTranslate = (len: number): Pick<Seg, 'shot' | 'edit' | 'cam'> => {
  const s = 'f7-translate';
  return {
    shot: s,
    // the redraw takes under a second: play straight through, click to the translated page (before the toggle back)
    edit: [{ dt: 0, src: m(s, 'translate_click', 1.84) - 0.8 }],
    cam: [{ dt: 0, c: z({ x: 0, y: 420, width: 1030, height: 480 }, 0.95, 1.4) }], // the translated body text and the figure's lower edge
  };
};

export const takeConnectorFull = (): Pick<Seg, 'shot' | 'edit'> => ({
  shot: 'connector',
  edit: [{ dt: 0, src: 0.8 }, { dt: 0.9, src: 3.3 }, { dt: 1.8, src: 9.2 }, { dt: 2.5, src: 12.2 }, { dt: 3.05, src: 13.9 }],
});
