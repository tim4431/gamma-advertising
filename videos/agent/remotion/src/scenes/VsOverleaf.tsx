// Overleaf and Gamma, side by side: where the project lives, where it compiles, the AI, git, and the papers, data
// and notes around it. Overleaf's column is in its own words (its plans and help pages on overleaf.com, November 2026:
// a 10 s compile timeout on the free plan, Git and GitHub sync on paid plans, AI Assist a paid add-on); it is named in
// words, no mark. The rows come in one after another; Gamma's cells carry a tick; the footer states what Gamma is.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { BrandMark, C, FONT, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';
import { Tick } from './draw';
import type { Row } from '../strings/agent-en';

export type VsText = { title: string; them: string; us: string; rows: Row[]; footer: string; note: string };

const T0 = { x: 150, y: 80, w: 1620 };
const COLS = [330, 560, 730];
const ROW_H = 122;

export const VsOverleaf: React.FC<{ from: number; to: number; text: VsText }> = ({ from, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const card = pop(t, from, fps, 140, 17);
  const foot = ramp(t, from + 0.9 + text.rows.length * 0.85, from + 1.4 + text.rows.length * 0.85, 0, 1, ease.out);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: T0.x, top: T0.y, width: T0.w, borderRadius: 22, background: C.white, boxShadow: `0 24px 48px rgba(30,30,28,0.12), 0 0 0 1px ${C.edge}`, overflow: 'hidden', opacity: Math.min(1, card * 1.5), transform: `translateY(${(1 - card) * 24}px)` }}>
        <div style={{ display: 'grid', gridTemplateColumns: COLS.map((c) => `${c}px`).join(' '), height: 92, alignItems: 'center', borderBottom: `2px solid ${C.edge}`, background: '#faf9f6' }}>
          <div />
          <div style={{ padding: '0 30px', fontSize: 34, fontWeight: 700, color: C.muted, letterSpacing: -0.5 }}>{text.them}</div>
          <div style={{ padding: '0 30px', display: 'flex', alignItems: 'center', gap: 14, fontSize: 34, fontWeight: 700, color: C.ink, letterSpacing: -0.5, background: C.amberSoft, height: '100%' }}>
            <Mark size={42} draw={1} />{text.us}
          </div>
        </div>
        {text.rows.map((r, i) => {
          const s = pop(t, from + 0.7 + i * 0.85, fps, 170, 17);
          return (
            <div key={r.what} style={{ display: 'grid', gridTemplateColumns: COLS.map((c) => `${c}px`).join(' '), height: ROW_H, alignItems: 'center', borderBottom: i < text.rows.length - 1 ? `1px solid ${C.edge}` : 'none', opacity: Math.min(1, s * 1.5), transform: `translateX(${(1 - s) * 30}px)` }}>
              <div style={{ padding: '0 30px', fontSize: 27, fontWeight: 700, color: C.ink, letterSpacing: -0.3 }}>{r.what}</div>
              <div style={{ padding: '0 30px', fontSize: 25, color: '#6b6860', lineHeight: 1.3 }}>{r.them}</div>
              <div style={{ padding: '0 30px', display: 'flex', alignItems: 'center', gap: 16, fontSize: 25, fontWeight: 600, color: C.ink, lineHeight: 1.3, background: 'rgba(232,160,32,0.07)', height: '100%' }}>
                <span style={{ flex: 'none', transform: `scale(${pop(t, from + 1.0 + i * 0.85, fps, 220, 12)})` }}><Tick size={30} /></span>{r.us}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: T0.x, width: T0.w, top: T0.y + 92 + ROW_H * text.rows.length + 26, display: 'flex', alignItems: 'center', gap: 14, fontSize: 25, fontWeight: 600, color: C.ink, opacity: foot, transform: `translateY(${(1 - foot) * 10}px)` }}>
        {text.footer && <><BrandMark name="github" size={28} />{text.footer}</>}
        <span style={{ marginLeft: 'auto', fontSize: 16, fontWeight: 400, color: C.muted }}>{text.note}</span>
      </div>
    </div>
  );
};
