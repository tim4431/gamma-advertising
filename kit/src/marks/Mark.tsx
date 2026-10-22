import React from 'react';
import { C } from '../brand';
import { ramp } from '../lib/anim';

/** The Γ mark (design/brand/marks/favicon.svg); strokes draw on as `draw` goes 0 → 1. */
export const Mark: React.FC<{ size: number; draw: number }> = ({ size, draw }) => {
  const d = (k: number) => ({
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: 1 - Math.max(0, Math.min(1, draw * 1.6 - k * 0.3)),
  });
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <rect width={32} height={32} rx={7} fill={C.plate} />
      <path d="M 6 16 C 9 10.5 13 10.5 16 16 C 19 21.5 23 21.5 26 16" stroke={C.amber} strokeWidth={1.2} opacity={0.6} strokeLinecap="round" {...d(1)} />
      <path d="M 6 16 C 9 21.5 13 21.5 16 16 C 19 10.5 23 10.5 26 16" stroke={C.amber} strokeWidth={1.2} opacity={0.6} strokeLinecap="round" {...d(1)} />
      <path d="M 6 4 Q 2 16 6 28" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" opacity={0.9} {...d(0)} />
      <path d="M 26 4 Q 30 16 26 28" stroke={C.amber} strokeWidth={1.8} strokeLinecap="round" opacity={0.9} {...d(0)} />
      <rect x={9} y={8} width={13} height={3} rx={0.8} fill={C.warm} opacity={ramp(draw, 0.35, 0.6)} />
      <rect x={9} y={8} width={3} height={15} rx={0.8} fill={C.warm} opacity={ramp(draw, 0.35, 0.6)} />
    </svg>
  );
};
