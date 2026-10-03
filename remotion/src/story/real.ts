// The story cut, 1:32: the narration leads (beats/story-92s.csv), the cuts sit on the music's beats. One picture for
// every language: each has its own narration (audio/vo/story-<lang>/) and on-screen words (strings/story-<lang>.ts).
import React from 'react';
import { beat, STORY_END, STORY_FADE_FROM } from '../timeline';
import { Cue } from '../text/Captions';
import { FilmSpec, Vo, voCues } from './StoryFilm';
import { AI_PACE, Seg, takeAiDemo, takeAiNotes, takeCollabPicture, takeIpadPage, takeMath, takeNotesFlow, takePasteNature, takeZoteroImport } from './segments';
import { FreeScene } from './FreeScene';
import { StoryText, storyEn } from '../strings/story-en';
import { storyZh } from '../strings/story-zh';
import voStoryEn from '../data/vo-story-en.json';
import voStoryZh from '../data/vo-story-zh.json';

export const R = {
  // the lost answer (LostAnswer.tsx), to the narration's words and the music: the answer is pasted on the 8.27 hit
  INTRO: { rain: 0.3, read: 4.35, snips: [4.75, 5.05, 5.35], ask: 5.6, sent: 6.4, paste: 6.85, copy: 7.15, land: beat(8),
    week: 9.35, flip: 10.05, search: 11.95, broke: 12.95, fall: 13.55, snap: beat(15) },
  // the pile lands as one Gamma window (14.72) and holds under "Meet Gamma PDF."; its two links draw as the voice
  // names papers, notes and chat sessions; it grows into the real app on the beat (20.26)
  SNAP: beat(15), THREAD1: 17.0, THREAD2: 17.8,
  PASTE: beat(21), // 20.26: a paper added by its link, its details filled in
  AI: beat(30), // 28.57: a figure, its cited answer, one click back (the passage holds); then a highlight's cited papers
  // notes 47.95, as the chorus comes in: the formula editor, then AI-native editing
  NOTES: beat(51), N_PASTE: beat(51) + 3.0, N_SEND: beat(51) + 5.0, N_CARD: beat(51) + 6.8, N_ALLOW: beat(51) + 8.6,
  IPAD: beat(63), // 59.05
  COLLAB: beat(68), // 63.64
  CONNECT: beat(74), // 69.18: the apps Gamma works with
  ZOTERO: beat(77), // 71.95: a Zotero library comes in
  MCP: beat(84), // 78.41
  FREE: beat(90), // 83.95
  FOLD: beat(94), LOCKUP: beat(94) + 0.36, // 87.64 the end card; the tagline 88.0; music and picture fade out by 92.0
};

// the AI take: the cited passage holds 2 s after the click; the answers stream fast
const ai = takeAiDemo(R.NOTES - R.AI, { ...AI_PACE, passage: 2.5, stream: 2.2, search: 0.7, fetch: 0.6, table: 1.0 });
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

type Lang = 'en' | 'zh';
type VoData = { lines?: Vo['lines']; words?: { text: string; startMs: number }[] };
const VO_DATA: Record<Lang, VoData> = { en: voStoryEn as VoData, zh: voStoryZh as VoData };
const TEXT: Record<Lang, StoryText> = { en: storyEn, zh: storyZh };
// the voices to one loudness (vo.wav is peak-normalised; Yunxi's track measures 1.3 dB under Andrew's)
const VOICE_GAIN: Record<Lang, number> = { en: 1.2, zh: 1.39 };
/** The free scene's badges come in as the voice says "free", "open source", "host it yourself": those words' starts in
 *  the narration, relative to the scene (fallback: the English timing). */
const BADGE_WORDS: Record<Lang, string[]> = { en: ['free', 'open', 'host'], zh: ['免费', '开源', '自己'] };
const badgesAt = (lang: Lang): number[] => {
  const words = (VO_DATA[lang].words ?? []).filter((w) => w.startMs / 1000 >= R.FREE - 0.1 && w.startMs / 1000 < R.FOLD);
  return BADGE_WORDS[lang].map((key, i) => {
    const hit = words.find((w) => w.text.toLowerCase().includes(key));
    return hit ? Math.max(0.15, hit.startMs / 1000 - R.FREE - 0.05) : [0.3, 1.12, 2.43][i];
  });
};

const specFor = (lang: Lang, voice: boolean): FilmSpec => {
  const lines = VO_DATA[lang].lines ?? [];
  const vo: Vo | undefined = lines.length ? { src: `audio/vo/story-${lang}/vo.wav`, lines, gain: VOICE_GAIN[lang] } : undefined;
  const text = TEXT[lang];
  const at = badgesAt(lang);
  // the music-only cut shows the same words at the same times
  const cues: Cue[] = vo ? voCues(vo, R.FOLD) : [];
  return {
    segs: SEGS,
    cues,
    intro: R.INTRO,
    bridge: { snap: R.SNAP, thread1: R.THREAD1, thread2: R.THREAD2, grow: R.PASTE - 0.38, fade: R.PASTE },
    pills: [],
    gather: R.FOLD,
    fold: R.FOLD,
    line: R.LOCKUP,
    fadeFrom: STORY_FADE_FROM,
    end: STORY_END,
    scenes: { free: ({ seg }) => React.createElement(FreeScene, { from: seg.at, to: seg.end, text: text.free, badgesAt: at }) },
    vo: voice ? vo : undefined,
    text,
  };
};

export const SPECS: Record<Lang, { voice: FilmSpec; music: FilmSpec }> = {
  en: { voice: specFor('en', true), music: specFor('en', false) },
  zh: { voice: specFor('zh', true), music: specFor('zh', false) },
};
export const SPEC = SPECS.en.voice;
export const SPEC_MUSIC = SPECS.en.music;
