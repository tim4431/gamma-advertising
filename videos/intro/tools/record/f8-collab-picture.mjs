// F8 collaboration + picture: the shared page "Reading group: atom arrays"
// (workspace "Quantum lab": Alex owns it, Maya and Sam edit), seen by Alex at
// a 130% interface size. Maya and Sam are present (avatars in the presence
// bar, their carets and name flags over the blocks they have open): Maya types
// a question into the list, Sam adds a few words to the takeaway. Meanwhile
// Alex pastes a screenshot of Fig. 1c, d into the empty block under the list
// with a real Ctrl+V and drags the picture's right grip inward to size it (the
// block commits as the pointer heads for the picture: no click elsewhere).
// The peers' edits go out 40 ms after a keystroke instead of the app's 350 ms
// typing pause, so their words arrive key by key (their sessions only; Alex's
// view, the one recorded, runs the app as it is).
//
// Merges gamma/tools/readme-media/record-collab.mjs (shared workspace, peer
// sessions in a browser of their own) with f5-picture.mjs (the figure rendered
// from the curated paper's PDF with pypdfium2, clipboard paste, commit click,
// grip drag with the drawn ew-resize pointer, stored-width check).
//
// Runs Gamma's isolated e2e backend (free port, throwaway data dir) over a
// private build: set GAMMA_E2E_DIST to gamma/artifacts/readme-media/dist.
// Writes footage/f8-collab-picture/{frames/, timing.json, final.png,
// contact.png} (failure.png on failure). `--inspect` saves inspect.png of the
// prepared page and prints the blank-margin probe instead of recording.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { chromium, VIEW, RETINA, launchRetina, startCapture, addCursor, clipboardImage, CURATED } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../..');
const OUT = path.join(PROJECT, 'footage/f8-collab-picture');
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const PYTHON = path.join(GAMMA, 'backend/venv/Scripts/python.exe');
const SHEET_PYTHON = path.resolve(PROJECT, '../../.venv/Scripts/python.exe');
const INSPECT = process.argv.includes('--inspect');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');
fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png', 'inspect.png']) fs.rmSync(path.join(OUT, f), { force: true });

const TITLE = 'Reading group: atom arrays';
const PAPER = 'A quantum processor based on coherent transport of entangled atom arrays';
const QUESTIONS = 'Questions for Thursday:';
const TAKEAWAY = 'Takeaway: two-atom entanglement survives a 110 µm move, and ==coherence is unaffected by transport==.';
const MAYA0 = 'Q1:';
const MAYAS = ' Does the move heat the atoms?';
const SAMS = ' See Fig. 1c, d.';
const FIG_W = Number(process.env.F8_FIG_W || 900);   // pasted width (CSS px = image px)
const TARGET_W = Number(process.env.F8_TARGET_W || 500);
const CROP = [310, 219, 567, 352];   // panels c and d on page 2, PDF points

const round = b => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
const union = boxes => {
  boxes = boxes.filter(Boolean);
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return round({ x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y });
};
// Human cadence (record-collab): 55–95 ms a key, longer after a word, a pause
// every two words; edits go out when the typist pauses (the typing debounce).
const typeLike = async (page, text, seed) => {
  let r = seed, words = 0;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (const ch of text) {
    await page.keyboard.type(ch);
    let wait = 55 + rand() * 40;
    if (ch === ' ') wait += ++words % 2 ? 60 : 420 + rand() * 260;
    await page.waitForTimeout(wait);
  }
};

const INSPECTED = new Error('inspected');
const server = new Server();
let browser, peers, context, page, capture;
try {
  await server.start();
  const password = 'isolated-media-only';
  for (const name of ['Alex', 'Maya', 'Sam']) server.manage('create-user', name, password);
  const out = server.manage('create-workspace', 'Quantum lab', 'Alex', 'shared');
  const team = (out.match(/workspace (\S+)/) || [])[1];
  if (!team) throw new Error('No workspace id in the create-workspace output');
  server.manage('set-member', team, 'Maya', 'editor');
  server.manage('set-member', team, 'Sam', 'editor');
  const [alex, maya, sam] = await Promise.all(['Alex', 'Maya', 'Sam'].map(n => new Account(server, n, password).login()));
  for (const a of [alex, maya, sam]) a.ws = team;
  await alex.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');

  // The figure, off camera: the paper's own PDF, page 2, panels c and d (a page names its stored copy by doc_id;
  // source_url only when the PDF lives elsewhere).
  const paper = await alex.api(`/api/blocks/${CURATED.atoms}`);
  const docId = paper.properties?.doc_id;
  const pdfUrl = paper.properties?.source_url || (docId ? `/api/uploads/${docId}.pdf` : '');
  if (!pdfUrl) throw new Error('The curated paper has no PDF');
  const pdfRes = await alex.api(pdfUrl.split('?')[0], { raw: true });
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

  // The shared page: the paper link, the takeaway (Sam adds to it), the
  // questions and Maya's "Q1:", and the empty block for Alex's
  // picture.
  const note = await alex.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await alex.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: [
    { content: `Paper: [[${PAPER}]]`, children: [] },
    { content: TAKEAWAY, children: [] },
    { content: QUESTIONS, children: [] },
    { content: MAYA0, children: [] },
    { content: '', children: [] },
  ] } });
  const blocks = (await alex.api(`/api/blocks/${note.id}/subtree`)).block.children;
  const takeId = blocks[1].id, listId = blocks[3].id, picId = blocks[4].id;
  const url = `${server.base}/?page=${note.id}&ws=${team}`;
  const settle = async (p) => {
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.locator('.blockRow', { hasText: QUESTIONS }).first().waitFor({ timeout: 30000 });
    const close = p.getByRole('button', { name: 'Close Chat', exact: true });
    if (await close.isVisible().catch(() => false)) await close.click();
  };

  // Maya and Sam: real sessions in a browser of their own.
  peers = await chromium.launch({ headless: true });
  const open = async (account) => {
    const ctx = await account.context(peers, { locale: 'en-US', colorScheme: 'light' });
    await ctx.addInitScript(() => { try { localStorage.setItem('gamma-suggest-tours', '0'); } catch {} });
    // collabSession's typing debounce (TYPING_DEBOUNCE_MS = 350) as a 40 ms one: each key goes out almost at once
    await ctx.addInitScript(() => {
      const st = window.setTimeout;
      window.setTimeout = function (fn, ms, ...rest) { return st.call(this, fn, ms === 350 ? 40 : ms, ...rest); };
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    await settle(p);
    return p;
  };
  const M = await open(maya);
  const S = await open(sam);

  browser = await launchRetina();
  context = await alex.context(browser, RETINA);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.base });
  await context.addInitScript(() => { try { localStorage.setItem('gamma-ui-scale', '1.3'); } catch {} });
  await addCursor(context);
  // Over a resize grip the drawn pointer becomes ew-resize (as in f5-picture).
  await context.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const ew = document.createElement('div');
      ew.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M1.8 13l6-5.6v3.4h10.4V7.4l6 5.6-6 5.6v-3.4H7.8v3.4z" '
        + 'fill="#16181d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      ew.style.cssText = 'position:fixed;z-index:2147483647;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;'
        + 'pointer-events:none;display:none;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.35))';
      document.body.appendChild(ew);
      let dragging = false;
      document.addEventListener('pointerdown', e => { dragging = !!e.target.closest?.('.mdResizeGrip'); }, true);
      document.addEventListener('pointerup', () => { dragging = false; }, true);
      document.addEventListener('pointermove', e => {
        const arrow = document.querySelector('#__fakecur svg');
        const on = dragging || !!e.target.closest?.('.mdResizeGrip');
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
  await settle(page);
  await page.locator('.presenceBar .peerAvatar').nth(1).waitFor({ timeout: 15000 });

  // Off camera: the peers open their blocks (Maya the end of "Q1:", Sam the
  // end of the takeaway), so their carets and flags are on Alex's page.
  await M.locator(`[data-block-id="${listId}"] .blockBody`).first().click();
  await M.waitForSelector('.blockEditorCm .cm-content');
  await M.keyboard.press('Control+End');
  await S.locator(`[data-block-id="${takeId}"] .blockBody`).first().click();
  await S.waitForSelector('.blockEditorCm .cm-content');
  await S.keyboard.press('Control+End');
  await page.locator(`[data-block-id="${listId}"] .peerCaret`).first().waitFor({ timeout: 10000 });
  await page.locator(`[data-block-id="${takeId}"] .peerCaret`).first().waitFor({ timeout: 10000 });

  // Alex's caret waits in the empty block under the list.
  const rows = page.locator('.blockRow');
  const picRow = page.locator(`.blockRowWrap[data-block-id="${picId}"]`);
  await picRow.locator('.blockBody').first().click();
  await page.waitForFunction(id => {
    const ed = document.querySelector(`.blockRowWrap[data-block-id="${id}"] .blockEditorCm .cm-content`);
    return ed && ed.contains(document.activeElement);
  }, picId);
  await clipboardImage(page, FIGURE);
  let pointer = [1330, 640];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1400);

  // A blank point of the page for the commit click: between the presence bar
  // and the first block, right side (f5: the `.sidebar` strip).
  const firstTop = (await rows.first().boundingBox()).y;
  const probe = await page.evaluate(([y0, y1]) => {
    const hits = [];
    for (let y = Math.round(y0); y < y1; y += 4) for (const x of [1310, 1250, 1180]) {
      const el = document.elementFromPoint(x, y);
      hits.push({ x, y, cls: el?.className || el?.tagName });
    }
    return hits;
  }, [0, firstTop]);
  const presenceBox = await page.locator('.presenceBar').first().boundingBox();
  const okHits = probe.filter(h => h.cls === 'sidebar' && h.y > presenceBox.y + presenceBox.height + 4);
  if (INSPECT) {
    await page.screenshot({ path: path.join(OUT, 'inspect.png') });
    console.log(JSON.stringify({ firstTop, presenceBox, okHits: okHits.slice(0, 40), probe: probe.filter(h => h.x === 1310) }, null, 1));
    throw INSPECTED;
  }
  if (!okHits.length) throw new Error('No blank page point for the commit click');
  const okRight = okHits.filter(h => h.x === 1310);
  const pick = (okRight.length ? okRight : okHits)[Math.floor((okRight.length ? okRight : okHits).length / 2)];
  const commitAt = [pick.x, pick.y];

  // Page-side watcher (wall-clock ms): the picture loaded, the editor closed
  // onto the rendered picture, the first of Maya's / Sam's text on Alex's page.
  await page.evaluate(({ id, listId, takeId, takeText }) => {
    const seen = window.__f8 = {};
    const tick = () => {
      const img = document.querySelector(`.blockRowWrap[data-block-id="${id}"] img.mdImg`);
      if (!seen.picture && img && img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().height > 0) seen.picture = Date.now();
      if (seen.picture && !seen.rendered && document.querySelector(`.blockRowWrap[data-block-id="${id}"] .mdImgFrame`) && !document.querySelector('.blockEditorCm')) seen.rendered = Date.now();
      const list = document.querySelector(`.blockRowWrap[data-block-id="${listId}"] .blockRendered`);
      if (!seen.maya && list && list.textContent.trim().length > 3) seen.maya = Date.now();
      const take = document.querySelector(`.blockRowWrap[data-block-id="${takeId}"] .blockRendered`);
      if (!seen.sam && take && take.textContent.trim().length > takeText) seen.sam = Date.now();
      window.__f8raf = requestAnimationFrame(tick);
    };
    tick();
  }, { id: picId, listId, takeId, takeText: (await page.locator(`[data-block-id="${takeId}"] .blockRendered`).first().textContent()).trim().length });

  const marks = {}, framing = {}, verified = {};
  framing.presence = round(presenceBox);
  framing.peer_block = round(await page.locator(`[data-block-id="${listId}"] .blockRow`).first().boundingBox());
  framing.peer_block_sam = round(await page.locator(`[data-block-id="${takeId}"] .blockRow`).first().boundingBox());

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const at = () => Math.round(capture.clock() * 1000) / 1000;
  const clockBase = Date.now() - capture.clock() * 1000;
  const toClock = ms => Math.round(ms - clockBase) / 1000;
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
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); };

  // 1. The page, Maya and Sam present.
  marks.start = at();
  await page.waitForTimeout(350);

  // 2. Maya starts typing her question; a moment later Sam adds to the takeaway.
  marks.peer_typing = at();
  const mayaTyping = typeLike(M, MAYAS, 7);
  const samTyping = (async () => { await S.waitForTimeout(1300); marks.sam_typing = at(); await typeLike(S, SAMS, 11); })();
  await page.waitForTimeout(350);

  // 3. Alex pastes the figure.
  marks.paste = at();
  await page.keyboard.press('Control+V');
  await page.waitForFunction(() => window.__f8.picture, null, { timeout: 15000 });
  framing.picture_pasted = round(await picRow.locator('img.mdImg').boundingBox());
  await page.waitForTimeout(450);

  // Commit: the block leaves edit mode (its editor blurs, as a click elsewhere would) while the pointer stays put.
  marks.commit = at();
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForFunction(() => window.__f8.rendered, null, { timeout: 8000 });
  marks.rendered = toClock(await page.evaluate(() => window.__f8.rendered));
  const frame = picRow.locator('.mdImgFrame');
  const img = frame.locator('img.mdImg');
  const grip = frame.locator('.mdResizeGrip.right');
  await page.waitForTimeout(150);
  const p0 = await img.boundingBox();
  framing.picture_initial = round(p0);
  if (Math.abs(p0.width - FIG_W) > 1) throw new Error(`The picture landed ${p0.width} px wide, not ${FIG_W}`);

  // 4. Onto the right grip and drag it inward; the picture keeps its top, the
  // grip sits at its mid-height.
  framing.handle_start = round(await grip.boundingBox());
  const aspect = p0.height / p0.width;
  const gripAt = w => [p0.x + p0.width / 2 + w / 2, p0.y + w * aspect / 2];
  await glide(gripAt(p0.width), 550);
  await page.waitForTimeout(180);
  const opacity = await grip.evaluate(el => getComputedStyle(el).opacity);
  if (!(Number(opacity) > 0.5)) throw new Error(`The grip is not showing (opacity ${opacity})`);
  marks.resize_start = at();
  await page.mouse.down();
  await page.waitForTimeout(50);
  await motionFn(u => gripAt(p0.width + (TARGET_W - p0.width) * u), 850);
  await page.waitForTimeout(50);
  const finalW = Math.round((await img.boundingBox()).width);
  framing.handle_end = round(await grip.boundingBox());
  await page.mouse.up();
  marks.resize_end = at();

  // 5. The pointer eases off; hold on the sized picture while the peers finish.
  await page.waitForTimeout(150);
  await glide([pointer[0] + 140, pointer[1] + 90], 450);
  await page.waitForTimeout(700);
  framing.picture = round(await img.boundingBox());
  framing.block = round(await picRow.locator('.blockRow').first().boundingBox());
  framing.peer_block = round(await page.locator(`[data-block-id="${listId}"] .blockRow`).first().boundingBox());
  framing.peer_block_sam = round(await page.locator(`[data-block-id="${takeId}"] .blockRow`).first().boundingBox());
  framing.page = union([...(await rows.evaluateAll(rs => rs.map(r => { const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; })))]);
  await Promise.all([mayaTyping, samTyping]);
  marks.peers_typed = at();
  const left = Math.max(0, marks.resize_end + 1.2 - at());
  await page.waitForTimeout(left * 1000);
  marks.end = at();
  await capture.stop(); capture = null;
  const seen = await page.evaluate(() => { cancelAnimationFrame(window.__f8raf); return window.__f8; });
  if (seen.maya) marks.peer_text_visible = toClock(seen.maya);
  if (seen.sam) marks.sam_text_visible = toClock(seen.sam);
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // When the picture shows: the first frame with the figure's dark lines in
  // the box it was pasted into.
  const shown = execFileSync(PYTHON, ['-c', `
import json, os, sys
from PIL import Image
d, t0 = sys.argv[1], float(sys.argv[2]); x, y, w, h = [float(v) * 2 for v in sys.argv[3:7]]
for f in json.load(open(os.path.join(d, 'frames.json')))['frames']:
    if f['t'] < t0: continue
    im = Image.open(os.path.join(d, f['file'])).convert('L').crop((int(x), int(y), int(x + w), int(min(y + h, 1800)))).reduce(4)
    hist = im.histogram()
    if sum(hist[:100]) > 0.005 * im.width * im.height: print(f['t']); break
`, path.join(OUT, 'frames'), String(marks.paste), ...['x', 'y', 'width', 'height'].map(k => String(framing.picture_pasted[k]))], { encoding: 'utf8' }).trim();
  if (!shown) throw new Error('No captured frame shows the pasted picture');
  marks.picture_visible = Math.round(Number(shown) * 1000) / 1000;

  // Verify off camera. The peers leave their blocks (their edits flush).
  await M.evaluate(() => document.activeElement?.blur());
  await S.evaluate(() => document.activeElement?.blur());
  const picRe = new RegExp(`^!\\[\\|${finalW}\\]\\(/api/uploads/[^)]+\\.png\\)$`);
  let tree;
  for (let i = 0; i < 40; i++) {
    if (i) await page.waitForTimeout(250);
    tree = (await alex.api(`/api/blocks/${note.id}/subtree`)).block.children;
    const ok = picRe.test((tree.find(b => b.id === picId)?.content || '').trim())
      && tree.find(b => b.id === listId)?.content === MAYA0 + MAYAS && tree.find(b => b.id === takeId)?.content === TAKEAWAY + SAMS;
    if (ok) break;
  }
  const picContent = (tree.find(b => b.id === picId)?.content || '').trim();
  const m = /^!\[\|(\d+)\]\((\/api\/uploads\/[^)]+)\)$/.exec(picContent);
  if (!m || Number(m[1]) !== finalW) throw new Error(`Saved picture block is ${JSON.stringify(picContent)}, expected width ${finalW}`);
  const listContent = tree.find(b => b.id === listId)?.content, takeContent = tree.find(b => b.id === takeId)?.content;
  if (listContent !== MAYA0 + MAYAS) throw new Error(`Maya's block is ${JSON.stringify(listContent)}`);
  if (takeContent !== TAKEAWAY + SAMS) throw new Error(`Sam's block is ${JSON.stringify(takeContent)}`);
  const upload = await alex.api(m[2], { raw: true });
  if (!upload.ok) throw new Error(`The uploaded picture does not load: ${upload.status}`);
  // Every session shows the picture at the dragged width (live, no reload).
  const widthOn = async (p) => {
    await p.waitForFunction(({ id, w }) => {
      const i = document.querySelector(`.blockRowWrap[data-block-id="${id}"] img.mdImg`);
      return i && i.complete && i.naturalWidth > 0 && Number(i.getAttribute('width')) === w;
    }, { id: picId, w: finalW }, { timeout: 10000 });
    return p.locator(`.blockRowWrap[data-block-id="${picId}"] img.mdImg`).evaluate(i => ({ attr: Number(i.getAttribute('width')), width: Math.round(i.getBoundingClientRect().width) }));
  };
  const seenBy = { Alex: await widthOn(page), Maya: await widthOn(M), Sam: await widthOn(S) };
  for (const [who, v] of Object.entries(seenBy)) if (v.attr !== finalW || Math.abs(v.width - finalW) > 1) throw new Error(`${who} sees the picture as ${JSON.stringify(v)}`);
  const peerText = {
    Maya: await page.locator(`[data-block-id="${listId}"] .blockRendered`).first().textContent(),
    Sam: await M.locator(`[data-block-id="${takeId}"] .blockRendered`).first().textContent(),
  };
  if (!peerText.Maya.includes(MAYAS.trim()) || !peerText.Sam.includes(SAMS.trim())) throw new Error(`Peer text on screen: ${JSON.stringify(peerText)}`);
  Object.assign(verified, {
    pageId: note.id, workspace: 'Quantum lab (shared; Alex owner, Maya + Sam editors)', camera: 'Alex', peers: ['Maya', 'Sam'],
    pictureBlock: picId, content: picContent, storedWidth: Number(m[1]), draggedWidth: finalW, pastedWidth: framing.picture_pasted.width,
    upload: m[2], mayaBlock: listContent, samBlock: takeContent, widthSeenBy: seenBy, peerTextOnOtherPages: true,
  });
  if (errors.length) throw new Error(errors.join('\n'));

  const { width, height, scale } = VIEW;
  for (const [k, v] of Object.entries(marks).sort((a, b) => a[1] - b[1])) { delete marks[k]; marks[k] = v; }
  const times = [marks.start + 0.2, marks.peer_typing + 0.3, marks.picture_visible + 0.1, marks.commit, marks.rendered + 0.15,
    marks.resize_start + 0.05, (marks.resize_start + marks.resize_end) / 2, marks.resize_end, (marks.resize_end + marks.end) / 2, marks.end - 0.05];
  execFileSync(SHEET_PYTHON, [path.resolve(PROJECT, '../../tools/frames-sheet.py'), path.join(OUT, 'frames'), '--times', times.map(t => t.toFixed(3)).join(','),
    '--out', path.join(OUT, 'contact.png'), '--cols', '5', '--w', '576'], { stdio: 'inherit', cwd: PROJECT });
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
  console.log(JSON.stringify({ marks, framing, verified }, null, 1));
} catch (error) {
  if (error === INSPECTED) { console.log('Saved', path.join(OUT, 'inspect.png')); } else {
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  throw error;
  }
} finally {
  if (capture) await capture.stop().catch(() => {});
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  if (peers) await peers.close().catch(() => {});
  await server.stop();
}
