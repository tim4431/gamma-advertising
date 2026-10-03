import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { pop, ramp, ease, useT } from '../lib/anim';

export type Cue = { from: number; to: number; text: string; top?: boolean };

/** Headline captions: the film must read with the sound off. One cue at a time, bottom centre. */
export const Captions: React.FC<{ cues: Cue[]; size?: number; bottom?: number; spacing?: number }> = ({ cues, size = 50, bottom = 64, spacing = -0.6 }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  const cue = cues.find((c) => t >= c.from && t < c.to);
  if (!cue) return null;
  const inn = pop(t, cue.from, fps, 180, 18);
  const out = ramp(t, cue.to - 0.18, cue.to, 1, 0, ease.in);
  return (
    <AbsoluteFill style={{ justifyContent: cue.top ? 'flex-start' : 'flex-end', alignItems: 'center', paddingBottom: bottom, paddingTop: 40, pointerEvents: 'none' }}>
      <div
        style={{
          fontFamily: FONT, fontWeight: 600, fontSize: size, letterSpacing: spacing, lineHeight: 1.18, whiteSpace: 'pre-line', textAlign: 'center',
          color: C.warm, background: 'rgba(30,30,28,0.93)', padding: `${size * 0.32}px ${size * 0.66}px`,
          borderRadius: size * 0.34, boxShadow: '0 14px 34px rgba(30,30,28,0.22)',
          opacity: Math.min(inn * 1.4, 1) * out, transform: `translateY(${(1 - inn) * (cue.top ? -26 : 26)}px) scale(${0.96 + 0.04 * inn})`,
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
};
