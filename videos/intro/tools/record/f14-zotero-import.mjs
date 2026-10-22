// F14 zotero-import: a Zotero library comes into Gamma. From the library, the
// View menu (≡) → Import… → Zotero library → Next → the .zip (Zotero's "Export
// Library" as Zotero RDF with files and notes, zipped: tools/make-zotero-
// export.py, ten real papers in three collections) → the review shows the
// library after the import, collections as folders → Import to library → Done
// → the library with the new folders and the papers with their labels → the
// first paper opens (a double-click on its row): its PDF with the highlights
// made in Zotero, in Zotero's colours, their comments and the paper's note in
// the notes beside it. The pointer moves little: it settles over the row while
// the dialog closes, then a short glide and the double-click; from Choose .zip…
// it hops straight to Import to library.
//
// Runs Gamma's isolated e2e backend (harness Server: free port, throwaway data
// dir) over the private build, with the curated demo.zip imported into a
// throwaway account. Never the developer's servers (9001 / 5173 / 9002).
//
//   GAMMA_E2E_DIST=D:/Codes/Github/gamma/artifacts/readme-media/dist node tools/record/f14-zotero-import.mjs [--inspect]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { launchRetina, RETINA, VIEW, startCapture, addCursor } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const OUT = path.resolve(HERE, '../../footage/f14-zotero-import');
const ZIP = path.join(OUT, 'My Library.zip');
const DEMO_ZIP = path.join(GAMMA, 'artifacts/readme-media/demo.zip');
const INSPECT = process.argv.includes('--inspect');
const FOLDERS = ['Neutral atoms', 'Quantum simulation', 'Error correction'];
const OPEN_FOLDER = 'Neutral atoms';
// the paper whose PDF carries the Zotero highlights (tools/make-zotero-export.py ANNOTS) and the library's one note
const OPEN_PAPER = 'Parallel implementation of high-fidelity multiqubit gates with neutral atoms';
const HIGHLIGHTS = 3, NOTE = /two global pulses/i;
const COMMENTS = ['Two- and three-qubit gates on one platform.', 'Only global pulses: no single-atom addressing.', 'Two controls constrain one target at once.'];
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the readme-media dist');
if (!fs.existsSync(ZIP)) throw new Error('Run tools/make-zotero-export.py first');
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });

const server = new Server({ env: {} });
let browser, page, capture;
const shot = async (name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };
try {
  await server.start();
  const password = crypto.randomBytes(12).toString('hex');
  server.manage('create-user', 'demo', password);
  const account = await new Account(server, 'demo', password).login();
  await account.upload('/api/import-data', fs.readFileSync(DEMO_ZIP), 'demo.zip', 'application/zip');
  const before = (await account.api('/api/blocks/root/children')).children.length;

  browser = await launchRetina();
  const ctx = await browser.newContext(RETINA);
  await ctx.addCookies([{ name: 'session', value: account.session, url: server.base }]);
  await addCursor(ctx);
  page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => console.log('pageerror:', String(e.stack || e).slice(0, 1500)));
  await page.goto(`${server.base}/?ws=${account.ws}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[aria-label="Home"]');
  await page.locator('text=Attention Is All You Need').first().waitFor();
  const closeChat = page.getByRole('button', { name: 'Close Chat', exact: true });
  if (await closeChat.isVisible()) { await closeChat.click(); await page.waitForTimeout(400); }

  let pointer = [760, 560];
  async function motion(points, duration) {
    const t0 = performance.now(), n = Math.ceil(duration / 16);
    for (let i = 1; i <= n; i++) {
      let u = i / n; u = u * u * (3 - 2 * u);
      const p = u * (points.length - 1), j = Math.min(points.length - 2, Math.floor(p)), f = p - j;
      pointer = points[j].map((v, k) => v + (points[j + 1][k] - v) * f);
      await page.mouse.move(...pointer);
      const rest = t0 + duration * i / n - performance.now();
      if (rest > 0) await page.waitForTimeout(rest);
    }
  }
  const glide = (to, ms) => motion([pointer, to], ms);
  const round = (b) => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
  async function glideTo(locator, ms = 650, fx = 0.5, fy = 0.5) {
    const b = await locator.boundingBox();
    if (!b) throw new Error('no box to glide to');
    await glide([b.x + b.width * fx, b.y + b.height * fy], ms);
    return round(b);
  }
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); };
  const dblpress = async () => { await page.mouse.dblclick(...pointer, { delay: 60 }); };
  const beat = (ms) => page.waitForTimeout(ms);
  const box = async (loc) => round(await loc.first().boundingBox().catch(() => null));
  await page.mouse.move(...pointer);
  await beat(1000);

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const clock = capture.clock;
  const r3 = (x) => +x.toFixed(3);
  const marks = {}, framing = {};
  marks.start = r3(clock());
  await beat(700);

  // ---- ≡ → Import… ---------------------------------------------------------------
  const view = page.getByRole('button', { name: 'View', exact: true }).first();
  framing.view_button = await glideTo(view, 800);
  await beat(150);
  await press();
  marks.menu_open = r3(clock());
  const importItem = page.getByText('Import…', { exact: true }).first();
  await importItem.waitFor();
  await beat(350);
  framing.import_item = await glideTo(importItem, 500);
  await beat(150);
  await press();
  marks.import_dialog = r3(clock());
  const dialog = page.locator('.transferModal, [role="dialog"]').filter({ hasText: 'Import' }).first();
  await dialog.waitFor();
  await shot('1-choose');
  framing.dialog = await box(dialog);
  // Zotero is the default source on the home page; make sure it is the one picked.
  const zoteroChoice = dialog.getByText('Zotero library', { exact: false }).first();
  if (await zoteroChoice.count()) {
    await beat(400);
    await glideTo(zoteroChoice, 500);
    await beat(120);
    await press();
  }
  await beat(450);
  const next = dialog.locator('.transferFooter .uiBtn.primary').first();
  framing.next = await glideTo(next, 550);
  await beat(150);
  await press();
  marks.next = r3(clock());
  await beat(500);
  await shot('2-steps');
  const choose = dialog.locator('.transferFooter .uiBtn.primary').first();
  await beat(700);
  framing.choose = await glideTo(choose, 550);
  await beat(150);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press()]);
  marks.choose = r3(clock());
  await chooser.setFiles(ZIP);
  marks.file_set = r3(clock());

  // ---- the review: the library after the import -----------------------------------
  const importBtn = page.getByRole('button', { name: 'Import to library', exact: true });
  await importBtn.waitFor({ timeout: 120000 });
  for (let i = 0; i < 600 && await importBtn.isDisabled(); i++) await beat(100);
  marks.review_ready = r3(clock());
  const review = page.locator('section[aria-label="Library after import"]').first();
  await review.waitFor();
  await shot('3-review');
  framing.review_dialog = await box(page.locator('[role="dialog"]').filter({ has: importBtn }));
  framing.review_tree = await box(review);
  // the review holds a moment; Import to library is a short hop from Choose .zip… (both at the dialog's bottom right)
  await beat(700);
  framing.import_button = await glideTo(importBtn, 450);
  await beat(150);
  await press();
  marks.import_click = r3(clock());
  const done = page.getByRole('button', { name: 'Done', exact: true });
  await done.waitFor({ timeout: 300000 });
  marks.import_done = r3(clock());
  await shot('4-complete');
  framing.complete_dialog = await box(page.locator('[role="dialog"]').filter({ has: done }));
  await beat(1400);
  await glideTo(done, 600);
  await beat(150);
  await press();
  marks.done_click = r3(clock());

  // ---- the library with the new folders, the papers with their labels --------------
  // while the dialog closes, the pointer settles over the paper's row (the film cuts this)
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 20000 });
  const folderRow = page.getByText(OPEN_FOLDER, { exact: true }).first();
  await folderRow.waitFor({ timeout: 20000 });
  const paperRow = page.locator('.fileRow').filter({ hasText: OPEN_PAPER }).first();
  await paperRow.waitFor({ timeout: 20000 });
  framing.folder_row = round(await folderRow.boundingBox());
  framing.paper_row = round(await paperRow.boundingBox());
  const rowY = framing.paper_row.y + framing.paper_row.height / 2;
  await glide([260, rowY + 6], 650);
  await beat(500);
  marks.library = r3(clock());
  await shot('5-library');
  await beat(400);

  // ---- the paper opens: its PDF with the Zotero highlights, their comments, its note ----------
  // a short glide along the title (its start: on the page that opens, the PDF's empty left margin), then the double-click
  await glide([150, rowY], 350);
  await beat(120);
  marks.paper_click = r3(clock());
  await dblpress();
  await page.waitForFunction(() => /[?&](block|page)=/.test(location.search), null, { timeout: 20000 });
  marks.page_open = r3(clock());
  await page.waitForFunction((n) => document.querySelector('[data-page="1"] canvas') && document.querySelector('[data-page="1"] .textLayer span')
    && new Set([...document.querySelectorAll('[data-page="1"] [data-hl-id]')].map((e) => e.dataset.hlId)).size >= n, HIGHLIGHTS, { timeout: 30000 });
  marks.pdf_open = r3(clock());
  await page.waitForFunction((re) => new RegExp(re, 'i').test(document.body.innerText), NOTE.source, { timeout: 20000 });
  marks.notes_visible = r3(clock());
  await beat(300);
  await shot('6-page');
  framing.highlights = await page.locator('[data-page="1"] [data-hl-id]').evaluateAll((es) => {
    const r = es.map((e) => e.getBoundingClientRect()).filter((b) => b.width > 2);
    const x = Math.min(...r.map((b) => b.left)), y = Math.min(...r.map((b) => b.top));
    return { x: +x.toFixed(1), y: +y.toFixed(1), width: +(Math.max(...r.map((b) => b.right)) - x).toFixed(1), height: +(Math.max(...r.map((b) => b.bottom)) - y).toFixed(1) };
  });
  // the notes dock, and in it the note and the three comments (each the smallest element holding its text)
  framing.notes = await page.getByRole('button', { name: 'Close Notes', exact: true }).evaluate((el) => {
    const b = (el.closest('.dockSlot') || el.closest('.dockWindow')).getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  });
  framing.notes_items = await page.evaluate((texts) => {
    const rects = texts.map((t) => {
      const hits = [...document.querySelectorAll('.dockSlot *, .dockWindow *')].filter((e) => (e.textContent || '').includes(t));
      return hits.length ? hits[hits.length - 1].getBoundingClientRect() : null;
    }).filter(Boolean);
    const x = Math.min(...rects.map((r) => r.left)), y = Math.min(...rects.map((r) => r.top));
    return { n: rects.length, x: +x.toFixed(1), y: +y.toFixed(1), width: +(Math.max(...rects.map((r) => r.right)) - x).toFixed(1), height: +(Math.max(...rects.map((r) => r.bottom)) - y).toFixed(1) };
  }, ['CZ gate from', ...COMMENTS]);
  if (framing.notes_items.n !== 1 + HIGHLIGHTS) throw new Error('The notes do not show the note and the three comments: ' + JSON.stringify(framing.notes_items));
  framing.pdf_page = await box(page.locator('[data-page="1"]'));
  await beat(3000);
  marks.end = r3(clock());
  await capture.stop();
  capture = null;
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // ---- verify through the API ---------------------------------------------------------
  const { children } = await account.api('/api/blocks/root/children');
  const added = children.length - before;
  const folders = await account.api('/api/folders').catch(() => null);
  const verified = { pages_before: before, pages_after: children.length, added,
    titles: children.map((c) => c.content).filter((t) => /Rydberg|neutral atoms|51-atom|256-atom|NISQ|Topological|Fault-tolerant|Logical quantum/i.test(t || '')),
    folders: folders && JSON.stringify(folders).slice(0, 400) };
  // the opened paper: the three imported highlights (colour, quote, comment) and the note, as the page holds them
  const opened = children.find((c) => c.content === OPEN_PAPER);
  const tree = opened && (await account.api(`/api/blocks/${opened.id}/subtree`).catch(() => null))?.block;
  const kids = (n) => (n?.children || []).flatMap((c) => [c, ...kids(c)]);
  const all = kids(tree);
  verified.paper = opened && { id: opened.id, url: page.url().replace(server.base, ''),
    highlights: all.filter((c) => c.properties?.imported_annot && c.properties?.pdf_position)
      .map((c) => ({ color: c.properties.color, quote: String(c.properties.quote || '').slice(0, 90), comment: c.content })),
    note: all.map((c) => c.content || '').find((t) => NOTE.test(t)) || null };
  verified.ok = added === 10 && verified.paper?.highlights.length === HIGHLIGHTS && !!verified.paper?.note
    && COMMENTS.every((c) => verified.paper.highlights.some((h) => h.comment === c))
    && verified.paper.url.includes(opened.id);
  console.log('verified:', JSON.stringify(verified));
  const frames = JSON.parse(fs.readFileSync(path.join(OUT, 'frames', 'frames.json')));
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: VIEW.width, height: VIEW.height, scale: VIEW.scale, marks, framing, verified,
    frames: { dir: 'frames', count: frames.frames.length, first: frames.frames[0].t, last: frames.frames.at(-1).t } }, null, 2));
  console.log('marks:', JSON.stringify(marks));
  console.log('frames:', frames.frames.length);
  if (!verified.ok) { process.exitCode = 1; console.log('VERIFY FAILED'); }
} catch (e) {
  console.log('FAILED:', e.stack || e);
  if (page) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  if (capture) await capture.stop().catch(() => {});
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  await server.stop();
}
