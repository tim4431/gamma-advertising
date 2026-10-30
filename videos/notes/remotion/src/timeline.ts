// Every music-locked time in the film. The grid comes from tools/analyze-music.py (audio/music/beatgrid.json): half-time
// beats of 0.909 s from 0.883 s; a bar (four quarter beats) starts on every other one, from the groove's first hit (1.79).
import grid from './data/beatgrid.json';

export const FPS = 30;
export const PERIOD = grid.beat_period_s;
export const beat = (k: number) => grid.first_beat_s + k * PERIOD;
/** The start of bar n: 1.792 + 1.818·n s. */
export const bar = (n: number) => beat(1 + 2 * n);
// The track is the film, start to end: it closes by itself from 67.2 s; picture and music fade out from 69.2 s.
export const END = 71.0;
export const FADE_FROM = 69.2;
export const DURATION = Math.round(END * FPS);
