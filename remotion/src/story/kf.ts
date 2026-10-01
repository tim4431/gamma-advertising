import { spring } from 'remotion';
import { ease } from '../lib/anim';

/** A keyframe: any of x, y, r (deg), s (scale), o (opacity); `e` eases into this key, `pop` springs into it. */
export type KF = { t: number; x?: number; y?: number; r?: number; s?: number; o?: number; e?: (n: number) => number; pop?: boolean; stiff?: number; damp?: number };
export type State = { x: number; y: number; r: number; s: number; o: number };
const PROPS = ['x', 'y', 'r', 's', 'o'] as const;
const DEF: State = { x: 0, y: 0, r: 0, s: 1, o: 1 };

/** Sample keyframes at film time t. Values carry forward; each segment eases (or springs) into its target key. */
export const kf = (keys: KF[], t: number, fps: number): State => {
  const out = { ...DEF };
  for (const p of PROPS) {
    // resolve the value of p at every key (carry forward)
    const vals: number[] = [];
    let last: number | undefined;
    for (const k of keys) { if (k[p] !== undefined) last = k[p]; vals.push(last ?? DEF[p]); }
    if (t <= keys[0].t) { out[p] = vals[0]; continue; }
    let v = vals[vals.length - 1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t < b.t) {
        const dur = b.t - a.t;
        let u: number;
        if (b.pop) u = spring({ frame: (t - a.t) * fps, fps, config: { stiffness: b.stiff ?? 130, damping: b.damp ?? 14, mass: 1 }, durationInFrames: Math.max(1, Math.round(dur * fps)) });
        else u = (b.e ?? ease.inOut)(Math.min(1, (t - a.t) / dur));
        v = vals[i] + (vals[i + 1] - vals[i]) * u;
        break;
      }
    }
    out[p] = v;
  }
  return out;
};

export const css = (s: State) => ({ transform: `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(${s.s})`, opacity: s.o });

/** Deterministic pseudo-random in [0, 1). */
export const rnd = (seed: number, i: number) => {
  const x = Math.sin(seed * 9301 + i * 49297 + 0.5) * 233280;
  return x - Math.floor(x);
};
