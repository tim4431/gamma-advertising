import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT } from '../brand';
import { ease, pop, ramp, useT } from '../lib/anim';
import { Mark } from './Mark';
import { BrandMark } from './Brands';
import { rnd } from './kf';

// Gamma over MCP (user guide "Assistants": any MCP client can search and read your papers, notes, highlights and
// PDF text, read-only, for a workspace you approve). Drawn as a light ChatGPT desktop window with Gamma picked as
// its connector; beside it, Gamma at work: it searches the library, reads the papers that match, then your notes.
// The tool names are Gamma's MCP tools; the four papers are the one the film shows and the three it cites.
export type McpText = {
  prompt: string; placeholder: string; connector: string; app: string;
  status: { search: string; papers: string; notes: string; done: string };
  calls: { search: string; papers: string; notes: string };
  answer: string; papers: { title: string; where: string }[]; chats: string[];
  /** the sidebar's and Gamma's own labels */
  newChat: string; searchChats: string; chatsLabel: string; readOnly: string;
};

const INK = '#0d0d0d', GREY = '#8f8f8f', LINE = '#e5e5e5', SIDE = '#f9f9f9';
const WIN = { x: 130, y: 96, w: 1110, h: 760 };
const SIDE_W = 250;
const PANEL = { x: 1320, y: 130, w: 470, h: 690 };
const GRID = { cols: 5, rows: 4, w: 70, h: 88, gx: 22, gy: 14 };
const HITS = [1, 7, 13, 18]; // the papers the search finds (grid indices)

/** A spinner (busy) or a tick (done). */
const Busy: React.FC<{ t: number; done: boolean; size?: number }> = ({ t, done, size = 20 }) => done ? (
  <svg width={size} height={size} viewBox="0 0 24 24"><circle cx={12} cy={12} r={10} fill={C.amber} /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" /></svg>
) : (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${t * 520}deg)` }}><circle cx={12} cy={12} r={9} fill="none" stroke="#ece7dc" strokeWidth={3} /><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={C.amber} strokeWidth={3} strokeLinecap="round" /></svg>
);

/** A small paper in Gamma's library grid; `read` sweeps a marker down its lines. */
const Mini: React.FC<{ i: number; hit: number; dim: number; read: number }> = ({ i, hit, dim, read }) => {
  const lines = 6;
  return (
    <div style={{ position: 'relative', width: GRID.w, height: GRID.h, borderRadius: 7, background: C.white, boxShadow: hit > 0 ? `0 ${6 + 8 * hit}px ${14 + 10 * hit}px rgba(30,30,28,${0.1 + 0.1 * hit}), 0 0 0 ${1 + 1.5 * hit}px ${hit > 0.5 ? C.amber : C.edge}` : `0 4px 10px rgba(30,30,28,0.08), 0 0 0 1px ${C.edge}`, opacity: 1 - 0.55 * dim, transform: `translateY(${-8 * hit}px) scale(${1 + 0.06 * hit})`, padding: '9px 8px', boxSizing: 'border-box' }}>
      <div style={{ height: 5, width: '70%', background: '#5b5955', borderRadius: 2, opacity: 0.75, marginBottom: 7 }} />
      {Array.from({ length: lines }, (_, k) => {
        const lit = read * lines > k;
        return <div key={k} style={{ height: 4, width: `${55 + rnd(31 + i, k) * 45}%`, background: lit ? C.amber : '#d4d1c9', opacity: lit ? 0.85 : 1, borderRadius: 2, marginBottom: 6 }} />;
      })}
    </div>
  );
};

/** A note card sliding up over the grid while Gamma reads it. */
const NoteCard: React.FC<{ s: number; read: number; k: number }> = ({ s, read, k }) => (
  <div style={{ width: 132, height: 92, borderRadius: 9, background: '#fffaf0', boxShadow: `0 12px 26px rgba(30,30,28,0.16), 0 0 0 1px ${C.edge}`, borderLeft: `5px solid ${C.amber}`, padding: '12px 12px', boxSizing: 'border-box', transform: `translateY(${(1 - s) * 60}px) rotate(${[-3, 2, -1][k]}deg)`, opacity: Math.min(1, s * 1.5) }}>
    {[88, 72, 80, 56].map((w, i) => <div key={i} style={{ height: 6, width: `${w}%`, borderRadius: 3, marginBottom: 8, background: read * 4 > i ? C.amber : '#d9d4c7', opacity: read * 4 > i ? 0.85 : 1 }} />)}
  </div>
);

/** ChatGPT, with Gamma as its connector, asks about the library; Gamma searches it, reads the papers and the notes. */
export const McpScene: React.FC<{ from: number; to: number; text: McpText }> = ({ from, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.05) return null;
  const u = t - from;
  const L = to - from;
  const inn = pop(t, from, fps, 200, 19);
  const out = ramp(t, to - 0.22, to, 0, 1, ease.in);
  // beats inside the scene (seconds from its start), scaled to its length
  const k = Math.min(2, L / 3.7); // a longer slot plays every step slower, then holds on the answer
  const B = { type0: 0.15 * k, type1: 0.6 * k, send: 0.66 * k, search: 0.78 * k, papers: (0.78 + 0.45) * k, notes: (0.78 + 0.85) * k, done: (0.78 + 1.25) * k };
  const typed = Math.round(ramp(u, B.type0, B.type1, 0, 1, (x) => x) * text.prompt.length);
  const sent = u >= B.send;
  const bubble = pop(t, from + B.send, fps, 230, 20);
  const phase = u < B.search ? -1 : u < B.papers ? 0 : u < B.notes ? 1 : u < B.done ? 2 : 3;
  const status = [text.status.search, text.status.papers, text.status.notes, text.status.done][Math.max(0, phase)];
  const busy = phase >= 0 && phase < 3;
  // the answer: its line streams, then the paper chips pop in
  const shown = Math.round(ramp(u, B.done + 0.02, B.done + 0.27, 0, 1, (x) => x) * text.answer.length);
  const chips = text.papers.map((_, i) => pop(t, from + B.done + 0.25 + i * 0.05, fps, 240, 19));
  // Gamma's side
  const panel = pop(t, from + 0.12, fps, 200, 19);
  const scan = ramp(u, B.search, B.papers - 0.05, 0, 1, ease.inOut); // the search sweeps the grid
  const link = ramp(u, B.send, B.send + 0.18, 0, 1, ease.out);
  const notesIn = [0, 1, 2].map((i) => pop(t, from + B.notes + i * 0.07, fps, 230, 19));
  const shimmer = (u * 1.6) % 1;
  const mid = PANEL.y + PANEL.h / 2;
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: Math.min(1, inn * 1.5) * (1 - out), transform: `scale(${0.97 + 0.03 * inn})`, transformOrigin: '960px 470px' }}>
      {/* ---- ChatGPT desktop, light ---- */}
      <div style={{ position: 'absolute', left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 16, background: C.white, overflow: 'hidden', boxShadow: `0 28px 64px rgba(30,30,28,0.16), 0 0 0 1px ${LINE}`, display: 'flex' }}>
        <div style={{ width: SIDE_W, flex: 'none', background: SIDE, borderRight: `1px solid ${LINE}`, padding: '16px 14px', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 26 }}>{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 10px', borderRadius: 10, fontSize: 18, fontWeight: 500, color: INK }}>
            <svg width={20} height={20} viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" /></svg>{text.newChat}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 10px', borderRadius: 10, fontSize: 18, fontWeight: 500, color: INK, marginBottom: 22 }}>
            <svg width={20} height={20} viewBox="0 0 24 24"><circle cx={10.5} cy={10.5} r={6.5} fill="none" stroke={INK} strokeWidth={1.8} /><path d="M15.5 15.5L20 20" stroke={INK} strokeWidth={1.8} strokeLinecap="round" /></svg>{text.searchChats}
          </div>
          <div style={{ fontSize: 15, color: GREY, padding: '0 10px 8px' }}>{text.chatsLabel}</div>
          {text.chats.map((c, i) => (
            <div key={c} style={{ padding: '8px 10px', borderRadius: 10, fontSize: 17, color: INK, background: i === 0 && sent ? '#ececec' : 'transparent', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i === 0 && !sent ? '' : c}</div>
          ))}
        </div>
        <div style={{ flex: 1, position: 'relative' }}>
          <div style={{ position: 'absolute', left: 22, top: 16, display: 'flex', alignItems: 'center', gap: 8, fontSize: 21, fontWeight: 600, color: INK }}>
            {text.app}<svg width={14} height={14} viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke={GREY} strokeWidth={2.4} strokeLinecap="round" /></svg>
          </div>
          {/* the conversation column */}
          <div style={{ position: 'absolute', left: 70, right: 70, top: 92 }}>
            {sent && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 22 }}>
                <div style={{ maxWidth: 600, padding: '16px 24px', borderRadius: 26, background: '#f4f4f4', fontSize: 27, lineHeight: 1.4, color: INK, transform: `scale(${0.9 + 0.1 * bubble})`, transformOrigin: 'right center', opacity: Math.min(1, bubble * 1.5) }}>{text.prompt}</div>
              </div>
            )}
            {[text.calls.search, text.calls.papers, text.calls.notes].map((c, i) => {
              if (phase < i) return null;
              const running = phase === i;
              const r = pop(t, from + [B.search, B.papers, B.notes][i], fps, 260, 20);
              return (
                <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, fontSize: 24, transform: `translateY(${(1 - r) * 8}px)`, opacity: Math.min(1, r * 1.5) }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: C.white, boxShadow: `0 0 0 1px ${LINE}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Mark size={24} draw={1} /></div>
                  <span style={{ fontWeight: 600, color: INK }}>{text.connector}</span>
                  {/* ChatGPT's shimmering status while a tool runs; grey once done */}
                  <span style={running ? { color: 'transparent', backgroundImage: `linear-gradient(90deg, ${GREY} ${shimmer * 100 - 30}%, ${INK} ${shimmer * 100}%, ${GREY} ${shimmer * 100 + 30}%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text' } : { color: GREY }}>{c}</span>
                  {!running && <svg width={20} height={20} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={GREY} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
              );
            })}
            {shown > 0 && <div style={{ fontSize: 27, lineHeight: 1.42, color: INK, marginBottom: 18, marginTop: 6 }}>{text.answer.slice(0, shown)}</div>}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {text.papers.map((p, i) => chips[i] > 0 && (
                <div key={p.title} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 64, padding: '0 18px', borderRadius: 16, background: C.white, boxShadow: `0 0 0 1px ${LINE}, 0 4px 12px rgba(0,0,0,0.05)`, transform: `translateY(${(1 - chips[i]) * 12}px)`, opacity: Math.min(1, chips[i] * 1.5) }}>
                  <Mark size={28} draw={1} />
                  <span style={{ fontSize: 24, fontWeight: 600, color: INK, whiteSpace: 'nowrap' }}>{p.title}</span>
                  <span style={{ fontSize: 21, color: GREY, whiteSpace: 'nowrap' }}>{p.where}</span>
                </div>
              ))}
            </div>
          </div>
          {/* the composer: + · the Gamma connector chip · the message · mic · send */}
          <div style={{ position: 'absolute', left: 60, right: 60, bottom: 28, minHeight: 64, borderRadius: 32, background: C.white, boxShadow: `0 0 0 1px ${LINE}, 0 6px 18px rgba(0,0,0,0.06)`, display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px 0 18px' }}>
            <svg width={24} height={24} viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke={INK} strokeWidth={2} strokeLinecap="round" /></svg>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, height: 36, padding: '0 12px', borderRadius: 18, background: '#e8f0fe', color: '#1a5fd0', fontSize: 18, fontWeight: 600, flex: 'none' }}><Mark size={18} draw={1} />{text.connector}</div>
            <div style={{ flex: 1, fontSize: 21, color: sent || typed === 0 ? '#9b9b9b' : INK, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {sent || typed === 0 ? text.placeholder : text.prompt.slice(0, typed)}
              {!sent && typed > 0 && <span style={{ display: 'inline-block', width: 2, height: 24, marginLeft: 2, marginBottom: -4, background: INK }} />}
            </div>
            <svg width={24} height={24} viewBox="0 0 24 24"><rect x={9} y={3} width={6} height={11} rx={3} fill="none" stroke={INK} strokeWidth={1.8} /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" /></svg>
            <div style={{ width: 42, height: 42, borderRadius: 21, background: busy ? INK : typed > 0 && !sent ? INK : '#d7d7d7', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              {busy ? <div style={{ width: 13, height: 13, borderRadius: 2, background: '#fff' }} /> : <svg width={20} height={20} viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </div>
          </div>
          <div style={{ position: 'absolute', right: 20, top: 16, opacity: 0.85 }}><BrandMark name="openai" size={24} color={INK} /></div>
        </div>
      </div>

      {/* ---- the MCP thread: requests out, results back while Gamma works ---- */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path d={`M ${WIN.x + WIN.w + 10} ${mid} L ${PANEL.x - 10} ${mid}`} stroke={C.amber} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 12" fill="none" style={{ clipPath: `inset(0 ${(1 - link) * 100}% 0 0)` }} />
        {busy && [0, 0.5].map((o, i) => {
          const p = ((u * 1.8 + o) % 1);
          const x = i === 0 ? WIN.x + WIN.w + 10 + p * (PANEL.x - WIN.x - WIN.w - 20) : PANEL.x - 10 - p * (PANEL.x - WIN.x - WIN.w - 20);
          return <circle key={i} cx={x} cy={mid} r={7} fill={C.amber} />;
        })}
      </svg>

      {/* ---- Gamma at work ---- */}
      <div style={{ position: 'absolute', left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, borderRadius: 22, background: C.paper, boxShadow: `0 24px 56px rgba(30,30,28,0.16), 0 0 0 1px ${C.edge}`, overflow: 'hidden', transform: `scale(${0.9 + 0.1 * panel})`, opacity: Math.min(1, panel * 1.5) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '20px 24px', borderBottom: `1px solid ${C.edge}`, background: C.white }}>
          <Mark size={44} draw={1} />
          <div>
            <div style={{ fontSize: 24, fontWeight: 700, color: C.ink, letterSpacing: -0.3 }}>Gamma</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: C.muted }}>{text.readOnly}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 56, padding: '0 24px', fontSize: 22, fontWeight: 600, color: C.ink, opacity: phase >= 0 ? 1 : 0 }}>
          <Busy t={u} done={phase >= 3} size={22} />{status}
        </div>
        <div style={{ position: 'absolute', left: (PANEL.w - (GRID.cols * GRID.w + (GRID.cols - 1) * GRID.gx)) / 2, top: 146 }}>
          {Array.from({ length: GRID.cols * GRID.rows }, (_, i) => {
            const row = Math.floor(i / GRID.cols), col = i % GRID.cols;
            const passed = scan * (GRID.rows + 0.4) > row + 0.5; // the sweep has passed this row
            const isHit = HITS.includes(i);
            const hit = isHit && passed ? pop(t, from + B.search + ((row + 0.5) / (GRID.rows + 0.4)) * (B.papers - 0.05 - B.search), fps, 260, 18) : 0;
            const dim = !isHit && phase >= 1 ? ramp(u, B.papers, B.papers + 0.15, 0, 1) : 0;
            const h = HITS.indexOf(i);
            const read = isHit ? ramp(u, B.papers + h * 0.08, B.papers + 0.3 + h * 0.08, 0, 1, ease.out) : 0;
            return (
              <div key={i} style={{ position: 'absolute', left: col * (GRID.w + GRID.gx), top: row * (GRID.h + GRID.gy) }}>
                <Mini i={i} hit={hit} dim={dim} read={read} />
              </div>
            );
          })}
          {/* the search sweep */}
          {phase === 0 && (
            <div style={{ position: 'absolute', left: -14, width: GRID.cols * GRID.w + (GRID.cols - 1) * GRID.gx + 28, top: scan * (GRID.rows * (GRID.h + GRID.gy)) - 16, height: 32, borderRadius: 16, background: 'linear-gradient(180deg, rgba(232,160,32,0), rgba(232,160,32,0.32), rgba(232,160,32,0))' }} />
          )}
        </div>
        {/* the notes, read last */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 26, display: 'flex', justifyContent: 'center', gap: 16 }}>
          {notesIn.map((s, i) => s > 0 && <NoteCard key={i} k={i} s={s} read={ramp(u, B.notes + 0.12 + i * 0.07, B.notes + 0.38 + i * 0.07, 0, 1, ease.out)} />)}
        </div>
      </div>
    </div>
  );
};
