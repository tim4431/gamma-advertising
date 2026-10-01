import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';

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

/** fold: the folded scene lands as a yellow note block, which turns into the Γ plate; then wordmark, line, links. */
export const Lockup: React.FC<{ fold: number; line: number; links: number; tagline: string; url: string }> = ({ fold, line, links, tagline, url }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < fold + 0.2) return null;
  const grow = pop(t, fold + 0.2, fps, 130, 15);
  const plate = ramp(t, fold + 0.35, fold + 0.7, 0, 1, ease.out);
  const draw = ramp(t, fold + 0.45, fold + 1.25, 0, 1, ease.out);
  const word = pop(t, fold + 0.7, fps, 120, 19);
  const tl = pop(t, line, fps, 140, 18);
  const ln = ramp(t, links, links + 0.4, 0, 1, ease.out);
  const size = 170 * grow;
  const markX = 960 - 85 - 300 * word; // the mark moves left to make room for the wordmark
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div style={{ position: 'absolute', left: markX + 85 - size / 2, top: 400 - size / 2, width: size, height: size }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: size * 0.22, background: C.highlight, opacity: 1 - plate, boxShadow: '0 12px 30px rgba(30,30,28,0.18)' }} />
        <div style={{ position: 'absolute', inset: 0, opacity: plate, filter: 'drop-shadow(0 12px 24px rgba(30,30,28,0.20))' }}>
          <Mark size={size} draw={draw} />
        </div>
      </div>
      <div
        style={{
          position: 'absolute', left: markX + 210, top: 400 - 70, height: 140, display: 'flex', alignItems: 'center',
          fontFamily: FONT, fontSize: 132, letterSpacing: -3.5, lineHeight: 1, whiteSpace: 'nowrap',
          opacity: Math.min(1, word * 1.4), clipPath: `inset(-20% ${Math.max(0, 100 - word * 100)}% -20% 0)`,
        }}
      >
        <span style={{ fontWeight: 700, color: C.ink }}>Gamma</span>
        <span style={{ fontWeight: 400, color: C.amber, marginLeft: 34 }}>PDF</span>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 580, textAlign: 'center', fontFamily: FONT, fontWeight: 600, fontSize: 64, letterSpacing: -1.2, color: C.ink, opacity: tl, transform: `translateY(${(1 - tl) * 24}px)` }}>
        {tagline}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 690, textAlign: 'center', fontFamily: FONT, fontWeight: 500, fontSize: 34, color: C.muted, opacity: ln }}>
        {url}
      </div>
    </div>
  );
};
