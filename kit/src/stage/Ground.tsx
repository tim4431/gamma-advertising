import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C } from '../brand';
import { useT } from '../lib/anim';

// The brand hero's motif: knowledge decays as e^(-Γt); each revisit resets it.
const decay = (x0: number, y0: number, len: number, amp: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    pts.push(`${(x0 + u * len).toFixed(1)},${(y0 + amp * (1 - Math.exp(-3.2 * u))).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
};

/** `dimFrom`: the motif fades out from here (the end card's text sits on clean paper). */
export const Ground: React.FC<{ dimFrom?: number }> = ({ dimFrom }) => {
  const t = useT();
  const dim = dimFrom === undefined ? 1 : 1 - Math.min(1, Math.max(0, (t - dimFrom) / 0.6));
  const drift = -t * 6; // a slow pan keeps the ground alive without drawing attention
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 0.32 * dim }}>
        <g transform={`translate(${drift % 560}, 0)`} stroke={C.amber} strokeWidth={3} fill="none" strokeLinecap="round">
          {[-560, 0, 560, 1120, 1680].map((x) => (
            <g key={x}>
              <path d={decay(x, 820, 560, 210)} />
              <circle cx={x} cy={820} r={7} strokeWidth={2.5} />
            </g>
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
