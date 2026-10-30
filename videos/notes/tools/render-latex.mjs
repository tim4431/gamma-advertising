// The generalized Rabi formula as KaTeX renders it in Gamma (Gamma's own KaTeX build, from its frontend's
// node_modules), on a transparent ground at 4x: the covers' typeset half of "handwriting → LaTeX".
//
//   node tools/render-latex.mjs   # writes design/bilibili/latex-rabi.png
//
// Env: GAMMA_ROOT (default: the checkout beside this repo).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FILM = fileURLToPath(new URL('../', import.meta.url));
const GAMMA = path.resolve(process.env.GAMMA_ROOT || path.join(FILM, '../../../gamma'));
const require = createRequire(path.join(GAMMA, 'frontend/package.json'));
const { chromium } = require('playwright');
const KATEX = path.join(GAMMA, 'frontend/node_modules/katex/dist');
// The LaTeX the n3-latex take's model writes (tools/record/n3-latex.mjs).
const LATEX = 'P_e(t)=\\frac{\\Omega^2}{\\Omega^2+\\Delta^2}\\,\\sin^2\\!\\left(\\frac{\\sqrt{\\Omega^2+\\Delta^2}}{2}\\,t\\right)';
const OUT = path.join(FILM, 'design/bilibili/latex-rabi.png');

const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="${pathToFileURL(path.join(KATEX, 'katex.min.css')).href}">
<script src="${pathToFileURL(path.join(KATEX, 'katex.min.js')).href}"></script>
<style>html,body{margin:0;background:transparent}#m{display:inline-block;white-space:nowrap;padding:8px 14px;font-size:96px;color:#1e1e1c}#m .katex-display{margin:0}</style>
<div id="m"></div>
<script>katex.render(${JSON.stringify(LATEX)}, document.getElementById('m'), { displayMode: true, throwOnError: true });</script>`;
const page_ = path.join(FILM, 'out/latex-rabi.html');
fs.mkdirSync(path.dirname(page_), { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(page_, html);
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 4, viewport: { width: 2600, height: 800 } });
await page.goto(pathToFileURL(page_).href);
await page.evaluate(() => document.fonts.ready);
await page.locator('#m').screenshot({ path: OUT, omitBackground: true });
const box = await page.locator('#m').boundingBox();
await browser.close();
console.log(OUT, box.width.toFixed(0), 'x', box.height.toFixed(0), 'CSS px');
