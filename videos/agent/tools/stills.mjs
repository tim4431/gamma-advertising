// Stills of the film at given times, bundled once: a check of the picture without a render.
//
//   node tools/stills.mjs [--comp Agent169-en] [--scale 0.5] 3.2 10.5 30 ...   ->  out/stills/<comp>-<t>.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const FILM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(FILM, 'remotion', 'package.json'));
const { bundle } = await import(pathToFileURL(require.resolve('@remotion/bundler')).href);
const { renderStill, selectComposition } = await import(pathToFileURL(require.resolve('@remotion/renderer')).href);

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); if (i < 0) return fallback; const v = args[i + 1]; args.splice(i, 2); return v; };
const comp = opt('--comp', 'Agent169-en');
const scale = Number(opt('--scale', '0.5'));
const times = args.map(Number);
const out = path.join(FILM, 'out', 'stills');
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(FILM, 'remotion', 'src', 'index.ts'), publicDir: path.join(FILM, 'remotion', 'public') });
const composition = await selectComposition({ serveUrl, id: comp, inputProps: {} });
for (const t of times) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps));
  const file = path.join(out, `${comp}-${t.toFixed(2)}.png`);
  await renderStill({ composition, serveUrl, frame, output: file, scale, inputProps: composition.defaultProps });
  console.log(file);
}
