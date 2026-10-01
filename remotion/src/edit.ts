// The edit: which capture time shows at which film time (anchors), and where the
// camera looks (keys). Times come from timeline.ts (the music) and the recorders'
// marks (footage/<shot>/timing.json). Captures always play at 1×; an anchor either
// holds just before an event so it lands on its beat, or cuts a wait.
import { Anchor, frameBox, mark } from './footage/shots';
import { Key } from './stage/Camera';
import { Box, HOME, focus, pad, union } from './stage/geom';
import { T, EIGHTH, PERIOD } from './timeline';
import { ease } from './lib/anim';

const m1 = (n: string, fb: number) => mark('f1-highlight', n, fb);
const m2 = (n: string, fb: number) => mark('f2-paste-link', n, fb);
const m3 = (n: string, fb: number) => mark('f3-ask-figure', n, fb);
const m4 = (n: string, fb: number) => mark('f4-ipad-ink', n, fb);
const m4b = (n: string, fb: number) => mark('f4b-phone', n, fb);
const b1 = (n: string, fb: Box) => frameBox('f1-highlight', n, fb);
const b2 = (n: string, fb: Box) => frameBox('f2-paste-link', n, fb);
const b3 = (n: string, fb: Box) => frameBox('f3-ask-figure', n, fb);

// ---- shot switch points (each inside a fast, blurred camera move) ----
export const SWAP = { F2: 11.3, F3: 18.4, DESK: 33.32 };

// ---- F1: highlight → block → equation → scroll away → click → jump back (0 – 11.3) ----
const dragBegins = m1('select_start', 0.87) + 0.9; // the double-press drag starts after the glide
export const F1: Anchor[] = [
  { at: 0, src: dragBegins - T.SELECT }, // the drag lands on the first downbeat
  { at: T.BLOCK - 0.3, src: m1('block_appear', 3.52) - 0.3 }, // cut the wait for the colour tip
  { at: T.BLOCK + 0.4, src: m1('block_appear', 3.52) + 0.4, hold: true }, // hold: "a highlight is a note"
  { at: T.TYPE - 0.05, src: m1('type_start', 4.02) - 0.05 }, // typing; the equation renders on ~6.7 by itself
  { at: T.SCROLL - 0.05, src: m1('scroll_start', 8.16) - 0.05 }, // scroll away on the 7.34 hit
  { at: T.JUMP - 0.25, src: m1('click_block', 10.49) - 0.25 }, // click → the PDF jumps back on 8.26
];
// The desktop in the "anywhere" layout shows the same paper and its notes.
export const F1_DESK: Anchor[] = [{ at: SWAP.DESK, src: m1('end', 12.1), hold: true }];

// ---- F2: + → paste → Enter → the fetched title → metadata → folder chip (11.3 – 18.4) ----
export const F2: Anchor[] = [
  { at: SWAP.F2, src: m2('add_click', 2.12) - (T.ADD - SWAP.F2) }, // the click on + lands on 11.95
  { at: T.ENTER - 0.2, src: m2('enter', 3.73) - 0.2 }, // pause, then Enter on 13.80
  { at: T.BURST - 0.1, src: m2('title_visible', 4.48) + 0.05 }, // the fetched title replaces the id on 14.72
  { at: T.BURST + EIGHTH - 0.05, src: m2('meta_open', 6.29) - 0.05 }, // metadata popover on the next eighth
  { at: T.FILED - 0.05, src: m2('folder_set', 11.74) - 0.05 }, // cut the label typing: the folder chip lands
];
export const F2_PINGS: { box: Box; at: number }[] = [
  { box: b2('title', { x: 1045, y: 90, width: 291, height: 78 }), at: T.BURST },
  { box: b2('meta_title', { x: 1128, y: 165, width: 235, height: 21 }), at: T.BURST + EIGHTH },
  { box: b2('meta_authors', { x: 1128, y: 186, width: 259, height: 21 }), at: T.BURST + 2 * EIGHTH },
  { box: b2('meta_year', { x: 1128, y: 229, width: 259, height: 21 }), at: T.BURST + 3 * EIGHTH },
  { box: b2('folder_chip', { x: 1073, y: 171, width: 118, height: 18 }), at: T.FILED },
];

// ---- F3: figure → question → cited answer → jump → agent → approval → saved papers (18.4 – 33.3) ----
const boxDone = 2.84; // the Ctrl+drag box is drawn by here (frame inspection)
export const F3: Anchor[] = [
  { at: SWAP.F3, src: boxDone - (T.ASK - SWAP.F3) }, // the box drag finishes on 20.26
  { at: T.ASK, src: m3('boxReady', 4.72) }, // the figure is in the composer; the question types
  { at: T.SEND - 0.25, src: m3('pdfSent', 8.09) - 0.25 }, // cut to the end of the question; Send on 22.11
  { at: T.SEND + 0.45, src: m3('streamStart', 12.38) - 0.1 }, // cut the model's wait; the answer streams
  { at: T.CITE - 0.55, src: m3('citationClick', 22.53) - 0.55 }, // the p. 2 chip is clicked on 25.80
  { at: T.AGENT - 0.35, src: m3('saveSent', 30.05) - 0.35 }, // the agent prompt, already typed, is sent on 28.57
  { at: T.APPROVAL - 0.15, src: m3('approval', 35.38) - 0.15 }, // the approval card on 29.49
  { at: T.ALLOW - 0.5, src: m3('allowed', 38.0) - 0.5 }, // "Allow in this chat" on 31.34
  { at: T.ALLOW + 0.35, src: m3('saved1', 41.1) - 0.1 }, // first paper saved
  { at: T.LANDED, src: m3('saved2', 44.62) - 0.05 }, // second paper saved on 32.26
  { at: T.LANDED + 0.6, src: m3('saved2', 44.62) + 0.55, hold: true },
];
const composer: Box = { x: 805, y: 740, width: 627, height: 150 };
const chat: Box = { x: 800, y: 80, width: 640, height: 640 };
export const F3_PINGS: { box: Box; at: number }[] = [
  { box: b3('citation', { x: 1383, y: 482, width: 32, height: 17 }), at: T.CITE - 0.35 },
  { box: b3('approval', { x: 807, y: 660, width: 621, height: 142 }), at: T.APPROVAL + 0.1 },
];

// ---- F4 / F4b: iPad ink and the phone (33.2 – 39.5) ----
export const F4: Anchor[] = [
  { at: T.ANYWHERE, src: m4('ink_start', 1.0) - (T.INK - T.ANYWHERE) }, // the pen touches down on 34.11
];
export const F4B: Anchor[] = [{ at: T.PHONE - 0.3, src: m4b('open', 0.5) - 0.1 }];

// ---- camera ----
const f1Sentence = b1('sentence', { x: 438, y: 571, width: 252, height: 17 });
const f1Note = b1('note', { x: 1069, y: 201, width: 349, height: 85 });
const f1Jumped = b1('jumped', { x: 438, y: 127, width: 252, height: 17 });
const f2Header = b2('notes_header', { x: 1037, y: 82, width: 307, height: 116 });
const f2Add = union(b2('add_popover', { x: 1058, y: 44, width: 220, height: 193 }), b2('add_control', { x: 1246, y: 6, width: 32, height: 32 }));
const f2Meta = union(b2('meta_popover', { x: 1060, y: 122, width: 340, height: 329 }), f2Header);
const f3Figure = b3('figure', { x: 406, y: 335, width: 339, height: 174 });
const f3Save = b3('saveAnswer', { x: 803, y: 443, width: 629, height: 359 });
const f3Approval = union(b3('approval', { x: 807, y: 660, width: 621, height: 142 }), b3('changes', { x: 807, y: 509, width: 621, height: 88 }));

const k = (t: number, c: { x: number; y: number; z: number }, e?: (n: number) => number): Key => ({ t, ...c, e, blur: e === ease.whip });
const OUT = { ...HOME, z: 0.84 };

export const CAMERA: Key[] = [
  // F1: tight on the sentence, then the block beside it, the typing, the scroll, the jump
  k(0, focus(pad(f1Sentence, 120, 60), 0.9, 1.75)),
  k(1.45, focus(pad(f1Sentence, 120, 60), 0.9, 1.75)),
  k(2.0, focus(union(f1Sentence, f1Note), 0.86, 1.6), ease.snap),
  k(3.4, focus(union(f1Sentence, f1Note), 0.86, 1.6)),
  k(3.85, focus(f1Note, 0.6, 1.85), ease.inOut),
  k(6.95, focus(f1Note, 0.6, 1.85)),
  k(7.35, HOME, ease.inOut),
  k(8.45, HOME), // hold through the jump: a blur across it would blend two pages
  k(9.05, focus(union(f1Jumped, f1Note), 0.86, 1.5), ease.inOut),
  k(11.0, focus(union(f1Jumped, f1Note), 0.86, 1.5)),
  // pull out to the whole window; the library is behind the move
  k(11.45, OUT, ease.whip),
  k(11.95, focus(f2Add, 0.5, 1.7), ease.snap),
  k(13.62, focus(f2Add, 0.5, 1.7)),
  k(14.0, focus(f2Header, 0.62, 1.7), ease.whip),
  k(15.08, focus(f2Header, 0.62, 1.7)),
  k(15.35, focus(f2Meta, 0.8, 1.7), ease.snap),
  k(16.45, focus(f2Meta, 0.8, 1.7)),
  k(16.75, focus(f2Header, 0.62, 1.7), ease.snap),
  k(18.15, focus(f2Header, 0.62, 1.7)),
  // into the paper with the chat
  k(18.6, HOME, ease.whip),
  k(19.0, HOME),
  k(19.45, focus(pad(f3Figure, 60, 40), 0.7, 1.55), ease.inOut),
  k(20.1, focus(pad(f3Figure, 60, 40), 0.7, 1.55)),
  k(20.45, focus(composer, 0.8, 1.7), ease.snap),
  k(21.95, focus(composer, 0.8, 1.7)),
  k(22.4, focus(chat, 0.86, 1.4), ease.inOut),
  k(25.0, focus(chat, 0.86, 1.4)),
  k(25.45, HOME, ease.inOut),
  k(27.95, HOME),
  k(28.35, focus(pad(f3Approval, 10, 60), 0.82, 1.55), ease.inOut),
  k(31.45, focus(pad(f3Approval, 10, 60), 0.82, 1.55)),
  k(31.8, focus(f3Save, 0.8, 1.45), ease.inOut),
  k(33.0, focus(f3Save, 0.8, 1.45)),
  // the anywhere layout: the camera rests; the card itself shrinks into the desktop
  k(33.3, HOME, ease.whip),
  // push in on the iPad while the pen circles the claim and the ink block lands in Notes
  k(34.0, HOME),
  k(34.45, { x: 1235, y: 495, z: 1.75 }, ease.inOut),
  k(36.3, { x: 1235, y: 495, z: 1.75 }),
  k(36.75, HOME, ease.inOut), // back out as the phone slides in
];

// Captions: the film reads with the sound off. `top` where the action sits low in the frame.
export type CueSpec = { from: number; to: number; key: string; top?: boolean };
export const CUES: CueSpec[] = [
  { from: 1.95, to: 3.6, key: 'note' },
  { from: 3.75, to: 6.95, key: 'math' },
  { from: 8.5, to: 11.0, key: 'drift' },
  { from: 12.0, to: 13.65, key: 'paste' },
  { from: 16.62, to: 18.3, key: 'filed' },
  { from: 19.35, to: 22.0, key: 'figure', top: true },
  { from: 22.4, to: 26.6, key: 'cite', top: true },
  { from: 26.75, to: 28.3, key: 'lives', top: true },
  { from: 29.6, to: 33.05, key: 'asks', top: true },
  { from: 34.25, to: 36.75, key: 'ink' },
  { from: 36.95, to: 38.65, key: 'device' },
  { from: 39.7, to: 40.5, key: 'docker' },
  { from: 40.62, to: 41.42, key: 'files' },
  { from: 41.55, to: 44.15, key: 'free' },
];

export const SELFHOST = { rise: T.LIFT + 0.3, paste: T.DOCKER, enter: 40.1, folder: T.FOLDER, exports: T.EXPORTS, beat: PERIOD, fold: T.FOLD };
