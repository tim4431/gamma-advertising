import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';
import { PlatformMark } from './Brands';

const WORD_W = 772; // measured: padding + "Gamma PDF" at 128 px // room the wordmark slides out into; the row stays centred as it opens

const Platform: React.FC<{ label: string; icon: React.ReactNode; s: number }> = ({ label, icon, s }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 64, padding: '0 28px 0 22px', borderRadius: 32, background: C.white, boxShadow: `0 10px 26px rgba(30,30,28,0.10), 0 0 0 1px ${C.edge}`, fontSize: 30, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + 0.1 * s})`, opacity: Math.min(1, s * 1.4) }}>
    {icon}
    {label}
  </div>
);

// The platforms' marks, as on gammapdf.com's download buttons (Brands.tsx).

/** The end card: the folded scene becomes the Γ mark, the wordmark opens beside it (centred), then the line, platforms, URL. */
export const EndCard: React.FC<{ fold: number; line: number; tagline: string; available: string; platforms: string[]; url: string }> = ({ fold, line, tagline, available, platforms, url }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < fold) return null; // starts on the break, as the MCP scene finishes fading: no empty frames between them
  const grow = pop(t, fold, fps, 130, 15);
  const plate = ramp(t, fold + 0.1, fold + 0.4, 0, 1, ease.out);
  const draw = ramp(t, fold + 0.2, fold + 0.9, 0, 1, ease.out);
  const word = ramp(t, fold + 0.4, fold + 1.0, 0, 1, ease.soft);
  const tl = pop(t, line, fps, 140, 18);
  const lbl = ramp(t, line + 0.3, line + 0.6, 0, 1, ease.out);
  const ps = [0, 1, 2].map((i) => pop(t, line + 0.35 + i * 0.12, fps, 170, 16));
  const ln = ramp(t, line + 0.8, line + 1.2, 0, 1, ease.out);
  const size = 150 * grow;
  const icons = (['windows', 'apple', 'linux'] as const).map((n) => <PlatformMark key={n} name={n} size={32} />);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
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
      <div style={{ position: 'absolute', top: 460, left: 0, right: 0, textAlign: 'center', fontWeight: 600, fontSize: 62, letterSpacing: -1.2, color: C.ink, opacity: tl, transform: `translateY(${(1 - tl) * 22}px)` }}>{tagline}</div>
      <div style={{ position: 'absolute', top: 600, left: 0, right: 0, textAlign: 'center', fontWeight: 700, fontSize: 20, letterSpacing: 2.4, color: C.muted, opacity: lbl }}>{available.toUpperCase()}</div>
      <div style={{ position: 'absolute', top: 646, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 22 }}>
        {platforms.map((p, i) => <Platform key={p} label={p} icon={icons[i]} s={ps[i]} />)}
      </div>
      <div style={{ position: 'absolute', top: 790, left: 0, right: 0, textAlign: 'center', fontWeight: 600, fontSize: 36, color: C.ink, opacity: ln, letterSpacing: -0.3 }}>{url}</div>
    </div>
  );
};
