// Open source and self-hosted (Gamma's README: AGPL-3.0; `docker run … ghcr.io/tim4431/gamma`): a light terminal
// starts Gamma on your own server, three promises beside it. Then, from `free`, the padlock of the opening breaks open
// and the formats the notes go out as fan out from it.
import React from 'react';
import { useVideoConfig } from 'remotion';
import { AppTile, BrandMark, C, FONT, FormatIcon, MONO, Mark, SHADOW, ease, lerp, pop, ramp, useT } from '@gamma-film/kit';
import { Padlock, Tick } from './draw';

const CMD = 'docker run -d -p 9001:9001 \\\n    -v gamma-data:/data ghcr.io/tim4431/gamma';

/** Notability's note, as a generic page glyph (no mark of theirs). */
const NoteGlyph: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill={C.white} stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
    <path d="M14 2v6h6" fill="none" stroke={C.ink} strokeWidth={1.5} strokeLinejoin="round" />
    <path d="M7 15c1.2-2 2.2-2 3 0s1.8 2 3 0 2-2 3 0" fill="none" stroke="#2f6fd6" strokeWidth={1.6} strokeLinecap="round" />
  </svg>
);

const FORMATS: { label: string; icon: (s: number) => React.ReactNode }[] = [
  { label: 'Markdown', icon: (s) => <FormatIcon kind="markdown" size={s} /> },
  { label: 'Obsidian', icon: (s) => <AppTile app="obsidian" size={s} /> },
  { label: 'Notability (.note)', icon: (s) => <NoteGlyph size={s} /> },
  { label: 'PDF', icon: (s) => <FormatIcon kind="pdf" size={s} /> },
];

export type OpenSourceText = { server: string; running: string; badges: { title: string; sub: string }[]; repo: string; formats: string };

export const OpenSource: React.FC<{ from: number; free: number; to: number; text: OpenSourceText }> = ({ from, free, to, text }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < from - 0.05 || t > to + 0.6) return null;
  const u = t - from;
  const typed = Math.round(ramp(u, 0.25, 1.25, 0, 1, (x) => x) * CMD.length);
  const ran = u >= 1.4;
  const ok = pop(t, from + 1.5, fps, 240, 20);
  const leave = ramp(t, free - 0.3, free + 0.15, 0, 1, ease.in);
  const W = { x: 150, y: 210, w: 980, h: 400 };
  // the second half: the padlock opens, the formats fan out
  const lock = pop(t, free, fps, 160, 13);
  const open = ramp(t, free + 0.55, free + 0.85, 0, 1, ease.snap);
  const title = ramp(t, free + 1.0, free + 1.4, 0, 1, ease.out);
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT }}>
      {leave < 1 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 - leave, transform: `translateY(${-leave * 30}px)` }}>
          <div style={{ position: 'absolute', left: W.x, top: W.y, width: W.w, height: W.h, borderRadius: 16, background: '#fff', boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, overflow: 'hidden' }}>
            <div style={{ height: 42, display: 'flex', alignItems: 'center', gap: 9, padding: '0 16px', background: '#f2f1ee', borderBottom: `1px solid ${C.edge}` }}>
              {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
              <span style={{ marginLeft: 12, fontSize: 17, color: '#6b6860', fontWeight: 500 }}>{text.server}</span>
            </div>
            <div style={{ padding: '26px 30px', fontFamily: MONO, fontSize: 25, lineHeight: 1.55, color: '#1f1f1d' }}>
              <div style={{ whiteSpace: 'pre' }}><span style={{ color: C.amber }}>$ </span>{CMD.slice(0, typed)}{!ran && <span style={{ display: 'inline-block', width: 12, height: 28, marginBottom: -5, background: '#1f1f1d', opacity: Math.floor(u * 3) % 2 ? 0.2 : 0.9 }} />}</div>
              {ran && (
                <div style={{ marginTop: 26, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT, fontSize: 26, fontWeight: 600, color: C.ink, transform: `translateY(${(1 - ok) * 10}px)`, opacity: Math.min(1, ok * 1.5) }}>
                  <Tick size={30} /><Mark size={30} draw={1} />{text.running}
                </div>
              )}
            </div>
          </div>
          <div style={{ position: 'absolute', left: W.x + 30, top: W.y + W.h + 34, display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 600, color: C.ink, opacity: ramp(u, 1.8, 2.2, 0, 1, ease.out) }}>
            <BrandMark name="github" size={32} />{text.repo}
          </div>
          {text.badges.map((b, i) => {
            const s = pop(t, from + 0.5 + i * 0.5, fps, 230, 18);
            return (
              <div key={b.title} style={{ position: 'absolute', left: 1210, top: 220 + i * 140, width: 560, height: 116, borderRadius: 22, background: '#fff', boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, padding: '0 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', transform: `translateX(${(1 - s) * 40}px)`, opacity: Math.min(1, s * 1.5) }}>
                <div style={{ fontSize: 34, fontWeight: 700, color: C.ink, letterSpacing: -0.5 }}>{b.title}</div>
                <div style={{ fontSize: 21, color: C.muted, marginTop: 4 }}>{b.sub}</div>
              </div>
            );
          })}
        </div>
      )}
      {lock > 0 && (
        <>
          <div style={{ position: 'absolute', left: 960 - 80, top: 170, transform: `translateY(${(1 - lock) * -40}px) scale(${0.7 + 0.3 * lock}) rotate(${open * -6}deg)`, opacity: Math.min(1, lock * 1.5) * (1 - 0.35 * ramp(t, free + 1.2, free + 1.8)), filter: 'drop-shadow(0 16px 26px rgba(30,30,28,0.22))' }}>
            <Padlock size={160} open={open} body={open > 0.5 ? C.amber : C.ink} shackle={C.ink} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontSize: 40, fontWeight: 600, letterSpacing: -0.8, color: C.ink, opacity: title, transform: `translateY(${(1 - title) * 14}px)` }}>{text.formats}</div>
          {FORMATS.map((f, i) => {
            const s = pop(t, free + 0.75 + i * 0.12, fps, 150, 14);
            const x = lerp(960, 960 + (i - 1.5) * 380, s), y = lerp(330, 640, s);
            return (
              <div key={f.label} style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${0.5 + 0.5 * s})`, opacity: Math.min(1, s * 1.6), display: 'flex', alignItems: 'center', gap: 16, height: 92, padding: '0 34px 0 22px', borderRadius: 46, background: C.white, boxShadow: `0 16px 36px rgba(30,30,28,0.13), 0 0 0 1px ${C.edge}`, fontSize: 30, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap' }}>
                {f.icon(48)}{f.label}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};
