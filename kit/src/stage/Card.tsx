import React from 'react';
import { C, SHADOW } from '../brand';

export type Rect = { x: number; y: number; w: number; h: number };

/** The app window: a rounded card with a fine edge and a soft shadow (as in the README demos). */
export const Card: React.FC<{ r: Rect; radius?: number; opacity?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ r, radius = 14, opacity = 1, children, style }) => (
  <div
    style={{
      position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, overflow: 'hidden',
      background: C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, opacity, ...style,
    }}
  >
    {children}
  </div>
);

/** Children laid out in capture CSS px (w×h), scaled to fill the parent rect. */
export const CaptureSpace: React.FC<{ r: Rect; w?: number; h?: number; children: React.ReactNode }> = ({ r, w = 1440, h = 900, children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: `scale(${r.w / w}, ${r.h / h})` }}>
    {children}
  </div>
);
