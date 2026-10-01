import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';

// The Gamma plugin for Claude Code and Codex (README "Connect your research"): an assistant reads the
// library over MCP, read-only, for a workspace you approve. The tool names are Gamma's MCP tools.
const PROMPT = '@Gamma, in the Rydberg arrays paper, how is the blockade radius measured?';
const STEPS = ['gamma · search_library("Rydberg arrays")', 'gamma · read_page(p. 3)'];

/** A terminal assistant asks Gamma about a paper; Gamma's tools answer; the reply cites the page. */
export const McpScene: React.FC<{ from: number; to: number; tag: string }> = ({ from, to, tag }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const inn = pop(t, from, fps, 160, 17);
  const out = ramp(t, to - 0.2, to, 0, 1, ease.in);
  const typed = Math.round(ramp(t, from + 0.15, from + 0.95, 0, 1, ease.out) * PROMPT.length);
  const steps = STEPS.map((_, i) => ramp(t, from + 1.0 + i * 0.25, from + 1.2 + i * 0.25, 0, 1, ease.out));
  const answer = ramp(t, from + 1.55, from + 1.75, 0, 1);
  const chip = pop(t, from + 1.85, fps, 180, 15);
  const link = ramp(t, from + 1.0, from + 1.5, 0, 1, ease.out);
  const W = 1280, H = 560, X = 960 - W / 2 - 110, Y = 540 - H / 2 - 40;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: Math.min(1, inn * 1.4) * (1 - out), transform: `scale(${0.96 + 0.04 * inn})`, transformOrigin: '960px 520px' }}>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, borderRadius: 16, background: C.plate, boxShadow: '0 26px 60px rgba(30,30,28,0.28)', overflow: 'hidden' }}>
        <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px', background: '#2a2926', borderBottom: '1px solid #3a3935' }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
          <span style={{ marginLeft: 12, fontSize: 17, color: '#bdb9ae', fontWeight: 500 }}>{tag}</span>
        </div>
        <div style={{ padding: '30px 36px', fontFamily: MONO, fontSize: 28, lineHeight: 1.55, color: C.warm }}>
          <div><span style={{ color: C.amber }}>&gt; </span>{PROMPT.slice(0, typed)}{typed < PROMPT.length && <span style={{ display: 'inline-block', width: 14, height: 30, marginBottom: -5, background: C.warm }} />}</div>
          <div style={{ height: 14 }} />
          {STEPS.map((s, i) => (
            <div key={s} style={{ fontSize: 24, color: '#9d998e', opacity: steps[i], transform: `translateX(${(1 - steps[i]) * 16}px)` }}>
              <span style={{ color: '#5fbf5a' }}>✓ </span>{s}
            </div>
          ))}
          <div style={{ height: 16 }} />
          {[96, 88, 70].map((w, i) => (
            <div key={i} style={{ height: 14, width: `${w * ramp(t, from + 1.55 + i * 0.12, from + 1.85 + i * 0.12, 0, 1, ease.out)}%`, background: '#57544c', borderRadius: 4, marginBottom: 16, opacity: answer }} />
          ))}
          {chip > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 38, padding: '0 16px', borderRadius: 19, background: 'rgba(232,160,32,0.16)', border: `2px solid ${C.amber}`, color: C.amber, fontFamily: FONT, fontSize: 21, fontWeight: 600, transform: `scale(${0.7 + 0.3 * chip})`, opacity: Math.min(1, chip * 1.5) }}>Gamma ↗ Rydberg arrays, p. 3</span>
          )}
        </div>
      </div>
      {/* the Gamma library the assistant reads, linked by a thread */}
      <div style={{ position: 'absolute', left: X + W + 70, top: 540 - 95 - 40, width: 190, height: 190, borderRadius: 40, background: C.white, boxShadow: `0 18px 44px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.8 + 0.2 * inn})` }}>
        <Mark size={110} draw={1} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <path d={`M ${X + W - 10} ${Y + 200} C ${X + W + 40} ${Y + 200}, ${X + W + 20} ${540 - 40}, ${X + W + 66} ${540 - 40}`} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 12" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} />
      </svg>
    </div>
  );
};
