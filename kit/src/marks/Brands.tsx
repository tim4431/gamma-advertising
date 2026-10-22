import React from 'react';
import { Img } from 'remotion';
import zotero from '../../assets/brand/zotero.png';
import brands from '../data/brands.json';
import { C, FONT } from '../brand';

// Third-party marks, as Gamma ships them (tools/gen-brands.py): Simple Icons (CC0) for Notion, Obsidian,
// Logseq, OpenAI; Zotero's official app icon; the gammapdf.com download-button paths for the platforms.
// Brand names and marks belong to their owners; here they name the apps and platforms Gamma works with.
type Mark = { d: string; color: string; viewBox: string };
const B = brands as Record<string, Mark>;

export type AppName = 'zotero' | 'chatgpt' | 'obsidian' | 'notion' | 'logseq';
// light tiles: white, a fine ring, the mark in its brand colour
const RING = '#e3e2de';
const TILE: Record<AppName, { bg: string; fg: string; mark?: string; ring?: string }> = {
  zotero: { bg: '#ffffff', fg: '', ring: RING },
  chatgpt: { bg: '#ffffff', fg: '#000000', mark: 'openai', ring: RING },
  obsidian: { bg: '#ffffff', fg: '#7c3aed', mark: 'obsidian', ring: RING },
  notion: { bg: '#ffffff', fg: '#000000', mark: 'notion', ring: RING },
  logseq: { bg: '#ffffff', fg: '#3d8a8a', mark: 'logseq', ring: RING },
};

/** An app's icon on its own rounded tile. */
export const AppTile: React.FC<{ app: AppName; size: number }> = ({ app, size }) => {
  const tile = TILE[app];
  const r = size * 0.23;
  if (app === 'zotero') return (
    <div style={{ width: size, height: size, borderRadius: r, background: tile.bg, boxShadow: `inset 0 0 0 ${Math.max(1, size * 0.03)}px ${tile.ring}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
      <Img src={zotero} style={{ width: size * 0.8, height: size * 0.8 }} />
    </div>
  );
  const m = B[tile.mark!];
  return (
    <div style={{ width: size, height: size, borderRadius: r, background: tile.bg, boxShadow: tile.ring ? `inset 0 0 0 ${Math.max(1, size * 0.03)}px ${tile.ring}` : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
      <svg width={size * 0.62} height={size * 0.62} viewBox={m.viewBox}><path d={m.d} fill={tile.fg} /></svg>
    </div>
  );
};

/** A platform mark (windows | apple | linux), one colour. */
export const PlatformMark: React.FC<{ name: 'windows' | 'apple' | 'linux'; size: number; color?: string }> = ({ name, size, color = C.ink }) => {
  const m = B[name];
  return <svg width={size} height={size} viewBox={m.viewBox}><path d={m.d} fill={color} /></svg>;
};

export type FormatName = 'pdf' | 'markdown' | 'bibtex' | 'latex' | 'image' | 'zip';
/** A file-type icon in the style of Gamma's own (shared/ui/Icons.jsx FileGlyph and MarkdownIcon). */
export const FormatIcon: React.FC<{ kind: FormatName; size: number }> = ({ kind, size }) => {
  const stroke = { fill: 'none', stroke: C.ink, strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const page = (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill={C.white} stroke={stroke.stroke} strokeWidth={1.5} strokeLinejoin="round" />
      <path d="M14 2v6h6" {...stroke} />
    </>
  );
  const stamp = (label: string, color: string) => (
    <>
      <rect x={6} y={12.5} width={12} height={6} rx={1.2} fill={color} />
      <text x={12} y={17.1} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#fff" fontFamily={FONT}>{label}</text>
    </>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'markdown' && (<><rect x={2} y={5} width={20} height={14} rx={2} {...stroke} /><path d="M5 15V9l3 3 3-3v6M17 9v6m-2-2 2 2 2-2" {...stroke} /></>)}
      {kind === 'pdf' && (<>{page}{stamp('PDF', '#d93025')}</>)}
      {kind === 'bibtex' && (<>{page}{stamp('BIB', '#2563eb')}</>)}
      {kind === 'zip' && (<>{page}<path d="M10 3v2h2V7h-2v2h2v2h-2" {...stroke} />{stamp('ZIP', '#6b6860')}</>)}
      {kind === 'latex' && (<><rect x={2} y={4} width={20} height={16} rx={2.5} {...stroke} /><text x={12} y={15.6} textAnchor="middle" fontSize={8.5} fontStyle="italic" fontFamily='"Cambria Math", "Times New Roman", serif' fill={C.ink}>∑x²</text></>)}
      {kind === 'image' && (<><rect x={3} y={4} width={18} height={16} rx={2} {...stroke} /><circle cx={9} cy={9.5} r={1.8} fill={C.amber} /><path d="M4 18l5-5 3 3 3-4 5 6" {...stroke} /></>)}
    </svg>
  );
};

/** Any single-colour mark from brands.json (e.g. github). */
export const BrandMark: React.FC<{ name: string; size: number; color?: string }> = ({ name, size, color }) => {
  const m = B[name];
  return <svg width={size} height={size} viewBox={m.viewBox}><path d={m.d} fill={color ?? m.color} /></svg>;
};
