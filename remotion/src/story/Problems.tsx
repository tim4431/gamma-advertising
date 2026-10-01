import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { KF, css, kf, rnd } from './kf';
import { Note, Paper, Window } from './Paper';
import { S } from './times';
import { storyEn } from '../strings/story-en';

const PILE = { x: 960, y: 520 };
const N = 8;
const CHAT = { x: 1330, y: 520, w: 640, h: 680 };
const CHUNKS = [S.CHUNK1, S.CHUNK2, S.CHUNK3];

const land = (i: number) => ({ x: 200 + (i % 4) * 170 + (rnd(5, i) - 0.5) * 60, y: i < 4 ? 330 + rnd(3, i) * 80 : 650 + rnd(3, i) * 80, r: (rnd(7, i) - 0.5) * 36 });

const toPile = (i: number, base: KF[], x: number, y: number, r: number): KF[] => [
  ...base,
  { t: S.CRASH - 0.12 },
  { t: S.CRASH + 0.28, x: PILE.x + (rnd(11, i) - 0.5) * 140, y: PILE.y + (rnd(13, i) - 0.5) * 100, r: r * 1.8, s: 0.55, o: 1, e: ease.in },
  { t: S.SNAP - 0.1 },
  { t: S.SNAP + 0.1, x: PILE.x, y: PILE.y, s: 0.15, o: 0, e: ease.in },
];

const Bar: React.FC<{ w: number | string; c?: string; h?: number; mb?: number }> = ({ w, c = '#c9c6bd', h = 10, mb = 10 }) => <div style={{ height: h, width: w, background: c, borderRadius: 3, marginBottom: mb }} />;

/** Act 1: pasting papers into a chat by hand, answers with sources you can't check, a new chat that forgot, the pile. */
export const Problems: React.FC = () => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > S.SNAP + 0.15) return null;
  const U = storyEn.ui;
  const shake = t > S.CRASH + 0.22 && t < S.CRASH + 0.7 ? Math.sin((t - S.CRASH) * 90) * 9 * (1 - (t - S.CRASH - 0.22) / 0.48) : 0;
  const squeeze = ramp(t, S.SNAP - 0.9, S.SNAP, 1, 0.86, ease.in);
  const chat = kf(toPile(99, [
    { t: 0.3, x: CHAT.x + 120, y: CHAT.y, s: 0.85, o: 0 },
    { t: 0.85, x: CHAT.x, s: 1, o: 1, pop: true, stiff: 110, damp: 15 },
  ], CHAT.x, CHAT.y, 9), t, fps);
  // inside the chat: three pasted chunks, an answer, its sources you can't check
  // problem 3: the notes live in yet another app; the link between chat and notes snaps
  const notesWin = kf(toPile(98, [
    { t: S.RESET, x: 470, y: 1350, r: -6, s: 0.9, o: 0 },
    { t: S.RESET + 0.03, o: 1 },
    { t: S.RESET + 0.6, x: 520, y: 560, r: -3, s: 1, pop: true, stiff: 110, damp: 15 },
  ], 520, 560, -3), t, fps);
  const link = ramp(t, S.RESET + 0.55, S.RESET + 1.0, 0, 1, ease.out) * ramp(t, S.CRASH - 0.2, S.CRASH, 1, 0);
  const snap = pop(t, S.RESET + 1.15, fps, 220, 13);
  const answer = ramp(t, S.ANSWER, S.ANSWER + 0.25, 0, 1);
  const sources = pop(t, S.ANSWER + 1.0, fps, 160, 15);
  const stamp = pop(t, S.STAMP, fps, 220, 13);
  const chatScroll = ramp(t, S.ANSWER - 0.2, S.ANSWER + 0.2, 0, -110, ease.inOut);

  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, transform: `translate(${shake}px, ${shake * 0.6}px) scale(${squeeze})`, transformOrigin: `${PILE.x}px ${PILE.y}px` }}>
      {chat.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(chat) }}>
          <Window x={0} y={0} w={CHAT.w} h={CHAT.h} title={U.aiChat}>
            <div style={{ position: 'absolute', inset: '0 0 90px 0', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: chatScroll }}>
                {CHUNKS.map((at, i) => {
                  const b = pop(t, at + 0.45, fps, 150, 15);
                  if (b <= 0) return null;
                  return (
                    <div key={i} style={{ position: 'absolute', right: 22, top: 22 + i * 92, width: 330, height: 76, borderRadius: 16, background: '#e6eefc', padding: '14px 16px', transform: `scale(${0.8 + 0.2 * b})`, transformOrigin: 'right top', opacity: Math.min(1, b * 1.4) }}>
                      <Bar w="92%" c="#9fb6e3" /><Bar w="68%" c="#9fb6e3" />
                    </div>
                  );
                })}
                {answer > 0 && (
                  <div style={{ position: 'absolute', left: 22, top: 310, width: 440, borderRadius: 16, background: C.white, border: `1px solid ${C.edge}`, padding: '16px 16px 8px', opacity: answer }}>
                    {[94, 86, 90, 62].map((w, i) => <Bar key={i} w={`${w * ramp(t, S.ANSWER + 0.1 + i * 0.22, S.ANSWER + 0.4 + i * 0.22, 0, 1, ease.out)}%`} />)}
                    {sources > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, opacity: Math.min(1, sources * 1.4) }}>
                        <span style={{ fontSize: 16, color: C.muted, fontWeight: 600 }}>{U.sources}</span>
                        {[1, 2, 3].map((n) => (
                          <span key={n} style={{ position: 'relative', fontSize: 14, fontWeight: 600, color: C.muted, border: `1.5px solid ${C.edge}`, borderRadius: 10, padding: '1px 9px' }}>
                            [{n}]
                            {stamp > 0 && <svg width={30} height={30} viewBox="0 0 24 24" style={{ position: 'absolute', left: 6, top: -6, transform: `scale(${stamp})`, opacity: Math.min(1, stamp * 1.5) }}><path d="M5 5l14 14M19 5L5 19" stroke="#dc2626" strokeWidth={3.2} strokeLinecap="round" /></svg>}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div style={{ position: 'absolute', left: 22, right: 22, bottom: 20, height: 52, borderRadius: 26, border: `1.5px solid ${C.edge}`, background: C.white }} />
          </Window>
        </div>
      )}
      {Array.from({ length: N }, (_, i) => {
        const l = land(i);
        const from = i % 2 ? { x: -260, y: l.y } : { x: l.x, y: 1350 };
        const t0 = 0.02 + i * 0.09;
        const s = kf(toPile(i, [
          { t: t0, ...from, r: l.r * 2, o: 0 },
          { t: t0 + 0.02, o: 1 },
          { t: t0 + 0.75, x: l.x, y: l.y, r: l.r, pop: true, stiff: 90, damp: 13 },
          { t: S.RESET, x: l.x, y: l.y, o: 1 },
          { t: S.RESET + 0.4, o: 0.35 },
        ], l.x, l.y, l.r), t, fps);
        if (s.o <= 0.01) return null;
        return <div key={i} style={{ position: 'absolute', left: 0, top: 0, ...css(s) }}><Paper x={0} y={0} w={140} h={186} seed={i + 2} figure={i % 3 === 0} /></div>;
      })}
      {notesWin.o > 0.01 && (
        <div style={{ position: 'absolute', left: 0, top: 0, ...css(notesWin) }}>
          <Window x={0} y={0} w={520} h={430} title={U.notesApp}>
            <Note x={260} y={46} w={430} lines={2} />
            <Note x={260} y={130} w={430} lines={3} />
            <Note x={260} y={236} w={430} lines={2} />
          </Window>
        </div>
      )}
      {link > 0 && (
        <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path d={`M ${notesWin.x + 250} ${notesWin.y - 120} Q ${(notesWin.x + chat.x) / 2 + 40} ${notesWin.y - 330} ${chat.x - CHAT.w / 2 + 10} ${chat.y - 90}`} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="10 12" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} opacity={link} />
          {snap > 0 && (
            <g transform={`translate(${(notesWin.x + 250 + chat.x - CHAT.w / 2) / 2 + 30} ${notesWin.y - 255}) scale(${0.5 + 0.5 * snap})`} opacity={Math.min(1, snap * 1.5) * link}>
              <circle r={32} fill={C.paper} stroke="#dc2626" strokeWidth={4} />
              <path d="M -12 -12 L 12 12 M 12 -12 L -12 12" stroke="#dc2626" strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
        </svg>
      )}
      {/* copied chunks flying from a paper into the chat composer */}
      {CHUNKS.map((at, i) => {
        const p = land([1, 4, 6][i]);
        const s = kf([
          { t: at - 0.02, x: p.x - 70, y: p.y - 30, s: 0.6, o: 0, r: p.r },
          { t: at, o: 1 },
          { t: at + 0.45, x: CHAT.x + 40, y: CHAT.y + CHAT.h / 2 - 80, s: 0.75, r: 0, e: ease.inOut },
          { t: at + 0.55, o: 0 },
        ], t, fps);
        if (s.o <= 0.01 || t > at + 0.6) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: 0, top: 0, ...css(s) }}>
            <div style={{ position: 'absolute', left: -110, top: -40, width: 220, height: 80, borderRadius: 10, background: C.white, boxShadow: `0 10px 24px rgba(30,30,28,0.18), 0 0 0 1.5px ${C.amber}`, padding: '14px 16px' }}>
              <Bar w="90%" /><Bar w="70%" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
