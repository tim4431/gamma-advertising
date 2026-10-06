// F10 ipad-page: the "Rabi oscillations" notes page on an iPad held landscape
// (1194 x 834 CSS at 2x, touch, iPad Safari's desktop-class UA), Notes alone
// (a page without a PDF fills the centre; Chat is closed), interface 100%.
// A finger tap under the last equation starts a new block, `/note` opens the
// slash menu at "Handwritten note", a tap on it turns the block into a sheet
// of paper among the notes, and a real PEN (CDP Input.dispatchMouseEvent,
// pointerType 'pen', varying pressure) draws two axes and a Rabi curve,
// P(t) = A sin^2(wt/2) for 2.5 periods, on it (a pen draws on a sheet with
// the handwriting tools closed).
//
//   node tools/record/f10-ipad-page.mjs [--inspect]
//
// Env: GAMMA_E2E_DIST (a private frontend build), optional DEMO_EXPORT.
// Writes footage/f10-ipad-page/{frames/, timing.json, final.png}; timing.json
// last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  PROJECT, IPAD, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames,
  freehand, plain, bounds, pressures, watchErrors,
} from './f4-ipad-ink.mjs';

const OUT = path.join(PROJECT, 'footage/f10-ipad-page');
const INSPECT = process.argv.includes('--inspect');
// 100%: the iPad editing bar (a touch strip above the keyboard) takes the screen's
// foot, and at 110% or more the bare "/" menu (400 px tall at 125%) no longer fits
// under the new block's caret: it flips over the page and jumps back under the caret
// once "/note" filters it.
const UI_SCALE = process.env.F10_UI_SCALE || '1.0';
const TITLE = 'Rabi oscillations';
export const BLOCKS = [
  'A **two-level atom** driven on resonance undergoes ==Rabi oscillations==.',
  '$$H = \\frac{\\hbar\\Omega}{2}\\left(|e\\rangle\\langle g| + |g\\rangle\\langle e|\\right) - \\hbar\\Delta|e\\rangle\\langle e|$$',
  'Excited-state population, from the lecture slide:',
  '$$P_e(t)=\\frac{\\Omega^2}{\\Omega^2+\\Delta^2}\\sin^2\\left(\\frac{\\sqrt{\\Omega^2+\\Delta^2}}{2}t\\right)$$',
];
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');

const union = boxes => {
  boxes = boxes.filter(b => b && b.width + b.height > 0);
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return plain({ x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y });
};
const rectsOf = (page, selector) => page.locator(selector).evaluateAll(els => els.map(e => {
  const b = e.getBoundingClientRect();
  return { x: b.x, y: b.y, width: b.width, height: b.height };
}));

// Off camera, through the API: a notes page with the four blocks in order.
async function seed(account) {
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await account.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: BLOCKS.map(content => ({ content, children: [] })) } });
  const { block } = await account.api(`/api/blocks/${note.id}/subtree`);
  const got = (block.children || []).map(b => b.content);
  if (JSON.stringify(got) !== JSON.stringify(BLOCKS)) throw new Error(`Seeded blocks are ${JSON.stringify(got)}`);
  return note.id;
}

// The drawing, in CSS px, laid out in the sheet's visible part: an L of two
// axis strokes, then P(t) = A sin^2(wt/2), A = 0.8, over 2.5 periods from the
// origin, hand-plotted (a little wobble, Catmull-Rom smoothed).
function plot(paper, visibleBottom) {
  const top = Math.max(paper.y, 0) + 34;
  const h = Math.max(120, Math.min(215, visibleBottom - 60 - top));
  const x0 = paper.x + Math.round(paper.width * 0.11), y0 = top + h;          // the origin
  const w = Math.min(560, paper.width * 0.74);
  const yAxis = freehand([[x0 + 1, top - 4], [x0 + 2.2, top + h * 0.3], [x0 + 1.4, top + h * 0.66], [x0 - 0.6, y0 + 5]]);
  const xAxis = freehand([[x0 - 6, y0 + 0.5], [x0 + w * 0.3, y0 - 1.6], [x0 + w * 0.68, y0 - 0.4], [x0 + w + 16, y0 - 2.4]]);
  const n = 46, periods = 2.5, A = 0.8;
  const curve = freehand(Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, phase = periods * Math.PI * u;                          // wt/2 from 0 to 2.5 pi
    const p = A * Math.sin(phase) ** 2;
    return [x0 + 2 + u * (w - 12) + 1.1 * Math.sin(i * 2.1), y0 - 3 - p * h + 1.3 * Math.sin(i * 1.7 + 0.4) * (i ? 1 : 0)];
  }));
  return { yAxis, xAxis, curve, origin: [x0, y0], size: [w, h] };
}

// One stylus stroke through CDP: hover to the start, pen down, moves every
// 8 ms (120 Hz, an Apple Pencil's half rate) with a natural pressure (a quick
// rise, a slow swell and ease, a little tremor), pen up. The moves are sent
// on schedule without waiting for each one's round trip (Chromium acks a move
// at the next frame); the page reads them back as coalesced events.
const PEN = { pointerType: 'pen', tiltX: 22, tiltY: -14 };
async function penStroke(cdp, page, points, ms, { base = 0.5, swell = 0.12, seed = 0 } = {}) {
  const pressure = u => {
    const ramp = Math.min(1, u / 0.07) * Math.min(1, (1 - u) / 0.12);
    return +(0.16 + (base - 0.16 + swell * Math.sin(u * Math.PI * 1.3 + seed) + 0.03 * Math.sin(u * 29 + seed)) * (0.35 + 0.65 * ramp)).toFixed(3);
  };
  const at = u => { const f = u * (points.length - 1), j = Math.min(points.length - 2, Math.floor(f)), r = f - j;
    return [0, 1].map(k => points[j][k] + (points[j + 1][k] - points[j][k]) * r); };
  const [x, y] = points[0];
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0, force: 0, ...PEN });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1, force: pressure(0), ...PEN });
  const t0 = performance.now(), n = Math.ceil(ms / 8), sent = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n, [px, py] = at(u);
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'left', buttons: 1, force: pressure(u), ...PEN }));
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await Promise.all(sent);
  const [ex, ey] = points.at(-1);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ex, y: ey, button: 'left', buttons: 0, clickCount: 1, force: 0, ...PEN });
}
// The pen lifted, hovering on to the next stroke's start.
async function hover(cdp, page, from, to, ms) {
  const t0 = performance.now(), n = Math.max(1, Math.ceil(ms / 16)), sent = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = u * u * (3 - 2 * u);
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from[0] + (to[0] - from[0]) * e, y: from[1] + (to[1] - from[1]) * e - 6 * Math.sin(u * Math.PI),
      button: 'none', buttons: 0, force: 0, ...PEN }));
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await Promise.all(sent);
}

// The saved sheet and its ink groups once `ready(strokes)` holds.
async function savedSheet(account, pageId, ready, page) {
  let last;
  for (let i = 0; i < 80; i++) {
    const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
    const kids = block.children || [];
    const sheets = [];
    const walk = (b, sheet) => {
      if (b.properties?.sheet) { sheet = { block: b, groups: [] }; sheets.push(sheet); }
      else if (sheet && b.properties?.ink_url) sheet.groups.push(b);
      (b.children || []).forEach(c => walk(c, sheet));
    };
    kids.forEach(k => walk(k, null));
    if (sheets.length === 1) {
      const inks = [];
      for (const g of sheets[0].groups) inks.push(await account.api(g.properties.ink_url));
      const strokes = inks.flatMap(ink => ink.strokes || []);
      last = { kids, sheets, sheet: sheets[0].block, groups: sheets[0].groups, inks, strokes };
      if (ready(strokes)) return last;
    }
    await page.waitForTimeout(150);
  }
  throw new Error(`The sheet did not reach the expected state: ${JSON.stringify(last && { sheets: last.sheets.length, strokes: last.strokes.length })}`);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });
  const { server, account } = await startServer();
  const browser = await launchDevice(IPAD);
  let context, page, capture;
  try {
    const pageId = await seed(account);
    context = await deviceContext(browser, account, IPAD);
    await context.addInitScript(scale => { try { localStorage.setItem('gamma-ui-scale', scale); } catch {} }, UI_SCALE);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    await page.locator('.blockRow').filter({ hasText: 'two-level atom' }).first().waitFor({ timeout: 60000 });
    await checkWindow(page, IPAD);
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    if (await chatClose.isVisible()) {
      await chatClose.tap();                       // a finger, as on the iPad
      await page.waitForTimeout(400);
      if (await chatClose.isVisible()) await chatClose.evaluate(el => el.click());
      await chatClose.waitFor({ state: 'detached' });
    }
    await page.waitForFunction(() => document.querySelectorAll('.blockRendered .katex-display').length === 2);
    if (await page.locator('[data-page="1"]').count()) throw new Error('A PDF is showing');
    const uiScale = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim());
    if (+uiScale !== +UI_SCALE) throw new Error(`The interface size is ${uiScale}`);
    await page.waitForTimeout(1500);
    const framing = {};
    const rows = page.locator('.blockRow');
    if (await rows.count() !== 4) throw new Error(`The page shows ${await rows.count()} blocks`);
    framing.equations = union(await rectsOf(page, '.blockRow'));
    framing.katex = (await rectsOf(page, '.blockRendered .katex-display .katex-html')).map(plain);
    const tail = page.locator('.notesTail').first();
    framing.tail = plain(await tail.boundingBox());
    framing.notes = plain(await page.locator('.blockRow').first().evaluate(el => (el.closest('.dockSlot') || el.closest('.dockWindow') || el.closest('main') || document.body).getBoundingClientRect()));
    const last = framing.katex.at(-1);
    // The tap: just under the last equation, at its left edge, in the tail zone.
    const tapAt = [Math.round(framing.equations.x + 90), Math.round(framing.tail.y + Math.min(18, framing.tail.height / 2))];
    if (INSPECT) {
      await page.screenshot({ path: path.join(OUT, 'inspect-start.png') });
      console.log(JSON.stringify({ framing, tapAt, last }));
    }

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const t0 = Date.now();
    const at = () => capture ? capture.clock() : (Date.now() - t0) / 1000;
    const seen = {}, marks = {};
    async function when(name, fn, timeout = 6000) {
      const s = performance.now();
      while (performance.now() - s < timeout) {
        if (await fn()) return (seen[name] = at());
        await page.waitForTimeout(12);
      }
      throw new Error(`Timed out waiting for ${name}`);
    }
    await page.waitForTimeout(120);
    marks.start = at();
    await page.waitForTimeout(500);

    // 1. A finger tap under the last equation: a new empty block, editing.
    marks.tap = at();
    await page.touchscreen.tap(...tapAt);
    await when('new_block', async () => await rows.count() === 5 && await page.locator('.blockEditorCm .cm-content').count() === 1);
    framing.new_block = plain(await page.locator('.blockRow').nth(4).boundingBox());
    await page.waitForTimeout(180);

    // 2. /note: the slash menu at "Handwritten note"; a tap on it makes the block a sheet.
    marks.type_start = at();
    await page.keyboard.type('/', { delay: 0 });
    await when('slash_open', () => page.locator('.slashMenu').isVisible());
    framing.slash_open = plain(await page.locator('.slashMenu').boundingBox());
    await page.keyboard.type('note', { delay: 62 });
    const item = page.locator('.slashMenu .slashMenuItem.selected');
    await when('slash_menu', async () => (await item.count()) && (await item.locator('.slashMenuLabel').innerText()) === 'Handwritten note');
    framing.slash_menu = plain(await page.locator('.slashMenu').boundingBox());
    framing.slash_item = plain(await item.boundingBox());
    for (const k of ['slash_open', 'slash_menu']) if (framing[k].y < framing.new_block.y + framing.new_block.height - 30) throw new Error(`The ${k} menu opened above the caret: ${JSON.stringify({ menu: framing[k], block: framing.new_block })}`);
    await page.waitForTimeout(320);
    const ib = framing.slash_item;
    marks.pick = at();
    await page.touchscreen.tap(Math.round(ib.x + Math.min(90, ib.width * 0.3)), Math.round(ib.y + ib.height / 2));
    const sheet = page.locator('.noteSheet .nbSheet').first();
    await when('sheet', () => sheet.isVisible());
    await page.waitForTimeout(250);
    framing.sheet = plain(await sheet.boundingBox());
    if (INSPECT) await page.screenshot({ path: path.join(OUT, 'inspect-sheet.png') });

    // 3. The pen on the sheet: the axes, then the curve.
    const paper = framing.sheet;
    const visibleBottom = Math.min(IPAD.height, paper.y + paper.height * 0.7);
    if (visibleBottom - paper.y < 200) throw new Error(`Only ${(visibleBottom - paper.y).toFixed(0)} px of the sheet are on screen`);
    const drawing = plot(paper, visibleBottom);
    framing.plot = { origin: drawing.origin.map(v => +v.toFixed(1)), size: drawing.size.map(v => +v.toFixed(1)) };
    const cdp = await context.newCDPSession(page);
    await hover(cdp, page, [drawing.yAxis[0][0] + 60, drawing.yAxis[0][1] - 40], drawing.yAxis[0], 90);
    marks.draw_start = at();
    await penStroke(cdp, page, drawing.yAxis, 270, { base: 0.5, swell: 0.08, seed: 0.3 });
    await hover(cdp, page, drawing.yAxis.at(-1), drawing.xAxis[0], 70);
    await penStroke(cdp, page, drawing.xAxis, 330, { base: 0.48, swell: 0.08, seed: 1.1 });
    await hover(cdp, page, drawing.xAxis.at(-1), drawing.curve[0], 130);
    await penStroke(cdp, page, drawing.curve, 1150, { base: 0.52, swell: 0.12, seed: 2.0 });
    marks.draw_end = at();
    await when('ink_drawn', () => page.evaluate(() => document.querySelectorAll('.noteSheet .inkLayer path').length >= 3), 3000);
    await hover(cdp, page, drawing.curve.at(-1), [drawing.curve.at(-1)[0] + 50, drawing.curve.at(-1)[1] - 70], 120);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: IPAD.width - 4, y: 4, button: 'none', buttons: 0, pointerType: 'pen' }).catch(() => {});
    await cdp.detach();
    framing.ink = union(await rectsOf(page, '.noteSheet .inkLayer path'));
    framing.ink_points = bounds([...drawing.yAxis, ...drawing.xAxis, ...drawing.curve]);
    if (INSPECT) {
      await page.screenshot({ path: path.join(OUT, 'inspect-ink.png') });
      console.log(JSON.stringify({ seen, marks, framing }));
      return;
    }

    // 4. Hold, then stop.
    const holdUntil = marks.draw_end + 1.0;
    while (at() < holdUntil + 0.15) await page.waitForTimeout(20);
    const stopped = at();
    const frames = await capture.stop(); capture = null;
    // A DOM change shows in the first captured frame at or after it.
    const frameAt = t => +(frames.find(f => f.t >= t)?.t ?? t).toFixed(3);
    for (const k of ['new_block', 'slash_open', 'slash_menu', 'sheet']) marks[k] = frameAt(seen[k]);
    for (const k of ['start', 'tap', 'type_start', 'pick', 'draw_start', 'draw_end']) marks[k] = +marks[k].toFixed(3);
    marks.end = +Math.min(stopped, holdUntil).toFixed(3);
    if (marks.end - marks.draw_end < 1.0 - 1e-6) throw new Error('The final hold is short');
    if (frames.at(-1).t < marks.end - 0.2) throw new Error(`The last frame is at ${frames.at(-1).t}`);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: the four seeded blocks, then one sheet holding the
    // three pen strokes; after a reload the equations and the strokes render.
    const saved = await savedSheet(account, pageId, s => s.length === 3, page);
    const contents = saved.kids.map(b => b.content);
    if (JSON.stringify(contents.slice(0, 4)) !== JSON.stringify(BLOCKS)) throw new Error(`Saved blocks are ${JSON.stringify(contents)}`);
    if (saved.kids.length !== 5 || saved.kids[4].id !== saved.sheet.id) throw new Error(`The sheet is not the 5th top-level block (${saved.kids.length} blocks)`);
    if (!saved.strokes.every(s => s.pen === true && s.ch === 'xypt')) throw new Error('A stroke is not a pen stroke with pressure');
    await page.reload();
    await page.locator('.blockRow').filter({ hasText: 'two-level atom' }).first().waitFor({ timeout: 60000 });
    await page.waitForFunction(() => document.querySelectorAll('.blockRendered .katex-display').length === 2);
    await page.waitForFunction(() => document.querySelectorAll('.noteSheet .inkLayer path').length === 3, null, { timeout: 15000 });
    const meta = checkFrames(path.join(OUT, 'frames'), IPAD);
    const verified = {
      pageId, title: TITLE, blocks: contents.slice(0, 4).length, blocksMatch: true, katex: 2,
      sheetBlock: saved.sheet.id, sheetPaper: saved.sheet.properties.sheet, inkGroups: saved.groups.length,
      strokes: saved.strokes.length, pen: true, channels: 'xypt', space: saved.inks[0]?.space,
      pressure: saved.strokes.map(pressures), reload: true, strokesAfterReload: 3, katexAfterReload: 2,
      uiScale: +uiScale, frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'iPad landscape: the notes page alone, full width (no PDF, Chat closed)',
    };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: IPAD.width, height: IPAD.height, scale: IPAD.scale,
      marks, framing, verified }, null, 2));
    console.log('F10 recorded:', JSON.stringify(marks), JSON.stringify({ ...verified, sheetPaper: undefined, pressure: undefined }));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
    await server.stop();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
