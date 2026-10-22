// F5 picture widget: on a full-width notes page ("Rydberg arrays — reading
// notes", interface size 130%), a screenshot of Fig. 1c, d is pasted with a
// real Ctrl+V into a new note block; a click in the page's blank margin
// commits the note, and the picture's right grip is dragged inward to size it,
// then nudged back out a little.
//
// The figure comes from the curated paper itself: page 2 of its PDF (fetched
// from the server after the import) is rendered off camera with the backend's
// pypdfium2 and cropped to panels c and d. It goes onto the page's clipboard
// as image/png (navigator.clipboard.write, clipboard permissions granted), and
// Ctrl+V pastes it the way a person would.
//
// Runs Gamma's isolated e2e backend (free port, throwaway data dir) over a
// private build: set GAMMA_E2E_DIST to gamma/artifacts/readme-media/dist.
// Writes footage/f5-picture/{frames/, timing.json, final.png, contact.png}
// (failure.png on failure).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { VIEW, RETINA, launchRetina, startCapture, addCursor, clipboardImage, CURATED } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '../../footage/f5-picture');
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const PYTHON = path.join(GAMMA, 'backend/venv/Scripts/python.exe');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });

const TITLE = 'Rydberg arrays — reading notes';
const NOTES = ['**Transport keeps coherence**',
  'Moving the entangled pairs 110 µm leaves the parity fringes unchanged (Fig. 1c, d).'];
// The pasted screenshot's pixel width: it lands at this size (CSS px), and the
// drag brings it down to about half, where its pixels are ~2 per CSS px.
const FIG_W = 1100;
const SHRINK = 280;   // the right grip's inward travel (the width changes by twice this)
const NUDGE = 30;     // the second, outward adjustment
// Panels c and d on page 2, in PDF points (left, top, right, bottom).
const CROP = [310, 219, 567, 352];

const round = b => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
const union = boxes => {
  boxes = boxes.filter(Boolean);
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return round({ x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y });
};

const server = new Server();
let browser, context, page, capture;
try {
  await server.start();
  server.manage('create-user', 'media-demo', 'isolated-media-only');
  const account = await new Account(server, 'media-demo', 'isolated-media-only').login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');

  // The figure, off camera: the paper's own PDF, page 2, panels c and d.
  const paper = await account.api(`/api/blocks/${CURATED.atoms}`);
  const pdfUrl = paper.properties?.source_url;
  if (!pdfUrl) throw new Error('The curated paper has no PDF');
  const pdfRes = await account.api(pdfUrl.split('?')[0], { raw: true });
  if (!pdfRes.ok) throw new Error(`GET ${pdfUrl}: ${pdfRes.status}`);
  const pdfPath = path.join(server.dir, 'paper.pdf'), figPath = path.join(server.dir, 'fig1cd.png');
  fs.writeFileSync(pdfPath, Buffer.from(await pdfRes.arrayBuffer()));
  execFileSync(PYTHON, ['-c', `
import sys, pypdfium2 as pdfium
from PIL import Image, ImageOps
src, out, w = sys.argv[1], sys.argv[2], int(sys.argv[3]); box = [float(v) for v in sys.argv[4:8]]
s = 6
im = pdfium.PdfDocument(src)[1].render(scale=s).to_pil().convert('RGB').crop([round(v * s) for v in box])
x0, y0, x1, y1 = ImageOps.invert(im.convert('L')).point(lambda v: 255 if v > 40 else 0).getbbox()
p = 4 * s
im = im.crop((max(0, x0 - p), max(0, y0 - p), min(im.width, x1 + p), min(im.height, y1 + p)))
im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out)
`, pdfPath, figPath, String(FIG_W), ...CROP.map(String)]);
  const FIGURE = fs.readFileSync(figPath).toString('base64');

  // The notes page, its two notes already written.
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  for (const content of NOTES) await account.api('/api/blocks', { method: 'POST', body: { parent_id: note.id, content } });

  browser = await launchRetina();
  context = await account.context(browser, RETINA);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.base });
  // The notes are the story: a 130% interface size (Settings → Appearance).
  await context.addInitScript(() => { try { localStorage.setItem('gamma-ui-scale', '1.3'); } catch {} });
  await addCursor(context);
  // Over a resize grip the system pointer is ew-resize (the grip's CSS); the
  // screencast has no pointer, so the drawn one takes that shape there too.
  await context.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const ew = document.createElement('div');
      ew.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M1.8 13l6-5.6v3.4h10.4V7.4l6 5.6-6 5.6v-3.4H7.8v3.4z" '
        + 'fill="#16181d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      ew.style.cssText = 'position:fixed;z-index:2147483647;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;'
        + 'pointer-events:none;display:none;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.35))';
      document.body.appendChild(ew);
      document.addEventListener('pointermove', e => {
        const arrow = document.querySelector('#__fakecur svg');
        const on = !!e.target.closest?.('.mdResizeGrip');
        ew.style.display = on ? 'block' : 'none';
        ew.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
        if (arrow) arrow.style.visibility = on ? 'hidden' : '';
      }, true);
    });
  });
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const marks = {}, framing = {}, verified = {};

  await page.goto(`${server.base}/?page=${note.id}&ws=${account.ws}`);
  const rows = page.locator('.blockRow');
  await rows.nth(1).waitFor({ timeout: 30000 });
  const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
  if (await chatClose.isVisible()) await chatClose.click();
  await page.waitForTimeout(800);

  // Off camera: open a new note under the sentence (click its end, then
  // Shift+Enter, Gamma's default "new note" key), the caret waiting in it.
  const sentence = rows.nth(1).locator('.blockRendered');
  const sb = await sentence.boundingBox();
  await page.mouse.click(sb.x + sb.width - 4, sb.y + sb.height / 2);
  await page.locator('.blockEditorCm .cm-content').waitFor();
  await page.keyboard.press('End');
  await page.keyboard.press('Shift+Enter');
  await rows.nth(2).waitFor();
  await page.waitForFunction(() => {
    const ed = document.querySelector('.blockEditorCm .cm-content');
    return ed && ed.querySelector('.cm-placeholder') && ed.contains(document.activeElement);
  });
  const newRow = page.locator('.blockRowWrap').nth(2);
  const blockId = await newRow.getAttribute('data-block-id');
  if (!blockId) throw new Error('The new note has no block id');
  const picRow = page.locator(`.blockRowWrap[data-block-id="${blockId}"]`);
  await clipboardImage(page, FIGURE);
  let pointer = [1330, 620];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1200);

  // Page-side watcher, wall-clock ms per animation frame: when the pasted
  // picture has loaded and has a size (the recorder waits on it; the mark
  // itself is read from the captured frames below), and when the editor has
  // closed onto the rendered picture (the `rendered` mark).
  await page.evaluate(id => {
    const seen = window.__f5 = {};
    const tick = () => {
      const img = document.querySelector(`.blockRowWrap[data-block-id="${id}"] img.mdImg`);
      if (!seen.picture && img && img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().height > 0) seen.picture = Date.now();
      if (seen.picture && !seen.rendered && document.querySelector(`.blockRowWrap[data-block-id="${id}"] .mdImgFrame`) && !document.querySelector('.blockEditorCm')) seen.rendered = Date.now();
      window.__f5raf = requestAnimationFrame(tick);
    };
    tick();
  }, blockId);

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const at = () => Math.round(capture.clock() * 1000) / 1000;
  const clockBase = Date.now() - capture.clock() * 1000;
  const toClock = ms => Math.round(ms - clockBase) / 1000;

  // Time-paced pointer samples: `fn(u)` gives the point at eased progress u.
  async function motionFn(fn, duration, ease = true) {
    const t0 = performance.now(), n = Math.ceil(duration / 16);
    for (let i = 1; i <= n; i++) {
      let u = i / n;
      if (ease) u = u * u * (3 - 2 * u);
      pointer = fn(u);
      await page.mouse.move(...pointer);
      const remaining = t0 + duration * i / n - performance.now();
      if (remaining > 0) await page.waitForTimeout(remaining);
    }
  }
  const glide = (to, ms = 500) => { const from = pointer; return motionFn(u => from.map((v, k) => v + (to[k] - v) * u), ms); };
  async function when(fn, what, timeout = 8000) {
    const t0 = performance.now();
    while (performance.now() - t0 < timeout) {
      if (await fn()) return at();
      await page.waitForTimeout(16);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); };

  // 1. The two notes, the caret in the new one, the pointer resting.
  marks.start = at();
  await page.waitForTimeout(600);

  // 2. Ctrl+V: the clipboard's picture uploads and lands in the note.
  marks.paste = at();
  await page.keyboard.press('Control+V');
  await page.waitForFunction(() => window.__f5.picture, null, { timeout: 15000 });
  const inEditor = await page.locator(`.blockRowWrap[data-block-id="${blockId}"] .blockEditorCm .cmImgWidget img.mdImg`).count() === 1;
  framing.picture_pasted = round(await picRow.locator('img.mdImg').boundingBox());
  await page.waitForTimeout(700);

  // A click on the page's blank space commits the note: the picture renders
  // with its grips. (Below the last note would start a new one, Notion-style,
  // so the blank strip above the first note it is.)
  const labelsBottom = await page.locator('.categoryFrontmatter').first().evaluate(el => el.getBoundingClientRect().bottom);
  const firstTop = (await rows.first().boundingBox()).y;
  const commitAt = [1310, Math.round((labelsBottom + firstTop) / 2)];
  framing.commit_point = { x: commitAt[0], y: commitAt[1] };
  const blank = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.className, commitAt);
  if (blank !== 'sidebar') throw new Error(`The commit click would land on ${blank}`);
  await glide(commitAt, 550);
  await page.waitForTimeout(120);
  marks.commit_click = at();
  await press();
  await page.waitForFunction(() => window.__f5.rendered, null, { timeout: 8000 });
  marks.rendered = toClock(await page.evaluate(() => window.__f5.rendered));
  if (await page.locator('.blockEditorCm').count()) throw new Error('The note editor is still open');
  const frame = picRow.locator('.mdImgFrame');
  const img = frame.locator('img.mdImg');
  const grip = frame.locator('.mdResizeGrip.right');
  await page.waitForTimeout(350);
  const p0 = await img.boundingBox();
  framing.picture_initial = round(p0);
  if (Math.abs(p0.width - FIG_W) > 1) throw new Error(`The picture landed ${p0.width} px wide, not ${FIG_W}`);

  // 3. Onto the right grip, then drag it inward. The picture keeps its top;
  // the pointer follows the grip, which sits at the picture's mid-height.
  const g0 = await grip.boundingBox();
  framing.handle_start = round(g0);
  const aspect = p0.height / p0.width;
  const gripAt = w => [p0.x + p0.width / 2 + w / 2, p0.y + w * aspect / 2];
  await glide(gripAt(p0.width), 650);
  await page.waitForTimeout(250);
  const opacity = await grip.evaluate(el => getComputedStyle(el).opacity);
  if (!(Number(opacity) > 0.5)) throw new Error(`The grip is not showing (opacity ${opacity})`);
  marks.resize_start = at();
  await page.mouse.down();
  await page.waitForTimeout(60);
  const w1 = p0.width - 2 * SHRINK;
  await motionFn(u => gripAt(p0.width + (w1 - p0.width) * u), 850);
  await page.waitForTimeout(60);
  const dragged = (await img.boundingBox()).width;
  await page.mouse.up();
  marks.resize_end = at();
  await page.waitForTimeout(450);

  // A second, smaller adjustment: a little wider again.
  const p1 = await img.boundingBox();
  framing.picture_first = round(p1);
  const g1 = await grip.boundingBox();
  const gripAt1 = w => [p1.x + p1.width / 2 + w / 2, p1.y + w * aspect / 2];
  if (Math.hypot(pointer[0] - (g1.x + g1.width / 2), pointer[1] - (g1.y + g1.height / 2)) > 12) await glide(gripAt1(p1.width), 200);
  marks.adjust_start = at();
  await page.mouse.down();
  await page.waitForTimeout(60);
  const w2 = p1.width + 2 * NUDGE;
  await motionFn(u => gripAt1(p1.width + (w2 - p1.width) * u), 450);
  await page.waitForTimeout(60);
  const finalW = Math.round((await img.boundingBox()).width);
  framing.handle = round(await grip.boundingBox());
  await page.mouse.up();
  marks.adjust_end = at();

  // 4. The pointer eases off the picture; hold on the sized figure.
  await page.waitForTimeout(250);
  await glide([1300, 760], 600);
  await when(async () => Math.round((await img.boundingBox()).width) === finalW, 'the picture to keep its new width', 3000);
  framing.picture = round(await img.boundingBox());
  framing.block = round(await picRow.locator('.blockRow').boundingBox());
  const rowBoxes = await rows.evaluateAll(rs => rs.map(r => { const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }));
  const titleBox = await page.evaluate(title => {
    const el = [...document.querySelectorAll('input, textarea, h1, h2, h3, [contenteditable]')]
      .find(e => (e.value ?? e.textContent).trim() === title);
    const b = el?.getBoundingClientRect();
    return b ? { x: b.x, y: b.y, width: b.width, height: b.height } : null;
  }, TITLE);
  framing.notes = union([...rowBoxes, titleBox]);
  framing.title = round(titleBox);
  await page.waitForTimeout(1200);
  marks.end = at();
  await capture.stop(); capture = null;
  await page.evaluate(() => cancelAnimationFrame(window.__f5raf));
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // When the picture shows: the first captured frame with the figure's dark
  // lines inside the box it was pasted into (the image's load event runs a
  // frame or two ahead of the screen).
  const shown = execFileSync(PYTHON, ['-c', `
import json, os, sys
from PIL import Image
d, t0 = sys.argv[1], float(sys.argv[2]); x, y, w, h = [float(v) * 2 for v in sys.argv[3:7]]
for f in json.load(open(os.path.join(d, 'frames.json')))['frames']:
    if f['t'] < t0: continue
    im = Image.open(os.path.join(d, f['file'])).convert('L').crop((int(x), int(y), int(x + w), int(y + h))).reduce(4)
    hist = im.histogram()
    if sum(hist[:100]) > 0.005 * im.width * im.height: print(f['t']); break
`, path.join(OUT, 'frames'), String(marks.paste), ...['x', 'y', 'width', 'height'].map(k => String(framing.picture_pasted[k]))], { encoding: 'utf8' }).trim();
  if (!shown) throw new Error('No captured frame shows the pasted picture');
  marks.picture_visible = Math.round(Number(shown) * 1000) / 1000;

  // Verify off camera: the block keeps the picture at the dragged width
  // (Obsidian-style `![|width](url)` in its markdown), also after a reload.
  let saved;
  for (let i = 0; i < 40; i++) {
    if (i) await page.waitForTimeout(250);
    const { block } = await account.api(`/api/blocks/${note.id}/subtree`);
    saved = (block.children || []).find(c => c.id === blockId);
    if (saved && new RegExp(`^!\\[\\|${finalW}\\]\\(/api/uploads/[^)]+\\.png\\)$`).test(saved.content.trim())) break;
  }
  const m = /^!\[\|(\d+)\]\((\/api\/uploads\/[^)]+)\)$/.exec(saved?.content?.trim() || '');
  if (!m || Number(m[1]) !== finalW) throw new Error(`Saved picture block is ${JSON.stringify(saved?.content)}, expected width ${finalW}`);
  const upload = await account.api(m[2], { raw: true });
  if (!upload.ok) throw new Error(`The uploaded picture does not load: ${upload.status}`);
  await page.reload();
  const reImg = page.locator(`.blockRowWrap[data-block-id="${blockId}"] img.mdImg`);
  await reImg.waitFor();
  await page.waitForFunction(id => {
    const i = document.querySelector(`.blockRowWrap[data-block-id="${id}"] img.mdImg`);
    return i && i.complete && i.naturalWidth > 0;
  }, blockId);
  const after = await reImg.evaluate(i => ({ attr: i.getAttribute('width'), width: i.getBoundingClientRect().width, natural: [i.naturalWidth, i.naturalHeight] }));
  if (Number(after.attr) !== finalW || Math.abs(after.width - finalW) > 1) throw new Error(`After reload the picture is ${JSON.stringify(after)}`);
  const contents = (await account.api(`/api/blocks/${note.id}/subtree`)).block.children.map(c => c.content);
  if (contents[0] !== NOTES[0] || contents[1] !== NOTES[1] || contents.length !== 3) throw new Error(`The page holds ${JSON.stringify(contents)}`);
  Object.assign(verified, {
    pageId: note.id, blockId, content: saved.content, storedWidth: Number(m[1]), upload: m[2],
    pastedIntoOpenEditor: inEditor, naturalSize: after.natural, pastedWidth: framing.picture_pasted.width,
    widthAfterFirstDrag: Math.round(dragged), finalWidth: finalW, reload: true, widthAfterReload: after.width, blocks: contents.length,
  });
  if (errors.length) throw new Error(errors.join('\n'));
  const { width, height, scale } = VIEW;
  for (const [k, v] of Object.entries(marks).sort((a, b) => a[1] - b[1])) { delete marks[k]; marks[k] = v; }
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));

  // Contact sheet: ten frames across the marks.
  const times = [marks.start + 0.3, marks.paste + 0.05, marks.picture_visible + 0.1, marks.commit_click, marks.rendered + 0.15,
    marks.resize_start + 0.05, (marks.resize_start + marks.resize_end) / 2, marks.resize_end, marks.adjust_end, marks.end - 0.05];
  execFileSync(PYTHON, [path.resolve(HERE, '../../../../tools/frames-sheet.py'), path.join(OUT, 'frames'), '--times', times.map(t => t.toFixed(3)).join(','),
    '--out', path.join(OUT, 'contact.png'), '--cols', '5', '--w', '576'], { stdio: 'inherit' });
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
