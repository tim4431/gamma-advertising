import React from 'react';
import { C } from '../brand';
import { useT } from '../lib/anim';
import { Anchor, SHOTS, srcAt } from './shots';

const LIFE = 0.6; // seconds a ripple lasts

/**
 * Click ripples over a recording, in its capture CSS px (place inside a CaptureSpace).
 * Each click in footage/<shot>/timing.json `clicks` (found by tools/find-clicks.py)
 * shows while the edit plays through it: an amber ring that expands and fades, and a dot.
 */
export const Ripples: React.FC<{ shot: string; anchors: Anchor[] }> = ({ shot, anchors }) => {
  const t = useT();
  const clicks = (SHOTS[shot] as unknown as { clicks?: { t: number; x: number; y: number }[] })?.clicks ?? [];
  if (!clicks.length) return null;
  const src = srcAt(anchors, t);
  const live = srcAt(anchors, t - 1 / 30) < src; // only while the capture is playing, not on a held frame
  return (
    <>
      {clicks.map((c, i) => {
        const u = (src - c.t) / LIFE;
        if (u < 0 || u > 1 || !live) return null;
        const ease = 1 - Math.pow(1 - u, 3);
        const r = 10 + 30 * ease;
        return (
          <React.Fragment key={i}>
            <div style={{ position: 'absolute', left: c.x - r, top: c.y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `3px solid ${C.amber}`, opacity: 0.95 * (1 - u), boxShadow: `0 0 0 4px rgba(232,160,32,${0.18 * (1 - u)})` }} />
            <div style={{ position: 'absolute', left: c.x - 7, top: c.y - 7, width: 14, height: 14, borderRadius: '50%', background: C.amber, opacity: 0.55 * (1 - u) }} />
          </React.Fragment>
        );
      })}
    </>
  );
};
