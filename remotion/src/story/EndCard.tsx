import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';

const WORD_W = 772; // measured: padding + "Gamma PDF" at 128 px // room the wordmark slides out into; the row stays centred as it opens

const Platform: React.FC<{ label: string; icon: React.ReactNode; s: number }> = ({ label, icon, s }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: 64, padding: '0 28px 0 22px', borderRadius: 32, background: C.white, boxShadow: `0 10px 26px rgba(30,30,28,0.10), 0 0 0 1px ${C.edge}`, fontSize: 30, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + 0.1 * s})`, opacity: Math.min(1, s * 1.4) }}>
    {icon}
    {label}
  </div>
);

// Neutral platform glyphs (not the vendors' logos): a four-pane window, the command key, a penguin.
const WIN = <svg width={30} height={30} viewBox="0 0 24 24"><rect x={3} y={3} width={8} height={8} rx={1} fill={C.ink} /><rect x={13} y={3} width={8} height={8} rx={1} fill={C.ink} /><rect x={3} y={13} width={8} height={8} rx={1} fill={C.ink} /><rect x={13} y={13} width={8} height={8} rx={1} fill={C.ink} /></svg>;
const MAC = <svg width={30} height={30} viewBox="0 0 24 24"><path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zm0 0h6m-6 0v6m6-6V6.5A2.5 2.5 0 1 1 17.5 9H15zm0 0v6m0 0h-6m6 0v2.5a2.5 2.5 0 1 0 2.5-2.5H15zm-6 0H6.5A2.5 2.5 0 1 0 9 17.5V15z" fill="none" stroke={C.ink} strokeWidth={1.9} strokeLinejoin="round" /></svg>;
const TUX = <svg width={30} height={30} viewBox="0 0 24 24"><ellipse cx={12} cy={13.5} rx={6.5} ry={8} fill={C.ink} /><ellipse cx={12} cy={15} rx={4} ry={5.5} fill={C.white} /><circle cx={10.2} cy={8.6} r={1.1} fill={C.white} /><circle cx={13.8} cy={8.6} r={1.1} fill={C.white} /><path d="M10.5 10.6h3l-1.5 1.6z" fill={C.amber} /><path d="M6.5 21.5h4M13.5 21.5h4" stroke={C.amber} strokeWidth={2} strokeLinecap="round" /></svg>;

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
  const icons = [WIN, MAC, TUX];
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
