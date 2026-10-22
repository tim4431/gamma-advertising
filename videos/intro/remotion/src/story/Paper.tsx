import React from 'react';
import { C } from '@gamma-film/kit';

export type PaperProps = {
  x: number; y: number; w?: number; h?: number; rot?: number; scale?: number; opacity?: number;
  /** 0..1 index of the highlighted line, or -1 for none */
  hl?: number; hlColor?: string; lines?: number; figure?: boolean; seed?: number; shadow?: boolean;
};

const rnd = (seed: number, i: number) => {
  const x = Math.sin(seed * 9301 + i * 49297) * 233280;
  return x - Math.floor(x);
};

/** Width (as a fraction of the text column) of text line `row` (1-based, as drawn below) of a paper with this seed. */
export const lineFrac = (seed: number, row: number) => 0.62 + 0.38 * rnd(seed, row - 1);

/** An abstract paper: a sheet with text lines, an optional figure and a highlighted line. All in the branding style. */
export const Paper: React.FC<PaperProps> = ({ x, y, w = 150, h = 200, rot = 0, scale = 1, opacity = 1, hl = -1, hlColor = C.highlight, lines = 14, figure = false, seed = 1, shadow = true }) => {
  const pad = w * 0.11;
  const lineH = (h - 2 * pad) / lines;
  const figRows = figure ? 4 : 0;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg) scale(${scale})`, opacity, transformOrigin: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: C.white, borderRadius: w * 0.04, boxShadow: shadow ? `0 ${h * 0.06}px ${h * 0.14}px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}` : 'none' }} />
      <div style={{ position: 'absolute', left: pad, top: pad, width: w - 2 * pad, height: lineH * 0.55, background: '#5b5955', borderRadius: 2, opacity: 0.8 }} />
      {Array.from({ length: lines - 1 }, (_, i) => {
        const row = i + 1;
        if (figure && row >= 3 && row < 3 + figRows) {
          if (row !== 3) return null;
          return (
            <div key={i} style={{ position: 'absolute', left: pad + (w - 2 * pad) * 0.15, top: pad + row * lineH, width: (w - 2 * pad) * 0.7, height: lineH * figRows * 0.9, border: `1.5px solid ${C.edge}`, borderRadius: 3, overflow: 'hidden' }}>
              <svg width="100%" height="100%" viewBox="0 0 100 60" preserveAspectRatio="none">
                <path d="M6 50 C 20 48, 30 20, 45 18 S 70 40, 94 12" fill="none" stroke={C.amber} strokeWidth={2.5} />
                {[6, 24, 45, 64, 94].map((px, k) => <circle key={k} cx={px} cy={[50, 44, 18, 32, 12][k]} r={2.6} fill={C.amber} />)}
              </svg>
            </div>
          );
        }
        const wFrac = lineFrac(seed, row);
        const isHl = hl >= 0 && Math.round(hl * (lines - 2)) + 1 === row;
        return (
          <div key={i} style={{ position: 'absolute', left: pad, top: pad + row * lineH + lineH * 0.2, width: (w - 2 * pad) * (isHl ? 0.9 : wFrac), height: lineH * 0.42, borderRadius: 2, background: isHl ? hlColor : '#c9c6bd', opacity: isHl ? 1 : 0.9 }} />
        );
      })}
    </div>
  );
};

/** An app window frame drawn abstractly (title bar with dots, body). */
export const Window: React.FC<{ x: number; y: number; w: number; h: number; title?: string; tint?: string; opacity?: number; scale?: number; rot?: number; children?: React.ReactNode }> = ({ x, y, w, h, title, tint = C.white, opacity = 1, scale = 1, rot = 0, children }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, opacity, transform: `rotate(${rot}deg) scale(${scale})`, transformOrigin: 'center' }}>
    <div style={{ position: 'absolute', inset: 0, background: tint, borderRadius: 14, boxShadow: `0 18px 40px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, overflow: 'hidden' }}>
      <div style={{ height: 34, background: C.paper, borderBottom: `1px solid ${C.edge}`, display: 'flex', alignItems: 'center', gap: 7, padding: '0 12px' }}>
        {[0, 1, 2].map((i) => <div key={i} style={{ width: 9, height: 9, borderRadius: 5, background: C.edge }} />)}
        {title && <span style={{ marginLeft: 8, fontSize: 15, color: C.muted, fontWeight: 500 }}>{title}</span>}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 34, bottom: 0 }}>{children}</div>
    </div>
  </div>
);

/** A note block: bullet, text bars; optionally a quote bar beside it. */
export const Note: React.FC<{ x: number; y: number; w: number; scale?: number; opacity?: number; quote?: boolean; color?: string; lines?: number; rot?: number }> = ({ x, y, w, scale = 1, opacity = 1, quote = false, color = C.highlight, lines = 2, rot = 0 }) => (
  <div style={{ position: 'absolute', left: x - w / 2, top: y, width: w, transform: `scale(${scale}) rotate(${rot}deg)`, transformOrigin: 'center top', opacity }}>
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{ width: 10, height: 10, borderRadius: 5, background: '#5b5955', marginTop: 7, flex: 'none' }} />
      <div style={{ flex: 1 }}>
        {quote && <div style={{ height: 22, borderLeft: `4px solid ${color}`, background: `${color}55`, borderRadius: 3, marginBottom: 10, width: '92%' }} />}
        {Array.from({ length: lines }, (_, i) => <div key={i} style={{ height: 10, borderRadius: 3, background: '#c9c6bd', width: `${[88, 64, 76][i % 3]}%`, marginBottom: 9 }} />)}
      </div>
    </div>
  </div>
);
