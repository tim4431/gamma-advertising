import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, SHADOW } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';
import { AppIcon, AppKind } from './Problems';

// README "Import and export": Zotero libraries and Obsidian vaults go both ways; Notion exports come in.
type Node = { kind: AppKind; label: string; x: number; y: number; both: boolean; port: number };
const HUB = { x: 960, y: 430 };
const HUB_R = 110, TILE_R = 60, GAP = 14; // half-sizes of the hub and app tiles; threads stop GAP px short of a tile

/** Gamma in the middle of the tools you already use: two-way threads to Zotero and Obsidian, Notion in; the formats underneath. */
export const Connections: React.FC<{ from: number; to: number; labels: { zotero: string; obsidian: string; notion: string; importOnly: string }; formats: string[] }> = ({ from, to, labels, formats }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const out = ramp(t, to - 0.25, to, 0, 1, ease.in);
  const hub = pop(t, from, fps, 150, 16);
  const nodes: Node[] = [
    // port: where the thread meets the hub's edge (dy from its centre), so the two right-hand threads don't share an end
    { kind: 'ref', label: labels.zotero, x: 430, y: 430, both: true, port: 0 },
    { kind: 'vault', label: labels.obsidian, x: 1490, y: 300, both: true, port: -44 },
    { kind: 'docs', label: labels.notion, x: 1490, y: 560, both: false, port: 44 },
  ];
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: 1 - out }}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {nodes.map((n, i) => {
          const draw = ramp(t, from + 0.35 + i * 0.15, from + 0.85 + i * 0.15, 0, 1, ease.out);
          const dir = n.x < HUB.x ? -1 : 1;
          const a = { x: HUB.x + dir * (HUB_R + GAP), y: HUB.y + n.port }, b = { x: n.x - dir * (TILE_R + GAP), y: n.y };
          const d = `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;
          // dots travelling along the thread: both ways for two-way formats, inwards only for Notion
          const phase = ((t - from) * 0.9 + i * 0.3) % 1;
          const dots = (n.both ? [phase, 1 - ((phase + 0.5) % 1)] : [1 - phase]).map((p) => 0.08 + 0.84 * p); // kept off the arrow heads
          return (
            <g key={n.label} opacity={draw}>
              <path d={d} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 12" style={{ clipPath: `inset(0 ${dir > 0 ? (1 - draw) * 100 : 0}% 0 ${dir < 0 ? (1 - draw) * 100 : 0}%)` }} />
              {draw > 0.95 && dots.map((p, k) => (
                <circle key={k} r={8} fill={C.amber} style={{ offsetPath: `path("${d}")`, offsetDistance: `${p * 100}%` } as React.CSSProperties} />
              ))}
              {/* arrow heads: at the hub always; at the app only when it goes both ways */}
              <path d={`M ${a.x} ${a.y} l ${dir * 16} -10 M ${a.x} ${a.y} l ${dir * 16} 10`} stroke={C.amber} strokeWidth={4} strokeLinecap="round" opacity={draw > 0.9 ? 1 : 0} />
              {n.both && <path d={`M ${b.x} ${b.y} l ${-dir * 16} -10 M ${b.x} ${b.y} l ${-dir * 16} 10`} stroke={C.amber} strokeWidth={4} strokeLinecap="round" opacity={draw > 0.9 ? 1 : 0} />}
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const s = pop(t, from + 0.1 + i * 0.15, fps, 170, 15);
        return (
          <div key={n.label} style={{ position: 'absolute', left: n.x - 120, top: n.y - TILE_R, width: 240, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, transformOrigin: `120px ${TILE_R}px`, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.5) }}>
            <div style={{ width: 2 * TILE_R, height: 2 * TILE_R, borderRadius: 30, background: C.white, boxShadow: SHADOW, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><AppIcon kind={n.kind} size={84} /></div>
            <div style={{ fontSize: 30, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap' }}>{n.label}{!n.both && <span style={{ fontSize: 22, fontWeight: 500, color: C.muted }}> · {labels.importOnly}</span>}</div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: HUB.x - HUB_R, top: HUB.y - HUB_R, width: 2 * HUB_R, height: 2 * HUB_R, borderRadius: 48, background: C.white, boxShadow: SHADOW, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.7 + 0.3 * hub})` }}>
        <Mark size={140} draw={1} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 740, display: 'flex', justifyContent: 'center', gap: 16 }}>
        {formats.map((f, i) => {
          const s = pop(t, from + 1.3 + i * 0.12, fps, 180, 15);
          return (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 62, padding: '0 24px 0 18px', borderRadius: 31, background: C.white, boxShadow: `0 8px 20px rgba(30,30,28,0.10), 0 0 0 1px ${C.edge}`, fontSize: 28, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - s) * 16}px)`, opacity: Math.min(1, s * 1.5), whiteSpace: 'nowrap' }}>
              <svg width={22} height={26} viewBox="0 0 22 26"><path d="M3 1h11l6 6v17a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="none" stroke={C.amber} strokeWidth={2.2} /><path d="M14 1v6h6" fill="none" stroke={C.amber} strokeWidth={2.2} /></svg>
              {f}
            </div>
          );
        })}
      </div>
    </div>
  );
};
