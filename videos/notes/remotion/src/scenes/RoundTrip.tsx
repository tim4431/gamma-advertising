// "Round trip": an Obsidian note (front matter, a callout, a wikilink, an embedded picture, display math, a task) and a
// Notion export go into Gamma and come back out; every line of the file out ticks against the file in.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { AppTile, C, FONT, MONO, SHADOW, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';
import { Tick } from './draw';

const LINES = [
  '---', 'tags: [physics, lecture]', '---', '# Rabi oscillations', '> [!note] Two-level atom', '> Driven on resonance at Ω.',
  'See [[Bloch sphere]] for the picture.', '![[rabi-curve.png]]', '$$P_e(t) = \\sin^2(\\Omega t/2)$$', '- [x] Derive the Rabi formula',
];

/** One line of Markdown, lightly coloured as an editor would. */
const Line: React.FC<{ s: string }> = ({ s }) => {
  const base = s.startsWith('---') || s.startsWith('tags') ? C.muted : s.startsWith('#') ? C.ink : s.startsWith('>') ? '#7c3aed' : s.startsWith('$$') ? '#2457c5' : '#33322e';
  const parts = s.split(/(\[\[[^\]]+\]\])/);
  return (
    <span style={{ color: base, fontWeight: s.startsWith('#') ? 700 : 400 }}>
      {parts.map((p, i) => (p.startsWith('[[') ? <span key={i} style={{ color: C.amber, fontWeight: 600 }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
    </span>
  );
};

const PANEL = { w: 640, top: 196, line: 37 };

const FilePanel: React.FC<{ x: number; tag: string; title: string; o: number; dy: number; shown: number; ticks: number[] }> = ({ x, tag, title, o, dy, shown, ticks }) => (
  <div style={{ position: 'absolute', left: x, top: PANEL.top + dy, width: PANEL.w, borderRadius: 18, background: C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, opacity: o, overflow: 'hidden' }}>
    <div style={{ height: 64, display: 'flex', alignItems: 'center', gap: 14, padding: '0 22px', background: '#f7f6f2', borderBottom: `1px solid ${C.edge}` }}>
      <AppTile app="obsidian" size={38} />
      <span style={{ fontSize: 23, fontWeight: 600, color: C.ink }}>{title}</span>
      <span style={{ marginLeft: 'auto', padding: '5px 14px', borderRadius: 16, background: C.amberSoft, color: '#8a5a00', fontSize: 18, fontWeight: 700 }}>{tag}</span>
    </div>
    <div style={{ padding: '18px 24px 22px', fontFamily: MONO, fontSize: 21 }}>
      {LINES.map((s, i) => (
        <div key={i} style={{ height: PANEL.line, display: 'flex', alignItems: 'center', whiteSpace: 'pre', opacity: ramp(shown, i, i + 1, 0, 1, ease.out) }}>
          <div style={{ flex: 1, overflow: 'hidden' }}><Line s={s} /></div>
          <div style={{ width: 28, opacity: ticks[i], transform: `scale(${0.6 + 0.4 * ticks[i]})` }}><Tick size={24} /></div>
        </div>
      ))}
    </div>
  </div>
);

const Chip: React.FC<{ x: number; y: number; label: string; o: number }> = ({ x, y, label, o }) => (
  <div style={{ position: 'absolute', left: x, top: y, display: 'flex', alignItems: 'center', gap: 12, height: 58, padding: '0 22px 0 12px', borderRadius: 29, background: C.white, boxShadow: `0 10px 24px rgba(30,30,28,0.12), 0 0 0 1px ${C.edge}`, fontSize: 22, fontWeight: 600, color: C.ink, opacity: o, transform: `translateY(${(1 - o) * 12}px)` }}>
    <AppTile app="notion" size={36} />{label}
  </div>
);

/** An arrow along a path whose dashes run in the direction of travel while `k` is between 0 and 1. */
const Flow: React.FC<{ d: string; k: number; t: number }> = ({ d, k, t }) => (
  <g opacity={ramp(k, 0, 0.15) * (1 - ramp(k, 0.85, 1))}>
    <path d={d} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 14" strokeDashoffset={-t * 60} />
  </g>
);

export const RoundTrip: React.FC<{ from: number; to: number; vault: string; notion: string; into: string; out: string; same: string }> = ({ from, to, vault, notion, into, out, same }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  // its beats are timed for a 5.45 s slot; a shorter slot plays them faster, a longer one holds at the end
  const k = Math.min(1, (to - from) / 5.45);
  const u = (t - from) / k;
  const inO = ramp(u, 0.05, 0.5, 0, 1, ease.out);
  const mark = pop(t, from + 0.35 * k, fps, 140, 14);
  const shown = ramp(u, 1.45, 2.45, 0, LINES.length, (x) => x);
  const outO = ramp(u, 1.25, 1.6, 0, 1, ease.out);
  const ticks = LINES.map((_, i) => pop(t, from + (2.6 + i * 0.085) * k, fps, 260, 18));
  const badge = pop(t, from + 3.55 * k, fps, 170, 14);
  const pulse = 1 + 0.06 * Math.sin(Math.max(0, u - 0.6) * 9) * ramp(u, 0.6, 0.8) * (1 - ramp(u, 1.6, 1.9));
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <Flow d="M 760 420 C 820 420, 840 470, 885 470" k={ramp(u, 0.45, 1.6, 0, 1, (x) => x)} t={t} />
        <Flow d="M 470 821 C 720 821, 830 560, 900 520" k={ramp(u, 0.6, 1.6, 0, 1, (x) => x)} t={t} />
        <Flow d="M 1035 470 C 1080 470, 1100 420, 1160 420" k={ramp(u, 1.2, 2.5, 0, 1, (x) => x)} t={t} />
        <Flow d="M 1020 520 C 1070 540, 1090 820, 1160 820" k={ramp(u, 1.3, 2.5, 0, 1, (x) => x)} t={t} />
      </svg>
      <FilePanel x={120} tag={into} title={`${vault} · Lecture 3.md`} o={inO} dy={(1 - inO) * 16} shown={LINES.length} ticks={LINES.map(() => 0)} />
      <Chip x={120} y={792} label={`${notion}.zip`} o={ramp(u, 0.3, 0.75, 0, 1, ease.out)} />
      <div style={{ position: 'absolute', left: 960 - 75, top: 470 - 75, width: 150, height: 150, transform: `scale(${mark * pulse})`, filter: 'drop-shadow(0 14px 26px rgba(30,30,28,0.22))' }}>
        <Mark size={150} draw={ramp(u, 0.35, 1.2)} />
      </div>
      <FilePanel x={1160} tag={out} title="Lecture 3.md" o={outO} dy={(1 - outO) * 16} shown={shown} ticks={ticks} />
      <Chip x={1160} y={792} label={`${notion}.zip`} o={ramp(u, 2.2, 2.6, 0, 1, ease.out)} />
      <div style={{ position: 'absolute', left: 960, top: 700, transform: `translate(-50%, 0) scale(${0.7 + 0.3 * badge})`, opacity: Math.min(1, badge * 1.4), display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', borderRadius: 30, background: C.white, boxShadow: `0 12px 28px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, whiteSpace: 'nowrap', fontSize: 24, fontWeight: 700, color: C.ink }}>
        <Tick size={28} />{same}
      </div>
    </div>
  );
};
