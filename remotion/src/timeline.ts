// Every music-locked time in the film. The grid comes from tools/analyze-music.py.
import grid from './data/beatgrid.json';

export const FPS = 30;
export const END = grid.film_end_s; // 47.00 s: the first 47 s of the track
export const DURATION = Math.round(END * FPS);
export const PERIOD = grid.beat_period_s; // 0.923 s at 65 BPM
export const EIGHTH = PERIOD / 2;
export const FADE_FROM = grid.fade_out_from_s; // 45.6 s
export const beat = (k: number) => grid.first_beat_s + k * PERIOD;
export const f = (s: number) => Math.round(s * FPS);
// The story cut runs past the 47 s grid: to 1:33.6, the music fading from 91.9 s as its outro starts (92.02).
// beat(k) keeps the same period and phase out there (tools/analyze-music.py on the whole track: audio/music/full/).
export const STORY_END = 93.6;
export const STORY_FADE_FROM = 91.9;
export const STORY_DURATION = Math.round(STORY_END * FPS);

// Named beats (see beats/hero-47s.csv). Phrase onsets: 11.03, 22.11, 33.18, 44.26.
export const T = {
  SELECT: beat(0), // 0.88
  BLOCK: beat(1), // 1.80
  TYPE: beat(3), // 3.65
  EQ: 6.66, // onset inside the bar
  SCROLL: beat(7), // 7.34
  JUMP: beat(8), // 8.26 the intro's biggest hit
  HOLD1: beat(9),
  LIBRARY: beat(11), // 11.03 phrase A
  ADD: beat(12),
  PASTE: beat(13),
  ENTER: beat(14),
  BURST: beat(15), // 14.72; hits every EIGHTH
  FILED: beat(17), // 16.57
  PAPER: beat(19), // 18.42
  DRAG: beat(20), // 19.34
  ASK: beat(21), // 20.26
  SEND: beat(23), // 22.11 phrase B, the strongest hit
  CITE: beat(27), // 25.80
  HOLD3: beat(28),
  AGENT: beat(30), // 28.57
  APPROVAL: beat(31),
  ALLOW: beat(33), // 31.34
  LANDED: beat(34), // 32.26
  ANYWHERE: beat(35), // 33.18 phrase C
  INK: beat(36), // 34.11
  PHONE: beat(39), // 36.88
  SYNCED: beat(40),
  LIFT: beat(41), // 38.72
  DOCKER: beat(42), // 39.64; Enter on the 40.10 hit
  FOLDER: beat(43), // 40.57
  EXPORTS: beat(44), // 41.49, then 42.41, 43.34
  FOLD: beat(47), // 44.26 break
  LOCKUP: beat(48), // 45.18
};
