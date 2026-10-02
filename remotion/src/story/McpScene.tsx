import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from '../scenes/Lockup';

// The Gamma plugin for Codex and Claude Code (README "Connect your research"): an assistant reads the
// library over MCP, read-only, for a workspace you approve. The tool names and arguments are Gamma's MCP tools.
// Drawn as a Codex CLI session: the header box, the › user turn, • tool calls with └ results, the reply,
// and the composer with its key hints at the bottom. The question and the quote are the paper the film shows
// (the passage the AI cited on p. 2), so the scene stays true to the footage.
const PROMPT = '@Gamma, in the atom arrays paper, does moving the atoms hurt the entanglement?';
const STEPS = [
  { call: 'gamma.search_library({"query": "entangled atom arrays"})', out: 'A quantum processor based on coherent transport…' },
  { call: 'gamma.read_page({"page_id": "atom-arrays", "pdf_page": 2})', out: 'p. 2' },
];
const REPLY = 'No. The paper reports that “movement does not observably\naffect entanglement or coherence” (p. 2).';
// light terminal theme
const DIM = '#7b776e', FAINT = '#a3a097', GREEN = '#2f9e44', TEXT = '#1f1f1d';

/** A Codex session asks Gamma about a paper; Gamma's tools answer; the reply links back to the page. */
export const McpScene: React.FC<{ from: number; to: number; tag: string }> = ({ from, to, tag }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const inn = pop(t, from, fps, 160, 17);
  const out = ramp(t, to - 0.25, to, 0, 1, ease.in);
  const typed = Math.round(ramp(t, from + 0.2, from + 1.0, 0, 1, ease.out) * PROMPT.length);
  const sent = t >= from + 1.05;
  const steps = STEPS.map((_, i) => ramp(t, from + 1.1 + i * 0.3, from + 1.3 + i * 0.3, 0, 1, ease.out));
  const shown = Math.round(ramp(t, from + 1.75, from + 2.25, 0, 1) * REPLY.length);
  const chip = pop(t, from + 2.25, fps, 180, 15);
  const link = ramp(t, from + 1.1, from + 1.6, 0, 1, ease.out);
  // the caption sits on top (y 40-208): the terminal starts well below it
  const W = 1300, H = 624, X = 960 - W / 2 - 110, Y = 150; // the caption sits below it
  const MID = Y + H / 2;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: Math.min(1, inn * 1.4) * (1 - out), transform: `scale(${0.96 + 0.04 * inn})`, transformOrigin: `960px ${MID}px` }}>
      <div style={{ position: 'absolute', left: X, top: Y, width: W, height: H, borderRadius: 16, background: '#ffffff', boxShadow: `0 26px 60px rgba(30,30,28,0.16), 0 0 0 1px ${C.edge}`, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{ height: 42, flex: 'none', display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px', background: '#f2f1ee', borderBottom: `1px solid ${C.edge}` }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
          <span style={{ marginLeft: 12, fontSize: 17, color: '#6b6860', fontWeight: 500 }}>{tag}</span>
        </div>
        <div style={{ flex: 1, padding: '20px 30px 0', fontFamily: MONO, fontSize: 22, lineHeight: 1.45, color: TEXT, whiteSpace: 'pre' }}>
          {/* the session header box */}
          <div style={{ display: 'inline-block', border: '1.5px solid #d9d6cf', borderRadius: 8, padding: '8px 18px', marginBottom: 16, color: DIM, fontSize: 20 }}>
            <div style={{ color: TEXT, fontWeight: 700 }}>&gt;_ Codex</div>
            <div>model:     <span style={{ color: TEXT }}>your choice</span></div>
            <div>mcp:       <span style={{ color: C.amber }}>gamma</span> <span style={{ color: FAINT }}>(read-only)</span></div>
            <div>directory: ~/research</div>
          </div>
          {/* the user turn; once sent it sits on a lighter band, as in Codex */}
          <div style={{ margin: '0 -30px', padding: '4px 30px', background: sent ? '#f3f2ef' : 'transparent' }}>
            <span style={{ color: DIM }}>› </span>{PROMPT.slice(0, typed)}
            {!sent && <span style={{ display: 'inline-block', width: 12, height: 24, marginBottom: -5, background: TEXT }} />}
          </div>
          <div style={{ height: 10 }} />
          {STEPS.map((s, i) => (
            <div key={s.call} style={{ fontSize: 20, opacity: steps[i], transform: `translateX(${(1 - steps[i]) * 14}px)` }}>
              <div><span style={{ color: GREEN }}>• </span><span style={{ fontWeight: 700 }}>Called </span><span style={{ color: '#5f5b53' }}>{s.call}</span></div>
              <div style={{ color: DIM }}>  └ {s.out}</div>
            </div>
          ))}
          <div style={{ height: 10 }} />
          {shown > 0 && (
            <div style={{ display: 'flex' }}>
              <span>• </span>
              <span>{REPLY.slice(0, shown)}</span>
            </div>
          )}
          {chip > 0 && (
            <div style={{ paddingLeft: 26, marginTop: 10 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', height: 34, padding: '0 16px', borderRadius: 17, background: 'rgba(232,160,32,0.14)', border: `2px solid ${C.amber}`, color: '#a86a00', fontFamily: FONT, fontSize: 19, fontWeight: 600, transform: `scale(${0.7 + 0.3 * chip})`, transformOrigin: 'left center', opacity: Math.min(1, chip * 1.5) }}>Open in Gamma ↗ A quantum processor… · p. 2</span>
            </div>
          )}
        </div>
        {/* the composer and its key hints */}
        <div style={{ flex: 'none', padding: '0 22px 14px', fontFamily: MONO }}>
          <div style={{ height: 50, display: 'flex', alignItems: 'center', padding: '0 16px', border: '1.5px solid #d9d6cf', borderRadius: 8, fontSize: 21, color: FAINT, whiteSpace: 'pre' }}>
            <span style={{ color: DIM }}>› </span>{sent ? 'Ask a follow-up' : ''}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, padding: '0 6px', fontSize: 16, color: FAINT, whiteSpace: 'pre' }}>
            <span>⏎ send   ⌃J newline   ⌃T transcript   ⌃C quit</span>
            <span>{!sent ? '100% context left' : shown < REPLY.length ? '• Working' : '98% context left'}</span>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: X + W + 70, top: MID - 95, width: 190, height: 190, borderRadius: 40, background: C.white, boxShadow: `0 18px 44px rgba(30,30,28,0.14), 0 0 0 1px ${C.edge}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.8 + 0.2 * inn})` }}>
        <Mark size={110} draw={1} />
      </div>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {/* the MCP thread from the tool calls to Gamma, ending at the tile's edge */}
        <path d={`M ${X + W + 12} ${MID} L ${X + W + 58} ${MID}`} fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 12" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} />
      </svg>
    </div>
  );
};
