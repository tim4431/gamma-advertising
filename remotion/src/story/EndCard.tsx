import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from './Mark';
import { BrandMark, PlatformMark } from './Brands';

const WORD_W = 772; // measured: padding + "Gamma PDF" at 128 px; the row stays centred as the wordmark opens

const Platform: React.FC<{ label: string; icon: React.ReactNode; s: number }> = ({ label, icon, s }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 64, padding: '0 28px 0 22px', borderRadius: 32, background: C.white, boxShadow: `0 10px 26px rgba(30,30,28,0.10), 0 0 0 1px ${C.edge}`, fontSize: 30, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + 0.1 * s})`, opacity: Math.min(1, s * 1.4) }}>
    {icon}
    {label}
  </div>
);

/** An iPad, drawn (Apple's marks are for its own products; the platform row uses the Apple logo for macOS). */
const Tablet: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><rect x={4} y={2} width={16} height={20} rx={2.6} fill="none" stroke={C.ink} strokeWidth={2} /><circle cx={12} cy={18.6} r={0.9} fill={C.ink} /></svg>
);

export type EndCardText = { tagline: string; available: string; platforms: string[]; url: string; repo: string; music: string };

/** The end card: the Γ mark, the wordmark opening beside it (centred), the line, the platforms, the website and repo, the music credit. */
export const EndCard: React.FC<{ fold: number; line: number } & EndCardText> = ({ fold, line, tagline, available, platforms, url, repo, music }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < fold) return null; // starts on the break, as the MCP scene finishes fading: no empty frames between them
  // unhurried: each piece eases in over about half a second, one after another
  const grow = pop(t, fold, fps, 70, 13);
  const plate = ramp(t, fold + 0.15, fold + 0.6, 0, 1, ease.out);
  const draw = ramp(t, fold + 0.3, fold + 1.35, 0, 1, ease.out);
  const word = ramp(t, fold + 0.6, fold + 1.5, 0, 1, ease.soft);
  const tl = pop(t, line, fps, 75, 15);
  const lbl = ramp(t, line + 0.45, line + 0.9, 0, 1, ease.out);
  const ps = platforms.map((_, i) => pop(t, line + 0.55 + i * 0.16, fps, 95, 14));
  const ln = ramp(t, line + 1.15, line + 1.75, 0, 1, ease.out);
  const mu = ramp(t, line + 1.4, line + 2.0, 0, 1, ease.out);
  const size = 150 * grow;
  const icons: React.ReactNode[] = [
    <PlatformMark key="w" name="windows" size={30} />, <PlatformMark key="a" name="apple" size={30} />,
    <PlatformMark key="l" name="linux" size={30} />, <Tablet key="i" size={32} />,
  ];
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <div style={{ position: 'absolute', top: 200, left: 0, right: 0, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
      <div style={{ position: 'absolute', top: 400, left: 0, right: 0, textAlign: 'center', fontWeight: 600, fontSize: 60, letterSpacing: -1.2, color: C.ink, opacity: tl, transform: `translateY(${(1 - tl) * 22}px)` }}>{tagline}</div>
      <div style={{ position: 'absolute', top: 530, left: 0, right: 0, textAlign: 'center', fontWeight: 700, fontSize: 20, letterSpacing: 2.4, color: C.muted, opacity: lbl }}>{available.toUpperCase()}</div>
      <div style={{ position: 'absolute', top: 572, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 20 }}>
        {platforms.map((p, i) => <Platform key={p} label={p} icon={icons[i]} s={ps[i]} />)}
      </div>
      <div style={{ position: 'absolute', top: 702, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 44, fontWeight: 600, fontSize: 34, color: C.ink, letterSpacing: -0.3, opacity: ln }}>
        <span>{url}</span>
        <span style={{ width: 6, height: 6, borderRadius: 3, background: C.muted }} />
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}><BrandMark name="github" size={34} />{repo}</span>
      </div>
      <div style={{ position: 'absolute', bottom: 46, left: 0, right: 0, textAlign: 'center', fontWeight: 500, fontSize: 22, color: C.muted, opacity: mu }}>{music}</div>
    </div>
  );
};
