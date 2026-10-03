import React from 'react';
import { useVideoConfig } from 'remotion';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';
import { rnd } from './kf';

// Problem 3: one paper, torn in four, each piece landing in a different app (reader, chat, two notes apps).
const RED = '#c8102e';
const W = 250, H = 325; // the sheet, centred on `at`
type Pt = [number, number];

// the tear: a jagged vertical line T -> M -> B and a jagged horizontal one L -> M -> R, meeting at M
const M: Pt = [W * 0.52, H * 0.47];
const T0: Pt = [W * 0.49, 0], B0: Pt = [W * 0.54, H], L0: Pt = [0, H * 0.5], R0: Pt = [W, H * 0.45];
/** Jagged points from a to b (exclusive of both ends), the same every frame. */
const zig = (a: Pt, b: Pt, seed: number, n = 5): Pt[] => Array.from({ length: n }, (_, i) => {
  const u = (i + 1) / (n + 1);
  const nx = -(b[1] - a[1]), ny = b[0] - a[0], len = Math.hypot(nx, ny) || 1;
  const off = (rnd(seed, i) - 0.5) * 14;
  return [lerp(a[0], b[0], u) + (nx / len) * off, lerp(a[1], b[1], u) + (ny / len) * off];
});
const TM = zig(T0, M, 3), MB = zig(M, B0, 5), LM = zig(L0, M, 7), MR = zig(M, R0, 9);
const rev = (p: Pt[]) => [...p].reverse();
// the four pieces (clockwise outlines), each with its centre for the fly-out
const PIECES: Pt[][] = [
  [[0, 0], T0, ...TM, M, ...rev(LM), L0], // top left -> the reference manager
  [T0, [W, 0], R0, ...rev(MR), M, ...rev(TM)], // top right -> the AI chat
  [L0, ...LM, M, ...MB, B0, [0, H]], // bottom left -> notes app 1
  [M, ...MR, R0, [W, H], B0, ...rev(MB)], // bottom right -> notes app 2
];
const centre = (p: Pt[]): Pt => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const poly = (p: Pt[]) => `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`;

const Sheet: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff', borderRadius: 8, padding: 18, boxSizing: 'border-box', boxShadow: `inset 0 0 0 2px ${RED}` }}>
    <div style={{ width: 46, height: 22, borderRadius: 4, background: RED, color: '#fff', fontSize: 13, fontWeight: 800, textAlign: 'center', lineHeight: '22px', marginBottom: 14 }}>PDF</div>
    <div style={{ height: 11, width: '80%', background: '#5b5955', borderRadius: 3, opacity: 0.8, marginBottom: 12 }} />
    {[92, 84, 88, 70, 90, 78, 86, 64, 82, 74, 88, 60, 80].map((w, i) => <div key={i} style={{ height: 7, width: `${w}%`, background: '#cfcfcf', borderRadius: 3, marginBottom: 9 }} />)}
  </div>
);

/** The sheet pops in at `at`, holds, tears at `tear` and its pieces fly to `to` (one target per piece), where they stay
 *  until `gone`. */
export const TornPdf: React.FC<{ at: Pt; from: number; tear: number; gone: number; to: { x: number; y: number; r: number }[] }> = ({ at, from, tear, gone, to }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from || t > gone + 0.2) return null;
  const inn = pop(t, from, fps, 260, 18);
  const out = ramp(t, gone, gone + 0.15, 1, 0, ease.in);
  // a short tug before it gives: the sheet shivers, then the pieces part along the tear and fly
  const tug = t > tear - 0.16 && t < tear ? Math.sin((t - tear) * 140) * 2.5 : 0;
  const part = ramp(t, tear, tear + 0.07, 0, 1, ease.out);
  const fly = ramp(t, tear + 0.05, tear + 0.42, 0, 1, ease.soft);
  const crack = ramp(t, tear - 0.16, tear, 0, 1, ease.out) * (1 - part);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: out }}>
      {PIECES.map((p, i) => {
        const [cx, cy] = centre(p);
        // parting: each piece moves 9 px away from M; flying: its centre goes to its target
        const dx0 = cx - M[0], dy0 = cy - M[1], dl = Math.hypot(dx0, dy0) || 1;
        const px = (dx0 / dl) * 9 * part, py = (dy0 / dl) * 9 * part;
        const home: Pt = [at[0] - W / 2 + cx, at[1] - H / 2 + cy];
        const x = lerp(home[0] + px, to[i].x, fly), y = lerp(home[1] + py, to[i].y, fly);
        const r = lerp(0, to[i].r, fly), s = (0.55 + 0.45 * inn) * lerp(1, 0.8, fly);
        return (
          <div key={i} style={{ position: 'absolute', left: x - cx, top: y - cy, width: W, height: H, transformOrigin: `${cx}px ${cy}px`, transform: `translateX(${tug}px) rotate(${r}deg) scale(${s})`, filter: `drop-shadow(0 ${8 + 10 * fly}px ${14 + 8 * fly}px rgba(0,0,0,0.22))`, opacity: Math.min(1, inn * 1.6) }}>
            <div style={{ position: 'absolute', inset: 0, clipPath: poly(p) }}><Sheet /></div>
          </div>
        );
      })}
      {crack > 0 && (
        <svg width={W} height={H} style={{ position: 'absolute', left: at[0] - W / 2 + tug, top: at[1] - H / 2, overflow: 'visible', opacity: crack }}>
          {[[T0, ...TM, M, ...MB, B0], [L0, ...LM, M, ...MR, R0]].map((l, k) => <polyline key={k} points={l.map((q) => q.join(',')).join(' ')} fill="none" stroke="#9a948a" strokeWidth={1.6} strokeDasharray="3 3" />)}
        </svg>
      )}
    </div>
  );
};
