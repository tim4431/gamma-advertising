// Small drawn pieces the scenes share: handwriting-like strokes, the padlock, a touch ripple.
import React from 'react';
import { C, rnd } from '@gamma-film/kit';

/** A line of cursive-like handwriting as one SVG path: a run of loops along a baseline, wobbling a little, with gaps
 *  between words. Deterministic in `seed`. */
export const scribble = (x: number, y: number, width: number, seed: number, size = 18, words = 3): string => {
  const parts: string[] = [];
  const gap = size * 0.9;
  const wordW = (width - gap * (words - 1)) / words;
  let x0 = x;
  for (let w = 0; w < words; w++) {
    const len = wordW * (0.7 + 0.6 * rnd(seed, w));
    const loops = Math.max(2, Math.round(len / (size * 0.62)));
    const pts: string[] = [];
    const n = loops * 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n, ph = u * loops * Math.PI * 2;
      const tall = rnd(seed, w * 31 + Math.floor(u * loops)) > 0.72 ? 1.9 : 1; // an ascender now and then
      const px = x0 + u * len - size * 0.28 * Math.sin(ph);
      const py = y - size * 0.42 * tall * (1 - Math.cos(ph)) / 2 + size * 0.06 * Math.sin(u * 7 + seed);
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    parts.push(`M${pts.join(' L')}`);
    x0 += len + gap;
    if (x0 > x + width) break;
  }
  return parts.join(' ');
};

/** A path drawn on as `k` goes 0 → 1 (pathLength-normalised dashes). */
export const DrawPath: React.FC<{ d: string; k: number; color?: string; width?: number; opacity?: number }> = ({ d, k, color = C.ink, width = 2.4, opacity = 1 }) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1}
    strokeDasharray={1} strokeDashoffset={1 - Math.max(0, Math.min(1, k))} opacity={opacity} />
);

/** A padlock; `open` lifts and turns the shackle (0 closed → 1 open). */
export const Padlock: React.FC<{ size: number; open?: number; body?: string; shackle?: string }> = ({ size, open = 0, body = C.ink, shackle = C.ink }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 40 48" style={{ overflow: 'visible' }}>
    <g transform={`translate(${30 - 1} ${22 - open * 7}) rotate(${-open * 38}) translate(${-30 + 1} ${-22})`}>
      <path d="M11 22 V14 a9 9 0 0 1 18 0 V22" fill="none" stroke={shackle} strokeWidth={4.6} strokeLinecap="round" />
    </g>
    <rect x={5} y={21} width={30} height={24} rx={5} fill={body} />
    <circle cx={20} cy={31} r={3.4} fill={C.paper} />
    <rect x={18.6} y={32} width={2.8} height={7} rx={1.2} fill={C.paper} />
  </svg>
);

/** A finger's tap: an amber ring that grows and fades over `life` s, from t0. */
export const Tap: React.FC<{ t: number; t0: number; x: number; y: number; life?: number; scale?: number }> = ({ t, t0, x, y, life = 0.6, scale = 1 }) => {
  const u = (t - t0) / life;
  if (u < 0 || u > 1) return null;
  const e = 1 - Math.pow(1 - u, 3);
  const r = (12 + 30 * e) * scale;
  return (
    <>
      <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', border: `${3 * scale}px solid ${C.amber}`, opacity: 0.95 * (1 - u) }} />
      <div style={{ position: 'absolute', left: x - 9 * scale, top: y - 9 * scale, width: 18 * scale, height: 18 * scale, borderRadius: '50%', background: 'rgba(30,30,28,0.28)', opacity: 1 - u }} />
    </>
  );
};

/** A green tick in a circle. */
export const Tick: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><circle cx={12} cy={12} r={11} fill="#2f9e44" /><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/** What changed, marked: an amber ring around a box that settles in from a little larger at `t0` (one pulse grows out
 *  of it), a light wash inside, gone at `t1`. In whatever px its parent lays out (a capture's CSS px for a take). */
export const Ring: React.FC<{ t: number; t0: number; t1?: number; x: number; y: number; w: number; h: number; stroke?: number }> = ({ t, t0, t1 = Infinity, x, y, w, h, stroke = 2.6 }) => {
  if (t < t0 || t > t1 + 0.25) return null;
  const u = Math.min(1, (t - t0) / 0.35), e = 1 - Math.pow(1 - u, 3);
  const out = t > t1 ? 1 - (t - t1) / 0.25 : 1;
  const p = Math.min(1, (t - t0 - 0.25) / 0.7);
  const pad = 4, s = 1.18 - 0.18 * e;
  return (
    <div style={{ position: 'absolute', left: x - pad, top: y - pad, width: w + 2 * pad, height: h + 2 * pad, opacity: Math.min(1, e * 1.3) * out, transform: `scale(${s})`, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 6, border: `${stroke}px solid ${C.amber}`, background: 'rgba(232,160,32,0.10)', boxShadow: '0 0 0 3px rgba(232,160,32,0.18)' }} />
      {p > 0 && p < 1 && <div style={{ position: 'absolute', inset: -10 * p, borderRadius: 6 + 6 * p, border: `${stroke * 0.8}px solid ${C.amber}`, opacity: 0.7 * (1 - p) }} />}
    </div>
  );
};
