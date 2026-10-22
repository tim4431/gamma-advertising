import type { Box } from '../stage/geom';

export type ShotData = { w: number; h: number; scale: number; marks: Record<string, number>; framing: Record<string, Box>; t: number[]; files: string[] };
/** The film's recordings: tools/sync-footage.py writes them to its src/data/shots.json, and the film registers them
 *  (registerShots) before any take reads its marks. Frames are served from the film's public/footage/<shot>/frames/. */
export const SHOTS: Record<string, ShotData> = {};
export const registerShots = (data: unknown) => { Object.assign(SHOTS, data); };
export const has = (shot: string) => Boolean(SHOTS[shot]);

/** A mark of a shot (seconds into its capture), or the fallback while the shot is not recorded yet. */
export const mark = (shot: string, name: string, fallback: number) => SHOTS[shot]?.marks?.[name] ?? fallback;
export const frameBox = (shot: string, name: string, fallback: Box): Box => SHOTS[shot]?.framing?.[name] ?? fallback;

/**
 * Edit list for one shot. Each anchor says: at film time `at`, show the capture
 * at `src`; from there the capture plays at 1× (or at `rate`, for a stretch
 * where only text streams in). When the capture reaches the next anchor's `src`
 * early, it holds on that frame (a pause before the beat); when it is late, the
 * next anchor cuts forward (a cut wait). `hold` freezes on `src` until the next
 * anchor.
 */
export type Anchor = { at: number; src: number; hold?: boolean; rate?: number };

export const srcAt = (anchors: Anchor[], t: number) => {
  let i = 0;
  while (i + 1 < anchors.length && anchors[i + 1].at <= t) i++;
  const a = anchors[i];
  if (t < a.at) return a.src;
  if (a.hold) return a.src;
  let s = a.src + (t - a.at) * (a.rate ?? 1);
  const next = anchors[i + 1];
  if (next && s > next.src && next.src > a.src) s = next.src;
  return s;
};

export const frameAt = (shot: ShotData, src: number) => {
  // last capture frame at or before src (frames arrive only when the page changes)
  let lo = 0, hi = shot.t.length - 1;
  if (src <= shot.t[0]) return 0;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (shot.t[mid] <= src) lo = mid; else hi = mid - 1;
  }
  return lo;
};
