import React from 'react';
import { useVideoConfig } from 'remotion';
import { C, FONT, MONO, SHADOW } from '../brand';
import { ease, lerp, pop, ramp, useT } from '../lib/anim';

const CMD1 = 'docker run -d --name gamma -p 9001:9001 \\';
const CMD2 = '    -v gamma-data:/data ghcr.io/tim4431/gamma:latest';
const CID = '9c41e07b2d5a8f36e1b04c7d92a6f53e08b1d4c7a9e2f60b35d81c4e7a0f2b96';

// Gamma's real data layout (docs/dev/workspaces.md, "Data ownership").
const TREE: { depth: number; name: string; dir?: boolean; note?: string }[] = [
  { depth: 0, name: 'gamma-data/', dir: true },
  { depth: 1, name: 'users.db', note: 'accounts and workspaces' },
  { depth: 1, name: 'workspaces/', dir: true },
  { depth: 2, name: 'lab-library/', dir: true },
  { depth: 3, name: 'pages.db', note: 'notes and highlights' },
  { depth: 3, name: 'data.db', note: 'chats and search index' },
  { depth: 3, name: 'uploads/', dir: true, note: 'your PDFs' },
];
// beats after `exports` on which each target lands
const TARGETS: { label: string; at: number }[] = [
  { label: 'Markdown', at: 0 },
  { label: 'Obsidian', at: 0.12 },
  { label: 'Logseq', at: 1 },
  { label: 'Zotero', at: 2 },
];

const Dots = () => (
  <div style={{ display: 'flex', gap: 10 }}>
    {['#e5675d', '#e8b33c', '#5fbf5a'].map((c) => (
      <div key={c} style={{ width: 15, height: 15, borderRadius: 8, background: c, opacity: 0.9 }} />
    ))}
  </div>
);

const FolderIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 30 24">
    <path d="M2 4.5A2.5 2.5 0 0 1 4.5 2h6l3 3h12A2.5 2.5 0 0 1 28 7.5v12A2.5 2.5 0 0 1 25.5 22h-21A2.5 2.5 0 0 1 2 19.5z" fill={C.amber} opacity={0.9} />
  </svg>
);
const FileIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="none" stroke={C.muted} strokeWidth={1.8} />
    <path d="M14 2v5h5" fill="none" stroke={C.muted} strokeWidth={1.8} />
  </svg>
);

const Caret: React.FC<{ t: number }> = ({ t }) => (
  <span style={{ display: 'inline-block', width: 18, height: 36, marginBottom: -6, background: C.warm, opacity: Math.floor(t * 2.2) % 2 ? 0.15 : 0.9 }} />
);

/**
 * rise: a terminal rises from under the lifting devices; paste: the command pastes in; enter: Enter on the hit.
 * folder: the terminal becomes the data folder; exports (+1, +2 beats): export arrows land; fold: everything folds away.
 */
export const SelfHost: React.FC<{ rise: number; paste: number; enter: number; folder: number; exports: number; beat: number; fold: number }> = ({ rise, paste, enter, folder, exports, beat, fold }) => {
  const t = useT();
  const { fps } = useVideoConfig();
  if (t < rise || t > fold + 0.7) return null;
  const up = pop(t, rise, fps, 120, 18);
  const m = ramp(t, folder - 0.05, folder + 0.55, 0, 1, ease.soft); // terminal → folder morph
  const side = ramp(t, exports - 0.35, exports + 0.25, 0, 1, ease.soft); // folder slides left for the arrows
  const away = ramp(t, fold, fold + 0.5, 0, 1, ease.in);
  const term = { x: 250, y: 330, w: 1420, h: 330 };
  const fold1 = { x: 560, y: 200, w: 800, h: 560 };
  const fold2 = { x: 230, y: 200, w: 800, h: 560 };
  const r = {
    x: lerp(lerp(term.x, fold1.x, m), fold2.x, side),
    y: lerp(term.y, fold1.y, m),
    w: lerp(term.w, fold1.w, m),
    h: lerp(term.h, fold1.h, m),
  };
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  // the whole scene shrinks into the block at the lockup's centre
  const fs = lerp(1, 0.1, away), fx = lerp(0, 960 - cx, away), fy = lerp(0, 400 - cy, away);
  const dark = m < 0.5;
  const typed = t >= paste;
  const ran = t >= enter;
  const flash = ramp(t, paste, paste + 0.35, 1, 0);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translate(${fx}px, ${fy + (1 - up) * 700}px)`, opacity: 1 - away }}>
      <div style={{ position: 'absolute', left: cx, top: cy, transform: `scale(${fs})`, transformOrigin: '0 0' }}>
        <div
          style={{
            position: 'absolute', left: -r.w / 2, top: -r.h / 2, width: r.w, height: r.h, borderRadius: 18, overflow: 'hidden',
            background: dark ? C.plate : C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${dark ? '#000' : C.edge}`,
          }}
        >
          <div style={{ position: 'absolute', inset: 0, opacity: ramp(m, 0, 0.45, 1, 0, ease.out), padding: '24px 34px', fontFamily: MONO, color: C.warm }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <Dots />
              <span style={{ fontFamily: FONT, fontSize: 20, color: C.muted }}>your server</span>
            </div>
            <div style={{ marginTop: 34, fontSize: 34, lineHeight: 1.45, whiteSpace: 'pre' }}>
              <div>
                <span style={{ color: C.amber }}>$ </span>
                <span style={{ background: `rgba(232,160,32,${0.35 * flash})` }}>{typed ? CMD1 : ''}</span>
                {!typed && <Caret t={t} />}
              </div>
              <div style={{ background: `rgba(232,160,32,${0.35 * flash})`, display: 'inline-block' }}>{typed ? CMD2 : ''}</div>
              <div style={{ fontSize: 24, color: C.muted, marginTop: 10, height: 34 }}>{ran ? CID : ''}</div>
              {ran && (
                <div>
                  <span style={{ color: C.amber }}>$ </span>
                  <Caret t={t} />
                </div>
              )}
            </div>
          </div>
          <div style={{ position: 'absolute', inset: 0, opacity: ramp(m, 0.45, 1, 0, 1, ease.out), padding: '36px 48px', fontFamily: FONT }}>
            {TREE.map((n, i) => {
              const a = ramp(t, folder + 0.2 + i * 0.06, folder + 0.45 + i * 0.06, 0, 1, ease.out);
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', height: 68, paddingLeft: n.depth * 40, opacity: a, transform: `translateX(${(1 - a) * 20}px)` }}>
                  <div style={{ width: 46 }}>{n.dir ? <FolderIcon size={34} /> : <FileIcon size={30} />}</div>
                  <span style={{ fontFamily: MONO, fontSize: 32, color: C.ink, fontWeight: n.depth === 0 ? 700 : 500 }}>{n.name}</span>
                  {n.note && <span style={{ marginLeft: 22, fontSize: 24, color: C.muted }}>{n.note}</span>}
                </div>
              );
            })}
          </div>
        </div>
        {TARGETS.map((x, i) => {
          const at = exports + x.at * beat;
          if (t < at - 0.05) return null;
          const s = pop(t, at, fps, 200, 15);
          const draw = ramp(t, at - 0.05, at + 0.3, 0, 1, ease.out);
          const ty = -r.h / 2 + 60 + i * 130;
          const sx = r.w / 2 - 6, ex = r.w / 2 + 300;
          const sy = -40 + i * 26;
          return (
            <React.Fragment key={x.label}>
              <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1}>
                <path
                  d={`M ${sx} ${sy} C ${sx + 140} ${sy}, ${ex - 150} ${ty + 34}, ${ex - 16} ${ty + 34}`}
                  fill="none" stroke={C.amber} strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw}
                />
              </svg>
              <div
                style={{
                  position: 'absolute', left: ex, top: ty, height: 68, padding: '0 30px', display: 'flex', alignItems: 'center', borderRadius: 34,
                  background: C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, fontFamily: FONT, fontWeight: 600, fontSize: 32, color: C.ink,
                  whiteSpace: 'nowrap', transform: `scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.5), transformOrigin: 'left center',
                }}
              >
                {x.label}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
