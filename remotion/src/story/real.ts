// The 47 s cut: beats on the music grid and the real-footage segments.
import { beat, EIGHTH, FADE_FROM, END } from '../timeline';
import { mark } from '../footage/shots';
import { Cue } from '../text/Captions';
import { FilmSpec } from './StoryFilm';
import { REF_SHOT, Seg, takeAiNotes, takeAsk, takeCollab, takeConnector, takeHighlight, takeMath, takePicture } from './segments';
import { storyEn } from '../strings/story-en';

export const R = {
  // bridge (abstract): the pile becomes one window, paper | notes | AI, linked
  SNAP: beat(11), THREAD1: beat(12), THREAD2: beat(13), THREAD3: beat(13) + EIGHTH, GROW: beat(14) - 0.55, REAL: beat(14), // 13.80
  // act 2: the AI reads with you (ask 14.72, send 15.65, cite 18.42)
  A_ASK: beat(15), A_SEND: beat(16), A_CITE: beat(19),
  // act 3: notes that keep up
  N_HL: beat(23), N_MATH: beat(25), N_PIC: beat(29), N_AI: beat(31), // 22.11, 23.95, 27.65, 29.49
  // act 4: flashes
  F_COLLAB: beat(35), F_PEN: beat(37), F_CONN: beat(38) + EIGHTH, F_MCP: beat(40) + EIGHTH, // 33.18, 35.03, 36.41, 38.26
  END_REAL: beat(43), // 40.57
  PILLS: [beat(43), beat(44), beat(45)], GATHER: beat(46), FOLD: beat(47), LOCKUP: beat(48),
};

const T = storyEn;
const A = REF_SHOT === 'f6-reference' ? T.reference : T.figure;

export const SEGS: Seg[] = [
  { kind: 'card', at: R.REAL, end: R.N_HL, glide: true, ...takeAsk(R.A_ASK - R.REAL, R.A_SEND - R.REAL, R.A_CITE - R.REAL) },
  { kind: 'card', at: R.N_HL, end: R.N_MATH, ...takeHighlight() },
  { kind: 'card', at: R.N_MATH, end: R.N_PIC, ...takeMath(R.N_PIC - R.N_MATH) },
  { kind: 'card', at: R.N_PIC, end: R.N_AI, ...takePicture() },
  { kind: 'card', at: R.N_AI, end: R.F_COLLAB, ...takeAiNotes() },
  { kind: 'card', at: R.F_COLLAB, end: R.F_PEN, ...takeCollab() },
  { kind: 'ipad', shot: 'f4-ipad-ink', at: R.F_PEN, end: R.F_CONN, edit: [{ dt: 0, src: mark('f4-ipad-ink', 'ink_start', 0.82) - 0.1 }] },
  { kind: 'full', at: R.F_CONN, end: R.F_MCP, ...takeConnector(R.F_MCP - R.F_CONN) },
  { kind: 'scene', shot: 'mcp', at: R.F_MCP, end: R.END_REAL, edit: [] },
];

export const CUES: Cue[] = [
  { from: 0.9, to: 3.45, text: T.problems.paste, top: true },
  { from: 3.75, to: 6.25, text: T.problems.check, top: true },
  { from: 6.55, to: 8.1, text: T.problems.notes, top: true },
  { from: 8.55, to: 10.7, text: T.problems.familiar },
  { from: 11.15, to: 12.75, text: T.meet },
  { from: 12.85, to: 14.6, text: T.linked },
  { from: 14.75, to: 16.05, text: A.ask },
  { from: 16.2, to: 18.3, text: A.cites },
  { from: 18.5, to: 22.0, text: A.back },
  { from: 22.2, to: 23.88, text: T.highlight },
  { from: 24.0, to: 27.55, text: T.math },
  { from: 27.72, to: 29.4, text: T.picture },
  { from: 29.6, to: 33.05, text: T.aiEdit },
  { from: 33.25, to: 34.95, text: T.collab },
  { from: 35.1, to: 36.33, text: T.pen },
  { from: 36.5, to: 38.18, text: T.connector },
  { from: 38.4, to: 40.45, text: T.mcp, top: true },
];

export const SPEC: FilmSpec = {
  segs: SEGS,
  cues: CUES,
  bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.GROW, fade: R.REAL },
  pills: [{ label: T.pills[0], icon: 'ai', at: R.PILLS[0] }, { label: T.pills[1], icon: 'open', at: R.PILLS[1] }, { label: T.pills[2], icon: 'home', at: R.PILLS[2] }],
  gather: R.GATHER,
  fold: R.FOLD,
  line: R.LOCKUP,
  fadeFrom: FADE_FROM,
  end: END,
};
