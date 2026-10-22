// F7 translate in place: page 2 of the curated paper (Fig. 1 and its
// caption in view) is redrawn in Simplified Chinese with the viewer's 文A
// button (zoom column, left), the figure's artwork untouched; a second click
// hides the translation and the English page is back.
//
// Translation goes through Microsoft's free service (the default "Translate
// with" when there is no AI connection; no key). The account's target
// language is set to zh-CN through its prefs profile before the app loads
// (the en-US browser would otherwise default it to English). The same page
// is translated once off camera first (the server keeps an in-memory cache
// of translated paragraphs), then the reader reloads, so the on-camera
// redraw does not wait on the network; both durations land in `verified`.
//
// Runs Gamma's isolated e2e backend (free port, throwaway data dir) over a
// private build: set GAMMA_E2E_DIST to gamma/artifacts/readme-media/dist.
// Writes footage/f7-translate/{frames/, timing.json, final.png,
// translated.png, contact.png} (failure.png on failure).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { VIEW, RETINA, launchRetina, startCapture, addCursor, CURATED } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '../../footage/f7-translate');
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const PYTHON = path.join(GAMMA, 'backend/venv/Scripts/python.exe');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'translated.png', 'timing.json', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });

const LANG = process.env.F7_LANG || 'zh-CN';
const LANG_LABEL = { 'zh-CN': '中文（简体）', de: 'Deutsch' }[LANG];
const PAGE_NO = 2;
const pageId = CURATED.atoms;
// Fig. 1 (panels a–d) on page 2, as fractions of the page box; and inside
// panel a, a stretch of the atom-array artwork that carries no text label
// (the pixel check that the figure is untouched).
const FIG = { x: 0.062, y: 0.058, w: 0.88, h: 0.382 };
const ART = { x: 0.29, y: 0.08, w: 0.25, h: 0.16 };
const LANDED_MS = 600; // .pdfTransPara.landed's fade-in (app.css)

const round = b => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
const sub = (p, f) => round({ x: p.x + f.x * p.width, y: p.y + f.y * p.height, width: f.w * p.width, height: f.h * p.height });
const xywh = b => ['x', 'y', 'width', 'height'].map(k => b[k]);

const server = new Server();
let browser, context, page, capture;
try {
  await server.start();
  server.manage('create-user', 'media-demo', 'isolated-media-only');
  const account = await new Account(server, 'media-demo', 'isolated-media-only').login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  await account.api('/api/prefs/profile', { method: 'PATCH', body: { set: { translateLang: LANG } } });
  const { translate_engines: engines = [], models = [] } = await account.api('/api/ai/models');
  if (models.length || !engines.some(e => e.id === 'engine:microsoft')) throw new Error(`Expected only the free engine: ${JSON.stringify({ engines, models: models.length })}`);

  browser = await launchRetina();
  context = await account.context(browser, RETINA);
  await context.addInitScript(() => localStorage.setItem('gamma-ink-tools', ''));
  await addCursor(context);
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const marks = {}, framing = {}, verified = { lang: LANG, engine: 'engine:microsoft' };

  const pageSel = `[data-page="${PAGE_NO}"]`;
  // Open the paper with page 2's top at the top of the reader, Notes docked.
  async function openAtPage() {
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    if (await chatClose.isVisible()) await chatClose.click();
    if (!await page.getByRole('button', { name: 'Close Notes', exact: true }).isVisible()) throw new Error('Notes is not docked open');
    await page.evaluate(sel => {
      const v = document.querySelector('.pdfViewer'), p = document.querySelector(sel);
      v.scrollTop += p.getBoundingClientRect().top - v.getBoundingClientRect().top - 8;
    }, pageSel);
    await page.locator(`${pageSel} .textLayer span`).first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    const btn = page.locator('button[aria-label="Translate"]');
    const title = await btn.getAttribute('title');
    if (!title.startsWith(`Translate this page into ${LANG_LABEL}`)) throw new Error(`The button offers: ${title}`);
    // One element through every state (its label changes with the state).
    const handle = await btn.elementHandle();
    await handle.evaluate(b => { window.__tbtn = b; });
    verified.buttonTitle = title;
    return handle;
  }

  // Off camera: translate the page once (fills the server's cache).
  let btn = await openAtPage();
  const tw = performance.now();
  await btn.click();
  await page.waitForFunction(() => window.__tbtn.getAttribute('aria-label') === 'Hide translation', null, { timeout: 120000 });
  verified.prewarmMs = Math.round(performance.now() - tw);
  verified.prewarmParagraphs = await page.locator(`${pageSel} .pdfTransText`).count();
  btn = await openAtPage();
  if (await page.locator('.pdfTransLayer').count()) throw new Error('The reload kept a translation');

  const viewer = page.locator('.pdfViewer').first();
  const pb = await page.locator(pageSel).boundingBox();
  const vb = await viewer.boundingBox();
  framing.translate_button = round(await btn.boundingBox());
  framing.page = round({ x: pb.x, y: Math.max(pb.y, vb.y), width: pb.width, height: Math.min(pb.y + pb.height, vb.y + vb.height) - Math.max(pb.y, vb.y) });
  framing.figure = sub(pb, FIG);
  framing.figure_artwork = sub(pb, ART);
  framing.pdf = round(vb);
  framing.notes = await page.getByRole('button', { name: 'Close Notes', exact: true }).evaluate(el => {
    const b = el.closest('.dockSlot').getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  });

  // Page-side log, per animation frame (wall-clock ms): the translation
  // layer's paragraphs on page 2 — all, with final text, pending/shimmering.
  await page.evaluate(sel => {
    window.__f7 = [];
    const tick = () => {
      const p = document.querySelector(sel);
      window.__f7.push([Date.now(), p.querySelectorAll('.pdfTransPara').length, p.querySelectorAll('.pdfTransText').length,
        p.querySelectorAll('.pdfTransPending').length, !!p.querySelector('.pdfTransLayer'), window.__tbtn.getAttribute('aria-label')]);
      window.__f7raf = requestAnimationFrame(tick);
    };
    tick();
  }, pageSel);

  let pointer = [560, 700];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(800);
  capture = await startCapture(page, path.join(OUT, 'frames'));
  const at = () => Math.round(capture.clock() * 1000) / 1000;
  const clockBase = Date.now() - capture.clock() * 1000;
  const toClock = ms => Math.round(ms - clockBase) / 1000;
  async function motion(points, duration, ease = true) {
    const t0 = performance.now(), n = Math.ceil(duration / 16);
    for (let i = 1; i <= n; i++) {
      let u = i / n;
      if (ease) u = u * u * (3 - 2 * u);
      const p = u * (points.length - 1), j = Math.min(points.length - 2, Math.floor(p)), f = p - j;
      pointer = points[j].map((v, k) => v + (points[j + 1][k] - v) * f);
      await page.mouse.move(...pointer);
      const remaining = t0 + duration * i / n - performance.now();
      if (remaining > 0) await page.waitForTimeout(remaining);
    }
  }
  const glide = (to, ms) => motion([pointer, to], ms);
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); };
  const bb = framing.translate_button, bc = [bb.x + bb.width / 2, bb.y + bb.height / 2];

  // 1. The English page.
  marks.start = at();
  await page.waitForTimeout(600);

  // 2. To the 文A button and click: the page redraws in Chinese.
  marks.pointer_move = at();
  await motion([pointer, [300, 600], bc], 900);
  await page.waitForTimeout(220);
  marks.translate_click = at();
  const clicked = Date.now();
  await press();
  await page.waitForFunction(() => window.__tbtn.getAttribute('aria-label') === 'Hide translation', null, { timeout: 60000 });
  await page.waitForTimeout(50);
  let log = await page.evaluate(() => window.__f7);
  const after = log.filter(s => s[0] >= clicked);
  const first = after.find(s => s[1] > 0);
  const full = after.find(s => s[2] > 0 && s[3] === 0 && s[2] === s[1]);
  if (!first || !full) throw new Error('The translation log has no redraw');
  marks.translating = toClock(first[0]);
  marks.page_redrawn = toClock(full[0] + LANDED_MS);
  verified.redrawMs = full[0] - clicked;
  verified.redrawWithFadeMs = full[0] + LANDED_MS - clicked;
  verified.paragraphs = full[2];
  // Off the button, a little way into the margin; hold on the Chinese page.
  await page.waitForTimeout(250);
  await glide([bc[0] + 30, bc[1] + 120], 500);
  const texts = await page.locator(`${pageSel} .pdfTransText`).allTextContents();
  const cjk = texts.join('').match(/[一-鿿]/g)?.length || 0;
  verified.cjkChars = cjk;
  verified.translatedSample = texts.filter(s => s.length > 20).slice(0, 2).map(s => s.slice(0, 50));
  if (LANG.startsWith('zh') && cjk < 500) throw new Error(`Only ${cjk} CJK characters in the translation layer`);
  const holdUntil = performance.now() + Math.max(0, 1500 - (at() - marks.page_redrawn) * 1000);
  await page.waitForTimeout(Math.max(0, holdUntil - performance.now()));
  marks.translated_hold_end = at();

  // 3. Click again: the translation hides, the English page is back.
  await glide(bc, 500);
  await page.waitForTimeout(200);
  marks.toggle_back = at();
  const clicked2 = Date.now();
  await press();
  await page.waitForFunction(() => window.__tbtn.getAttribute('aria-label') === 'Show translation', null, { timeout: 5000 });
  await page.waitForTimeout(100);
  log = await page.evaluate(() => window.__f7);
  const back = log.find(s => s[0] >= clicked2 && !s[4]);
  if (!back) throw new Error('The translation layer stayed after the toggle');
  marks.original_shown = toClock(back[0]);
  await page.waitForTimeout(150);
  await glide([560, 700], 800);
  await page.waitForTimeout(900);
  marks.end = at();
  await capture.stop(); capture = null;
  await page.evaluate(() => cancelAnimationFrame(window.__f7raf));
  await page.screenshot({ path: path.join(OUT, 'final.png') });
  // Off camera: the translation shown again, for the record.
  await btn.click();
  await page.waitForFunction(() => window.__tbtn.getAttribute('aria-label') === 'Hide translation');
  await page.mouse.move(560, 700);
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(OUT, 'translated.png') });

  // Pixel checks on the captured frames: Fig. 1a's label-free artwork is
  // identical before the click and on the translated page, while the page's
  // text below the figure changed, and the toggle restored the original.
  const textBox = round({ x: pb.x + 0.06 * pb.width, y: pb.y + 0.47 * pb.height, width: 0.88 * pb.width, height: 0.12 * pb.height });
  const pixelCheck = (t0, t1) => JSON.parse(execFileSync(PYTHON, ['-c', `
import json, os, sys, bisect
from PIL import Image, ImageChops, ImageStat
d = sys.argv[1]; t0, t1 = float(sys.argv[2]), float(sys.argv[3]); boxes = json.loads(sys.argv[4])
fj = json.load(open(os.path.join(d, 'frames.json'))); ts = [f['t'] for f in fj['frames']]
def frame(t): return Image.open(os.path.join(d, fj['frames'][max(0, bisect.bisect_right(ts, t) - 1)]['file'])).convert('L')
a, b = frame(t0), frame(t1); out = {}
for k, (x, y, w, h) in boxes.items():
    c = (int(x * 2), int(y * 2), int((x + w) * 2), int((y + h) * 2))
    diff = ImageChops.difference(a.crop(c), b.crop(c))
    out[k] = {'meanDiff': round(ImageStat.Stat(diff).mean[0], 3), 'changedFrac': round(diff.point(lambda v: 255 if v > 24 else 0).histogram()[255] / (diff.width * diff.height), 4)}
print(json.dumps(out))
`, path.join(OUT, 'frames'), String(t0), String(t1), JSON.stringify({
    artwork: xywh(framing.figure_artwork), figure: xywh(framing.figure), text: xywh(textBox),
  })], { encoding: 'utf8' }));
  const px = pixelCheck(marks.translate_click - 0.05, marks.translated_hold_end - 0.05);
  // (The pointer rests at the same spot at the start and the end.)
  const pxBack = pixelCheck(marks.start + 0.3, marks.end - 0.05);
  verified.pixels = { translatedVsOriginal: px, backVsOriginal: pxBack };
  if (px.artwork.changedFrac > 0.001) throw new Error(`Fig. 1a artwork changed: ${JSON.stringify(px.artwork)}`);
  if (px.text.changedFrac < 0.02) throw new Error(`The text region did not change: ${JSON.stringify(px.text)}`);
  if (pxBack.text.changedFrac > 0.001) throw new Error(`The toggle did not restore the original: ${JSON.stringify(pxBack.text)}`);
  verified.toggledBack = true;
  if (errors.length) throw new Error(errors.join('\n'));

  for (const [k, v] of Object.entries(marks).sort((a, b) => a[1] - b[1])) { delete marks[k]; marks[k] = v; }
  const times = [marks.start + 0.3, marks.pointer_move + 0.5, marks.translate_click, marks.translating + 0.02,
    (marks.translating + marks.page_redrawn) / 2, marks.page_redrawn, marks.translated_hold_end - 0.1,
    marks.toggle_back, marks.original_shown + 0.1, marks.end - 0.05];
  execFileSync(PYTHON, [path.resolve(HERE, '../../../../tools/frames-sheet.py'), path.join(OUT, 'frames'), '--times', times.map(t => t.toFixed(3)).join(','),
    '--out', path.join(OUT, 'contact.png'), '--cols', '5', '--w', '576'], { stdio: 'inherit' });
  const { width, height, scale } = VIEW;
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
  console.log(JSON.stringify({ marks, framing, verified }, null, 1));
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  if (capture) await capture.stop().catch(() => {});
  if (context) await context.close();
  if (browser) await browser.close();
  await server.stop();
}
