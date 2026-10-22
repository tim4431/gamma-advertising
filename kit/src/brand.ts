// Brand tokens: design/brand/tokens.json in the Gamma repo, plus the README demos' card edge.
export const C = {
  paper: '#f6f4ef',
  ink: '#1a1a18',
  plate: '#1e1e1c',
  amber: '#e8a020',
  amberSoft: 'rgba(232,160,32,0.18)',
  warm: '#eeebe4',
  muted: '#7a7870',
  edge: '#e3e0d8',
  highlight: '#fde68a',
  white: '#ffffff',
};
// Chinese falls through Inter to Noto Sans SC (a system font here), then Microsoft YaHei (every Windows): named, and
// before Segoe UI, so Han glyphs and full-width punctuation (，？) are Chinese, not Japanese or Latin
export const FONT = 'Inter, "Noto Sans SC", "Microsoft YaHei", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const MONO = '"Cascadia Code", Consolas, "SF Mono", Menlo, monospace';
export const SHADOW = '0 24px 48px rgba(30,30,28,0.14), 0 3px 8px rgba(30,30,28,0.06)';
