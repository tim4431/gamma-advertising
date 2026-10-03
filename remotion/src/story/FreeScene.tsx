import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO, SHADOW } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from './Mark';
import { BrandMark } from './Brands';

// Free, open source, self-hosted (Gamma README: AGPL-3.0; "docker run … ghcr.io/tim4431/gamma:latest").
// A light terminal starts Gamma on your own machine; beside it, what that means.
const CMD = 'docker run -d -p 9001:9001 \\\n    -v gamma-data:/data ghcr.io/tim4431/gamma'; // README's command, one line per flag group
export type FreeText = { running: string; badges: { title: string; sub: string }[]; repo: string; server: string };

export const FreeScene: React.FC<{ from: number; to: number; text: FreeText; badgesAt: number[] }> = ({ from, to, text, badgesAt }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const u = t - from;
  const inn = pop(t, from, fps, 210, 20);
  const out = ramp(t, to - 0.22, to, 0, 1, ease.in);
  const typed = Math.round(ramp(u, 0.25, 1.25, 0, 1, (x) => x) * CMD.length);
  const ran = u >= 1.4;
  const ok = pop(t, from + 1.55, fps, 240, 20);
  const W = { x: 150, y: 210, w: 980, h: 400 };
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: Math.min(1, inn * 1.5) * (1 - out), transform: `scale(${0.97 + 0.03 * inn})`, transformOrigin: '960px 460px' }}>
      <div style={{ position: 'absolute', left: W.x, top: W.y, width: W.w, height: W.h, borderRadius: 16, background: '#fff', boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, overflow: 'hidden' }}>
        <div style={{ height: 42, display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px', background: '#f2f1ee', borderBottom: `1px solid ${C.edge}` }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
          <span style={{ marginLeft: 12, fontSize: 17, color: '#6b6860', fontWeight: 500 }}>{text.server}</span>
        </div>
        <div style={{ padding: '26px 30px', fontFamily: MONO, fontSize: 25, lineHeight: 1.55, color: '#1f1f1d' }}>
          <div style={{ whiteSpace: 'pre' }}><span style={{ color: C.amber }}>$ </span>{CMD.slice(0, typed)}{!ran && <span style={{ display: 'inline-block', width: 12, height: 28, marginBottom: -5, background: '#1f1f1d', opacity: Math.floor(u * 3) % 2 ? 0.2 : 0.9 }} />}</div>
          {ran && (
            <div style={{ marginTop: 26, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT, fontSize: 26, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - ok) * 10}px)`, opacity: Math.min(1, ok * 1.5) }}>
              <svg width={30} height={30} viewBox="0 0 24 24"><circle cx={12} cy={12} r={11} fill="#2f9e44" /><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
              <Mark size={30} draw={1} />{text.running}
            </div>
          )}
        </div>
      </div>
      <div style={{ position: 'absolute', left: W.x + 30, top: W.y + W.h + 34, display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 600, color: C.ink, opacity: ramp(u, 1.8, 2.2, 0, 1, ease.out) }}>
        <BrandMark name="github" size={32} />{text.repo}
      </div>
      {text.badges.map((b, i) => {
        const s = pop(t, from + (badgesAt[i] ?? 0.6 + i * 0.6), fps, 230, 18);
        return (
          <div key={b.title} style={{ position: 'absolute', left: 1210, top: 220 + i * 140, width: 560, height: 116, borderRadius: 22, background: '#fff', boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, padding: '0 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: `translateX(${(1 - s) * 40}px)`, opacity: Math.min(1, s * 1.5) }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: C.ink, letterSpacing: -0.5 }}>{b.title}</div>
            <div style={{ fontSize: 21, color: C.muted, marginTop: 4 }}>{b.sub}</div>
          </div>
        );
      })}
    </div>
  );
};
