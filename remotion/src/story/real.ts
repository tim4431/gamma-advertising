// The 47 s cut: beats on the music grid and the real-footage segments.
import { beat, EIGHTH, FADE_FROM, END } from '../timeline';
import { has } from '../footage/shots';
import { Cue } from '../text/Captions';
import { FilmSpec, Vo } from './StoryFilm';
import { Seg, takeAiDemo, takeAiNotes, takeCollabPicture, takeIpadPage, takeMath, takeNotesFlow } from './segments';
import { storyEn } from '../strings/story-en';
import voStory from '../data/vo-story-en.json';

export const R = {
  // bridge (abstract), from the intro's big hit: the pile lands as one window and holds ("Meet Gamma PDF"); the three
  // links draw quickly on the next beat and its sixteenths, the linked window holds, then it grows into the real app
  SNAP: beat(8), THREAD1: beat(9), THREAD2: beat(9) + EIGHTH / 2, THREAD3: beat(9) + EIGHTH, GROW: beat(11) - 0.38, REAL: beat(11), // 11.03, phrase A
  // the AI 11.03–28.11: a figure, its cited answer, one click back; then a highlight's cited papers, searched, read and
  // compared (its moments come from the take: segments.ts takeAiDemo)
  AI: beat(11),
  // notes 28.11: the formula editor, then AI-native editing (slide 29.49, send 30.41, card 31.34, allow 32.26)
  NOTES: beat(29) + EIGHTH, N_PASTE: beat(31), N_SEND: beat(32), N_CARD: beat(33), N_ALLOW: beat(34), // the card stays up a full beat
  // the iPad on phrase C 33.18; together 35.95; connections 38.72 (two beats); ChatGPT over MCP 40.57
  IPAD: beat(35), COLLAB: beat(38), CONNECT: beat(41), MCP: beat(43),
  FOLD: beat(47), LOCKUP: beat(48), // 44.26 the break: everything folds into the mark
};

const T = storyEn;
const A = has('f11-ai-demo') || has('f6-reference') ? T.reference : T.figure;
const ai = takeAiDemo(R.NOTES - R.AI);
const at = (x: number) => R.AI + x; // a moment of the AI take, in film time
const notes = takeNotesFlow(R.IPAD - R.NOTES, { paste: R.N_PASTE - R.NOTES, send: R.N_SEND - R.NOTES, approval: R.N_CARD - R.NOTES, allow: R.N_ALLOW - R.NOTES });

export const SEGS: Seg[] = [
  { kind: 'card', at: R.AI, end: R.NOTES, glide: true, shot: ai.shot, edit: ai.edit, cam: ai.cam },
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
  { from: 5.55, to: 7.0, text: T.problems.notes }, // the paper tears; a piece lands in each app
  { from: 7.15, to: 8.15, text: T.problems.familiar },
  { from: 8.4, to: 9.3, text: T.meet }, // the window has landed and holds
  { from: 9.45, to: 10.95, text: T.linked },
  { from: 11.15, to: at(ai.times.send1) - 0.05, text: T.figure.ask },
  { from: at(ai.times.send1) + 0.1, to: at(ai.times.cite1) - 0.35, text: T.figure.cites },
  { from: at(ai.times.cite1) - 0.2, to: at(ai.times.partB) - 0.15, text: T.figure.back },
  { from: at(ai.times.partB) + 0.1, to: at(ai.times.send2) - 0.1, text: A.ask },
  { from: at(ai.times.send2) + 0.08, to: at(ai.times.expand) - 0.1, text: A.cites }, // through the table's hold
  { from: at(ai.times.expand) + 0.05, to: R.NOTES - 0.15, text: A.back }, // the steps, expanded
  { from: R.NOTES + 0.12, to: 29.35, text: T.math },
  { from: 29.55, to: 33.05, text: T.aiEdit },
  { from: 33.6, to: 35.85, text: T.ipadPage }, // after the card has become the iPad
  { from: 36.1, to: 38.6, text: T.collabPicture },
  { from: 38.85, to: 40.45, text: T.connections },
  { from: 40.7, to: 44.15, text: T.mcp },
];

// the narration (tools/tts.py on beats/story-47s.csv, en-US-AndrewMultilingualNeural); its lines become the captions
const VO = (voStory as { lines?: Vo['lines'] }).lines;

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
  vo: VO?.length ? { src: 'audio/vo/story-en/vo.wav', lines: VO } : undefined,
};

/** The same cut without the voice: music only, the written captions. */
export const SPEC_MUSIC: FilmSpec = { ...SPEC, vo: undefined };
