import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { GammaWindow, FULL, INNER } from './GammaWindow';
import { Note, Paper } from './Paper';
import { CARD } from '../stage/geom';

export type BridgeTimes = { snap: number; thread1: number; thread2: number; thread3: number; grow: number; fade: number };

const COLS = { paper: [0, 600], notes: [600, 1020], chat: [1020, 1440] };
const PAPER = { x: 300, y: 405, w: 420, h: 600, lines: 18 };
const PAD = PAPER.w * 0.11, LINE_H = (PAPER.h - 2 * PAD) / PAPER.lines;
const lineY = (row: number) => PAPER.y - PAPER.h / 2 + PAD + row * LINE_H + LINE_H * 0.41;
const LINE_X0 = PAPER.x - PAPER.w / 2 + PAD, LINE_W = (PAPER.w - 2 * PAD) * 0.9;

const Label: React.FC<{ x: number; text: string; o: number }> = ({ x, text, o }) => (
  <div style={{ position: 'absolute', left: x + 26, top: 18, fontFamily: FONT, fontSize: 17, fontWeight: 700, letterSpacing: 1.6, color: C.muted, opacity: o }}>{text.toUpperCase()}</div>
);

const Thread: React.FC<{ d: string; draw: number; color?: string }> = ({ d, draw, color = C.amber }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="2 11" style={{ clipPath: `inset(0 ${(1 - draw) * 100}% 0 0)` }} />
);

/** The pile snaps into one window where the paper, the notes and the AI sit side by side, linked by threads. */
export const Bridge: React.FC<{ T: BridgeTimes; labels: [string, string, string] }> = ({ T, labels }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < T.snap - 0.05 || t > T.fade + 0.35) return null;
  const inn = pop(t, T.snap - 0.05, fps, 150, 15);
  const grow = ramp(t, T.grow, T.fade, 0, 1, ease.soft); // into the real app's card
  const fade = ramp(t, T.fade, T.fade + 0.3, 1, 0, ease.out);
  const k = 0.25 + 0.75 * inn;
  const r = {
    x: lerp(FULL.x, CARD.x + CARD.w / 2, grow), y: lerp(FULL.y, CARD.y + CARD.h / 2, grow),
    w: lerp(FULL.w, CARD.w, grow) * k, h: lerp(FULL.h, CARD.h, grow) * k,
  };
  const cols = ramp(t, T.snap + 0.2, T.snap + 0.7, 0, 1, ease.out);
  const t1 = ramp(t, T.thread1, T.thread1 + 0.5, 0, 1, ease.out);
  const t2 = ramp(t, T.thread2, T.thread2 + 0.5, 0, 1, ease.out);
  const t3 = ramp(t, T.thread3, T.thread3 + 0.45, 0, 1, ease.out);
  const note1 = pop(t, T.thread1 + 0.3, fps, 160, 15);
  const answer = pop(t, T.thread2 - 0.25, fps, 150, 16);
  const note2 = pop(t, T.thread3 + 0.3, fps, 160, 15);
  const hl = { x: LINE_X0, y: lineY(7) - 4, w: LINE_W * ramp(t, T.thread1 - 0.35, T.thread1, 0, 1, ease.out), h: LINE_H * 0.62 };
  const cited = { x: LINE_X0, y: lineY(12) - 4, w: LINE_W, h: LINE_H * 0.62 };
  const chipX = COLS.chat[0] + 40 + 250, chipY = 330;
  return (
    <GammaWindow r={r} opacity={Math.min(1, inn * 1.6) * fade}>
      <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
        <div style={{ position: 'absolute', left: COLS.notes[0], top: 0, width: COLS.notes[1] - COLS.notes[0], height: INNER.h, background: C.paper, borderLeft: `1px solid ${C.edge}`, opacity: cols }} />
        <div style={{ position: 'absolute', left: COLS.chat[0], top: 0, width: COLS.chat[1] - COLS.chat[0], height: INNER.h, background: '#f1efe9', borderLeft: `1px solid ${C.edge}`, opacity: cols }} />
        <Label x={COLS.paper[0]} text={labels[0]} o={cols} />
        <Label x={COLS.notes[0]} text={labels[1]} o={cols} />
        <Label x={COLS.chat[0]} text={labels[2]} o={cols} />
        <Paper x={PAPER.x} y={PAPER.y} w={PAPER.w} h={PAPER.h} seed={11} figure lines={PAPER.lines} scale={0.6 + 0.4 * inn} />
        {t >= T.thread1 - 0.35 && <div style={{ position: 'absolute', left: hl.x, top: hl.y, width: hl.w, height: hl.h, borderRadius: 3, background: C.highlight, mixBlendMode: 'multiply' }} />}
        {t2 > 0 && <div style={{ position: 'absolute', left: cited.x - 4, top: cited.y - 4, width: cited.w + 8, height: cited.h + 8, borderRadius: 5, border: `2.5px solid ${C.amber}`, opacity: t2 }} />}
        {/* notes column */}
        <div style={{ position: 'absolute', left: COLS.notes[0] + 26, top: 64, opacity: cols }}>
          <div style={{ height: 15, width: 260, background: '#5b5955', borderRadius: 3, opacity: 0.85, marginBottom: 9 }} />
          <div style={{ height: 15, width: 180, background: '#5b5955', borderRadius: 3, opacity: 0.85 }} />
        </div>
        {note1 > 0 && <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, note1 * 1.4), transform: `scale(${0.85 + 0.15 * note1})`, transformOrigin: `${COLS.notes[0] + 40}px 170px` }}><Note x={(COLS.notes[0] + COLS.notes[1]) / 2} y={150} w={360} quote lines={2} /></div>}
        {note2 > 0 && (
          <div style={{ position: 'absolute', left: COLS.notes[0] + 30, top: 300, width: 360, height: 70, borderRadius: 10, background: `rgba(232,160,32,${0.22 * (1 - ramp(t, T.thread3 + 0.4, T.thread3 + 1.2))})`, opacity: Math.min(1, note2 * 1.4), transform: `scale(${0.85 + 0.15 * note2})`, transformOrigin: 'left center' }}>
            <div style={{ position: 'absolute', left: 30, top: 16, fontFamily: '"Cambria Math", "Times New Roman", serif', fontStyle: 'italic', fontSize: 30, color: C.ink }}>N(t) = N<sub style={{ fontSize: '0.6em' }}>0</sub> e<sup style={{ fontSize: '0.6em' }}>−Γt</sup></div>
          </div>
        )}
        {/* chat column */}
        <div style={{ position: 'absolute', right: 26, top: 64, width: 300, height: 66, borderRadius: 16, background: '#e6eefc', padding: '14px 16px', opacity: cols }}>
          <div style={{ height: 10, width: '88%', background: '#9fb6e3', borderRadius: 3, marginBottom: 10 }} />
          <div style={{ height: 10, width: '55%', background: '#9fb6e3', borderRadius: 3 }} />
        </div>
        {answer > 0 && (
          <div style={{ position: 'absolute', left: COLS.chat[0] + 26, top: 160, width: 360, borderRadius: 16, background: C.white, border: `1px solid ${C.edge}`, padding: '16px 16px 6px', opacity: Math.min(1, answer * 1.4) }}>
            {[92, 80, 70].map((w, i) => <div key={i} style={{ height: 10, width: `${w}%`, background: '#c9c6bd', borderRadius: 3, marginBottom: 12 }} />)}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <div style={{ height: 10, width: 230, background: '#c9c6bd', borderRadius: 3 }} />
              <span style={{ height: 24, padding: '0 9px', borderRadius: 12, background: C.amberSoft, border: `1.5px solid ${C.amber}`, color: '#8a5a06', fontSize: 14, fontWeight: 600, lineHeight: '21px' }}>p. 2</span>
            </div>
          </div>
        )}
        <svg width={INNER.w} height={INNER.h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {t1 > 0 && <Thread d={`M ${hl.x + LINE_W + 6} ${hl.y + 7} C ${hl.x + LINE_W + 120} ${hl.y + 7}, ${COLS.notes[0] - 60} 160, ${COLS.notes[0] + 46} 160`} draw={t1} />}
          {t2 > 0 && <Thread d={`M ${chipX + 30} ${chipY + 10} C ${chipX - 120} ${chipY + 160}, ${cited.x + cited.w + 220} ${cited.y + 7}, ${cited.x + cited.w + 8} ${cited.y + 7}`} draw={t2} />}
          {t3 > 0 && <Thread d={`M ${COLS.chat[0] + 40} ${280} C ${COLS.chat[0] - 30} ${300}, ${COLS.notes[1] - 20} ${335}, ${COLS.notes[0] + 30 + 360} ${335}`} draw={t3} />}
        </svg>
      </div>
    </GammaWindow>
  );
};
