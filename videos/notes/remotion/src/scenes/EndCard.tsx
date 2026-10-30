// The end card: the Γ mark, the wordmark opening beside it (centred), the tagline, the website and repo, the music
// credit; each piece eases in, one after another (the intro film's card, without its platforms row).
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, BrandMark, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';

const WORD_W = 772; // padding + "Gamma PDF" at 128 px; the row stays centred as the wordmark opens

export type EndText = { tagline: string; url: string; repo: string; music: string };

export const EndCard: React.FC<{ fold: number; line: number } & EndText> = ({ fold, line, tagline, url, repo, music }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < fold - 0.05) return null;
  const grow = pop(t, fold, fps, 70, 13);
  const plate = ramp(t, fold + 0.15, fold + 0.6, 0, 1, ease.out);
  const draw = ramp(t, fold + 0.3, fold + 1.35, 0, 1, ease.out);
  const word = ramp(t, fold + 0.6, fold + 1.5, 0, 1, ease.soft);
  const tl = pop(t, line, fps, 75, 15);
  const ln = ramp(t, line + 0.7, line + 1.3, 0, 1, ease.out);
  const mu = ramp(t, line + 1.0, line + 1.6, 0, 1, ease.out);
  const size = 150 * grow;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <div style={{ position: 'absolute', top: 250, left: 0, right: 0, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
      <div style={{ position: 'absolute', top: 470, left: 0, right: 0, textAlign: 'center', fontWeight: 600, fontSize: 64, letterSpacing: -1.2, color: C.ink, opacity: tl, transform: `translateY(${(1 - tl) * 22}px)` }}>{tagline}</div>
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 44, fontWeight: 600, fontSize: 34, color: C.ink, letterSpacing: -0.3, opacity: ln }}>
        <span>{url}</span>
        <span style={{ width: 6, height: 6, borderRadius: 3, background: C.muted }} />
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><BrandMark name="github" size={34} />{repo}</span>
      </div>
      <div style={{ position: 'absolute', bottom: 46, left: 0, right: 0, textAlign: 'center', fontWeight: 500, fontSize: 22, color: C.muted, opacity: mu }}>{music}</div>
    </div>
  );
};
