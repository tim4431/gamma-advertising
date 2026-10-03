import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { GammaWindow, FULL, INNER } from './GammaWindow';
import { Paper, lineFrac } from './Paper';
import { CARD } from '../stage/geom';

export type BridgeTimes = { snap: number; thread1: number; thread2: number; thread3: number; grow: number; fade: number };

const COLS = { paper: [0, 600], notes: [600, 1020], chat: [1020, 1440] };
const PAPER = { x: 300, y: 405, w: 420, h: 600, lines: 18 };
const PAD = PAPER.w * 0.11, LINE_H = (PAPER.h - 2 * PAD) / PAPER.lines;
const lineY = (row: number) => PAPER.y - PAPER.h / 2 + PAD + row * LINE_H + LINE_H * 0.41;
const LINE_X0 = PAPER.x - PAPER.w / 2 + PAD, TEXT_W = PAPER.w - 2 * PAD;
const SEED = 11;
/** A marker over text line `row` of the paper: centred on the line and as wide as it. */
const textW = (s: string) => Math.min(TEXT_W, s.length * 6.55 + 4); // 12.5 px Inter
const lineBox = (row: number) => { const h = LINE_H * 0.62; return { x: LINE_X0 - 3, y: lineY(row) - h / 2, w: (LINKED[row] ? textW(LINKED[row]) : TEXT_W * lineFrac(SEED, row)) + 6, h }; };
// the window sits a little smaller and higher than FULL so the bottom caption (up to two lines) clears it
const BASE = { x: FULL.x, y: 466, w: FULL.w * 0.93, h: FULL.h * 0.93 };
// the answer bubble in the AI column and its p. 2 chip (inner coordinates)
const ANS = { x: COLS.chat[0] + 26, y: 160, w: 360 };
const CHIP = { x: ANS.x + 1 + 16, y: ANS.y + 1 + 16 + 3 * 22, w: 46, h: 24 };
const EQ = { x: COLS.notes[0] + 30, y: 360, w: 360, h: 70 };
// the two sentences the threads join, legible among the page's text lines (rows 7 and 12)
const LINKED = { 7: 'entangled qubits are coherently transported', 12: 'movement does not observably affect entanglement' } as Record<number, string>;
const T13 = { fontFamily: FONT, color: C.ink } as const;

const Label: React.FC<{ x: number; text: string; o: number }> = ({ x, text, o }) => (
  <div style={{ position: 'absolute', left: x + 26, top: 18, fontFamily: FONT, fontSize: 17, fontWeight: 700, letterSpacing: 1.6, color: C.muted, opacity: o }}>{text.toUpperCase()}</div>
);

/** A dotted thread that draws along its path from its first point (a solid mask stroke reveals the dots). */
const Thread: React.FC<{ id: string; d: string; draw: number; color?: string }> = ({ id, d, draw, color = C.amber }) => (
  <g>
    <mask id={id} maskUnits="userSpaceOnUse" x={-100} y={-100} width={INNER.w + 200} height={INNER.h + 400}>
      <path d={d} fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" pathLength={1} strokeDasharray={`${draw} 2`} />
    </mask>
    <path d={d} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="2 11" mask={`url(#${id})`} />
  </g>
);

/** The pile snaps into one window where the paper, the notes and the AI sit side by side, linked by threads. */
export const Bridge: React.FC<{ T: BridgeTimes; labels: [string, string, string] }> = ({ T, labels }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < T.snap - 0.05 || t > T.fade + 0.35) return null;
  const inn = pop(t, T.snap - 0.05, fps, 240, 20); // lands fast, then holds so the name can be read
  const grow = ramp(t, T.grow, T.fade, 0, 1, ease.soft); // into the real app's card
  const fade = ramp(t, T.fade, T.fade + 0.2, 1, 0, ease.out);
  const k = 0.25 + 0.75 * inn;
  const r = {
    x: lerp(BASE.x, CARD.x + CARD.w / 2, grow), y: lerp(BASE.y, CARD.y + CARD.h / 2, grow),
    w: lerp(BASE.w, CARD.w, grow) * k, h: lerp(BASE.h, CARD.h, grow) * k,
  };
  const cols = ramp(t, T.snap + 0.08, T.snap + 0.33, 0, 1, ease.out);
  // the three links draw quickly, one after another, then the linked window holds still
  const t1 = ramp(t, T.thread1, T.thread1 + 0.28, 0, 1, ease.out);
  const t2 = ramp(t, T.thread2, T.thread2 + 0.28, 0, 1, ease.out);
  const t3 = ramp(t, T.thread3, T.thread3 + 0.28, 0, 1, ease.out);
  const note1 = pop(t, T.thread1 + 0.16, fps, 240, 19);
  const answer = pop(t, T.thread2 - 0.16, fps, 240, 19);
  const note2 = pop(t, T.thread3 + 0.16, fps, 240, 19);
  const hlFull = lineBox(7);
  const hl = { ...hlFull, w: hlFull.w * ramp(t, T.thread1 - 0.2, T.thread1, 0, 1, ease.out) };
  const cited = lineBox(12);
  const noteBullet = { x: (COLS.notes[0] + COLS.notes[1]) / 2 - 180 + 5, y: 150 + 12 }; // the Note's bullet dot
  const ansBottom = ANS.y + 1 + 16 + 3 * 22 + 34 + 6 + 1;
  return (
    <GammaWindow r={r} opacity={Math.min(1, inn * 1.6) * fade}>
      <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
        <div style={{ position: 'absolute', left: COLS.notes[0], top: 0, width: COLS.notes[1] - COLS.notes[0], bottom: 0, background: C.paper, borderLeft: `1px solid ${C.edge}`, opacity: cols }} />
        <div style={{ position: 'absolute', left: COLS.chat[0], top: 0, width: COLS.chat[1] - COLS.chat[0], bottom: 0, background: '#f1efe9', borderLeft: `1px solid ${C.edge}`, opacity: cols }} />
        <Label x={COLS.paper[0]} text={labels[0]} o={cols} />
        <Label x={COLS.notes[0]} text={labels[1]} o={cols} />
        <Label x={COLS.chat[0]} text={labels[2]} o={cols} />
        <Paper x={PAPER.x} y={PAPER.y} w={PAPER.w} h={PAPER.h} seed={11} figure lines={PAPER.lines} scale={0.6 + 0.4 * inn} />
        {/* the title, the authors and the two linked sentences, in the paper's own transform */}
        <div style={{ position: 'absolute', left: PAPER.x - PAPER.w / 2, top: PAPER.y - PAPER.h / 2, width: PAPER.w, height: PAPER.h, transform: `scale(${0.6 + 0.4 * inn})`, transformOrigin: 'center' }}>
          <div style={{ position: 'absolute', left: PAD - 2, top: PAD - 6, width: TEXT_W + 4, height: LINE_H * 1.6, background: C.white }} />
          <div style={{ ...T13, position: 'absolute', left: PAD, top: PAD - 7, fontSize: 15, fontWeight: 700, letterSpacing: -0.2, whiteSpace: 'nowrap' }}>Coherent transport of entangled atom arrays</div>
          <div style={{ ...T13, position: 'absolute', left: PAD, top: PAD + 14, fontSize: 11.5, color: C.muted, whiteSpace: 'nowrap' }}>Bluvstein, Levine, Semeghini … Lukin · Nature 2022</div>
          {[7, 12].map((row) => (
            <React.Fragment key={row}>
              <div style={{ position: 'absolute', left: PAD - 2, top: PAD + row * LINE_H + 2, width: TEXT_W + 4, height: LINE_H - 4, background: C.white }} />
              <div style={{ ...T13, position: 'absolute', left: PAD, top: PAD + row * LINE_H + LINE_H * 0.41 - 8.5, fontSize: 12.5, lineHeight: '17px', whiteSpace: 'nowrap', fontWeight: 500 }}>{LINKED[row]}</div>
            </React.Fragment>
          ))}
        </div>
        {t >= T.thread1 - 0.2 && <div style={{ position: 'absolute', left: hl.x, top: hl.y, width: hl.w, height: hl.h, borderRadius: 3, background: C.highlight, mixBlendMode: 'multiply' }} />}
        {t2 > 0 && <div style={{ position: 'absolute', left: cited.x - 5, top: cited.y - 5, width: cited.w + 10, height: cited.h + 10, boxSizing: 'border-box', borderRadius: 5, border: `2.5px solid ${C.amber}`, opacity: t2 }} />}
        {/* notes column */}
        <div style={{ ...T13, position: 'absolute', left: COLS.notes[0] + 26, top: 56, opacity: cols, fontSize: 24, fontWeight: 700, letterSpacing: -0.4 }}>Atom arrays · notes</div>
        <div style={{ ...T13, position: 'absolute', left: COLS.notes[0] + 26, top: 92, opacity: cols, fontSize: 14, color: C.muted }}>Linked to the paper and the chat</div>
        {note1 > 0 && (
          <div style={{ position: 'absolute', left: noteBullet.x - 5, top: 150, width: 370, display: 'flex', gap: 14, opacity: Math.min(1, note1 * 1.4), transform: `scale(${0.85 + 0.15 * note1})`, transformOrigin: 'left top' }}>
            <div style={{ width: 10, height: 10, borderRadius: 5, background: '#5b5955', marginTop: 7, flex: 'none' }} />
            <div style={{ ...T13, fontSize: 15, lineHeight: 1.45 }}>
              <div style={{ borderLeft: `4px solid ${C.amber}`, background: `${C.highlight}88`, borderRadius: 3, padding: '1px 8px', marginBottom: 6, fontStyle: 'italic' }}>“entangled qubits are coherently transported”</div>
              <div>Entanglement survives a 110 µm move.</div>
            </div>
          </div>
        )}
        {note2 > 0 && (
          <div style={{ position: 'absolute', left: EQ.x, top: EQ.y, width: EQ.w, height: EQ.h, boxSizing: 'border-box', borderRadius: 10, background: `rgba(232,160,32,${0.22 * (1 - ramp(t, T.thread3 + 0.3, T.thread3 + 0.8))})`, opacity: Math.min(1, note2 * 1.4), transform: `scale(${0.85 + 0.15 * note2})`, transformOrigin: 'left center' }}>
            <div style={{ position: 'absolute', left: 30, top: 16, fontFamily: '"Cambria Math", "Times New Roman", serif', fontStyle: 'italic', fontSize: 30, color: C.ink }}>N(t) = N<sub style={{ fontSize: '0.6em' }}>0</sub> e<sup style={{ fontSize: '0.6em' }}>−Γt</sup></div>
          </div>
        )}
        {/* chat column */}
        <div style={{ ...T13, position: 'absolute', right: 26, top: 64, maxWidth: 300, borderRadius: 16, background: '#e6eefc', padding: '12px 16px', opacity: cols, fontSize: 15 }}>What do panels c and d show?</div>
        {answer > 0 && (
          <div style={{ position: 'absolute', left: ANS.x, top: ANS.y, width: ANS.w, boxSizing: 'border-box', borderRadius: 16, background: C.white, border: `1px solid ${C.edge}`, padding: '16px 16px 0', opacity: Math.min(1, answer * 1.4) }}>
            {['Moving the atoms keeps the entanglement:', '“movement does not observably affect', 'entanglement or coherence.”'].map((l) => <div key={l} style={{ ...T13, height: 22, fontSize: 14.5, lineHeight: '22px', whiteSpace: 'nowrap' }}>{l}</div>)}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 34, marginBottom: 6 }}>
              <span style={{ boxSizing: 'border-box', width: CHIP.w, height: CHIP.h, textAlign: 'center', padding: '0 4px', borderRadius: 12, background: C.amberSoft, border: `1.5px solid ${C.amber}`, color: '#8a5a06', fontSize: 14, fontWeight: 600, lineHeight: '21px', flex: 'none' }}>p. 2</span>
              <span style={{ ...T13, fontSize: 13, color: C.muted }}>one click to the passage</span>
            </div>
          </div>
        )}
        <svg width={INNER.w} height={INNER.h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {/* highlight -> note; the AI's p. 2 chip -> the cited line; the answer -> the equation it wrote into the notes */}
          {t1 > 0 && <Thread id="bridge-t1" d={`M ${hlFull.x + hlFull.w + 6} ${lineY(7)} C ${hlFull.x + hlFull.w + 110} ${lineY(7)}, ${noteBullet.x - 90} ${noteBullet.y}, ${noteBullet.x - 12} ${noteBullet.y}`} draw={t1} />}
          {t2 > 0 && <Thread id="bridge-t2" d={`M ${CHIP.x + CHIP.w / 2} ${CHIP.y + CHIP.h + 6} C ${CHIP.x + CHIP.w / 2} ${CHIP.y + 200}, ${cited.x + cited.w + 260} ${lineY(12)}, ${cited.x + cited.w + 12} ${lineY(12)}`} draw={t2} />}
          {t3 > 0 && <Thread id="bridge-t3" d={`M ${ANS.x + 250} ${ansBottom + 6} C ${ANS.x + 250} ${EQ.y + EQ.h / 2}, ${EQ.x + EQ.w + 50} ${EQ.y + EQ.h / 2}, ${EQ.x + EQ.w + 8} ${EQ.y + EQ.h / 2}`} draw={t3} />}
        </svg>
      </div>
    </GammaWindow>
  );
};
