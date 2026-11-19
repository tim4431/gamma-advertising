// Meet Gamma PDF: after the opening's scattered windows close in, the Γ mark lands in the middle, the wordmark opens
// beside it, "Meet" above and the one-line promise below (the end card's lettering, for the film's first word of
// Gamma).
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';

const WORD_W = 772; // padding + "Gamma PDF" at 128 px

export type MeetText = { meet: string; line: string };

export const Meet: React.FC<{ from: number; to: number; text: MeetText }> = ({ from, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const grow = pop(t, from + 0.05, fps, 90, 13);
  const plate = ramp(t, from + 0.15, from + 0.55, 0, 1, ease.out);
  const draw = ramp(t, from + 0.25, from + 1.1, 0, 1, ease.out);
  const word = ramp(t, from + 0.45, from + 1.25, 0, 1, ease.soft);
  const meet = ramp(t, from + 0.2, from + 0.6, 0, 1, ease.out);
  const line = pop(t, from + 1.2, fps, 90, 15);
  const leave = ramp(t, to - 0.35, to + 0.2, 0, 1, ease.in);
  const size = 150 * grow;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: 1 - leave, transform: `scale(${1 + 0.04 * leave})` }}>
      <div style={{ position: 'absolute', top: 236, left: 0, right: 0, textAlign: 'center', fontSize: 46, fontWeight: 500, color: C.muted, letterSpacing: -0.4, opacity: meet, transform: `translateY(${(1 - meet) * 12}px)` }}>{text.meet}</div>
      <div style={{ position: 'absolute', top: 320, left: 0, right: 0, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <div style={{ width: size, height: size, position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: size * 0.22, background: C.highlight, opacity: 1 - plate }} />
            <div style={{ position: 'absolute', inset: 0, opacity: plate, filter: 'drop-shadow(0 12px 24px rgba(30,30,28,0.2))' }}><Mark size={size} draw={draw} /></div>
          </div>
        </div>
        <div style={{ width: WORD_W * word, overflow: 'hidden', flex: 'none' }}>
          <div style={{ width: WORD_W, paddingLeft: 40, display: 'flex', alignItems: 'center', fontSize: 128, letterSpacing: -3.4, lineHeight: 1, whiteSpace: 'nowrap', opacity: Math.min(1, word * 1.6) }}>
            <span style={{ fontWeight: 700, color: C.ink }}>Gamma</span>
            <span style={{ fontWeight: 400, color: C.amber, marginLeft: 32 }}>PDF</span>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 540, left: 0, right: 0, textAlign: 'center', fontWeight: 600, fontSize: 48, letterSpacing: -0.8, color: C.ink, opacity: Math.min(1, line * 1.4), transform: `translateY(${(1 - line) * 20}px)` }}>{text.line}</div>
    </div>
  );
};
