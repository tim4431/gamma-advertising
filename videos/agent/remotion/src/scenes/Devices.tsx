// One place across computers: your own Gamma server in the middle keeps the folder; LAB-PC (where the folder is on
// disk, with its agents, Codex and Claude Code) syncs it there; a laptop, an iPad and a phone open it from the server.
// From `ask`, a request leaves the iPad and goes through the server to LAB-PC, whose Codex starts on it (the iPad's
// recording that follows shows the rest). As Gamma does it: the computer shows itself to the server and answers its
// chats and comments.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { BrandMark, C, FONT, Mark, ease, pop, ramp, useT } from '@gamma-film/kit';
import { FolderGlyph, Flight } from './ui';

export type DevicesText = { server: string; serverSub: string; pc: string; pcSub: string; laptop: string; ipad: string; phone: string;
  ask: string; working: string };

const SRV: [number, number] = [960, 450];
const PC: [number, number] = [360, 450];
const DEV: { key: 'laptop' | 'ipad' | 'phone'; at: [number, number] }[] = [
  { key: 'laptop', at: [1560, 240] },
  { key: 'ipad', at: [1560, 490] },
  { key: 'phone', at: [1560, 730] },
];

const Label: React.FC<{ x: number; y: number; title: string; sub?: string; o: number }> = ({ x, y, title, sub, o }) => (
  <div style={{ position: 'absolute', left: x - 260, width: 520, top: y, textAlign: 'center', opacity: o }}>
    <div style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -0.4 }}>{title}</div>
    {sub && <div style={{ fontSize: 20, color: C.muted, marginTop: 2 }}>{sub}</div>}
  </div>
);

/** A drawn device: a monitor, a laptop, a tablet or a phone, its screen showing the folder. */
const Device: React.FC<{ kind: 'pc' | 'laptop' | 'ipad' | 'phone'; x: number; y: number; s: number; folder: number }> = ({ kind, x, y, s, folder }) => {
  const dims = { pc: [300, 190], laptop: [210, 132], ipad: [170, 124], phone: [74, 132] }[kind];
  const [w, h] = dims;
  const bezel = kind === 'phone' ? 7 : kind === 'ipad' ? 9 : 10;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `scale(${s})`, opacity: Math.min(1, s * 1.5) }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: kind === 'phone' ? 14 : 12, background: C.plate, boxShadow: '0 14px 30px rgba(30,30,28,0.2)' }}>
        <div style={{ position: 'absolute', inset: bezel, borderRadius: 6, background: '#fbfaf7', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <div style={{ opacity: folder, transform: `scale(${0.6 + 0.4 * folder})`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <FolderGlyph size={kind === 'pc' ? 64 : kind === 'phone' ? 30 : 42} />
            {kind !== 'phone' && <span style={{ fontSize: kind === 'pc' ? 18 : 13, fontWeight: 600, color: C.ink }}>blockade-paper</span>}
          </div>
        </div>
      </div>
      {kind === 'pc' && <div style={{ position: 'absolute', left: w / 2 - 40, top: h, width: 80, height: 28, background: '#3a3936', clipPath: 'polygon(30% 0, 70% 0, 100% 100%, 0 100%)' }} />}
      {kind === 'laptop' && <div style={{ position: 'absolute', left: -18, top: h - 2, width: w + 36, height: 12, borderRadius: '0 0 8px 8px', background: '#3a3936' }} />}
    </div>
  );
};

export const Devices: React.FC<{ from: number; ask: number; to: number; text: DevicesText }> = ({ from, ask, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const srv = pop(t, from + 0.05, fps, 160, 15);
  const pc = pop(t, from + 0.3, fps, 160, 15);
  const link = ramp(t, from + 0.55, from + 0.95, 0, 1, ease.out);
  const devs = DEV.map((d, i) => pop(t, from + 1.0 + i * 0.15, fps, 170, 16));
  const lines = DEV.map((_, i) => ramp(t, from + 1.15 + i * 0.15, from + 1.55 + i * 0.15, 0, 1, ease.out));
  const folderOn = (k: number) => ramp(t, from + 1.5 + k * 0.12, from + 1.85 + k * 0.12, 0, 1, ease.out);
  const dash = -(t * 60) % 40;
  // the request: iPad → server → LAB-PC, a leg each at an easy pace; then Codex works there
  const ipad = DEV[1].at;
  const q1 = (t - ask) / 0.8, q2 = (t - (ask + 0.75)) / 0.8;
  const work = t > ask + 1.5;
  const lit = ramp(t, ask - 0.25, ask, 0, 1, ease.out) * (1 - ramp(t, ask + 0.6, ask + 0.9));
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <line x1={PC[0] + 170} y1={PC[1]} x2={PC[0] + 170 + (SRV[0] - 150 - PC[0] - 170) * link} y2={SRV[1]} stroke={C.amber} strokeWidth={5} strokeLinecap="round" strokeDasharray="16 14" strokeDashoffset={dash} />
        {DEV.map((d, i) => {
          const x1 = SRV[0] + 150, y1 = SRV[1], x2 = d.at[0] - 130, y2 = d.at[1];
          return <line key={d.key} x1={x1} y1={y1} x2={x1 + (x2 - x1) * lines[i]} y2={y1 + (y2 - y1) * lines[i]} stroke="#b9b5ab" strokeWidth={3} strokeLinecap="round" strokeDasharray="10 10" strokeDashoffset={dash / 2} />;
        })}
      </svg>
      {/* the server */}
      <div style={{ position: 'absolute', left: SRV[0] - 140, top: SRV[1] - 150, width: 280, height: 300, transform: `scale(${srv})`, opacity: Math.min(1, srv * 1.5) }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 22, background: C.plate, boxShadow: '0 22px 44px rgba(30,30,28,0.25)', padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Mark size={58} draw={1} /><div style={{ width: 14, height: 14, borderRadius: 7, background: '#3ddc84', boxShadow: '0 0 12px #3ddc84' }} /></div>
          {[0, 1, 2].map((i) => <div key={i} style={{ height: 34, borderRadius: 8, background: '#2c2c29', border: '1px solid #3a3936', display: 'flex', alignItems: 'center', padding: '0 12px', gap: 8 }}><div style={{ width: 40, height: 6, borderRadius: 3, background: '#4a4945' }} /><div style={{ marginLeft: 'auto', width: 8, height: 8, borderRadius: 4, background: i === 0 ? C.amber : '#4a4945' }} /></div>)}
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, background: '#2c2c29', color: C.warm, fontSize: 18, fontWeight: 600, opacity: folderOn(0) }}><FolderGlyph size={24} />blockade-paper</div>
        </div>
      </div>
      <Label x={SRV[0]} y={SRV[1] + 172} title={text.server} sub={text.serverSub} o={Math.min(1, srv * 1.5)} />
      {/* LAB-PC */}
      <Device kind="pc" x={PC[0]} y={PC[1] - 40} s={pc} folder={pc} />
      <Label x={PC[0]} y={PC[1] + 100} title={text.pc} sub={text.pcSub} o={Math.min(1, pc * 1.5)} />
      <div style={{ position: 'absolute', left: PC[0] - 175, top: PC[1] + 185, display: 'flex', gap: 14, opacity: ramp(t, from + 0.6, from + 0.95) }}>
        {[{ m: 'openai', n: 'Codex' }, { m: 'claude', n: 'Claude Code' }].map((a) => (
          <div key={a.n} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 52, padding: '0 18px', borderRadius: 26, background: C.white, boxShadow: `0 8px 20px rgba(30,30,28,0.12), 0 0 0 1px ${a.n === 'Codex' && work ? C.amber : C.edge}`, fontSize: 21, fontWeight: 600, color: C.ink }}>
            <BrandMark name={a.m} size={24} />{a.n}
          </div>
        ))}
      </div>
      {work && (
        <div style={{ position: 'absolute', left: PC[0] - 150, top: PC[1] - 190, width: 300, textAlign: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 18, background: C.amber, color: '#fff', fontSize: 20, fontWeight: 700 }}>
            <span style={{ width: 14, height: 14, borderRadius: 7, border: '3px solid #fff', borderTopColor: 'transparent', transform: `rotate(${t * 720}deg)` }} />{text.working}
          </span>
        </div>
      )}
      {/* the devices */}
      {DEV.map((d, i) => (
        <React.Fragment key={d.key}>
          <Device kind={d.key} x={d.at[0]} y={d.at[1] - 10} s={devs[i]} folder={folderOn(i + 1)} />
          <div style={{ position: 'absolute', left: d.at[0] + (d.key === 'phone' ? 60 : 120), top: d.at[1] - 26, fontSize: 24, fontWeight: 600, color: C.ink, opacity: Math.min(1, devs[i] * 1.5) }}>{text[d.key]}</div>
        </React.Fragment>
      ))}
      {lit > 0 && <div style={{ position: 'absolute', left: ipad[0] - 100, top: ipad[1] - 82, width: 200, height: 144, borderRadius: 16, border: `4px solid ${C.amber}`, opacity: lit }} />}
      <Flight a={ipad} b={SRV} u={q1} lift={70}><span style={{ fontSize: 24 }}>“{text.ask}”</span></Flight>
      <Flight a={SRV} b={PC} u={q2} lift={70}><span style={{ fontSize: 24 }}>“{text.ask}”</span></Flight>
    </div>
  );
};
