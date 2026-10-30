// The cut: every scene and take on a bar of the music (timeline.ts), the captions' times, and the segments in the
// order they are drawn. The words are the language's (strings/notes-<lang>.ts); the times are the same in both.
import { Cue } from '@gamma-film/kit';
import { bar, END } from './timeline';
import { NTB_ERASE, Take, takeDictateEdit, takeLatex, takeMarkdown, takeNtb, takeTranscribe } from './takes';
import type { CaptionKey, NotesText } from './strings/notes-en';

export const R = {
  LOCK: bar(1), // 3.61: the padlocks drop
  GATHER: bar(3), // 7.24: the notes fly into Gamma
  MD: bar(4), // 9.06: Markdown, typed
  TRIP: bar(10), // 19.97: Obsidian and Notion, in and out (two bars: the typing before it needs five and a half)
  IPAD: bar(12), // 23.61 (a new section): Notability's export, drawn on the iPad
  IPAD_REAL: bar(14), // 27.24: the real iPad, the .ntb opened
  EDIT: bar(14) + NTB_ERASE, // 32.69: erase, turn a picture (the eraser's tap)
  GN: bar(19), // 36.33: GoodNotes too
  AI: bar(20), // 38.15 (the lift): handwriting to LaTeX
  DICTATE: bar(24), // 45.42: dictation and the rewrite
  TRANSCRIBE: bar(28), // 52.70: a recording's transcript
  OPEN: bar(30), // 56.33 (a new section): open source, self-hosted
  HOSTAGE: bar(32), // 59.97: the padlock breaks, the formats fan out
  CARD: bar(34), // 63.61: the end card
  LINE: bar(34) + 0.7, // its tagline
  END,
};

/** One caption per beat of the story, each held to just before the next. */
const CUES: { key: CaptionKey; from: number; to: number }[] = [
  { key: 'scattered', from: 0.35, to: R.LOCK - 0.05 },
  { key: 'locked', from: R.LOCK, to: R.GATHER - 0.1 },
  { key: 'markdown', from: R.MD + 0.1, to: R.TRIP - 0.05 },
  { key: 'roundTrip', from: R.TRIP + 0.1, to: R.IPAD - 0.05 },
  { key: 'ntb', from: R.IPAD + 0.1, to: R.IPAD_REAL - 0.05 },
  { key: 'asWere', from: R.IPAD_REAL + 0.1, to: R.EDIT - 0.05 },
  { key: 'keepEditing', from: R.EDIT, to: R.GN - 0.05 },
  { key: 'goodnotes', from: R.GN, to: R.AI - 0.05 },
  { key: 'latex', from: R.AI + 0.1, to: R.DICTATE - 0.05 },
  { key: 'dictate', from: R.DICTATE + 0.1, to: R.TRANSCRIBE - 0.05 },
  { key: 'transcribe', from: R.TRANSCRIBE + 0.1, to: R.OPEN - 0.05 },
  { key: 'openSource', from: R.OPEN + 0.1, to: R.HOSTAGE - 0.05 },
  { key: 'hostage', from: R.HOSTAGE, to: R.CARD - 0.1 },
];
export const cuesFor = (T: NotesText): Cue[] => CUES.map((c) => ({ from: c.from, to: c.to, text: T.captions[c.key] }));

export type SceneId = 'hook' | 'roundTrip' | 'openSource' | 'end';
export type Seg =
  | { kind: 'scene'; id: SceneId; at: number; end: number }
  | { kind: 'card'; take: Take; at: number; end: number }
  /** the iPad: the drawn export until `handoff`, then the take, in one frame */
  | { kind: 'ipad'; take: Take; at: number; handoff: number; end: number };

export const SEGS: Seg[] = [
  { kind: 'scene', id: 'hook', at: 0, end: R.MD },
  { kind: 'card', take: takeMarkdown(R.TRIP - R.MD), at: R.MD, end: R.TRIP },
  { kind: 'scene', id: 'roundTrip', at: R.TRIP, end: R.IPAD },
  { kind: 'ipad', take: takeNtb(R.AI - R.IPAD_REAL), at: R.IPAD, handoff: R.IPAD_REAL, end: R.AI },
  { kind: 'card', take: takeLatex(R.DICTATE - R.AI), at: R.AI, end: R.DICTATE },
  { kind: 'card', take: takeDictateEdit(R.TRANSCRIBE - R.DICTATE), at: R.DICTATE, end: R.TRANSCRIBE },
  { kind: 'card', take: takeTranscribe(R.OPEN - R.TRANSCRIBE), at: R.TRANSCRIBE, end: R.OPEN },
  { kind: 'scene', id: 'openSource', at: R.OPEN, end: R.CARD },
  { kind: 'scene', id: 'end', at: R.CARD, end: R.END },
];
