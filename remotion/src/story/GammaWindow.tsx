import React from 'react';
import { C, FONT } from '../brand';
import { Mark } from '../scenes/Lockup';

export const INNER = { w: 1440, h: 786 }; // content area the acts are drawn in; the frame scales it
export const FULL = { x: 960, y: 548, w: 1440, h: 820 };

export type Rect = { x: number; y: number; w: number; h: number };

/** The Gamma window: title bar with the mark, content drawn at INNER size and scaled to the rect. */
export const GammaWindow: React.FC<{ r: Rect; opacity?: number; children?: React.ReactNode }> = ({ r, opacity = 1, children }) => {
  const k = r.w / FULL.w;
  const h = r.h / k; // unscaled height: the content area follows the rect's aspect (no blank strip when it grows into the card)
  return (
    <div style={{ position: 'absolute', left: r.x - r.w / 2, top: r.y - r.h / 2, width: r.w, height: r.h, opacity }}>
      <div style={{ position: 'absolute', inset: 0, background: C.white, borderRadius: 16 * k, boxShadow: `0 ${24 * k}px ${56 * k}px rgba(30,30,28,0.16), 0 0 0 1px ${C.edge}`, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: FULL.w, height: h, transformOrigin: '0 0', transform: `scale(${k})` }}>
          <div style={{ height: 34, background: C.paper, borderBottom: `1px solid ${C.edge}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px' }}>
            <Mark size={20} draw={1} />
            <span style={{ fontFamily: FONT, fontSize: 15, fontWeight: 600, color: C.ink, letterSpacing: -0.2 }}>Gamma <span style={{ color: C.amber, fontWeight: 400 }}>PDF</span></span>
          </div>
          <div style={{ position: 'absolute', left: 0, top: 34, width: INNER.w, height: h - 34, overflow: 'hidden' }}>{children}</div>
        </div>
      </div>
    </div>
  );
};
