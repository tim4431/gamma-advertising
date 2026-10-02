// The 47 s cut: beats on the music grid and the real-footage segments.
import { beat, EIGHTH, FADE_FROM, END } from '../timeline';
import { Cue } from '../text/Captions';
import { FilmSpec } from './StoryFilm';
import { REF_SHOT, Seg, takeAiNotes, takeAsk, takeCollabPicture, takeConnector, takeHighlight, takeIpadPage, takeMath } from './segments';
import { storyEn } from '../strings/story-en';

export const R = {
  // bridge (abstract): the pile becomes one window, paper | notes | AI, linked
  SNAP: beat(11), THREAD1: beat(12), THREAD2: beat(13), THREAD3: beat(13) + EIGHTH, GROW: beat(14) - 0.55, REAL: beat(14), // 13.80
  // act 2: the AI reads with you (ask 14.72, send 15.65, cite 18.42)
  A_ASK: beat(15), A_SEND: beat(16), A_CITE: beat(19),
  // act 3: notes — highlight 22.11, formula editor 23.95 straight into AI-native editing 27.65 (same page),
  // then the page moves to an iPad: a page block to draw the curve on 31.34, then together + picture 34.11
  N_HL: beat(23), N_MATH: beat(25), N_AI: beat(29), IPAD: beat(33), N_COLLAB: beat(36) + EIGHTH, // the drawing gets half a beat more
  // act 4: connections 36.88, Connector 39.64, Codex over MCP 41.49
  CONNECT: beat(39), CONNECTOR: beat(42), MCP: beat(44),
  FOLD: beat(47), LOCKUP: beat(48), // 44.26 the break: everything folds into the mark
};

const T = storyEn;
const A = REF_SHOT === 'f6-reference' ? T.reference : T.figure;

export const SEGS: Seg[] = [
  { kind: 'card', at: R.REAL, end: R.N_HL, glide: true, ...takeAsk(R.A_ASK - R.REAL, R.A_SEND - R.REAL, R.A_CITE - R.REAL) },
  { kind: 'card', at: R.N_HL, end: R.N_MATH, ...takeHighlight() },
  { kind: 'card', at: R.N_MATH, end: R.N_AI, ...takeMath(R.N_AI - R.N_MATH) },
  { kind: 'card', at: R.N_AI, end: R.IPAD, ...takeAiNotes() },
  { kind: 'ipad', at: R.IPAD, end: R.N_COLLAB, ...takeIpadPage() },
  { kind: 'card', at: R.N_COLLAB, end: R.CONNECT, ...takeCollabPicture(R.CONNECT - R.N_COLLAB) },
  { kind: 'scene', shot: 'connections', at: R.CONNECT, end: R.CONNECTOR, edit: [] },
  { kind: 'full', at: R.CONNECTOR, end: R.MCP, ...takeConnector(R.MCP - R.CONNECTOR) },
  { kind: 'scene', shot: 'mcp', at: R.MCP, end: R.FOLD, edit: [] },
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
  { from: 27.75, to: 31.25, text: T.aiEdit },
  { from: 31.85, to: 34.45, text: T.ipadPage }, // after the card has become the iPad
  { from: 34.68, to: 36.78, text: T.collabPicture },
  { from: 37.0, to: 39.55, text: T.connections },
  { from: 39.75, to: 41.4, text: T.connector },
  { from: 41.65, to: 44.15, text: T.mcp, top: true },
];

export const SPEC: FilmSpec = {
  segs: SEGS,
  cues: CUES,
  bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.GROW, fade: R.REAL },
  pills: [], // the list of promises is gone; the end card follows the last scene
  gather: R.FOLD,
  fold: R.FOLD,
  line: R.LOCKUP,
  fadeFrom: FADE_FROM,
  end: END,
};
