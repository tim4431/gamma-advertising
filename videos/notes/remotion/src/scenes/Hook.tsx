// The opening, "locked notes": three kinds of note, each in an app of its own, drift in; padlocks drop on them, each
// with what holds that kind of app's notes (a subscription to keep editing, a subscription to sync your devices, a cloud
// that keeps the data); then the locks open and the notes fly into one Gamma window.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO, SHADOW, GammaWindow, css, ease, kf, pop, ramp, useT } from '@gamma-film/kit';
import { DrawPath, Padlock, scribble } from './draw';

const BOX = { w: 440, h: 540, bar: 44 };
const CX = [420, 960, 1500];
const CY = 495;
const SLOT = { y: 520, dx: 475, s: 0.74 }; // where each lands in the Gamma window
const ACCENT = ['#3b6fd8', '#7c3aed', '#1a1a18'];

/** A handwritten page: ruled paper, a title and lines in ink, a small plot. */
const HandPage: React.FC<{ k: number }> = ({ k }) => {
  const lines = [110, 146, 182, 218];
  return (
    <svg width={BOX.w} height={BOX.h - BOX.bar} style={{ position: 'absolute', inset: 0 }}>
      <rect width={BOX.w} height={BOX.h} fill="#fdfcf7" />
      {Array.from({ length: 15 }, (_, i) => <line key={i} x1={0} x2={BOX.w} y1={74 + i * 36} y2={74 + i * 36} stroke="#dbe5f1" strokeWidth={1.2} />)}
      <line x1={46} x2={46} y1={0} y2={BOX.h} stroke="#f2c4c4" strokeWidth={1.2} />
      <DrawPath d={scribble(64, 62, 250, 3, 30, 2)} k={k * 2.2} color="#2457c5" width={3.2} />
      {lines.map((y, i) => <DrawPath key={y} d={scribble(64, y, 300 + 40 * Math.sin(i * 1.7), 11 + i, 17, 4)} k={k * 2.2 - 0.35 - i * 0.2} width={2.2} />)}
      <g transform="translate(70 262)">
        <DrawPath d="M0 4 L0 150 L270 150" k={k * 2 - 0.9} width={2.4} />
        <DrawPath d={Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${(4 + i * 6.4).toFixed(1)},${(148 - 120 * Math.sin((i / 40) * 2.5 * Math.PI) ** 2).toFixed(1)}`).join(' ')} k={k * 2 - 1.1} color="#d9480f" width={2.8} />
      </g>
    </svg>
  );
};

const MD_LINES: [string, string][] = [
  ['# ', 'Lecture 3'], ['', ''], ['**', 'Rabi** oscillations'], ['- ', 'two-level atom'], ['- ', 'drive Ω, detuning Δ'],
  ['', ''], ['> ', 'see [[Bloch sphere]]'], ['', ''], ['$$', 'P_e = \\sin^2(Ωt/2)$$'],
];
/** A Markdown page, typed line by line. */
const MarkdownPage: React.FC<{ k: number }> = ({ k }) => {
  const chars = Math.floor(k * 150);
  let used = 0;
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '26px 30px', fontFamily: MONO, fontSize: 21, lineHeight: 1.75, color: C.ink, background: C.white }}>
      {MD_LINES.map(([mk, rest], i) => {
        const full = mk + rest, show = Math.max(0, Math.min(full.length, chars - used));
        used += full.length + 2;
        const a = full.slice(0, Math.min(show, mk.length)), b = full.slice(mk.length, show);
        return <div key={i} style={{ height: 37, whiteSpace: 'pre', fontWeight: i === 0 ? 700 : 400 }}><span style={{ color: '#9b6bd9' }}>{a}</span>{b}</div>;
      })}
    </div>
  );
};

/** A page of blocks: a callout, toggles, a small table, a checklist. */
const BlocksPage: React.FC<{ k: number }> = ({ k }) => {
  const s = (i: number) => ramp(k, 0.1 + i * 0.11, 0.3 + i * 0.11, 0, 1, ease.out);
  const row = (i: number, child: React.ReactNode) => <div style={{ opacity: s(i), transform: `translateY(${(1 - s(i)) * 10}px)` }}>{child}</div>;
  const bar = (w: number, c = '#d6d3cc') => <div style={{ height: 11, width: w, borderRadius: 6, background: c }} />;
  return (
    <div style={{ position: 'absolute', inset: 0, padding: '26px 28px', background: C.white, display: 'flex', flexDirection: 'column', gap: 18, fontFamily: FONT }}>
      {row(0, <div style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -0.6 }}>Quantum optics</div>)}
      {row(1, <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 18px', borderRadius: 10, background: '#f4f1ea' }}><div style={{ width: 22, height: 22, borderRadius: 6, background: C.amber }} />{bar(250)}</div>)}
      {[0, 1].map((j) => row(2 + j, <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><svg width={16} height={16} viewBox="0 0 16 16"><path d="M5 3l6 5-6 5z" fill={C.muted} /></svg>{bar(220 - j * 50, '#c9c5bc')}</div>))}
      {row(4, <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', border: `1px solid ${C.edge}`, borderRadius: 8, overflow: 'hidden' }}>
        {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ height: 34, borderRight: i % 3 < 2 ? `1px solid ${C.edge}` : undefined, borderBottom: i < 6 ? `1px solid ${C.edge}` : undefined, background: i < 3 ? '#f7f6f3' : C.white, display: 'flex', alignItems: 'center', padding: '0 10px' }}>{bar(i < 3 ? 50 : 70 - (i % 3) * 14, i < 3 ? '#bdb9b0' : '#e2dfd8')}</div>)}
      </div>)}
      {[0, 1, 2].map((j) => row(5 + j, <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><div style={{ width: 20, height: 20, borderRadius: 5, border: `2px solid ${j === 0 ? C.amber : '#c9c5bc'}`, background: j === 0 ? C.amber : 'transparent' }} />{bar(180 + j * 30, '#d6d3cc')}</div>))}
    </div>
  );
};

const PAGES = [HandPage, MarkdownPage, BlocksPage];

export const Hook: React.FC<{ lock: number; gather: number; end: number; lockTags: string[]; apps: string[] }> = ({ lock, gather, end, lockTags, apps }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > end + 0.6) return null;
  const win = pop(t, gather - 0.15, fps, 110, 16);
  const winO = ramp(t, gather - 0.15, gather + 0.3, 0, 1, ease.out);
  const ws = 0.94 + 0.06 * win;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      {winO > 0 && <GammaWindow r={{ x: 960, y: 488, w: 1560 * ws, h: 780 * ws }} opacity={winO} />}
      {PAGES.map((Page, i) => {
        const tin = 0.15 + i * 0.28;
        const rot = [-3.2, 1.2, 3.4][i];
        const st = kf([
          { t: tin, y: 70, o: 0, s: 0.94, r: rot * 1.6 },
          { t: tin + 0.7, y: 0, o: 1, s: 1, r: rot, e: ease.out },
          { t: gather + 0.05, x: 0, y: 0, s: 1, r: rot },
          { t: gather + 0.75, x: 960 + (i - 1) * SLOT.dx - CX[i], y: SLOT.y - CY, s: SLOT.s, r: 0, e: ease.soft },
        ], t, fps);
        const li = lock + i * 0.13;
        const drop = pop(t, li, fps, 170, 12);
        const open = ramp(t, gather - 0.35, gather - 0.05, 0, 1, ease.out);
        const lockO = ramp(t, li - 0.01, li + 0.05) * (1 - ramp(t, gather - 0.05, gather + 0.3, 0, 1, ease.in));
        const dim = 0.62 * ramp(t, li + 0.1, li + 0.45, 0, 1, ease.out) * (1 - ramp(t, gather - 0.3, gather + 0.2));
        const chrome = 1 - ramp(t, gather + 0.05, gather + 0.5);
        const k = ramp(t, tin + 0.2, tin + 2.6, 0, 1, (x) => x);
        return (
          <div key={i} style={{ position: 'absolute', left: CX[i] - BOX.w / 2, top: CY - BOX.h / 2, width: BOX.w, height: BOX.h, ...css(st) }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 18, overflow: 'hidden', background: C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}` }}>
              <div style={{ height: BOX.bar * chrome, overflow: 'hidden', background: '#f3f1ec', borderBottom: chrome > 0.02 ? `1px solid ${C.edge}` : undefined, display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', opacity: chrome }}>
                <div style={{ width: 18, height: 18, borderRadius: 5, background: ACCENT[i] }} />
                <span style={{ fontSize: 17, fontWeight: 600, color: '#55534c' }}>{apps[i]}</span>
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: BOX.bar * chrome, bottom: 0, overflow: 'hidden' }}><Page k={k} /></div>
              <div style={{ position: 'absolute', inset: 0, background: C.paper, opacity: dim, filter: 'saturate(0)' }} />
            </div>
            {lockO > 0 && (
              <div style={{ position: 'absolute', left: 0, right: 0, top: 150 - (1 - drop) * 260, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: lockO }}>
                <div style={{ filter: 'drop-shadow(0 10px 18px rgba(30,30,28,0.25))' }}><Padlock size={104} open={open} /></div>
                <div style={{ marginTop: 18, padding: '10px 20px', borderRadius: 24, background: C.white, boxShadow: `0 8px 20px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, fontSize: 21, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap' }}>{lockTags[i]}</div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
