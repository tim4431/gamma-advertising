// Pieces the agent film's drawn scenes share: an app window, a pointer, file and folder glyphs, a moving chip.
// Third-party apps are drawn in a generic look with their names in words (no marks the kit does not hold).
import React from 'react';
import { C, FONT, FormatIcon, MONO, SHADOW } from '@gamma-film/kit';

/** An app window: a rounded white card with a title bar (`title`, and `tab` as a browser tab when given). */
export const Win: React.FC<{ x: number; y: number; w: number; h: number; title?: string; tab?: string; url?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w, h, title, tab, url, style, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 14, background: C.white, boxShadow: `${SHADOW}, 0 0 0 1px ${C.edge}`, overflow: 'hidden', fontFamily: FONT, ...style }}>
    <div style={{ height: 40, display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', background: '#f2f1ee', borderBottom: `1px solid ${C.edge}` }}>
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{ width: 11, height: 11, borderRadius: 6, background: c, flex: 'none' }} />)}
      {tab ? (
        <div style={{ marginLeft: 12, height: 30, marginTop: 10, padding: '0 16px', display: 'flex', alignItems: 'center', background: C.white, borderRadius: '9px 9px 0 0', fontSize: 16, fontWeight: 600, color: C.ink }}>{tab}</div>
      ) : (
        <span style={{ marginLeft: 10, fontSize: 16, color: '#6b6860', fontWeight: 500, whiteSpace: 'nowrap' }}>{title}</span>
      )}
      {url && <div style={{ marginLeft: 10, flex: 1, height: 24, borderRadius: 12, background: C.white, border: `1px solid ${C.edge}`, fontSize: 13, color: C.muted, display: 'flex', alignItems: 'center', padding: '0 12px', fontFamily: MONO }}>{url}</div>}
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 40, bottom: 0 }}>{children}</div>
  </div>
);

/** The arrow pointer, its tip at (x, y). */
export const Pointer: React.FC<{ x: number; y: number; scale?: number; opacity?: number }> = ({ x, y, scale = 1, opacity = 1 }) => (
  <svg width={28 * scale} height={36 * scale} viewBox="0 0 28 36" style={{ position: 'absolute', left: x - 3 * scale, top: y - 2 * scale, opacity, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.25))' }}>
    <path d="M3 2 L3 28 L10 21 L15 33 L20 31 L15 19 L25 19 Z" fill="#fff" stroke="#1a1a18" strokeWidth={2} strokeLinejoin="round" />
  </svg>
);

/** A folder glyph. */
export const FolderGlyph: React.FC<{ size: number; color?: string }> = ({ size, color = '#e8a020' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M2.5 6.5a2 2 0 0 1 2-2h4.6l2 2.2h8.4a2 2 0 0 1 2 2v9.8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill={color} opacity={0.9} />
    <path d="M2.5 9h19v9.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill={color} />
  </svg>
);

/** A file's glyph by its name: PDF, LaTeX, BibTeX, Markdown, a picture, else a page marked with its extension. */
export const FileGlyph: React.FC<{ name: string; size: number }> = ({ name, size }) => {
  const ext = name.split('.').pop() || '';
  if (ext === 'pdf') return <FormatIcon kind="pdf" size={size} />;
  if (ext === 'tex') return <FormatIcon kind="latex" size={size} />;
  if (ext === 'bib') return <FormatIcon kind="bibtex" size={size} />;
  if (ext === 'md') return <FormatIcon kind="markdown" size={size} />;
  if (ext === 'png') return <FormatIcon kind="image" size={size} />;
  const tone = ext === 'csv' ? '#2f9e44' : ext === 'py' ? '#2563eb' : C.muted;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#fff" stroke={C.ink} strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M14 2v6h6" fill="none" stroke={C.ink} strokeWidth={1.4} strokeLinejoin="round" />
      <rect x={5} y={13} width={14} height={7} rx={1.5} fill={tone} />
      <text x={12} y={18.4} textAnchor="middle" fontSize={5.2} fontWeight={700} fill="#fff" fontFamily="Inter, Arial">{ext.toUpperCase()}</text>
    </svg>
  );
};

/** A chip (an icon and a name) carried along a quadratic curve from a to b as u goes 0 → 1, with an optional label. */
export const Flight: React.FC<{ a: [number, number]; b: [number, number]; u: number; lift?: number; children: React.ReactNode; label?: string; tone?: string }> = ({ a, b, u, lift = 120, children, label, tone = C.amber }) => {
  if (u <= 0 || u >= 1) return null;
  const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
  const cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - lift;
  const x = (1 - e) ** 2 * a[0] + 2 * (1 - e) * e * cx + e * e * b[0];
  const y = (1 - e) ** 2 * a[1] + 2 * (1 - e) * e * cy + e * e * b[1];
  const o = Math.min(1, u * 6, (1 - u) * 6);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily: FONT }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 12, background: C.white, boxShadow: '0 10px 24px rgba(30,30,28,0.18), 0 0 0 1px rgba(30,30,28,0.08)', fontSize: 20, fontWeight: 600, color: C.ink, whiteSpace: 'nowrap' }}>{children}</div>
      {label && <div style={{ padding: '3px 12px', borderRadius: 10, background: tone, color: '#fff', fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap' }}>{label}</div>}
    </div>
  );
};

/** Lines of placeholder text: grey bars of varied length. */
export const Lines: React.FC<{ n: number; w: number; gap?: number; h?: number; seed?: number; color?: string }> = ({ n, w, gap = 14, h = 6, seed = 1, color = '#dcd9d1' }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap }}>
    {Array.from({ length: n }, (_, i) => (
      <div key={i} style={{ height: h, borderRadius: h / 2, background: color, width: i === n - 1 ? w * 0.55 : w * (0.82 + 0.18 * Math.abs(Math.sin(seed * 7 + i * 3.1))) }} />
    ))}
  </div>
);
