// The iPad's screen before the real take: a handwritten note in a notes app (its own look, named Notability in text
// only), Export → File format NTB → the share sheet → Gamma; then Gamma opens. Drawn in the capture's CSS px
// (1194 × 834), so it sits in the same frame as the recording that follows.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';
import { DrawPath, Tap, scribble } from './draw';

const W = 1194, H = 834;
const BLUE = '#2f6fd6';
const ICON = { fill: 'none', stroke: '#3a3a3c', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const SHARE = { x: 1088, y: 32 }; // the export button, top right
const SEG = { x: 812, y: 182, w: 330 }; // the format control in the popover

/** The note: ruled paper, a handwritten title and lines, a plot, a boxed formula, a pasted photo. */
const Page: React.FC = () => (
  <svg width={W} height={H - 112} style={{ position: 'absolute', left: 0, top: 112 }}>
    <rect width={W} height={H} fill="#fbfbf8" />
    {Array.from({ length: 22 }, (_, i) => <line key={i} x1={0} x2={W} y1={70 + i * 34} y2={70 + i * 34} stroke="#dce6f2" strokeWidth={1} />)}
    <DrawPath d={scribble(90, 58, 380, 7, 34, 2)} k={1} color={BLUE} width={3.4} />
    {[0, 1, 2].map((i) => <DrawPath key={i} d={scribble(90, 138 + i * 34, 520 - i * 60, 21 + i, 17, 5)} k={1} width={2.2} />)}
    <g transform="translate(96 268)">
      <path d="M0 0 L0 190 L360 190" fill="none" stroke={C.ink} strokeWidth={2.4} strokeLinecap="round" />
      <path d={Array.from({ length: 51 }, (_, i) => `${i ? 'L' : 'M'}${(4 + i * 6.8).toFixed(1)},${(188 - 160 * Math.sin((i / 50) * 2.5 * Math.PI) ** 2).toFixed(1)}`).join(' ')} fill="none" stroke="#d9480f" strokeWidth={3} strokeLinecap="round" />
    </g>
    <rect x={540} y={278} width={300} height={92} rx={8} fill="none" stroke="#2f9e44" strokeWidth={2.4} />
    <DrawPath d={scribble(562, 334, 256, 41, 22, 3)} k={1} width={2.4} />
    <DrawPath d={scribble(560, 432, 300, 52, 17, 4)} k={1} width={2.2} />
    <g transform="rotate(-4 1010 300)">
      <rect x={905} y={210} width={210} height={170} rx={6} fill="#cfd8e3" />
      <circle cx={960} cy={262} r={26} fill="#f6d27a" />
      <path d="M905 380 L975 300 L1030 350 L1070 315 L1115 380 Z" fill="#7d96b3" />
    </g>
  </svg>
);

/** The app's chrome: the title bar and the tool row. */
const Chrome: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 64, background: '#f6f6f4', borderBottom: '1px solid #e2e1dd', display: 'flex', alignItems: 'center', padding: '0 22px' }}>
      <span style={{ color: BLUE, fontSize: 19, fontWeight: 500 }}>‹ Notes</span>
      <div style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', lineHeight: 1.15 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#1c1c1e' }}>Lecture 3 · Rabi oscillations</div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8e8e93', letterSpacing: 0.3 }}>Notability</div>
      </div>
      <svg width={26} height={26} viewBox="0 0 24 24" style={{ position: 'absolute', left: SHARE.x - 13, top: SHARE.y - 13 }}><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" {...ICON} stroke={BLUE} /></svg>
      <svg width={26} height={26} viewBox="0 0 24 24" style={{ position: 'absolute', left: 1140, top: 19 }}><circle cx={6} cy={12} r={1.6} fill="#3a3a3c" /><circle cx={12} cy={12} r={1.6} fill="#3a3a3c" /><circle cx={18} cy={12} r={1.6} fill="#3a3a3c" /></svg>
    </div>
    <div style={{ position: 'absolute', left: 0, top: 64, width: W, height: 48, background: '#fbfbfa', borderBottom: '1px solid #ebeae6', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
      {['#1c1c1e', BLUE, '#d9480f', '#2f9e44'].map((c, i) => <div key={c} style={{ width: 24, height: 24, borderRadius: 12, background: c, boxShadow: i === 0 ? `0 0 0 3px #fbfbfa, 0 0 0 5px ${c}` : undefined }} />)}
      <div style={{ width: 1, height: 26, background: '#dcdbd6' }} />
      {[0, 1, 2].map((i) => <div key={i} style={{ width: 30, height: 18, borderRadius: 4, border: '2px solid #8e8e93', opacity: 0.8 }} />)}
    </div>
  </>
);

/** Export: the file format control slides from PDF to NTB, then Export. */
const ExportPopover: React.FC<{ o: number; sel: number; press: number }> = ({ o, sel, press }) => {
  const segW = SEG.w / 3;
  return (
    <div style={{ position: 'absolute', left: SEG.x - 22, top: 74, width: SEG.w + 44, borderRadius: 16, background: C.white, boxShadow: '0 18px 44px rgba(0,0,0,0.20), 0 0 0 1px #e5e4e0', opacity: o, transform: `translateY(${(1 - o) * -10}px) scale(${0.97 + 0.03 * o})`, transformOrigin: '90% 0', padding: '18px 22px 20px' }}>
      <div style={{ fontSize: 20, fontWeight: 700, color: '#1c1c1e' }}>Export</div>
      <div style={{ marginTop: 18, fontSize: 14, fontWeight: 600, color: '#8e8e93', letterSpacing: 0.4 }}>FILE FORMAT</div>
      <div style={{ position: 'relative', marginTop: 10, width: SEG.w, height: 40, borderRadius: 10, background: '#eeeeef' }}>
        <div style={{ position: 'absolute', top: 3, left: 3 + sel * segW, width: segW - 6, height: 34, borderRadius: 8, background: C.white, boxShadow: '0 2px 6px rgba(0,0,0,0.14)' }} />
        {['PDF', 'Note', 'NTB'].map((f, i) => <div key={f} style={{ position: 'absolute', top: 0, left: i * segW, width: segW, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 600, color: '#1c1c1e' }}>{f}</div>)}
      </div>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', fontSize: 17, color: '#1c1c1e' }}><span>Pages</span><span style={{ color: '#8e8e93' }}>All</span></div>
      <div style={{ marginTop: 18, height: 46, borderRadius: 12, background: BLUE, color: '#fff', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - 0.04 * press})`, filter: `brightness(${1 - 0.12 * press})` }}>Export</div>
    </div>
  );
};

const APPS = ['AirDrop', 'Mail', 'Files', 'Gamma'];
const TILE = 76, ROW = { x: 70, gap: 46, y: 0 };
const AppIcon: React.FC<{ i: number }> = ({ i }) => {
  if (i === 3) return <div style={{ width: TILE, height: TILE, borderRadius: 18, overflow: 'hidden' }}><Mark size={TILE} draw={1} /></div>;
  const glyph = [
    <g key="a"><circle cx={12} cy={12} r={2} fill={BLUE} /><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14" {...ICON} stroke={BLUE} /></g>,
    <g key="m"><rect x={3} y={6} width={18} height={13} rx={2} {...ICON} /><path d="M3.5 7l8.5 6 8.5-6" {...ICON} /></g>,
    <g key="f"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...ICON} /></g>,
  ][i];
  return <div style={{ width: TILE, height: TILE, borderRadius: 18, background: '#f2f2f4', boxShadow: 'inset 0 0 0 1px #e1e1e4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={42} height={42} viewBox="0 0 24 24">{glyph}</svg></div>;
};
const SHEET_H = 300;
const gammaTile = { x: ROW.x + 3 * (TILE + ROW.gap) + TILE / 2, y: H - SHEET_H + 118 + TILE / 2 };

/** The share sheet: the file, then a row of apps with Gamma. */
const ShareSheet: React.FC<{ up: number; pick: number }> = ({ up, pick }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: H - SHEET_H * up, height: SHEET_H + 40, borderRadius: '22px 22px 0 0', background: '#fbfbfb', boxShadow: '0 -12px 40px rgba(0,0,0,0.16)', fontFamily: FONT }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '22px 30px 18px', borderBottom: '1px solid #e8e8ea' }}>
      <div style={{ width: 48, height: 58, borderRadius: 6, background: C.white, boxShadow: 'inset 0 0 0 1.5px #c9c9ce', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 6, fontSize: 11, fontWeight: 800, color: BLUE }}>NTB</div>
      <div>
        <div style={{ fontSize: 19, fontWeight: 700, color: '#1c1c1e' }}>Lecture 3.ntb</div>
        <div style={{ fontSize: 15, color: '#8e8e93', marginTop: 3 }}>Notability · 9.0 MB</div>
      </div>
    </div>
    <div style={{ display: 'flex', gap: ROW.gap, padding: `18px ${ROW.x}px 0` }}>
      {APPS.map((a, i) => (
        <div key={a} style={{ width: TILE, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 9, transform: i === 3 ? `scale(${1 - 0.07 * pick})` : undefined }}>
          <AppIcon i={i} />
          <span style={{ fontSize: 14.5, color: '#1c1c1e', fontWeight: i === 3 ? 700 : 400 }}>{a}</span>
        </div>
      ))}
    </div>
  </div>
);

export const NotabilityScreen: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const u = t - from;
  const pop1 = pop(t, from + 0.6, fps, 220, 20) * (1 - ramp(u, 1.6, 1.8));
  const sel = 2 * ramp(u, 1.0, 1.22, 0, 1, ease.out);
  const press = ramp(u, 1.42, 1.5) * (1 - ramp(u, 1.55, 1.65));
  const sheet = ramp(u, 1.7, 2.05, 0, 1, ease.out) * (1 - ramp(u, 2.7, 3.0, 0, 1, ease.in));
  const pick = ramp(u, 2.45, 2.52) * (1 - ramp(u, 2.6, 2.7));
  const launch = ramp(u, 2.85, 3.1, 0, 1, ease.out); // Gamma opens: its launch screen, under the take's crossfade
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, overflow: 'hidden', background: '#fbfbf8', fontFamily: FONT }}>
      <Page />
      <Chrome />
      {pop1 > 0.01 && <ExportPopover o={Math.min(1, pop1)} sel={sel} press={press} />}
      {sheet > 0 && <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.18)', opacity: sheet }} />}
      {sheet > 0 && <ShareSheet up={sheet} pick={pick} />}
      <Tap t={t} t0={from + 0.42} x={SHARE.x} y={SHARE.y} />
      <Tap t={t} t0={from + 0.95} x={SEG.x + (SEG.w * 5) / 6} y={SEG.y} />
      <Tap t={t} t0={from + 1.42} x={SEG.x + SEG.w / 2} y={280} />
      <Tap t={t} t0={from + 2.45} x={gammaTile.x} y={gammaTile.y} />
      {launch > 0 && (
        <div style={{ position: 'absolute', inset: 0, background: C.white, opacity: launch, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ transform: `scale(${0.85 + 0.15 * launch})` }}><Mark size={110} draw={1} /></div>
        </div>
      )}
    </div>
  );
};
