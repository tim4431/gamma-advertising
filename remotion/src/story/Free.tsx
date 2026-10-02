import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';

const ICONS: Record<string, React.ReactNode> = {
  ai: <svg width={40} height={40} viewBox="0 0 24 24"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" fill="none" stroke={C.amber} strokeWidth={2} strokeLinejoin="round" /></svg>,
  open: <svg width={40} height={40} viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14" fill="none" stroke={C.amber} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" /></svg>,
  home: <svg width={40} height={40} viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill="none" stroke={C.amber} strokeWidth={2.2} strokeLinejoin="round" /></svg>,
  devices: <svg width={40} height={40} viewBox="0 0 24 24"><rect x={2} y={5} width={14} height={10} rx={1.5} fill="none" stroke={C.amber} strokeWidth={2} /><rect x={17} y={8} width={5} height={10} rx={1.2} fill="none" stroke={C.amber} strokeWidth={2} /><path d="M5 19h8" stroke={C.amber} strokeWidth={2} strokeLinecap="round" /></svg>,
};

export type Pill = { label: string; icon: keyof typeof ICONS; at: number };

/** Promises land one per beat in a centred stack, tighten, and fold into the mark. */
export const Free: React.FC<{ pills: Pill[]; gather: number; fold: number }> = ({ pills, gather: gatherAt, fold }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (!pills.length) return null;
  if (t < pills[0].at - 0.3 || t > fold + 0.6) return null;
  const gather = ramp(t, gatherAt, gatherAt + 0.5, 0, 1, ease.soft);
  const away = ramp(t, fold, fold + 0.45, 0, 1, ease.in);
  const gap = lerp(140, 124, gather);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      {pills.map((p, i) => {
        const s = pop(t, p.at, fps, 150, 15);
        if (s <= 0) return null;
        const y = 500 + (i - (pills.length - 1) / 2) * gap;
        const fx = 960, fy = lerp(y, 400, away);
        return (
          <div
            key={p.label}
            style={{
              position: 'absolute', left: fx, top: fy, transform: `translate(-50%, -50%) scale(${(0.6 + 0.4 * s) * lerp(1, 0.08, away)})`,
              display: 'flex', alignItems: 'center', gap: 20, padding: '0 44px 0 32px', height: 108, borderRadius: 54,
              background: C.white, boxShadow: `0 18px 44px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`,
              fontWeight: 600, fontSize: 52, letterSpacing: -1.2, color: C.ink, whiteSpace: 'nowrap', opacity: Math.min(1, s * 1.5) * (1 - away),
            }}
          >
            {ICONS[p.icon]}
            {p.label}
          </div>
        );
      })}
    </div>
  );
};
