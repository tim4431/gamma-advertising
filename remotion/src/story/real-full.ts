// The _full cut: the whole 103 s track. Same intro, bridge and first acts as the 47 s cut, then
// the chorus carries the rest of the product; the end card holds through the final lift (92 s).
import React from 'react';
import { beat, EIGHTH, PERIOD } from '../timeline';
import { has, mark } from '../footage/shots';
import { Cue } from '../text/Captions';
import { FilmSpec } from './StoryFilm';
import { R, SEGS as SHORT_SEGS, CUES as SHORT_CUES } from './real';
import {
  Seg, takeAgent, takeCollab, takeConnectorFull, takeLibrarySearch, takePages, takePasteFull, takePhone, takeQuickOpen, takeTranslate,
} from './segments';
import { ImportExport, Models } from './FlowScenes';
import { SelfHost } from '../scenes/SelfHost';
import { storyEn } from '../strings/story-en';

const T = storyEn, F = storyEn.full;
const b = beat;

export const RF = {
  COLLAB: b(35), PAGES: b(38), IPAD: b(41), PHONE: b(43), SEARCH: b(45), // 33.18 … 42.41
  PASTE: b(47), // 44.26 the break
  CONNECTOR: b(51), JUMP: b(55), AGENT: b(57), // 47.95 chorus
  MCP: b(63), TRANSLATE: b(67), MODELS: b(71), // 59.03
  PORTABLE: b(75), SERVER: b(80), // 70.10, 74.72
  RECAP: b(87), // 81.18, eight flashes of an eighth each
  PILLS: [b(91), b(92), b(93), b(94), b(95)], GATHER: b(97), FOLD: b(98), LINE: 92.02,
  END: 100.0, FADE: 98.4,
};

const card = (at: number, end: number, take: Pick<Seg, 'shot' | 'edit' | 'cam'>): Seg => ({ kind: 'card', at, end, ...take });
const recapShots: { kind: Seg['kind']; shot: string; src: number }[] = [
  { kind: 'card', shot: 'f1-highlight', src: mark('f1-highlight', 'block_appear', 3.52) + 0.2 },
  { kind: 'card', shot: 'notes-latex', src: 19.7 },
  { kind: 'ipad', shot: 'f4-ipad-ink', src: mark('f4-ipad-ink', 'ink_end', 2.06) },
  { kind: 'card', shot: 'f3-ask-figure', src: 14.6 },
  { kind: 'card', shot: 'f3-ask-figure', src: 23.6 },
  { kind: 'card', shot: 'collab', src: 9.5 },
  { kind: 'card', shot: 'library', src: 5.0 },
  { kind: 'card', shot: 'f2-paste-link', src: 12.2 },
];

export const SEGS_FULL: Seg[] = [
  ...SHORT_SEGS.filter((s) => s.at < R.F_COLLAB), // ask, highlight, math, picture, AI-native editing
  card(RF.COLLAB, RF.PAGES, takeCollab(4.4)),
  card(RF.PAGES, RF.IPAD, takePages()),
  { kind: 'ipad', shot: 'f4-ipad-ink', at: RF.IPAD, end: RF.PHONE, edit: [{ dt: 0, src: mark('f4-ipad-ink', 'ink_start', 0.82) - 0.4 }] },
  { kind: 'phone', at: RF.PHONE, end: RF.SEARCH, ...takePhone() },
  card(RF.SEARCH, RF.PASTE, takeLibrarySearch(RF.PASTE - RF.SEARCH)),
  card(RF.PASTE, RF.CONNECTOR, takePasteFull(RF.CONNECTOR - RF.PASTE)),
  { kind: 'full', at: RF.CONNECTOR, end: RF.JUMP, ...takeConnectorFull() },
  card(RF.JUMP, RF.AGENT, takeQuickOpen()),
  card(RF.AGENT, RF.MCP, takeAgent(RF.MCP - RF.AGENT)),
  { kind: 'scene', shot: 'mcp', at: RF.MCP, end: RF.TRANSLATE, edit: [] },
  has('f7-translate') ? card(RF.TRANSLATE, RF.MODELS, takeTranslate(RF.MODELS - RF.TRANSLATE)) : card(RF.TRANSLATE, RF.MODELS, takeLibrarySearch(RF.MODELS - RF.TRANSLATE)),
  { kind: 'scene', shot: 'models', at: RF.MODELS, end: RF.PORTABLE, edit: [] },
  { kind: 'scene', shot: 'portable', at: RF.PORTABLE, end: RF.SERVER, edit: [] },
  { kind: 'scene', shot: 'server', at: RF.SERVER, end: RF.RECAP, edit: [] },
  ...recapShots.map((r, i): Seg => ({ kind: r.kind, shot: r.shot, at: RF.RECAP + i * EIGHTH, end: RF.RECAP + (i + 1) * EIGHTH, edit: [{ dt: 0, src: r.src }], cam: r.kind === 'card' ? [{ dt: 0, c: { x: 960, y: 540, z: 1.08 } }] : undefined })),
];

export const CUES_FULL: Cue[] = [
  ...SHORT_CUES.filter((c) => c.from < R.F_COLLAB),
  { from: RF.COLLAB + 0.07, to: RF.PAGES - 0.1, text: F.collab },
  { from: RF.PAGES + 0.1, to: RF.IPAD - 0.1, text: F.pages },
  { from: RF.IPAD + 0.1, to: RF.PHONE - 0.1, text: T.pen },
  { from: RF.PHONE + 0.1, to: RF.SEARCH - 0.1, text: F.devices },
  { from: RF.SEARCH + 0.1, to: RF.PASTE - 0.1, text: F.search },
  { from: RF.PASTE + 0.1, to: RF.CONNECTOR - 0.1, text: F.paste },
  { from: RF.CONNECTOR + 0.1, to: RF.JUMP - 0.1, text: F.connector },
  { from: RF.JUMP + 0.1, to: RF.AGENT - 0.1, text: F.jump },
  { from: RF.AGENT + 0.1, to: RF.MCP - 0.1, text: F.agent },
  { from: RF.MCP + 0.15, to: RF.TRANSLATE - 0.1, text: T.mcp, top: true },
  { from: RF.TRANSLATE + 0.1, to: RF.MODELS - 0.1, text: has('f7-translate') ? F.translate : F.search },
  { from: RF.PORTABLE + 0.1, to: RF.SERVER - 0.1, text: F.portable },
  { from: RF.SERVER + 0.5, to: RF.SERVER + 3.4, text: F.server },
  { from: RF.SERVER + 3.5, to: RF.RECAP - 0.15, text: F.files },
  ...F.recap.map((w, i): Cue => ({ from: RF.RECAP + i * EIGHTH + 0.02, to: RF.RECAP + (i + 1) * EIGHTH - 0.02, text: w })),
];

const SCENES: FilmSpec['scenes'] = {
  models: ({ seg }) => React.createElement(Models, { from: seg.at, to: seg.end, title: F.modelsTitle, providers: F.providers }),
  portable: ({ seg }) => React.createElement(ImportExport, { from: seg.at, to: seg.end, imports: F.imports, exports: F.exports, inLabel: F.importLabel, outLabel: F.exportLabel }),
  server: ({ seg }) => React.createElement(SelfHost, { rise: seg.at, paste: seg.at + PERIOD, enter: seg.at + PERIOD + EIGHTH, folder: seg.at + 3 * PERIOD + 0.5, exports: seg.end + 5, beat: PERIOD, fold: seg.end - 0.5 }),
};

export const SPEC_FULL: FilmSpec = {
  segs: SEGS_FULL,
  cues: CUES_FULL,
  bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.GROW, fade: R.REAL },
  pills: F.pills.map((label, i) => ({ label, icon: (['ai', 'open', 'home', 'devices', 'open'] as const)[i], at: RF.PILLS[i] })),
  gather: RF.GATHER,
  fold: RF.FOLD,
  line: RF.LINE,
  fadeFrom: RF.FADE,
  end: RF.END,
  scenes: SCENES,
};
