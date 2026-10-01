import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, SHADOW } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';
import { EIGHTH } from '../timeline';

const Chip: React.FC<{ label: string; s: number; side: 'in' | 'out' }> = ({ label, s, side }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 62, padding: '0 26px', borderRadius: 31, background: C.white, boxShadow: `0 10px 24px rgba(30,30,28,0.10), 0 0 0 1px ${C.edge}`, fontSize: 28, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap', transform: `translateX(${(1 - s) * (side === 'in' ? -40 : 40)}px) scale(${0.85 + 0.15 * s})`, opacity: Math.min(1, s * 1.5) }}>
    <svg width={22} height={26} viewBox="0 0 22 26"><path d="M3 1h11l6 6v17a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="none" stroke={C.muted} strokeWidth={2} /><path d="M14 1v6h6" fill="none" stroke={C.muted} strokeWidth={2} /></svg>
    {label}
  </div>
);

/** Import from the tools you use, export to them whenever you like: chips flow in and out of the mark. */
export const ImportExport: React.FC<{ from: number; to: number; imports: string[]; exports: string[]; inLabel: string; outLabel: string }> = ({ from, to, imports, exports, inLabel, outLabel }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const inn = pop(t, from, fps, 150, 16);
  const out = ramp(t, to - 0.25, to, 0, 1, ease.in);
  const half = (to - from) * 0.42;
  // dotted threads: from each import into the mark, and from the mark out to each export
  const thread = (k: string, d: string, at: number) => {
    const u = ramp(t, at, at + 0.35, 0, 1, ease.out);
    return <path key={k} d={d} fill="none" stroke={C.amber} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="2 11" style={{ clipPath: `inset(0 ${(1 - u) * 100}% 0 0)` }} />;
  };
  const y0 = 520 - ((imports.length - 1) * 84) / 2, y1 = 520 - ((exports.length - 1) * 84) / 2;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: 1 - out }}>
      <div style={{ position: 'absolute', left: 120, top: y0 - 100, fontSize: 20, fontWeight: 700, letterSpacing: 2.2, color: C.muted }}>{inLabel.toUpperCase()}</div>
      <div style={{ position: 'absolute', right: 120, top: y1 - 100, fontSize: 20, fontWeight: 700, letterSpacing: 2.2, color: C.muted, textAlign: 'right' }}>{outLabel.toUpperCase()}</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {imports.map((_, i) => { const y = y0 + i * 84; return thread(`i${i}`, `M 500 ${y} C 690 ${y}, 690 520, 850 520`, from + 0.3 + i * EIGHTH); })}
        {exports.map((_, i) => { const y = y1 + i * 84; return thread(`o${i}`, `M 1070 520 C 1230 520, 1230 ${y}, 1420 ${y}`, from + half + 0.3 + i * EIGHTH); })}
      </svg>
      <div style={{ position: 'absolute', left: 120, top: y0 - 31, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {imports.map((l, i) => <Chip key={l} label={l} s={pop(t, from + 0.15 + i * EIGHTH, fps, 170, 16)} side="in" />)}
      </div>
      <div style={{ position: 'absolute', right: 120, top: y1 - 31, display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'flex-end' }}>
        {exports.map((l, i) => <Chip key={l} label={l} s={pop(t, from + half + 0.15 + i * EIGHTH, fps, 170, 16)} side="out" />)}
      </div>
      <div style={{ position: 'absolute', left: 960 - 100, top: 520 - 100, width: 200, height: 200, borderRadius: 44, background: C.white, boxShadow: SHADOW, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.7 + 0.3 * inn})` }}>
        <Mark size={124} draw={1} />
      </div>
    </div>
  );
};

/** Bring your own AI: the providers Gamma connects to, landing one per eighth around the chat bubble. */
export const Models: React.FC<{ from: number; to: number; title: string; providers: string[] }> = ({ from, to, title, providers }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const inn = pop(t, from, fps, 150, 16);
  const out = ramp(t, to - 0.25, to, 0, 1, ease.in);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: 1 - out }}>
      <div style={{ position: 'absolute', top: 250, left: 0, right: 0, textAlign: 'center', fontSize: 64, fontWeight: 700, letterSpacing: -1.4, color: C.ink, opacity: inn, transform: `translateY(${(1 - inn) * 20}px)` }}>{title}</div>
      <div style={{ position: 'absolute', top: 420, left: 160, right: 160, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 22 }}>
        {providers.map((p, i) => {
          const s = pop(t, from + 0.45 + i * EIGHTH, fps, 170, 15);
          return (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 14, height: 76, padding: '0 34px 0 26px', borderRadius: 38, background: C.white, boxShadow: `0 12px 28px rgba(30,30,28,0.12), 0 0 0 1px ${C.edge}`, fontSize: 34, fontWeight: 600, color: C.ink, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) }}>
              <svg width={30} height={30} viewBox="0 0 24 24"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" fill={C.amber} /></svg>
              {p}
            </div>
          );
        })}
      </div>
    </div>
  );
};
