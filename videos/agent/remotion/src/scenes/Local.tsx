// Why the project stays on your disk: the paper's folder in a file manager, its figure drawn by a simulation
// (scripts/simulate.py). Uploading it sends a copy of the files, while what reruns the figure (the Python environment,
// its packages, the simulation's data) stays behind; from `sim` the simulation runs here, in a terminal, and writes
// the figure. From `menu`, a right-click on the folder's background: Open with Gamma (Gamma's own entry in the file
// manager), pressed; a Gamma window opens out of it as the scene hands over to the recording.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO, Mark, SHADOW, ease, lerp, pop, ramp, useT } from '@gamma-film/kit';
import { FileGlyph, FolderGlyph, Pointer, Win } from './ui';
import { Tap, Tick } from './draw';

export type LocalText = { path: string; menu: string[]; openWith: string; items: string; upload: string; copied: string;
  left: string[]; stays: string; env: string[]; ran: string[] };

const WIN = { x: 100, y: 70, w: 900, h: 760 };
const ROWS: { name: string; dir?: boolean; indent?: boolean; dim?: boolean; key?: 'sim' | 'fig' }[] = [
  { name: '.git', dir: true, dim: true },
  { name: 'data', dir: true },
  { name: 'figures', dir: true },
  { name: 'rabi.png', indent: true, key: 'fig' },
  { name: 'scripts', dir: true },
  { name: 'plot_rabi.py', indent: true },
  { name: 'simulate.py', indent: true, key: 'sim' },
  { name: 'sections', dir: true },
  { name: 'main.pdf' },
  { name: 'main.tex' },
  { name: 'notes.md' },
  { name: 'refs.bib' },
];
const ROW_H = 44;
const LIST_TOP = WIN.y + 40 + 52 + 14;
const CMD = 'python scripts/simulate.py';

export const Local: React.FC<{ from: number; sim: number; menu: number; to: number; text: LocalText }> = ({ from, sim, menu, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const win = pop(t, from, fps, 140, 17);
  // phase 1: the upload, a copy of the files; what reruns the figure stays behind
  const cloud = pop(t, from + 0.5, fps, 150, 16) * (1 - ramp(t, sim - 0.3, sim + 0.1));
  const arrow = ramp(t, from + 0.7, from + 1.2, 0, 1, ease.out);
  const copies = [0, 1, 2].map((i) => ramp(t, from + 0.9 + i * 0.15, from + 1.3 + i * 0.15, 0, 1, ease.out));
  const left = text.left.map((_, i) => ramp(t, from + 1.4 + i * 0.25, from + 1.75 + i * 0.25, 0, 1, ease.out));
  // phase 2: the simulation, run here
  const term = pop(t, sim, fps, 150, 17) * (1 - ramp(t, menu - 0.2, menu + 0.2));
  const typed = Math.round(ramp(t, sim + 0.2, sim + 0.7, 0, 1, (x) => x) * CMD.length);
  const lines = text.ran.map((_, i) => t >= sim + 0.8 + i * 0.3);
  const wrote = t >= sim + 0.8 + (text.ran.length - 1) * 0.3;
  const simGlow = t >= sim + 0.2 && t < menu ? 1 : 0;
  // phase 3: right-click, Open with Gamma, pressed
  const rc = { x: 600, y: 790 };
  const MENU = { x: rc.x + 6, y: rc.y - 360, w: 380 };
  const items = [...text.menu.slice(0, 3), '—', text.openWith, text.menu[3], '—', text.menu[4]];
  const rowH = 46;
  const ty = MENU.y + 12 + items.indexOf(text.openWith) * rowH + rowH / 2;
  const pin = ramp(t, menu - 0.6, menu - 0.05, 0, 1, ease.inOut);
  const hover = ramp(t, menu + 0.4, menu + 0.8, 0, 1, ease.inOut);
  const press = menu + 1.0;
  const px = lerp(lerp(1150, rc.x, pin), MENU.x + 150, hover), py = lerp(lerp(900, rc.y, pin), ty, hover);
  const open = pop(t, menu + 0.02, fps, 260, 22);
  const lit = t >= menu + 0.75;
  const gamma = ramp(t, press + 0.12, to + 0.1, 0, 1, ease.inOut);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      <div style={{ position: 'absolute', inset: 0, opacity: Math.min(1, win * 1.4) * (1 - 0.6 * gamma), transform: `translateY(${(1 - win) * 30}px) scale(${0.96 + 0.04 * win})` }}>
        <Win {...WIN} title="blockade-paper">
          <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px', borderBottom: `1px solid ${C.edge}`, fontSize: 19, color: '#4a4945' }}>
            <span style={{ color: C.muted }}>‹ ›</span>
            <div style={{ flex: 1, height: 34, borderRadius: 8, background: '#f6f5f2', border: `1px solid ${C.edge}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px' }}>
              <FolderGlyph size={22} />{text.path}
            </div>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, borderTop: `1px solid ${C.edge}`, display: 'flex', alignItems: 'center', padding: '0 22px', fontSize: 16, color: C.muted }}>{text.items}</div>
        </Win>
        {ROWS.map((r, i) => {
          const s = ramp(t, from + 0.2 + i * 0.05, from + 0.5 + i * 0.05, 0, 1, ease.out);
          const glow = r.key === 'sim' ? simGlow : r.key === 'fig' && wrote && t < menu ? 1 : 0;
          return (
            <div key={r.name} style={{ position: 'absolute', left: WIN.x + 24, width: WIN.w - 48, top: LIST_TOP + i * ROW_H, height: ROW_H - 4, display: 'flex', alignItems: 'center', gap: 14, padding: `0 14px 0 ${r.indent ? 54 : 14}px`, borderRadius: 8, background: glow ? C.amberSoft : 'transparent', opacity: s * (r.dim ? 0.55 : 1), transform: `translateX(${(1 - s) * 16}px)`, fontSize: 22, color: C.ink, fontWeight: glow ? 600 : 400 }}>
              {r.dir ? <FolderGlyph size={28} /> : <FileGlyph name={r.name} size={28} />}{r.name}
              {r.key === 'fig' && wrote && t < menu && <span style={{ marginLeft: 'auto' }}><Tick size={24} /></span>}
            </div>
          );
        })}
        {/* the upload */}
        {cloud > 0.01 && (
          <div style={{ position: 'absolute', left: 1080, top: 90, width: 760, opacity: Math.min(1, cloud * 1.4), transform: `scale(${0.9 + 0.1 * cloud})`, transformOrigin: '0 50%' }}>
            <svg width={720} height={60} style={{ position: 'absolute', left: -100, top: 170 }}>
              <path d={`M 0 30 L ${90 * arrow} 30`} stroke={C.amber} strokeWidth={5} strokeLinecap="round" />
              {arrow > 0.9 && <path d="M 78 18 L 94 30 L 78 42" fill="none" stroke={C.amber} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
            </svg>
            <div style={{ position: 'relative', width: 546, height: 299, marginLeft: 40 }}>
              <svg width={546} height={299} viewBox="0 0 420 230" style={{ position: 'absolute', inset: 0 }}>
                <path d="M110 200 C40 200 30 120 95 110 C100 50 190 30 225 85 C265 45 345 70 335 125 C395 130 395 200 330 200 Z" fill={C.white} stroke="#c9c5bb" strokeWidth={3} />
              </svg>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 146, display: 'flex', justifyContent: 'center', gap: 18 }}>
                {['main.tex', 'rabi.png', 'refs.bib'].map((n, i) => <div key={n} style={{ opacity: copies[i], transform: `translateY(${(1 - copies[i]) * 20}px)` }}><FileGlyph name={n} size={58} /></div>)}
              </div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', fontSize: 28, fontWeight: 700, color: C.muted }}>{text.upload}</div>
            </div>
            <div style={{ marginLeft: 40, marginTop: 10, width: 546, textAlign: 'center', fontSize: 32, fontWeight: 600, color: C.ink, opacity: copies[2] }}>{text.copied}</div>
            <div style={{ marginTop: 30, marginLeft: 90, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {text.left.map((l, i) => (
                <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 29, color: C.ink, opacity: left[i], transform: `translateX(${(1 - left[i]) * 14}px)` }}>
                  <svg width={26} height={26} viewBox="0 0 24 24"><circle cx={12} cy={12} r={11} fill="#d6453d" /><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" /></svg>
                  {l}
                </div>
              ))}
              <div style={{ marginLeft: 40, fontSize: 25, color: C.muted, opacity: left[left.length - 1] }}>{text.stays}</div>
            </div>
          </div>
        )}
        {/* the simulation, here */}
        {term > 0.01 && (
          <div style={{ position: 'absolute', left: 1070, top: 140, width: 760, borderRadius: 14, background: '#1f1f1d', boxShadow: SHADOW, overflow: 'hidden', opacity: Math.min(1, term * 1.4), transform: `translateY(${(1 - term) * 24}px)` }}>
            <div style={{ height: 38, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', background: '#2c2c29' }}>
              {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 11, height: 11, borderRadius: 6, background: c }} />)}
              <span style={{ marginLeft: 10, fontSize: 15, color: '#a8a59c' }}>LAB-PC — blockade-paper</span>
            </div>
            <div style={{ padding: '20px 24px', fontFamily: MONO, fontSize: 23, lineHeight: 1.65, color: '#e8e6e0', minHeight: 200 }}>
              <div><span style={{ color: C.amber }}>$ </span>{CMD.slice(0, typed)}{typed < CMD.length && <span style={{ display: 'inline-block', width: 11, height: 24, marginBottom: -4, background: '#e8e6e0' }} />}</div>
              {text.ran.map((l, i) => lines[i] && (
                <div key={l} style={{ color: i === text.ran.length - 1 ? '#7bd88f' : '#a8a59c' }}>{i === text.ran.length - 1 ? '✓ ' : '· '}{l}</div>
              ))}
            </div>
          </div>
        )}
        {term > 0.01 && (
          <div style={{ position: 'absolute', left: 1070, top: 470, display: 'flex', gap: 12, opacity: Math.min(1, term * 1.4) * ramp(t, sim + 0.6, sim + 1.0) }}>
            {text.env.map((e) => (
              <div key={e} style={{ height: 50, padding: '0 20px', borderRadius: 25, display: 'flex', alignItems: 'center', background: C.white, boxShadow: `0 8px 20px rgba(30,30,28,0.12), 0 0 0 1px ${C.edge}`, fontSize: 21, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap' }}>{e}</div>
            ))}
          </div>
        )}
        {/* right-click: Open with Gamma */}
        {t >= menu && t < press + 0.25 && (
          <div style={{ position: 'absolute', left: MENU.x, top: MENU.y, width: MENU.w, padding: '12px 8px', borderRadius: 12, background: C.white, boxShadow: '0 18px 40px rgba(30,30,28,0.22), 0 0 0 1px rgba(30,30,28,0.08)', transformOrigin: '0 100%', transform: `scale(${0.85 + 0.15 * open})`, opacity: Math.min(1, open * 1.6) }}>
            {items.map((it, i) => it === '—'
              ? <div key={i} style={{ height: 1, background: C.edge, margin: '5px 10px' }} />
              : (
                <div key={i} style={{ height: rowH - 10, margin: '5px 0', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 14, padding: '0 14px', fontSize: 21, fontWeight: it === text.openWith ? 600 : 400, color: C.ink, background: it === text.openWith && lit ? C.amberSoft : 'transparent' }}>
                  <span style={{ width: 26, display: 'flex', justifyContent: 'center' }}>{it === text.openWith ? <Mark size={26} draw={1} /> : null}</span>{it}
                </div>
              ))}
          </div>
        )}
        {t > menu - 0.65 && t < press + 0.4 && <Pointer x={px} y={py} scale={1.3} />}
        <Tap t={t} t0={menu - 0.05} x={rc.x} y={rc.y} scale={1.2} />
        <Tap t={t} t0={press} x={MENU.x + 150} y={ty} scale={1.2} />
      </div>
      {gamma > 0 && (
        <div style={{ position: 'absolute', left: lerp(MENU.x + 150, 180, gamma), top: lerp(ty, 52, gamma), width: lerp(60, 1560, gamma), height: lerp(40, 975, gamma), borderRadius: 14, background: C.white, boxShadow: `0 24px 48px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, opacity: Math.min(1, gamma * 3), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Mark size={lerp(26, 120, gamma)} draw={1} />
        </div>
      )}
    </div>
  );
};
