// N2 ntb-ipad: a Notability note shared to Gamma on an iPad held landscape
// (1194 x 834 CSS at 2x, touch, iPad Safari's desktop-class UA), interface
// 100%. The iPad app's host contract is stubbed (window.gammaNative with
// openFiles, and the files / fileData / fileDone replies): the take opens on
// the library, then the .ntb arrives as a file shared to the app does
// (filesOpened), and the web app's own opened-files path opens the Notability
// review. Import; the note opens: its handwriting, shapes and photos on
// sheets of paper. The tool strip's eraser takes out strokes under a real PEN
// (CDP, pointerType 'pen'); a finger selects a photo and turns it by its
// rotate handle.
//
//   node tools/record/n2-ntb-ipad.mjs [--inspect]
//
// Env: GAMMA_ROOT, GAMMA_E2E_DIST; NTB_FILE (default: Gamma's test sample).
// Writes footage/n2-ntb-ipad/{frames/, timing.json, final.png}; timing.json
// last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, GAMMA, IPAD, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  plain, boxOf, union, freehand, penStroke, penHover, fingerDrag, takeClock, settleMarks,
} from './lib.mjs';

const OUT = path.join(PROJECT, 'footage/n2-ntb-ipad');
const INSPECT = process.argv.includes('--inspect');
const NTB = path.resolve(process.env.NTB_FILE || path.join(GAMMA, 'backend/tests/samples/notability/NTB Note Apr 26, 2026.ntb'));
const bytes = fs.readFileSync(NTB);
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

// The iPad app's user script, as Bridge.swift declares it, holding no file
// until __share() hands it one (OpenedFiles, then filesOpened).
function hostStub({ name, size }) {
  let held = [];
  window.gammaNative = { platform: 'ipad', version: '0.2.0', openFiles: true, queue: [],
    receive(msg) { return new Promise((resolve, reject) => this.queue.push({ msg, resolve, reject })); } };
  const handler = { postMessage: async (msg) => {
    if (msg.type === 'files') return { files: held };
    if (msg.type === 'fileData') return held.some(f => f.id === msg.id) ? { data: await window.__hostChunk(msg.offset) } : {};
    if (msg.type === 'fileDone') { held = held.filter(f => f.id !== msg.id); return {}; }
    return {};
  } };
  Object.defineProperty(window, 'webkit', { value: { messageHandlers: { gamma: handler } }, configurable: false });
  window.__share = () => { held = [{ id: 'shared-1', name, size, type: '' }]; return window.gammaNative.receive({ type: 'filesOpened' }); };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png']) fs.rmSync(path.join(OUT, f), { force: true });
  const { server, account } = await startServer();
  const browser = await launchDevice(IPAD);
  let context, page, capture;
  try {
    await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
    context = await deviceContext(browser, account, IPAD);
    await context.exposeBinding('__hostChunk', (_src, offset) => bytes.subarray(offset, offset + 2 * 1024 * 1024).toString('base64'));
    await context.addInitScript(hostStub, { name: path.basename(NTB), size: bytes.length });
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?ws=${account.ws}`);
    await page.getByText('Sketchbook', { exact: true }).first().waitFor({ timeout: 60000 });
    await checkWindow(page, IPAD);
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    if (await chatClose.isVisible()) {
      await chatClose.tap();
      await page.waitForTimeout(400);
      if (await chatClose.isVisible()) await chatClose.evaluate(el => el.click());
      await chatClose.waitFor({ state: 'detached' });
    }
    await page.waitForTimeout(1200);
    await shot(page, '0-library');

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { at, when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = {};
    await page.waitForTimeout(120);
    mark('start');
    await page.waitForTimeout(600);

    // 1. The .ntb is shared to Gamma: the Notability review opens on its own.
    mark('share');
    await page.evaluate(() => window.__share());
    const dialog = page.getByRole('dialog');
    const importBtn = page.getByRole('button', { name: 'Import to library', exact: true });
    await when('review', async () => await importBtn.isVisible() && await importBtn.isEnabled(), 30000);
    framing.dialog = await boxOf(dialog);
    await shot(page, '1-review');
    await page.waitForTimeout(1100);
    mark('import_tap');
    await importBtn.tap();
    const doneBtn = page.getByRole('button', { name: 'Done', exact: true });
    await when('summary', () => doneBtn.isVisible(), 60000);
    const summary = await dialog.first().innerText();
    await shot(page, '2-summary');
    await page.waitForTimeout(1100);
    await doneBtn.tap();
    await dialog.first().waitFor({ state: 'detached' });
    await page.waitForTimeout(300);

    // 2. Open the note from the library.
    const row = page.getByText(/^TEST Note|Note Apr/).first();
    mark('open_tap');
    await row.tap();
    await page.waitForTimeout(250);
    if (!(await page.locator('.noteSheet, .nbSheet').count())) await row.dblclick().catch(() => {});
    await when('note_shown', async () => (await page.locator('.nbSheet').count()) > 0, 20000);
    await page.waitForTimeout(1500);
    await shot(page, '3-note');
    // 3. The notebook view: the sheets as pages.
    const nbBtn = page.getByRole('button', { name: /^Notebook/ }).first();
    mark('notebook_tap');
    await nbBtn.tap();
    await page.waitForTimeout(1800);
    await shot(page, '4-notebook');
    // 4. The tool strip, then the eraser.
    mark('tools_tap');
    await page.getByRole('button', { name: 'Handwriting tools', exact: true }).tap();
    await page.waitForTimeout(900);
    await shot(page, '5-strip');
    const strip = await page.locator('[aria-label="Markup tools"] button, [aria-label="Markup tools"] [role=button]').evaluateAll(els => els.map(e => [e.getAttribute('aria-label') || e.title || e.textContent.trim(), e.className, e.getAttribute('aria-pressed')]));
    if (INSPECT) fs.writeFileSync(path.join(OUT, 'inspect-strip.json'), JSON.stringify(strip, null, 1));
    const sheet = page.locator('.nbSheet').first();
    framing.sheet = await boxOf(sheet);
    framing.strip = await boxOf(page.locator('[aria-label="Markup tools"]'));
    mark('eraser_tap');
    await page.getByRole('button', { name: /^Eraser/ }).tap();
    // Chromium focuses a tapped button, and the strip shows a focused button's tip at once; iPad Safari focuses no
    // button on a tap, so it shows none: blur, as on the device.
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(500);
    // The green wavy line under the title: where its ink is, read off the page's SVG paths.
    const paths = await page.locator('.nbSheet .inkLayer path').evaluateAll(els => els.map(e => {
      const b = e.getBoundingClientRect();
      return { x: b.x, y: b.y, width: b.width, height: b.height, stroke: getComputedStyle(e).stroke, fill: getComputedStyle(e).fill };
    }));
    if (INSPECT) fs.writeFileSync(path.join(OUT, 'inspect-paths.json'), JSON.stringify(paths.filter(p => p.y < 260 && p.width > 100), null, 1));
    const sb = framing.sheet;
    const wave = paths.filter(p => p.y > sb.y + 110 && p.y < sb.y + 160 && p.x < sb.x + 120 && p.width > 250).sort((a, b) => b.y - a.y)[0];
    if (!wave) throw new Error('The green wavy line is not where it was');
    framing.erased = plain(wave);
    const cy = wave.y + wave.height / 2;
    const sweep = freehand([[wave.x - 14, cy + 2], [wave.x + wave.width * 0.35, cy - 3], [wave.x + wave.width * 0.7, cy + 3], [wave.x + wave.width + 14, cy - 1]]);
    const before = await page.locator('.nbSheet .inkLayer path').count();
    const cdp = await context.newCDPSession(page);
    await penHover(cdp, page, [sweep[0][0] + 40, sweep[0][1] - 50], sweep[0], 160);
    mark('eraser_start');
    await penStroke(cdp, page, sweep, 900, { base: 0.4 });
    await when('erased', async () => await page.locator('.nbSheet .inkLayer path').count() < before, 4000);
    await penHover(cdp, page, sweep.at(-1), [sweep.at(-1)[0] + 60, sweep.at(-1)[1] - 80], 160);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: IPAD.width - 4, y: 4, button: 'none', buttons: 0, pointerType: 'pen' }).catch(() => {});
    await shot(page, '6-erased');
    await page.waitForTimeout(700);

    // 5. Close the strip; a finger selects the photo and turns it by its rotate handle.
    mark('close_tap');
    await page.getByRole('button', { name: 'Close the markup tools', exact: true }).tap();
    await page.waitForTimeout(500);
    const photo = page.locator('.nbSheet .pagePicture').first();
    framing.picture = await boxOf(photo);
    const pb = framing.picture;
    mark('picture_tap');
    await page.touchscreen.tap(Math.round(pb.x + pb.width * 0.45), Math.round(pb.y + pb.height * 0.55));
    await when('picture_selected', () => page.locator('.pagePicture.selected').count().then(n => n > 0), 3000);
    await page.waitForTimeout(400);
    await shot(page, '7-selected');
    const handles = await page.locator('.pictureHandle, .inkTransformHandle').evaluateAll(els => els.map(e => {
      const b = e.getBoundingClientRect();
      return { label: e.getAttribute('aria-label') || e.title, cls: e.className, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }));
    if (INSPECT) fs.writeFileSync(path.join(OUT, 'inspect-handles.json'), JSON.stringify(handles, null, 1));
    const rot = handles.find(h => /rotat|turn/i.test(h.label + ' ' + h.cls));
    if (!rot) throw new Error('No rotate handle: ' + JSON.stringify(handles));
    const c = [pb.x + pb.width / 2, pb.y + pb.height / 2];
    const turn = -14 * Math.PI / 180;
    const r0 = [rot.x - c[0], rot.y - c[1]];
    const arc = Array.from({ length: 9 }, (_, i) => { const a = turn * i / 8;
      return [c[0] + r0[0] * Math.cos(a) - r0[1] * Math.sin(a), c[1] + r0[0] * Math.sin(a) + r0[1] * Math.cos(a)]; });
    mark('rotate_start');
    await fingerDrag(cdp, page, arc[0], arc.at(-1), 900, { curve: 0 });
    await cdp.detach();
    await page.waitForTimeout(150);
    seen.rotated = at();
    await shot(page, '8-rotated');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing, summary,
        buttons: await page.locator('button[aria-label]').evaluateAll(els => els.filter(e => e.offsetParent).map(e => e.getAttribute('aria-label'))) }, null, 1));
      return;
    }

    // 6. Hold on the turned photo, then stop.
    const holdUntil = seen.rotated + 1.6;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    if (frames.at(-1).t < final.end - 0.2) throw new Error(`The last frame is at ${frames.at(-1).t}`);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: one imported page; fewer strokes than the import
    // brought; the photo saved at its new turn; both after a reload.
    const { children: libraryPages = [] } = await account.api('/api/blocks/root/children');
    const pageId = libraryPages.find(p => p.properties?.notability_import || /Note Apr/.test(p.title || p.content || ''))?.id;
    if (!pageId) throw new Error('The imported page is not in the library');
    const imported = +(summary.match(/([\d,]+) strokes/)?.[1] || '0').replace(/,/g, '');
    const saved = async () => {
      const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
      const inks = [], pictures = [];
      const walk = b => { if (b.properties?.ink_url) inks.push(b.properties.ink_url); if (b.properties?.picture) pictures.push(b.properties.picture); (b.children || []).forEach(walk); };
      walk(block);
      let strokes = 0;
      for (const url of inks) strokes += ((await account.api(url)).strokes || []).length;
      return { title: block.content, strokes, pictures };
    };
    let state;
    for (let i = 0; i < 60; i++) {
      state = await saved();
      if (state.strokes < imported && state.pictures.some(p => Math.abs(p.angle + 14) < 3)) break;
      await page.waitForTimeout(200);
    }
    if (!(state.strokes < imported)) throw new Error(`The erase was not saved: ${state.strokes} of ${imported} strokes`);
    const turned = state.pictures.find(p => Math.abs(p.angle + 14) < 3);
    if (!turned) throw new Error(`No picture saved at about -14 degrees: ${JSON.stringify(state.pictures.map(p => p.angle))}`);
    await page.reload();
    await page.locator('.nbSheet .pagePicture').first().waitFor({ timeout: 60000 });
    const after = await saved();
    if (after.strokes !== state.strokes) throw new Error('The strokes changed across the reload');
    const meta = checkFrames(path.join(OUT, 'frames'), IPAD);
    const verified = {
      ntb: path.basename(NTB), pageId, title: state.title, importedStrokes: imported, strokesAfterErase: state.strokes,
      pictures: state.pictures.length, turnedTo: turned.angle, reload: true,
      frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'iPad landscape: the library, the Notability review, then the note in its notebook view with Notes beside it',
    };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: IPAD.width, height: IPAD.height, scale: IPAD.scale,
      marks: final, framing, verified }, null, 2));
    console.log('N2 recorded:', JSON.stringify(final), JSON.stringify(verified));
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
