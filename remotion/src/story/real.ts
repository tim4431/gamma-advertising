// The 47 s cut: beats on the music grid and the real-footage segments.
import { beat, EIGHTH, FADE_FROM, END } from '../timeline';
import { has } from '../footage/shots';
import { Cue } from '../text/Captions';
import { FilmSpec } from './StoryFilm';
import { Seg, takeAiDemo, takeAiNotes, takeCollabPicture, takeHighlight, takeIpadPage, takeMath, takeNotesFlow } from './segments';
import { storyEn } from '../strings/story-en';

export const R = {
  // bridge (abstract), from the intro's big hit: the pile becomes one window, paper | notes | AI, linked
  SNAP: beat(8), THREAD1: beat(9), THREAD2: beat(10), THREAD3: beat(10) + EIGHTH, GROW: beat(11) - 0.55, REAL: beat(11), // 11.03, phrase A
  // annotate the PDF 11.03
  HL: beat(11),
  // the AI 12.88–27.65: the figure (send 15.65, the p. 2 click 17.49), then a paper it cites, read by the agent
  // (select 18.72, the clause lands 20.26, sent on the strongest hit 22.11, fetching 23.33, steps expanded 26.43)
  AI: beat(13), A_SEND: beat(16), A_CITE: beat(18), B_SEL: beat(18) + 1.23, B_CHIP: beat(21), B_SEND: beat(23), B_FETCH: beat(24) + 0.3, B_EXPAND: beat(27) + 0.63,
  // notes 27.65: the formula editor, then AI-native editing (slide 29.49, send 30.41, card 31.34, allow 32.26)
  NOTES: beat(29), N_PASTE: beat(31), N_SEND: beat(32), N_CARD: beat(33), N_ALLOW: beat(34), // the card stays up a full beat
  // the iPad on phrase C 33.18; together 35.95; connections 38.72; Codex over MCP 41.49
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
  { from: 0.6, to: 2.9, text: T.problems.paste },
  { from: 3.1, to: 5.3, text: T.problems.check },
  { from: 5.55, to: 6.95, text: T.problems.notes },
  { from: 7.1, to: 8.15, text: T.problems.familiar },
  { from: 8.4, to: 9.95, text: T.meet },
  { from: 10.1, to: 10.95, text: T.linked },
  { from: 11.15, to: 12.75, text: T.highlight },
  { from: 13.0, to: 15.4, text: T.figure.ask },
  { from: 15.6, to: 17.3, text: T.figure.cites },
  { from: 17.5, to: 18.6, text: T.figure.back },
  { from: 18.8, to: 21.9, text: A.ask },
  { from: 22.1, to: 24.0, text: A.cites },
  { from: 24.2, to: 27.5, text: A.back },
  { from: 27.8, to: 29.35, text: T.math },
  { from: 29.55, to: 33.05, text: T.aiEdit },
  { from: 33.6, to: 35.85, text: T.ipadPage }, // after the card has become the iPad
  { from: 36.1, to: 38.6, text: T.collabPicture },
  { from: 38.85, to: 41.35, text: T.connections },
  { from: 41.65, to: 44.15, text: T.mcp },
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
