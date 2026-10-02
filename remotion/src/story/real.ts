// The 47 s cut: beats on the music grid and the real-footage segments.
import { beat, EIGHTH, FADE_FROM, END } from '../timeline';
import { has } from '../footage/shots';
import { Cue } from '../text/Captions';
import { FilmSpec } from './StoryFilm';
import { Seg, takeAiDemo, takeAiNotes, takeCollabPicture, takeHighlight, takeIpadPage, takeMath, takeNotesFlow } from './segments';
import { storyEn } from '../strings/story-en';

export const R = {
  // bridge (abstract): the pile becomes one window, paper | notes | AI, linked
  SNAP: beat(11), THREAD1: beat(12), THREAD2: beat(13), THREAD3: beat(13) + EIGHTH, GROW: beat(14) - 0.55, REAL: beat(14), // 13.80
  // a highlight becomes a note 13.80
  HL: beat(14),
  // the AI 15.65–27.65: the figure (send 17.49, the p. 2 click 19.34), then a paper it cites, read by the agent
  // (select 20.65, the clause lands on the strongest hit 22.11, send 23.03, fetching 24.25, steps expanded 26.5)
  AI: beat(16), A_SEND: beat(18), A_CITE: beat(20), B_SEL: beat(20) + 1.31, B_CHIP: beat(23), B_SEND: beat(24), B_FETCH: beat(25) + 0.3, B_EXPAND: beat(27) + 0.7,
  // notes 27.65: the formula editor, then AI-native editing (slide 29.49, send 30.41, card 31.34, allow 32.26)
  NOTES: beat(29), N_PASTE: beat(31), N_SEND: beat(32), N_CARD: beat(33), N_ALLOW: beat(34), // the card stays up a full beat
  // the iPad on phrase C 33.18; together + picture 35.95; connections 38.72; Codex over MCP 41.49
  IPAD: beat(35), COLLAB: beat(38), CONNECT: beat(41), MCP: beat(44),
  FOLD: beat(47), LOCKUP: beat(48), // 44.26 the break: everything folds into the mark
};

const T = storyEn;
const A = has('f11-ai-demo') || has('f6-reference') ? T.reference : T.figure;
const rel = (x: number) => x - R.AI;
const notes = takeNotesFlow(R.IPAD - R.NOTES, { paste: R.N_PASTE - R.NOTES, send: R.N_SEND - R.NOTES, approval: R.N_CARD - R.NOTES, allow: R.N_ALLOW - R.NOTES });

export const SEGS: Seg[] = [
  { kind: 'card', at: R.HL, end: R.AI, glide: true, ...takeHighlight() },
  { kind: 'card', at: R.AI, end: R.NOTES, ...takeAiDemo({ send1: rel(R.A_SEND), cite1: rel(R.A_CITE), partB: rel(R.B_SEL), chip: rel(R.B_CHIP), send2: rel(R.B_SEND), fetch: rel(R.B_FETCH), expand: rel(R.B_EXPAND) }) },
  ...(notes
    ? [{ kind: 'card', at: R.NOTES, end: R.IPAD, ...notes } as Seg]
    : [{ kind: 'card', at: R.NOTES, end: R.N_PASTE, ...takeMath(R.N_PASTE - R.NOTES) } as Seg, { kind: 'card', at: R.N_PASTE, end: R.IPAD, ...takeAiNotes() } as Seg]),
  { kind: 'ipad', at: R.IPAD, end: R.COLLAB, ...takeIpadPage() },
  { kind: 'card', at: R.COLLAB, end: R.CONNECT, ...takeCollabPicture(R.CONNECT - R.COLLAB) },
  { kind: 'scene', shot: 'connections', at: R.CONNECT, end: R.MCP, edit: [] },
  { kind: 'scene', shot: 'mcp', at: R.MCP, end: R.FOLD, edit: [] },
];

export const CUES: Cue[] = [
  { from: 0.9, to: 3.45, text: T.problems.paste, top: true },
  { from: 3.75, to: 6.25, text: T.problems.check, top: true },
  { from: 6.55, to: 8.1, text: T.problems.notes, top: true },
  { from: 8.55, to: 10.7, text: T.problems.familiar },
  { from: 11.15, to: 12.75, text: T.meet },
  { from: 12.85, to: 13.75, text: T.linked },
  { from: 13.95, to: 15.5, text: T.highlight },
  { from: 15.8, to: 17.45, text: T.figure.ask },
  { from: 17.65, to: 19.25, text: T.figure.cites },
  { from: 19.45, to: 20.55, text: T.figure.back },
  { from: 20.8, to: 22.9, text: A.ask },
  { from: 23.1, to: 25.0, text: A.cites },
  { from: 25.2, to: 27.5, text: A.back },
  { from: 27.8, to: 29.35, text: T.math },
  { from: 29.55, to: 33.05, text: T.aiEdit },
  { from: 33.6, to: 35.85, text: T.ipadPage }, // after the card has become the iPad
  { from: 36.1, to: 38.6, text: T.collabPicture },
  { from: 38.85, to: 41.35, text: T.connections },
  { from: 41.65, to: 44.15, text: T.mcp, top: true },
];

export const SPEC: FilmSpec = {
  segs: SEGS,
  cues: CUES,
  bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.GROW, fade: R.REAL },
  pills: [],
  gather: R.FOLD,
  fold: R.FOLD,
  line: R.LOCKUP,
  fadeFrom: FADE_FROM,
  end: END,
};
