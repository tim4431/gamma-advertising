// The opening: a paper's work spread over four windows (Overleaf in a browser, a PDF reader, the data's folder, an AI
// chat in another tab), and the person carrying things between them: a figure uploaded, the PDF downloaded, a snippet
// copied into the chat and its answer pasted back; from `again` the same round, faster, the windows a little askew.
// The windows close in toward the middle as the scene ends (the next one opens the project's one folder).
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO, ease, pop, ramp, useT } from '@gamma-film/kit';
import { FileGlyph, Flight, Lines, Win } from './ui';

export type HookText = { overleaf: string; reader: string; folder: string; chat: string; actions: string[] };

const OL = { x: 110, y: 70, w: 860, h: 470 }; // Overleaf
const RD = { x: 1030, y: 90, w: 760, h: 400 }; // the reader
const FD = { x: 170, y: 590, w: 700, h: 300 }; // the folder
const CH = { x: 1090, y: 545, w: 700, h: 345 }; // the chat
const mid = (r: { x: number; y: number; w: number; h: number }): [number, number] => [r.x + r.w / 2, r.y + r.h / 2];

const TEX = ['\\section{Introduction}', 'Neutral atoms excited to Rydberg', 'states interact strongly ...', '~\\cite{saffman2010}.', '', '\\begin{figure}', '  \\includegraphics{rabi.png}', '\\end{figure}'];

export const Hook: React.FC<{ from: number; again: number; to: number; text: HookText }> = ({ from, again, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t > to + 0.6) return null;

  const inn = (k: number) => pop(t, from + 0.15 + k * 0.28, fps, 150, 16);
  const tilt = ramp(t, again, again + 0.6, 0, 1, ease.out); // the second round: askew, as a desk gets
  const close = ramp(t, to - 0.55, to + 0.3, 0, 1, ease.in);
  const place = (r: typeof OL, k: number, rot: number) => {
    const s = inn(k);
    const [cx, cy] = mid(r);
    const dx = (960 - cx) * close * 0.55, dy = (480 - cy) * close * 0.55;
    return { opacity: Math.min(1, s * 1.5) * (1 - close * 0.9), transform: `translate(${dx}px, ${dy + (1 - s) * 40}px) rotate(${rot * tilt}deg) scale(${(0.92 + 0.08 * s) * (1 - 0.35 * close)})` };
  };
  // one round of carrying: a figure up to Overleaf, the PDF down to the folder, a snippet to the chat, its answer back
  const round = (t0: number, k: number) => [
    { a: mid(FD), b: mid(OL), at: t0, label: text.actions[0], icon: 'rabi.png' },
    { a: mid(OL), b: [FD.x + FD.w * 0.7, FD.y + 60] as [number, number], at: t0 + 0.75 * k, label: text.actions[1], icon: 'main.pdf' },
    { a: mid(OL), b: mid(CH), at: t0 + 1.5 * k, label: text.actions[2], icon: 'snippet' },
    { a: mid(CH), b: mid(OL), at: t0 + 2.25 * k, label: text.actions[3], icon: 'code' },
  ];
  const flights = [...round(from + 1.6, 1), ...round(again + 0.1, 0.6)];
  const dur = 0.9;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <div style={{ position: 'absolute', inset: 0, ...place(OL, 0, -1.5) }}>
        <Win {...OL} tab={text.overleaf} url="overleaf.com/project/…">
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: OL.w * 0.52, background: '#fbfbf9', borderRight: `1px solid ${C.edge}`, padding: '18px 20px', fontFamily: MONO, fontSize: 17, lineHeight: 1.75, color: '#3a3936', whiteSpace: 'pre' }}>
            {TEX.map((l, i) => <div key={i}><span style={{ color: '#b5b2aa', marginRight: 14 }}>{i + 1}</span><span style={{ color: l.startsWith('\\') || l.startsWith('  \\') ? '#2f6fd6' : '#3a3936' }}>{l}</span></div>)}
          </div>
          <div style={{ position: 'absolute', left: OL.w * 0.52 + 26, top: 18, width: OL.w * 0.48 - 52, bottom: 18, background: C.white, boxShadow: '0 2px 10px rgba(0,0,0,0.1)', padding: '22px 22px' }}>
            <div style={{ height: 9, width: '70%', margin: '0 auto 16px', background: '#4a4945', borderRadius: 4 }} />
            <Lines n={6} w={330} gap={11} seed={2} />
            <div style={{ height: 120, margin: '18px 30px', border: `1px solid ${C.edge}`, borderRadius: 4, background: 'repeating-linear-gradient(90deg, #f2f1ee 0 18px, #fff 18px 36px)' }} />
          </div>
        </Win>
      </div>
      <div style={{ position: 'absolute', inset: 0, ...place(RD, 1, 1.2) }}>
        <Win {...RD} title={text.reader}>
          <div style={{ position: 'absolute', left: 110, right: 110, top: 22, bottom: 0, background: C.white, boxShadow: '0 2px 12px rgba(0,0,0,0.12)', padding: '26px 28px' }}>
            <div style={{ height: 10, width: '76%', margin: '0 auto 18px', background: '#4a4945', borderRadius: 4 }} />
            <Lines n={4} w={480} gap={12} seed={5} />
            <div style={{ margin: '14px 0', height: 22, width: '86%', background: C.highlight, borderRadius: 3 }} />
            <Lines n={5} w={480} gap={12} seed={9} />
          </div>
        </Win>
      </div>
      <div style={{ position: 'absolute', inset: 0, ...place(FD, 2, 0.8) }}>
        <Win {...FD} title={text.folder}>
          <div style={{ padding: '14px 26px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {['rabi.csv', 'plot_rabi.py', 'rabi.png', 'main.pdf'].map((n) => (
              <div key={n} style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 23, color: C.ink, height: 52, borderBottom: `1px solid ${C.edge}` }}><FileGlyph name={n} size={32} />{n}</div>
            ))}
          </div>
        </Win>
      </div>
      <div style={{ position: 'absolute', inset: 0, ...place(CH, 3, -1) }}>
        <Win {...CH} tab={text.chat} url="chat · new tab">
          <div style={{ padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ alignSelf: 'flex-end', maxWidth: 440, padding: '12px 18px', borderRadius: 16, background: '#eef3fb', fontSize: 20, color: C.ink }}>Make Fig. 2 show the fits</div>
            <div style={{ padding: '12px 16px', borderRadius: 12, background: '#1f1f1d', color: '#e8e6e0', fontFamily: MONO, fontSize: 17, lineHeight: 1.6, position: 'relative' }}>
              <div>ax.plot(ts, model(f, ts), "--")</div>
              <div>ax.legend(loc="lower center", …)</div>
              <div style={{ position: 'absolute', right: 12, top: 10, padding: '3px 12px', borderRadius: 8, background: '#3a3936', fontFamily: FONT, fontSize: 15, fontWeight: 600 }}>Copy</div>
            </div>
          </div>
        </Win>
      </div>
      {flights.map((f, i) => {
        const v = (t - f.at) / (f.at > again ? dur * 0.7 : dur);
        return (
          <Flight key={i} a={f.a} b={f.b} u={v} label={f.label} lift={90}>
            {f.icon === 'snippet' || f.icon === 'code'
              ? <span style={{ fontFamily: MONO, fontSize: 18 }}>{f.icon === 'snippet' ? '\\begin{figure}…' : 'ax.plot(…)'}</span>
              : <><FileGlyph name={f.icon} size={26} />{f.icon}</>}
          </Flight>
        );
      })}
    </div>
  );
};
