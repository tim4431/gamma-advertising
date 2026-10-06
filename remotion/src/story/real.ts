// The story cut, 1:32 over the piano: the narration leads (beats/story-92s.csv), the cuts sit on the beats of the film's
// first track (timeline.ts). One picture for every language: each has its own narration (audio/vo/story-<lang>/) and
// on-screen words (strings/story-<lang>.ts).
import React from 'react';
import { beat, CUTS, CutId } from '../timeline';
import { Cue } from '../text/Captions';
import { FilmSpec, Vo, voCues } from './StoryFilm';
import { AI_PACE, AiPace, Seg, takeAiDemo, takeAiNotes, takeCollabIpad, takeCollabPicture, takeIpadPage, takeMath, takeNotesFlow, takePasteNature, takeZoteroImport } from './segments';
import { LostTimes } from './LostAnswer';
import { FreeScene } from './FreeScene';
import { StoryText, storyEn } from '../strings/story-en';
import { storyZh } from '../strings/story-zh';
import voStoryEn from '../data/vo-story-en.json';
import voStoryZh from '../data/vo-story-zh.json';

// the lost answer (LostAnswer.tsx), at v11's pace with two steps fewer (the opening line is short, the calendar is gone):
// seven papers rain in; the answer is pasted on a beat (6.42); a week later the search finds nothing.
const INTRO: LostTimes = { rain: 0.2, rainSpan: 1.9, rainCount: 7, read: 2.51, snips: [2.91, 3.21, 3.51], ask: 3.76, sent: 4.56, paste: 5.01, copy: 5.31,
  land: beat(6), week: 7.51, flip: 8.2, search: 7.8, broke: 9.3, fall: 10.75, snap: beat(12), calendar: false };

type Times = {
  SNAP: number; THREAD1: number; THREAD2: number; PASTE: number; AI: number;
  NOTES: number; N_PASTE: number; N_SEND: number; N_CARD: number; N_ALLOW: number;
  IPAD: number; COLLAB: number; CONNECT: number; ZOTERO: number; MCP: number; FREE: number; FOLD: number; LOCKUP: number;
};
type CutDef = { intro: LostTimes; R: Times; ai: AiPace; music: { full: string; bed: string }; credit: (t: StoryText) => string; vo: string };

// the pile lands as one Gamma window (11.95) and holds under "Meet Gamma PDF."; its two links draw as the voice names
// papers, notes and AI conversations; it grows into the real app on the beat (18.42).
const BRIDGE = { SNAP: beat(12), THREAD1: 14.25, THREAD2: 15.0, PASTE: beat(19) };

const notesAt = (k: number, paste: number, send: number, card: number, allow: number) =>
  ({ NOTES: beat(k), N_PASTE: beat(k) + paste, N_SEND: beat(k) + send, N_CARD: beat(k) + card, N_ALLOW: beat(k) + allow });

const CUT_DEFS: Record<CutId, CutDef> = {
  // 1:32 over the piano
  '92': {
    intro: INTRO,
    R: {
      ...BRIDGE, // PASTE 18.42: a paper added by its link, its details filled in (the record holds)
      AI: beat(27), // 25.81: the first frame holds; a figure, its cited answer, one click back (the passage holds); then a highlight's cited papers
      ...notesAt(51, 3.0, 5.0, 6.8, 8.6), // 47.95: the formula editor, then AI-native editing
      IPAD: beat(63), // 59.05: a page added and drawn on, 4 beats (a short breath after its line)
      COLLAB: beat(67), // 62.72: on the same iPad, 4 beats
      CONNECT: beat(71), // 66.41: the apps Gamma works with
      ZOTERO: beat(74), // 69.18: a Zotero library comes in; the opened paper holds
      MCP: beat(82), // 76.56: 6 beats, a long breath after its line
      FREE: beat(88), // 82.10
      FOLD: beat(92), LOCKUP: beat(92) + 0.7, // 85.80 the end card, unhurried; the tagline 86.50; music and picture fade out 90.2 → 92.0
    },
    // the AI take: its first frame holds ~1.2 s (the crossfade in it), so the eye finds the paper and the chat before the
    // drag (27.03); the cited passage holds 1 s after the click; the answers stream at 2x; the comparison holds 1.5 s, then
    // every step expands (43.58) and holds into the notes (a long breath after "you never leave the page")
    ai: { ...AI_PACE, lead: 0.3 + (beat(29) - beat(28)), passage: 1.5, stream: 2.0, search: 0.7, fetch: 0.6, table: 1.5, stepsEarly: true },
    music: { full: 'audio/music/piano.wav', bed: 'audio/music/piano-bed.wav' }, // "Minimal Piano" by leberch: its own tempo
    credit: (t) => t.music,
    vo: 'story',
  },
};

const segsOf = ({ R, ai: pace }: CutDef): Seg[] => {
  const ai = takeAiDemo(R.NOTES - R.AI, pace);
  const notes = takeNotesFlow(R.IPAD - R.NOTES, { paste: R.N_PASTE - R.NOTES, send: R.N_SEND - R.NOTES, approval: R.N_CARD - R.NOTES, allow: R.N_ALLOW - R.NOTES });
  return [
    { kind: 'card', at: R.PASTE, end: R.AI, glide: true, ...takePasteNature(R.AI - R.PASTE) },
    { kind: 'card', at: R.AI, end: R.NOTES, shot: ai.shot, edit: ai.edit, cam: ai.cam },
    ...(notes
      ? [{ kind: 'card', at: R.NOTES, end: R.IPAD, ...notes } as Seg]
      : [{ kind: 'card', at: R.NOTES, end: R.N_PASTE, ...takeMath(R.N_PASTE - R.NOTES) } as Seg, { kind: 'card', at: R.N_PASTE, end: R.IPAD, ...takeAiNotes() } as Seg]),
    { kind: 'ipad', at: R.IPAD, end: R.COLLAB, ...takeIpadPage(R.COLLAB - R.IPAD) },
    takeCollabIpad(R.COLLAB, R.CONNECT) ?? { kind: 'card', at: R.COLLAB, end: R.CONNECT, ...takeCollabPicture(R.CONNECT - R.COLLAB) },
    { kind: 'scene', shot: 'connections', at: R.CONNECT, end: R.ZOTERO, edit: [] },
    { kind: 'card', at: R.ZOTERO, end: R.MCP, ...takeZoteroImport(R.MCP - R.ZOTERO) },
    { kind: 'scene', shot: 'mcp', at: R.MCP, end: R.FREE, edit: [] },
    { kind: 'scene', shot: 'free', at: R.FREE, end: R.FOLD, edit: [] },
  ];
};

type Lang = 'en' | 'zh';
type VoData = { lines?: Vo['lines']; words?: { text: string; startMs: number }[] };
const VO_DATA: Record<string, VoData> = {
  'story-en': voStoryEn as VoData, 'story-zh': voStoryZh as VoData,
};
const TEXT: Record<Lang, StoryText> = { en: storyEn, zh: storyZh };
// tools/tts.py brings every narration to -21 LUFS, so each language's voice sits the same over the music
const VOICE_GAIN: Record<Lang, number> = { en: 1.0, zh: 1.0 };
/** The free scene's badges come in as the voice says "free", "open source", "host it yourself": those words' starts in
 *  the narration, relative to the scene (fallback: the 1:32 English timing). */
const BADGE_WORDS: Record<Lang, string[]> = { en: ['free', 'open', 'host'], zh: ['免费', '开源', '自己'] };
const badgesAt = (data: VoData, lang: Lang, R: Times): number[] => {
  const words = (data.words ?? []).filter((w) => w.startMs / 1000 >= R.FREE - 0.1 && w.startMs / 1000 < R.FOLD);
  return BADGE_WORDS[lang].map((key, i) => {
    const hit = words.find((w) => w.text.toLowerCase().includes(key));
    return hit ? Math.max(0.15, hit.startMs / 1000 - R.FREE - 0.05) : [0.3, 1.12, 2.43][i];
  });
};

const specFor = (cut: CutId, lang: Lang, voice: boolean): FilmSpec => {
  const def = CUT_DEFS[cut], R = def.R;
  const dir = `${def.vo}-${lang}`;
  const data = VO_DATA[dir];
  const lines = data.lines ?? [];
  const vo: Vo | undefined = lines.length ? { src: `audio/vo/${dir}/vo.wav`, lines, gain: VOICE_GAIN[lang] } : undefined;
  const text = { ...TEXT[lang], music: def.credit(TEXT[lang]) };
  const at = badgesAt(data, lang, R);
  // the music-only cut shows the same words at the same times
  const cues: Cue[] = vo ? voCues(vo, R.FOLD) : [];
  return {
    segs: segsOf(def),
    cues,
    intro: def.intro,
    bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, grow: R.PASTE - 0.38, fade: R.PASTE },
    pills: [],
    gather: R.FOLD,
    fold: R.FOLD,
    line: R.LOCKUP,
    fadeFrom: CUTS[cut].fadeFrom,
    music: def.music,
    end: CUTS[cut].end,
    scenes: { free: ({ seg }) => React.createElement(FreeScene, { from: seg.at, to: seg.end, text: text.free, badgesAt: at }) },
    vo: voice ? vo : undefined,
    text,
  };
};

export const SPECS: Record<CutId, Record<Lang, { voice: FilmSpec; music: FilmSpec }>> = {
  '92': { en: { voice: specFor('92', 'en', true), music: specFor('92', 'en', false) }, zh: { voice: specFor('92', 'zh', true), music: specFor('92', 'zh', false) } },
};
export const SPEC = SPECS['92'].en.voice;
export const SPEC_MUSIC = SPECS['92'].en.music;
