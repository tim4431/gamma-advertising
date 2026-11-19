// Every music-locked time in the film. The grid comes from tools/analyze-music.py on the track (audio/music/beatgrid.json):
// "Kawai Kitsune" at 115 bpm, beats of 0.5218 s from 0.193 s, a bar every four (its harmony turns every two bars, on even
// bars). The film plays the track's opening to 52.373 s (bar 25) and then its ending from 215.175 s (audio/music/
// tracks.json `skip`): 78 whole bars apart, so the grid runs on unbroken.
import grid from './data/beatgrid.json';

export const FPS = 30;
export const PERIOD = grid.beat_period_s;
export const beat = (k: number) => grid.first_beat_s + k * PERIOD;
/** The start of bar n: 0.193 + 2.087·n s. */
export const bar = (n: number) => beat(4 * n);
// The track is the film, start to end (79.33 s with the skip): its last note ends at 77.2 s; the picture fades out
// after it, the music's own decay under it.
export const END = 78.4;
export const FADE_FROM = 77.3;
export const DURATION = Math.round(END * FPS);
