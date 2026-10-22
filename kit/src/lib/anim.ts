import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const ease = {
  inOut: Easing.inOut(Easing.sin), // camera follows
  out: Easing.out(Easing.cubic),
  in: Easing.in(Easing.cubic),
  snap: Easing.out(Easing.exp), // snaps
  whip: Easing.inOut(Easing.exp), // whips
  soft: Easing.bezier(0.33, 0, 0.15, 1),
};

/** Film time in seconds; inside CameraMotionBlur this follows the sub-frame samples. */
export const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

export const ramp = (t: number, t0: number, t1: number, from = 0, to = 1, e: (n: number) => number = ease.inOut) =>
  interpolate(t, [t0, t1], [from, to], { ...CLAMP, easing: e });

/** A spring that starts at t0 (seconds); 0 before, ~1 after it settles. */
export const pop = (t: number, t0: number, fps: number, stiff = 120, damping = 14) =>
  t < t0 ? 0 : spring({ frame: (t - t0) * fps, fps, config: { stiffness: stiff, damping, mass: 1 } });

/** In-and-out envelope: 0 → 1 over [a, a+fadeIn], 1 → 0 over [b-fadeOut, b]. */
export const window01 = (t: number, a: number, b: number, fadeIn = 0.25, fadeOut = 0.2) =>
  Math.min(ramp(t, a, a + fadeIn, 0, 1, ease.out), ramp(t, b - fadeOut, b, 1, 0, ease.in));

export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
