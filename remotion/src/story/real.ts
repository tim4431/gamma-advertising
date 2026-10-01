// The real-footage half of the story film: beats, edit lists (capture time per film time) and camera.
// Captures always play at 1×; an anchor either holds just before an event or cuts a wait.
import { beat, EIGHTH } from '../timeline';
import { Anchor, frameBox, has, mark } from '../footage/shots';
import { Key } from '../stage/Camera';
import { Box, HOME, focus, pad, union } from '../stage/geom';
import { ease } from '../lib/anim';

export const R = {
  // bridge (abstract): the pile becomes one window, paper | notes | AI, linked
  SNAP: beat(11), THREAD1: beat(12), THREAD2: beat(13), THREAD3: beat(13) + EIGHTH, GROW: beat(14) - 0.55, REAL: beat(14), // 13.80
  // act 2: the AI reads with you
  A_ASK: beat(15), A_SEND: beat(16), A_STREAM: beat(16) + 0.45, A_CITE: beat(19), // 14.72, 15.65, 18.42
  // act 3: notes that keep up
  N_HL: beat(23), N_MATH: beat(25), N_PIC: beat(29), N_AI: beat(31), // 22.11, 23.95, 27.65, 29.49
  // act 4: flashes
  F_COLLAB: beat(35), F_PEN: beat(37), F_PHONE: beat(38) + EIGHTH, F_SEARCH: beat(39) + EIGHTH, F_LINK: beat(41), // 33.18, 35.03, 36.41, 37.34, 38.72
  END_REAL: beat(43), // 40.57
  PILLS: [beat(43), beat(44), beat(45)], GATHER: beat(46), FOLD: beat(47), LOCKUP: beat(48),
};

/** Which recording fills the card at film time t (null: the card is hidden). */
export const REF_SHOT = has('f6-reference') ? 'f6-reference' : 'f3-ask-figure';
export const cardShot = (t: number): string | null => {
  if (t < R.REAL) return null;
  if (t < R.N_HL) return REF_SHOT;
  if (t < R.N_MATH) return 'f1-highlight';
  if (t < R.N_PIC) return 'notes-latex';
  if (t < R.N_AI) return has('f5-picture') ? 'f5-picture' : 'collab';
  if (t < R.F_COLLAB) return 'ai-notes';
  if (t < R.F_PEN) return 'collab';
  if (t < R.F_SEARCH) return null; // iPad and phone show in device frames
  if (t < R.F_LINK) return 'search';
  if (t < R.END_REAL + 0.3) return 'f2-paste-link';
  return null;
};

const m = (shot: string, n: string, fb: number) => mark(shot, n, fb);

// ---- act 2 stand-in until the reference shot is recorded: figure → cited answer → one click back ----
const F3: Anchor[] = [
  { at: R.REAL, src: 2.84 - (R.A_ASK - R.REAL) }, // the Ctrl+drag box is drawn by 14.72
  { at: R.A_ASK, src: m('f3-ask-figure', 'boxReady', 4.72) }, // the figure sits in the composer; the question types
  { at: R.A_SEND - 0.25, src: m('f3-ask-figure', 'pdfSent', 8.09) - 0.25 }, // Send on 15.65
  { at: R.A_STREAM, src: m('f3-ask-figure', 'streamStart', 12.38) - 0.1 }, // cut the model's wait
  { at: R.A_CITE - 0.55, src: m('f3-ask-figure', 'citationClick', 22.53) - 0.55 }, // the p. 2 chip, clicked on 18.42
];
// ---- act 2 once f6-reference exists: quote a citing passage, ask, it fetches and reads the reference ----
const F6: Anchor[] = [
  { at: R.REAL, src: m('f6-reference', 'select_start', 1) - 0.3 },
  { at: R.A_ASK, src: m('f6-reference', 'type_start', 4) - 0.1 },
  { at: R.A_SEND - 0.25, src: m('f6-reference', 'ask_sent', 7) - 0.25 },
  { at: R.A_SEND + 0.5, src: m('f6-reference', 'working_pill', 8) - 0.1 }, // "Fetching…"
  { at: R.A_SEND + 1.6, src: m('f6-reference', 'answer_start', 15) - 0.1 }, // cut the reading wait
  { at: R.A_CITE - 0.55, src: m('f6-reference', 'cite_click', 25) - 0.55 },
];

export const EDIT: Record<string, Anchor[]> = {
  'f3-ask-figure': F3,
  'f6-reference': F6,
  'f1-highlight': [
    { at: R.N_HL, src: m('f1-highlight', 'select_start', 0.87) + 0.9 - 0.15 }, // the drag starts on the 22.11 hit
    { at: R.N_HL + 0.92 - 0.3, src: m('f1-highlight', 'block_appear', 3.52) - 0.3 }, // the block lands on 23.03
  ],
  'notes-latex': [
    { at: R.N_MATH, src: 9.2 }, // \frac and \Omega autocomplete, live preview above
    { at: R.N_MATH + 1.85, src: 13.9 }, // \langle autocomplete
    { at: R.N_MATH + 2.85, src: 19.55, hold: true }, // the display equation renders
  ],
  'f5-picture': [
    { at: R.N_PIC, src: m('f5-picture', 'paste', 0.66) - 0.25 }, // the screenshot lands, full width
    { at: R.N_PIC + 0.6, src: m('f5-picture', 'resize_start', 3.6) - 0.05 }, // drag its edge: it shrinks to size
  ],
  'ai-notes': [
    { at: R.N_AI, src: m('ai-notes', 'pasted', 3.73) - 0.35 }, // the slide is in the chat
    { at: R.N_AI + 0.7, src: m('ai-notes', 'sent', 7.08) - 0.35 }, // the request, sent
    { at: R.N_AI + 1.4, src: m('ai-notes', 'approval', 10.32) - 0.1 }, // the approval card
    { at: R.N_AI + 2.25, src: m('ai-notes', 'allowed', 13.82) - 0.4 }, // Allow once; the equation lands in the note
  ],
  collab: [{ at: R.F_COLLAB, src: 5.6 }],
  'f4-ipad-ink': [{ at: R.F_PEN, src: m('f4-ipad-ink', 'ink_start', 0.82) - 0.1 }],
  'f4b-phone': [{ at: R.F_PHONE, src: 0.4 }],
  search: [{ at: R.F_SEARCH, src: 2.2 }],
  'f2-paste-link': [
    { at: R.F_LINK, src: m('f2-paste-link', 'paste', 3.0) - 0.3 },
    { at: R.F_LINK + 1.1, src: m('f2-paste-link', 'title_visible', 4.48) + 0.05 },
  ],
};

// ---- camera on the card (stage coords; boxes in capture CSS px) ----
const b = (shot: string, n: string, fb: Box) => frameBox(shot, n, fb);
const k = (t: number, c: { x: number; y: number; z: number }, e: (n: number) => number = ease.inOut): Key => ({ t, ...c, e });
/** A cut: the camera jumps to `c` (no move), then drifts in by `push` over `dur`. */
const cut = (t: number, c: { x: number; y: number; z: number }, dur: number, push = 1.05): Key[] => [
  { t, ...c, z: c.z / push, jump: true }, k(t + dur, c, ease.out),
];
const fig = b('f3-ask-figure', 'figure', { x: 406, y: 335, width: 339, height: 174 });
const passage = b('f3-ask-figure', 'passage', { x: 405, y: 127, width: 307, height: 23 });
const composer: Box = { x: 805, y: 740, width: 627, height: 150 };
const chat: Box = { x: 800, y: 80, width: 640, height: 640 };
const f1 = union(b('f1-highlight', 'sentence', { x: 438, y: 571, width: 252, height: 17 }), b('f1-highlight', 'note', { x: 1069, y: 201, width: 349, height: 85 }));
const latex: Box = { x: 10, y: 140, width: 900, height: 200 };
const pic: Box = { x: 150, y: 200, width: 1150, height: 640 }; // the pasted picture at full width, then smaller
const aiChat = b('ai-notes', 'chat', { x: 1039, y: 95, width: 401, height: 805 });
const aiApproval = b('ai-notes', 'approval', { x: 1051, y: 358, width: 377, height: 309 });
const aiInserted = b('ai-notes', 'inserted', { x: 56, y: 247, width: 955, height: 98 });
const collab = union(b('collab', 'presence', { x: 22, y: 106, width: 1326, height: 20 }), b('collab', 'questions', { x: 30, y: 329, width: 1388, height: 80 }));
const search = union(b('search', 'find', { x: 936, y: 45, width: 380, height: 57 }), b('search', 'match', { x: 834, y: 569, width: 49, height: 20 }));
const link = union(b('f2-paste-link', 'add_popover', { x: 1058, y: 44, width: 220, height: 193 }), b('f2-paste-link', 'notes_header', { x: 1037, y: 82, width: 307, height: 116 }));

export const CAM: Key[] = [
  k(0, HOME), k(R.REAL + 0.25, HOME),
  k(R.REAL + 0.7, focus(pad(fig, 60, 40), 0.7, 1.5)),
  k(R.A_ASK, focus(pad(fig, 60, 40), 0.7, 1.5)),
  k(R.A_ASK + 0.3, focus(composer, 0.8, 1.7), ease.snap),
  k(R.A_SEND + 0.2, focus(composer, 0.8, 1.7)),
  k(R.A_SEND + 0.6, focus(chat, 0.86, 1.4)),
  k(R.A_CITE - 0.7, focus(chat, 0.86, 1.4)),
  k(R.A_CITE - 0.25, HOME), // the click: see both sides
  k(R.A_CITE + 0.95, focus(pad(passage, 150, 110), 0.8, 1.6)), // then the cited passage, highlighted
  k(R.N_HL - 0.05, focus(pad(passage, 150, 110), 0.8, 1.6)),
  ...cut(R.N_HL, focus(f1, 0.86, 1.5, 1, 0, 110), 1.84), // sentence above the caption
  ...cut(R.N_MATH, focus(latex, 0.86, 1.65), 3.7),
  ...cut(R.N_PIC, focus(pic, 0.8, 1.5), 1.84),
  ...cut(R.N_AI, focus(pad(aiChat, 0, -120), 0.9, 1.35), 1.3),
  k(R.N_AI + 1.4, focus(pad(aiApproval, 20, 30), 0.8, 1.55)),
  k(R.N_AI + 2.3, focus(pad(aiApproval, 20, 30), 0.8, 1.55)),
  k(R.N_AI + 2.75, focus(union(aiInserted, aiApproval), 0.9, 1.15)),
  k(R.N_AI + 3.65, focus(union(aiInserted, aiApproval), 0.9, 1.15)),
  ...cut(R.F_COLLAB, focus(collab, 0.9, 1.4), 1.85),
  { t: R.F_PEN, ...HOME, jump: true },
  ...cut(R.F_SEARCH, focus(pad(search, 40, 40), 0.8, 1.5), 1.38),
  ...cut(R.F_LINK, focus(link, 0.55, 1.7), 1.85),
];
