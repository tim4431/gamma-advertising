// F1 highlight-to-block: select a phrase in the curated paper, highlight it,
// type an inline equation into the new annotation, scroll the PDF away, then
// click the annotation so the reader jumps back to the highlight.
//
// Runs Gamma's isolated e2e backend (free port, throwaway data dir) over a
// private build: set GAMMA_E2E_DIST to gamma/artifacts/readme-media/dist.
// Writes footage/f1-highlight/{frames/, timing.json, final.png} (failure.png
// on failure).
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { VIEW, RETINA, launchRetina, startCapture, addCursor, CURATED } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '../../footage/f1-highlight');
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json']) fs.rmSync(path.join(OUT, f), { force: true });

const HIGHLIGHT = 'robust quantum information storage';
const NOTE = process.env.F1_NOTE || 'Decay: $N(t)=N_0 e^{-\\Gamma t}$';
const pageId = CURATED.atoms;

const server = new Server();
let browser, context, page, capture;
try {
  await server.start();
  server.manage('create-user', 'media-demo', 'isolated-media-only');
  const account = await new Account(server, 'media-demo', 'isolated-media-only').login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  // Wheel steps land as they are sent (time-paced below); Chromium's own
  // wheel animation would stretch the 0.7 s scroll to ~2 s.
  browser = await launchRetina({ args: ['--disable-smooth-scrolling'] });
  context = await account.context(browser, RETINA);
  await context.addInitScript(() => localStorage.setItem('gamma-ink-tools', ''));
  await addCursor(context);
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const marks = {}, framing = {}, verified = {};

  await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
  await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
  const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
  if (await chatClose.isVisible()) await chatClose.click();
  const notesClose = page.getByRole('button', { name: 'Close Notes', exact: true });
  if (!await notesClose.isVisible()) throw new Error('Notes is not docked open');
  const viewer = page.locator('.pdfViewer').first();
  framing.pdf = await viewer.boundingBox();
  framing.notes = await notesClose.evaluate(el => {
    const b = el.closest('.dockSlot').getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  });

  // Cursor resting in the page, below the abstract's last lines.
  let pointer = [880, 640];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1500);
  const span = page.locator('[data-page="1"] .textLayer span').filter({ hasText: HIGHLIGHT }).first();
  const phraseBox = () => span.evaluate((el, phrase) => {
    const text = el.firstChild, i = text.textContent.indexOf(phrase);
    const r = document.createRange();
    r.setStart(text, i); r.setEnd(text, i + phrase.length);
    const box = r.getBoundingClientRect();
    return { x: box.x, y: box.y, width: box.width, height: box.height };
  }, HIGHLIGHT);
  const b = await phraseBox();
  framing.sentence = b;
  const hlBefore = await page.locator('[data-hl-id]').evaluateAll(es => es.map(e => e.dataset.hlId));

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const at = () => Math.round(capture.clock() * 1000) / 1000;

  // Time-paced pointer samples (record-ink.mjs): smooth on any machine.
  async function motion(points, duration, ease = false) {
    const t0 = performance.now();
    const n = Math.ceil(duration / 16);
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
  const glide = (to, ms = 320) => motion([pointer, to], ms, true);
  // Poll each frame until `fn` holds; returns the capture time it first held.
  async function when(fn, what, timeout = 8000) {
    const t0 = performance.now();
    while (performance.now() - t0 < timeout) {
      if (await fn()) return at();
      await page.waitForTimeout(16);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }

  // 1. The paper at its first view.
  marks.start = at();
  await page.waitForTimeout(800);

  // 2. Drag-select the phrase (a double-press drag selects whole words).
  marks.select_start = at();
  await glide([b.x + 10, b.y + b.height / 2], 600);
  await page.waitForTimeout(200);
  await page.mouse.down({ clickCount: 2 });
  await motion([pointer, [b.x + b.width - 10, b.y + b.height / 2]], 700);
  await page.mouse.up();
  const selected = (await page.evaluate(() => window.getSelection()?.toString()))?.trim();
  if (selected !== HIGHLIGHT) throw new Error(`Text drag selected "${selected}"`);
  const color = page.locator('.plainTip .colorBtn').first();
  await color.waitFor();
  framing.tip = await page.locator('.plainTip').boundingBox();
  await page.waitForTimeout(350);
  const cb = await color.boundingBox();
  await glide([cb.x + cb.width / 2, cb.y + cb.height / 2], 420);
  await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
  const newHl = () => page.locator('[data-hl-id]').evaluateAll((es, before) =>
    es.map(e => e.dataset.hlId).find(id => !before.includes(id)) || null, hlBefore);
  marks.highlight_done = await when(newHl, 'the yellow highlight');
  const hlId = await newHl();
  const row = page.locator('.blockRow').filter({ has: page.locator('.blockQuote', { hasText: HIGHLIGHT }) }).first();
  marks.block_appear = await when(() => row.isVisible(), 'the annotation block');

  // 3. The new annotation opens focused: type the equation straight away
  // (clicking into it would jump the reader). $ and { auto-pair, and their
  // closers type over, so typing the plain string gives exactly NOTE.
  const editor = page.locator('.blockEditorCm .cm-content');
  await editor.waitFor();
  if (!await editor.evaluate(el => el.contains(document.activeElement))) throw new Error('The new annotation is not focused');
  const eb = await editor.boundingBox();
  await glide([Math.min(eb.x + eb.width * 0.8, 1400), eb.y + eb.height + 90], 450);
  marks.type_start = at();
  await page.keyboard.type(NOTE, { delay: 45 });
  marks.eq_typed = at();
  const typed = await page.evaluate(() => {
    const el = document.querySelector('.blockEditorCm .cm-content');
    return el?.cmView?.view?.state.doc.toString() ?? [...el.querySelectorAll('.cm-line')].map(l => l.textContent).join('\n');
  });
  if (typed !== NOTE) throw new Error(`The editor holds ${JSON.stringify(typed)}, not ${JSON.stringify(NOTE)}`);
  // Escape is not the note editor's exit (it only closes popups): like a
  // user, click into the paper's blank margin, which commits the note and
  // renders the math; the scroll-away starts from there.
  await page.waitForTimeout(300);
  await glide([210, 560], 520);
  await page.waitForTimeout(120);
  await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
  const katex = row.locator('.blockRendered .katex').first();
  marks.eq_rendered = await when(() => katex.isVisible(), 'the rendered equation');
  if (Math.abs((await phraseBox()).y - b.y) > 2) throw new Error('The reader scrolled while annotating');
  framing.note = await row.boundingBox();
  framing.katex = await katex.boundingBox();
  await page.waitForTimeout(1000);

  // 4. Scroll the PDF away: ~1.5 pages, eased, time-paced wheel steps.
  const pageH = (await page.locator('[data-page="1"]').boundingBox()).height;
  const total = pageH * 1.5, ms = 700, n = Math.ceil(ms / 16);
  // The page logs, every animation frame, when the highlight is in view
  // (wall-clock ms), so the marks come from what was drawn.
  const hlSel = `[data-hl-id="${hlId}"]`;
  await page.evaluate(sel => {
    const v = document.querySelector('.pdfViewer');
    window.__f1 = [];
    const tick = () => {
      const h = document.querySelector(sel)?.getBoundingClientRect(), r = v.getBoundingClientRect();
      window.__f1.push([Date.now(), v.scrollTop, !!h && h.height > 0 && h.top >= r.top && h.bottom <= r.bottom]);
      window.__f1raf = requestAnimationFrame(tick);
    };
    tick();
  }, hlSel);
  const clockBase = Date.now() - capture.clock() * 1000;
  const toClock = ms => Math.round(ms - clockBase) / 1000;
  // Wheel events go straight to DevTools, each sent on schedule without
  // waiting for the previous one's round trip (Playwright's mouse.wheel
  // waits, and stretched 0.7 s to 1.5 s).
  const cdp = await context.newCDPSession(page);
  marks.scroll_start = at();
  const t0 = performance.now(), sent = [];
  let done = 0;
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = u * u * (3 - 2 * u), dy = Math.round(total * e - done);
    done += dy;
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pointer[0], y: pointer[1], deltaX: 0, deltaY: dy }));
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await Promise.all(sent);
  const hl = page.locator(hlSel).first();
  const inView = async () => {
    const [h, v] = [await hl.boundingBox(), await viewer.boundingBox()];
    return h && v && h.y >= v.y && h.y + h.height <= v.y + v.height && h.x >= v.x && h.x + h.width <= v.x + v.width;
  };
  await when(async () => !await inView(), 'the highlight to leave the view', 3000);
  await page.waitForTimeout(150);
  let log = await page.evaluate(() => window.__f1);
  const moving = log.filter((s, i) => i && s[1] !== log[i - 1][1]);
  marks.scroll_end = toClock(moving.at(-1)[0]);
  marks.scrolled_away = toClock(log.find(s => s[0] >= moving[0][0] && !s[2])[0]);
  await page.waitForTimeout(500);

  // 5. Click the annotation's text ("Decay"): a press on a highlight's card
  // jumps the reader to it.
  const word = await row.locator('.blockRendered').evaluate(el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = walker.nextNode());) {
      const i = t.textContent.indexOf('Decay');
      if (i < 0) continue;
      const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 5);
      const b = r.getBoundingClientRect();
      return { x: b.x, y: b.y, width: b.width, height: b.height };
    }
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, width: Math.min(60, b.width), height: b.height };
  });
  await glide([word.x + word.width * 0.55, word.y + word.height / 2], 650);
  await page.waitForTimeout(200);
  marks.click_block = at();
  const pressed = Date.now();
  await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up();
  await when(inView, 'the reader to jump back to the highlight');
  await page.waitForTimeout(700);
  log = await page.evaluate(() => { cancelAnimationFrame(window.__f1raf); return window.__f1; });
  const after = log.filter(s => s[0] >= pressed);
  marks.jump_done = toClock(after.find(s => s[2])[0]);
  const settle = after.filter((s, i) => i && s[1] !== after[i - 1][1]).at(-1);
  marks.jump_settled = settle ? toClock(settle[0]) : marks.jump_done;
  framing.jumped = await hl.boundingBox();
  await page.waitForTimeout(800);
  marks.end = at();
  await capture.stop(); capture = null;
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // Verify off camera: the annotation with the equation persisted.
  const find = node => node?.properties?.highlight_id === hlId || node?.highlight_id === hlId ? node
    : (node?.children || []).map(find).find(Boolean);
  let saved;
  for (let i = 0; i < 40 && saved?.content?.trim() !== NOTE; i++) {
    if (i) await page.waitForTimeout(250);
    saved = find((await account.api(`/api/blocks/${pageId}/subtree`)).block);
  }
  if (!saved) throw new Error('No saved block carries the new highlight');
  if (saved.content?.trim() !== NOTE) throw new Error(`Saved annotation is ${JSON.stringify(saved.content)}`);
  await page.reload();
  await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
  await page.locator(`[data-hl-id="${hlId}"]`).first().waitFor({ state: 'attached' });
  await row.locator('.blockRendered .katex').first().waitFor();
  Object.assign(verified, { highlightId: hlId, blockId: saved.id, content: saved.content, typed,
    reload: true, katexAfterReload: true, highlightAfterReload: true });
  if (errors.length) throw new Error(errors.join('\n'));
  const { width, height, scale } = VIEW;
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
  console.log(JSON.stringify({ marks, verified }, null, 1));
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  if (capture) await capture.stop().catch(() => {});
  if (context) await context.close();
  if (browser) await browser.close();
  await server.stop();
}
