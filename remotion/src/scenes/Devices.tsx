import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, SHADOW } from '../brand';
import { Footage } from '../footage/Footage';
import { Anchor } from '../footage/shots';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Rect } from '../stage/Card';

/** A device: dark bezel around a recorded screen. */
export const Device: React.FC<{ r: Rect; bezel: number; radius: number; shot: string; anchors: Anchor[]; opacity?: number }> = ({ r, bezel, radius, shot, anchors, opacity = 1 }) => (
  <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, background: C.plate, boxShadow: SHADOW, opacity }}>
    <div style={{ position: 'absolute', inset: bezel, borderRadius: radius - bezel * 0.6, overflow: 'hidden', background: C.white }}>
      <Footage shot={shot} anchors={anchors} fit="cover" />
    </div>
  </div>
);

export const IPAD: Rect = { x: 780, y: 262, w: 730, h: 530 };
export const PHONE: Rect = { x: 1580, y: 248, w: 262, h: 560 };
export const DESKTOP: Rect = { x: 70, y: 330, w: 640, h: 400 };

/** Sync arcs between the screens: dotted amber, drawn on, a dot travelling along. */
export const SyncArcs: React.FC<{ at: number; until: number }> = ({ at, until }) => {
  const t = useT();
  if (t < at || t > until) return null;
  const u = ramp(t, at, at + 0.7, 0, 1, ease.out);
  const o = ramp(t, until - 0.3, until, 1, 0);
  const arcs = [
    `M ${DESKTOP.x + DESKTOP.w - 30} ${DESKTOP.y - 10} Q ${(DESKTOP.x + DESKTOP.w + IPAD.x) / 2} ${IPAD.y - 150} ${IPAD.x + 60} ${IPAD.y - 14}`,
    `M ${IPAD.x + IPAD.w - 40} ${IPAD.y - 14} Q ${(IPAD.x + IPAD.w + PHONE.x) / 2 + 10} ${PHONE.y - 150} ${PHONE.x + 60} ${PHONE.y - 12}`,
  ];
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: o, overflow: 'visible' }}>
      {arcs.map((d, i) => (
        <g key={i}>
          <path d={d} pathLength={1} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="0.012 0.02" style={{ clipPath: `inset(0 ${100 - u * 100}% 0 0)` }} />
          <circle r={9} fill={C.amber} style={{ offsetPath: `path("${d}")`, offsetDistance: `${Math.min(100, u * 100)}%` } as React.CSSProperties} />
        </g>
      ))}
    </svg>
  );
};

/** The iPad and the phone slide in beside the shrunken desktop window. */
export const Devices: React.FC<{ from: number; phoneAt: number; until: number; ipad: Anchor[]; phone: Anchor[] }> = ({ from, phoneAt, until, ipad, phone }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from || t > until + 0.8) return null;
  const a = pop(t, from + 0.15, fps, 140, 17);
  const b = pop(t, phoneAt - 0.2, fps, 160, 16);
  const lift = ramp(t, until, until + 0.5, 0, 1, ease.in);
  const dy = -lift * 900;
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateY(${dy}px)`, opacity: 1 - lift * 0.6 }}>
      <Device r={{ ...IPAD, x: IPAD.x + (1 - a) * 1300 }} bezel={16} radius={34} shot="f4-ipad-ink" anchors={ipad} />
      {t >= phoneAt - 0.2 && <Device r={{ ...PHONE, y: PHONE.y + (1 - b) * 900 }} bezel={11} radius={40} shot="f4b-phone" anchors={phone} />}
    </div>
  );
};
