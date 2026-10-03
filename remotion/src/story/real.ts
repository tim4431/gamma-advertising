// The story cut, 1:33.6: the narration leads (beats/story-93s.csv), the cuts sit on the music's beats.
import React from 'react';
import { beat, STORY_END, STORY_FADE_FROM } from '../timeline';
import { Cue } from '../text/Captions';
import { FilmSpec, Vo, voCues } from './StoryFilm';
import { AI_PACE, Seg, takeAiDemo, takeAiNotes, takeCollabPicture, takeIpadPage, takeMath, takeNotesFlow, takePasteNature, takeZoteroImport } from './segments';
import { FreeScene } from './FreeScene';
import { storyEn } from '../strings/story-en';
import voStory from '../data/vo-story-en.json';

export const R = {
  // the lost answer (LostAnswer.tsx), to the narration's words and the music: the answer is pasted on the 8.27 hit
  INTRO: { rain: 0.3, read: 4.35, snips: [4.75, 5.05, 5.35], ask: 5.6, sent: 6.4, paste: 6.85, copy: 7.15, land: beat(8),
    week: 9.35, flip: 10.05, search: 11.95, broke: 12.95, fall: 13.55, snap: beat(15) },
  // the pile lands as one Gamma window (14.72) and holds under "Meet Gamma PDF."; its links draw as the voice names
  // papers, notes and chat sessions; it grows into the real app on the beat (20.26)
  SNAP: beat(15), THREAD1: 17.0, THREAD2: 17.8, THREAD3: 18.2,
  PASTE: beat(21), // 20.26: a paper added by its link, its details filled in
  AI: beat(30), // 28.57: a figure, its cited answer, one click back; then a highlight's cited papers, read and answered
  // notes 47.95, as the chorus comes in: the formula editor, then AI-native editing
  NOTES: beat(51), N_PASTE: beat(51) + 3.0, N_SEND: beat(51) + 5.0, N_CARD: beat(51) + 6.8, N_ALLOW: beat(51) + 8.6,
  IPAD: beat(63), // 59.05
  COLLAB: beat(69), // 64.57
  CONNECT: beat(75), // 70.10: the apps Gamma works with
  ZOTERO: beat(78), // 72.87: a Zotero library comes in
  MCP: beat(85), // 79.33
  FREE: beat(91), // 84.87
  FOLD: beat(95), LOCKUP: beat(96), // 88.56 the end card; the tagline 89.49; the music fades 91.9 → 93.6
};

const T = storyEn;
const ai = takeAiDemo(R.NOTES - R.AI, { ...AI_PACE, passage: 1.1, search: 0.7, fetch: 0.6 });
const notes = takeNotesFlow(R.IPAD - R.NOTES, { paste: R.N_PASTE - R.NOTES, send: R.N_SEND - R.NOTES, approval: R.N_CARD - R.NOTES, allow: R.N_ALLOW - R.NOTES });

export const SEGS: Seg[] = [
  { kind: 'card', at: R.PASTE, end: R.AI, glide: true, ...takePasteNature(R.AI - R.PASTE) },
  { kind: 'card', at: R.AI, end: R.NOTES, shot: ai.shot, edit: ai.edit, cam: ai.cam },
  ...(notes
    ? [{ kind: 'card', at: R.NOTES, end: R.IPAD, ...notes } as Seg]
    : [{ kind: 'card', at: R.NOTES, end: R.N_PASTE, ...takeMath(R.N_PASTE - R.NOTES) } as Seg, { kind: 'card', at: R.N_PASTE, end: R.IPAD, ...takeAiNotes() } as Seg]),
  { kind: 'ipad', at: R.IPAD, end: R.COLLAB, ...takeIpadPage(R.COLLAB - R.IPAD) },
  { kind: 'card', at: R.COLLAB, end: R.CONNECT, ...takeCollabPicture(R.CONNECT - R.COLLAB) },
  { kind: 'scene', shot: 'connections', at: R.CONNECT, end: R.ZOTERO, edit: [] },
  { kind: 'card', at: R.ZOTERO, end: R.MCP, ...takeZoteroImport(R.MCP - R.ZOTERO) },
  { kind: 'scene', shot: 'mcp', at: R.MCP, end: R.FREE, edit: [] },
  { kind: 'scene', shot: 'free', at: R.FREE, end: R.FOLD, edit: [] },
];

// the narration (tools/tts.py on beats/story-93s.csv, en-US-AndrewMultilingualNeural); its lines become the captions
const VO = (voStory as { lines?: Vo['lines'] }).lines ?? [];
const vo: Vo | undefined = VO.length ? { src: 'audio/vo/story-en/vo.wav', lines: VO } : undefined;
// the music-only cut shows the same words at the same times
export const CUES: Cue[] = vo ? voCues(vo, R.FOLD) : [];

// the free scene's badges come in with the words "free", "open source", "host it yourself"
const scenes: FilmSpec['scenes'] = {
  free: ({ seg }) => React.createElement(FreeScene, { from: seg.at, to: seg.end, text: T.free, badgesAt: [0.3, 1.12, 2.43] }),
};

export const SPEC: FilmSpec = {
  segs: SEGS,
  cues: CUES,
  intro: R.INTRO,
  bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, thread3: R.THREAD3, grow: R.PASTE - 0.38, fade: R.PASTE },
  pills: [],
  gather: R.FOLD,
  fold: R.FOLD,
  line: R.LOCKUP,
  fadeFrom: STORY_FADE_FROM,
  end: STORY_END,
  scenes,
  vo,
};

/** The same cut without the voice: music only, the same captions. */
export const SPEC_MUSIC: FilmSpec = { ...SPEC, vo: undefined };
