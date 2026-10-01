import React from 'react';
import { useVideoConfig } from 'remotion';
import { C } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Box } from './geom';

/** An amber ring that lands on a box at `at` (capture CSS px, inside a CaptureSpace). */
export const Ping: React.FC<{ b: Box; at: number; hold?: number; pad?: number; radius?: number }> = ({ b, at, hold = 0.7, pad = 6, radius = 8 }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < at || t > at + hold + 0.3) return null;
  const s = pop(t, at, fps, 220, 16);
  const o = ramp(t, at + hold, at + hold + 0.3, 1, 0, ease.in);
  return (
    <div
      style={{
        position: 'absolute', left: b.x - pad, top: b.y - pad, width: b.width + 2 * pad, height: b.height + 2 * pad,
        borderRadius: radius, border: `2.5px solid ${C.amber}`, background: 'rgba(232,160,32,0.10)',
        boxShadow: '0 0 0 6px rgba(232,160,32,0.12)', opacity: Math.min(1, s * 1.3) * o,
        transform: `scale(${1.25 - 0.25 * s})`, transformOrigin: 'center',
      }}
    />
  );
};
