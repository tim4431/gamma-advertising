// Every music-locked time in the film. The grid comes from tools/analyze-music.py (audio/music/beatgrid.json; the whole
// track's analysis, audio/music/full/, keeps the same period and phase to the end).
import grid from './data/beatgrid.json';

export const FPS = 30;
export const PERIOD = grid.beat_period_s; // 0.923 s at 65 BPM
export const beat = (k: number) => grid.first_beat_s + k * PERIOD;
// The story cut runs to 1:32: silent and faded out as the piano closes.
export type CutId = '92';
export const CUTS: Record<CutId, { end: number; fadeFrom: number }> = { '92': { end: 92.0, fadeFrom: 90.2 } };
export const STORY_END = CUTS['92'].end;
export const STORY_FADE_FROM = CUTS['92'].fadeFrom;
export const STORY_DURATION = Math.round(STORY_END * FPS);
