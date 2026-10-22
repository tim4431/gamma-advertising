// F13 paste-nature: from the library, click + (Add), paste the Nature link of
// the film's paper (Bluvstein et al. 2022, open access), Enter. Gamma finds
// the PDF itself (the article page, or an open-access copy) and opens it; the
// DOI lookup fills the page title, then the (i) metadata popover shows the
// fetched Title / Authors / Year / Venue. Nothing is hand-edited. The pointer
// moves little: a short glide to +, and while the paper downloads (the film
// cuts the wait) it settles just below where (i) appears, so the hop to (i) is
// short; once the record is open it stays still.
//
// The curated workspace is imported and that paper removed for good first
// (trash, then purge), so the add is a real first fetch. Pre-warm: the same
// add runs once, off camera, on a separate throwaway server. The recording
// uses a fresh isolated server (harness Server, free port, temp data dir,
// GAMMA_METADATA_LOOKUP=on). Never the developer's servers (9001/5173/9002).
//
// Run (Node 24):
//   GAMMA_E2E_DIST=D:/Codes/Github/gamma/artifacts/readme-media/dist node tools/record/f13-paste-nature.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { launchRetina, RETINA, VIEW, startCapture, addCursor } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const OUT = path.resolve(HERE, '../../footage/f13-paste-nature');
const DEMO_ZIP = path.join(GAMMA, 'artifacts/readme-media/demo.zip');
const PAPER = { doi: '10.1038/s41586-022-04592-6', url: 'https://www.nature.com/articles/s41586-022-04592-6',
  title: 'A quantum processor based on coherent transport of entangled atom arrays' };
const CURATED_ID = 'fy0-h_BqOHcH'; // the same paper in the curated workspace, removed first
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the readme-media dist');

fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });

// A throwaway account on an isolated server holding the curated workspace.
async function workspace() {
  const server = new Server({ env: { GAMMA_METADATA_LOOKUP: 'on' } });
  await server.start();
  const password = crypto.randomBytes(12).toString('hex');
  server.manage('create-user', 'demo', password);
  const account = await new Account(server, 'demo', password).login();
  await account.upload('/api/import-data', fs.readFileSync(DEMO_ZIP), 'demo.zip', 'application/zip');
  await account.api(`/api/blocks/${CURATED_ID}`, { method: 'DELETE' });
  await account.api(`/api/trash/${CURATED_ID}`, { method: 'DELETE' });
  const { children } = await account.api('/api/blocks/root/children');
  if (children.some(c => c.id === CURATED_ID || /coherent transport of entangled/i.test(c.content || ''))) throw new Error('The paper is still in the workspace');
  return { server, account };
}
async function newPage(browser, { server, account }) {
  const ctx = await browser.newContext(RETINA);
  await ctx.addCookies([{ name: 'session', value: account.session, url: server.base }]);
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.base });
  await addCursor(ctx);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  return page;
}
const metaOf = (b) => (b && b.properties && b.properties.meta) || null;
const filled = (m) => !!(m && m.title && (m.authors || []).length && m.year);
async function waitMeta(account, id, timeout = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const b = await account.api('/api/blocks/' + id).catch(() => null);
    if (filled(metaOf(b))) return b;
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('metadata never arrived');
}
const blockId = (page) => { const u = new URL(page.url()); return u.searchParams.get('block') || u.searchParams.get('page'); };

const browser = await launchRetina();
let page, capture, rec;
try {
  // ---- 1. pre-warm: the same add, off camera, on its own server -------------
  {
    const warm = await workspace();
    try {
      const p = await newPage(browser, warm);
      await p.goto(`${warm.server.base}/?ws=${warm.account.ws}`, { waitUntil: 'networkidle' });
      await p.click('[aria-label="Add"]');
      await p.fill('.addPopover input.searchInput', PAPER.url);
      const t = Date.now();
      await p.press('.addPopover input.searchInput', 'Enter');
      await p.waitForFunction(() => /[?&](block|page)=/.test(location.search), null, { timeout: 60000 });
      await waitMeta(warm.account, blockId(p));
      console.log(`pre-warm: added and fetched in ${((Date.now() - t) / 1000).toFixed(1)} s`);
      await p.context().close();
    } finally { await warm.server.stop(); }
  }

  // ---- 2. the recording server ---------------------------------------------
  rec = await workspace();
  const { server, account } = rec;
  page = await newPage(browser, rec);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('console:', m.text().slice(0, 200)); });
  page.on('pageerror', e => console.log('pageerror:', String(e).slice(0, 200)));
  await page.goto(`${server.base}/?ws=${account.ws}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('[aria-label="Home"]');
  await page.locator('text=Attention Is All You Need').first().waitFor();
  // The chat's "connect a service" card is not part of this story.
  const closeChat = page.getByRole('button', { name: 'Close Chat', exact: true });
  if (await closeChat.isVisible()) { await closeChat.click(); await page.waitForTimeout(400); }

  // Time-paced eased pointer (as record-ink.mjs): smooth on any machine.
  let pointer = [1190, 300]; // the library's empty space, a short glide from +
  async function motion(points, duration, ease = true) {
    const t0 = performance.now(), n = Math.ceil(duration / 16);
    for (let i = 1; i <= n; i++) {
      let u = i / n; if (ease) u = u * u * (3 - 2 * u);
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
  async function press() { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); }
  const beat = (ms) => page.waitForTimeout(ms);
  const box = async (sel) => round(await page.locator(sel).first().boundingBox().catch(() => null));

  await page.mouse.move(...pointer);
  await beat(1200);

  // Page-side watcher: wall-clock times of what the viewer sees change.
  await page.evaluate((title) => {
    const seen = window.__f2 = {};
    const hit = (k) => { if (!seen[k]) seen[k] = Date.now(); };
    const tick = () => {
      if (/[?&](block|page)=/.test(location.search)) hit('opened');
      if (document.querySelector('[data-page="1"] canvas') && document.querySelector('[data-page="1"] .textLayer span')) hit('pdf_open');
      const h = document.querySelector('h3.titleText');
      if (h && !seen.first_title && /[?&](block|page)=/.test(location.search)) seen.first_title = h.textContent.trim();
      if (h && h.textContent.trim().toLowerCase() === title.toLowerCase()) hit('title_visible');
      if (document.querySelector('[aria-label="Paper metadata"] .pillSpin')) hit('meta_spinner');
      if (document.body.textContent.includes('Paper metadata found')) hit('meta_toast');
    };
    window.__f2timer = setInterval(tick, 16);
  }, PAPER.title);

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const t0wall = Date.now() - capture.clock() * 1000;
  const clock = capture.clock;
  const marks = {}, framing = {};
  const r3 = (x) => +x.toFixed(3);
  marks.start = r3(clock());
  await beat(900);

  // ---- add_click --------------------------------------------------------------
  const add = page.locator('[aria-label="Add"]');
  framing.add_control = await glideTo(add, 550);
  await beat(150);
  await press();
  marks.add_click = r3(clock());
  const input = page.locator('.addPopover input.searchInput');
  await input.waitFor();
  framing.input = await box('.addPopover input.searchInput');
  framing.add_popover = await box('.addPopover');
  await glide([framing.input.x + framing.input.width * 0.35, framing.input.y + framing.input.height / 2], 450);
  await beat(350);

  // ---- paste (clipboard + Ctrl+V, like a person) ----------------------------
  await page.evaluate((u) => navigator.clipboard.writeText(u), PAPER.url);
  await page.keyboard.press('Control+V');
  marks.paste = r3(clock());
  if ((await input.inputValue()) !== PAPER.url) throw new Error('paste did not land: ' + await input.inputValue());
  await beat(700);
  await page.keyboard.press('Enter');
  marks.enter = r3(clock());
  // While the paper downloads, the pointer settles in the notes beside it, just below where (i) appears.
  await beat(400);
  await glide([1372, 200], 700);

  // ---- the paper opens; arXiv lookup fills the title --------------------------
  await page.waitForFunction(() => window.__f2.pdf_open && window.__f2.title_visible, null, { timeout: 90000 });
  const id = blockId(page);
  await beat(500);
  const seen = await page.evaluate(() => window.__f2);
  for (const k of ['opened', 'pdf_open', 'title_visible', 'meta_spinner', 'meta_toast']) if (seen[k]) marks[k] = r3((seen[k] - t0wall) / 1000);
  console.log('first notes title:', JSON.stringify(seen.first_title));
  framing.title = await box('h3.titleText');
  framing.info_button = await box('[aria-label="Paper metadata"]');

  // ---- (i): the fetched record — Title / Authors / Year -----------------------
  await glideTo(page.locator('[aria-label="Paper metadata"]'), 380);
  await beat(150);
  await press();
  marks.meta_open = r3(clock());
  const row = (k) => `.metaPopover .metaRow:has(.metaKey:text-is("${k}")) input`;
  for (let i = 0; ; i++) {
    const v = await Promise.all(['Title', 'Authors', 'Year', 'Venue'].map(k => page.locator(row(k)).inputValue({ timeout: 500 }).catch(() => '')));
    if (v.every(s => s.trim().length > 1)) { marks.meta_filled = r3(clock()); console.log('popover:', JSON.stringify(v)); break; }
    if (i > 400) throw new Error('metadata popover never filled');
    await beat(50);
  }
  framing.meta_popover = await box('.metaPopover');
  framing.meta_title = await box(row('Title'));
  framing.meta_authors = await box(row('Authors'));
  framing.meta_year = await box(row('Year'));
  framing.meta_venue = await box(row('Venue'));
  // the record holds; the pointer stays on (i)
  await beat(3600);
  marks.end = r3(clock());
  await capture.stop();
  capture = null;
  await page.evaluate(() => clearInterval(window.__f2timer));
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // ---- verify through the API ---------------------------------------------------
  await new Promise(r => setTimeout(r, 800));
  const { children } = await account.api('/api/blocks/root/children');
  const listed = children.find(c => c.id === id);
  const block = await account.api('/api/blocks/' + id);
  const m = metaOf(block) || {};
  const props = block.properties || {};
  const verified = {
    block_id: id, in_root_children: !!listed, listed_title: listed && listed.content,
    title: m.title, authors: m.authors, year: m.year, venue: m.venue, doi: m.doi, arxiv_id: m.arxiv_id,
    meta_source: m.source, source_url: props.source_url, first_title: seen.first_title,
  };
  verified.ok = !!listed && (m.title || '').toLowerCase() === PAPER.title.toLowerCase() && (m.authors || []).length > 0
    && String(m.year) === '2022' && /nature/i.test(m.venue || '') && (m.doi || '').toLowerCase() === PAPER.doi;
  console.log('verified:', JSON.stringify(verified));
  const frames = JSON.parse(fs.readFileSync(path.join(OUT, 'frames', 'frames.json')));
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({
    fps: 30, width: VIEW.width, height: VIEW.height, scale: VIEW.scale,
    paper: { doi: PAPER.doi, url: PAPER.url, title: PAPER.title, block_id: id },
    marks, framing, verified,
    frames: { dir: 'frames', count: frames.frames.length, first: frames.frames[0].t, last: frames.frames.at(-1).t },
  }, null, 2));
  console.log('marks:', JSON.stringify(marks));
  console.log('frames:', frames.frames.length);
  if (!verified.ok) { process.exitCode = 1; console.log('VERIFY FAILED'); }
} catch (e) {
  console.log('FAILED:', e.stack || e);
  if (page) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  if (capture) await capture.stop().catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close().catch(() => {});
  if (rec) await rec.server.stop();
}
