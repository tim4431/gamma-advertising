import React from 'react';
import { AbsoluteFill } from 'remotion';
import { CameraMotionBlur } from '@remotion/motion-blur';
import { useT, ease } from '../lib/anim';
import { Cam, contain, W, H } from './geom';

export type Key = Cam & { t: number; e?: (n: number) => number; blur?: boolean; jump?: boolean };

/** Whether t is inside a segment that ends on a key marked blur (the whips that hide shot switches). */
export const inBlurSegment = (keys: Key[], t: number) => {
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].t && t < keys[i + 1].t) return Boolean(keys[i + 1].blur);
  return false;
};

/** Piecewise camera: holds at each key, eases into the next. Zoom interpolates in log space. */
export const sampleCam = (keys: Key[], t: number): Cam => {
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t < b.t) {
      if (b.jump) return a; // a cut: hold, then switch at b.t
      const u = (b.e ?? ease.inOut)((t - a.t) / (b.t - a.t));
      const z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u);
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z };
    }
  }
  return keys[keys.length - 1];
};

/** Screen-space speed of the camera in px per frame at t (for the blur decision). */
export const camSpeed = (keys: Key[], t: number, fps: number) => {
  const a = sampleCam(keys, t - 1 / fps), b = sampleCam(keys, t);
  const pan = Math.hypot(b.x - a.x, b.y - a.y) * b.z;
  const zoom = Math.abs(Math.log(b.z / a.z)) * Math.hypot(W, H) * 0.5;
  return pan + zoom;
};

const View: React.FC<{ keys: Key[]; clamp: boolean; children: React.ReactNode }> = ({ keys, clamp, children }) => {
  const t = useT();
  const raw = sampleCam(keys, t);
  const c = clamp ? contain(raw) : raw;
  return (
    <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) scale(${c.z}) translate(${-c.x}px, ${-c.y}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/** The stage under a camera. Fast moves (> blurAt px/frame) get a 180° shutter. */
export const Camera: React.FC<{ keys: Key[]; blurAt?: number; samples?: number; clamp?: boolean; children: React.ReactNode }> = ({ keys, blurAt = 40, samples = 5, clamp = true, children }) => {
  const t = useT();
  const moving = inBlurSegment(keys, t) && (camSpeed(keys, t, 30) > blurAt || camSpeed(keys, t + 1 / 30, 30) > blurAt);
  const view = <View keys={keys} clamp={clamp}>{children}</View>;
  return moving ? (
    <CameraMotionBlur shutterAngle={180} samples={samples}>
      {view}
    </CameraMotionBlur>
  ) : (
    view
  );
};
