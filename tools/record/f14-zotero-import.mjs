// F14 zotero-import: a Zotero library comes into Gamma. From the library, the
// View menu (≡) → Import… → Zotero library → Next → the .zip (Zotero's "Export
// Library" as Zotero RDF with files and notes, zipped: tools/make-zotero-
// export.py, ten real papers in three collections) → the review shows the
// library after the import, collections as folders → Import to library → Done
// → the library with the new folders and the papers with their labels.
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
import { launchRetina, RETINA, VIEW, startCapture, addCursor } from '../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAMMA = path.resolve(HERE, '../../../gamma');
const OUT = path.resolve(HERE, '../../footage/f14-zotero-import');
const ZIP = path.join(OUT, 'My Library.zip');
const DEMO_ZIP = path.join(GAMMA, 'artifacts/readme-media/demo.zip');
const INSPECT = process.argv.includes('--inspect');
const FOLDERS = ['Neutral atoms', 'Quantum simulation', 'Error correction'];
const OPEN_FOLDER = 'Neutral atoms';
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
  await glide([framing.review_tree.x + framing.review_tree.width * 0.6, framing.review_tree.y + framing.review_tree.height * 0.5], 700);
  await beat(1500);
  framing.import_button = await glideTo(importBtn, 650);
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
  await beat(900);
  await shot('5-library');

  // ---- the library with the new folders, the papers with their labels --------------
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 20000 });
  const folderRow = page.getByText(OPEN_FOLDER, { exact: true }).first();
  await folderRow.waitFor({ timeout: 20000 });
  marks.library = r3(clock());
  framing.folder_row = round(await folderRow.boundingBox());
  await glide([framing.folder_row.x + 340, framing.folder_row.y + 40], 900);
  await beat(2600);
  await shot('6-library');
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
  verified.ok = added === 10;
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
