// F12 notes-flow: one continuous take on a notes page. The user types a
// display equation with the formula editor (\command autocomplete, Tab
// through {} slots, the live preview above), commits it, writes a caption
// block and, with the caret on it, pastes a lecture-slide picture of a second
// equation into the AI Chat docked right and asks for it under that block.
// Gamma's agent calls its note tool create_block (Edit note blocks: Ask), the
// approval card shows the LaTeX, Allow once lands it as rendered KaTeX under
// the caption, and the reply finishes.
//
// Page "Rabi oscillations", a fresh page seeded off camera through the API:
//   1. A **two-level atom** driven on resonance undergoes ==Rabi oscillations==.
//   2. (empty: the caret is in it at `start`)
// 1440 x 900 at 2x, light English UI, interface 130% (record-notes.mjs).
//
// Runs Gamma's isolated e2e backend (harness Server: free port, throwaway
// data dir) over the private build, with demo.zip imported into a throwaway
// account. Never the developer's servers (9001 / 5173 / 9002).
//
// The model:
//   --mock  starts the scripted model (mock/notes-flow-model.mjs) on a free
//           port and saves a connection to it on the throwaway account
//           (POST /api/ai/providers, then its test). Only the model's words
//           are scripted: Gamma offers the tools, shows the approval card and
//           makes the edit. timing.json says verified.model = "scripted".
//   else    a real model from the environment, as f6-reference.mjs:
//           GAMMA_AI_KIND (anthropic | openai), GAMMA_AI_KEY, optional
//           GAMMA_AI_MODEL, GAMMA_AI_BASE_URL. The variables are read once and
//           removed from this process's environment; the key is never
//           printed, and the entry is deleted before the server goes away.
//           verified.model = "real:<model>".
//
//   GAMMA_E2E_DIST=D:\Codes\Github\gamma\artifacts\readme-media\dist node tools/record/f12-notes-flow.mjs --mock
//   --inspect   no capture: screenshots at the beats into F12_OUT (a test run)
//   F12_OUT     another output folder
// Writes footage/f12-notes-flow/{frames/, final.png, contact.png, timing.json}
// (timing.json last, once the take is verified; failure.png on failure).
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { chromium, RETINA, addCursor, openChat, clipboardImage } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';
import { startCapture, plain } from './f4-ipad-ink.mjs';
import { startModel, LATEX, MODEL as MOCK_MODEL } from './mock/notes-flow-model.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../..');
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const MOCK = process.argv.includes('--mock');
const INSPECT = process.argv.includes('--inspect');
const OUT = path.resolve(process.env.F12_OUT || path.join(PROJECT, 'footage/f12-notes-flow'));
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
const SLIDE = process.env.F12_SLIDE || path.join(GAMMA, 'artifacts/readme-media/agentic-notes/rabi-slide.png');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!fs.existsSync(SLIDE)) throw new Error(`The lecture slide is missing: ${SLIDE}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');

const DEVICE = { width: 1440, height: 900, scale: 2 };
const UI_SCALE = '1.3';
const TITLE = 'Rabi oscillations';
const INTRO = 'A **two-level atom** driven on resonance undergoes ==Rabi oscillations==.';
const EQ = '$$H = \\frac{\\hbar\\Omega}{2}\\left(|e\\rangle\\langle g| + |g\\rangle\\langle e|\\right) - \\hbar\\Delta|e\\rangle\\langle e|$$';
const CAPTION = 'Excited-state population, from the lecture slide:';
const ASK = "Add this equation under the block I'm on, as display math.";
const MATH_MS = Number(process.env.F12_MATH_MS || 16);     // per key in the equation
const CAPTION_MS = Number(process.env.F12_CAPTION_MS || 6);
const ASK_MS = Number(process.env.F12_ASK_MS || 22);
// The equation as typed: $ pairs ($|$, then $$|$$), \fr + Tab is \frac{|}{},
// Tab hops to the next {} and out past the closer, \left( pairs \right), and
// `pick` accepts the highlighted completion (it must be the one named).
const EQ_STEPS = [
  ['type', '$', 110], ['type', '$', 110], ['pause', 120],
  ['type', 'H = \\fr'], ['pick', '\\frac{}{}'],
  ['type', '\\hbar\\Om'], ['pick', '\\Omega'],
  ['key', 'Tab'], ['type', '2'], ['key', 'Tab'],
  ['type', '\\left('],
  ['type', '|e\\rang'], ['pick', '\\rangle'], ['type', '\\lang'], ['pick', '\\langle'],
  ['type', ' g| + |g\\rangle\\langle e|'],
  ['key', 'Tab'],
  ['type', ' - \\hbar\\Delta|e\\rangle\\langle e|'],
];

// ---- the AI connection ------------------------------------------------------
const AI = {
  kind: (process.env.GAMMA_AI_KIND || '').trim().toLowerCase(),
  key: (process.env.GAMMA_AI_KEY || '').trim(),
  model: (process.env.GAMMA_AI_MODEL || '').trim(),
  base: (process.env.GAMMA_AI_BASE_URL || '').trim(),
};
for (const k of ['GAMMA_AI_KIND', 'GAMMA_AI_KEY', 'GAMMA_AI_MODEL', 'GAMMA_AI_BASE_URL', 'GAMMA_AI_EFFORT']) delete process.env[k];
const redact = (s) => {
  let text = String(s ?? '');
  if (AI.key.length >= 6) text = text.split(AI.key).join('***');
  return text.replace(/\b(sk|key|xai|gsk)-[A-Za-z0-9_\-]{6,}/g, '$1-***');
};
if (!MOCK) {
  if (!['anthropic', 'openai'].includes(AI.kind)) throw new Error('Set GAMMA_AI_KIND to anthropic or openai (or run with --mock)');
  if (!AI.key) throw new Error('Set GAMMA_AI_KEY (or run with --mock)');
  if (AI.base && !/^https?:\/\//.test(AI.base)) throw new Error('GAMMA_AI_BASE_URL must start with http(s)://');
}

let providerId = '';
async function connectAi(account, mock) {
  try {
    const entry = mock
      ? { protocol: 'openai', name: '', api_key: `sk-scripted-${crypto.randomBytes(9).toString('hex')}`, base_url: `http://127.0.0.1:${mock.port}`, models: MOCK_MODEL }
      : { protocol: AI.kind, name: '', api_key: AI.key, base_url: AI.base, models: AI.model };
    const { providers } = await account.api('/api/ai/providers', { method: 'POST', body: entry });
    const id = providerId = providers.at(-1).id;
    let model = entry.models;
    if (!model) {
      // As the connect dialog: the first model of the provider's live list.
      const { models } = await account.api('/api/ai/model-catalog', { method: 'POST', body: { provider_id: id, protocol: entry.protocol } });
      model = models?.[0];
      if (!model) throw new Error('The provider lists no chat model; set GAMMA_AI_MODEL');
      await account.api(`/api/ai/providers/${encodeURIComponent(id)}`, { method: 'PUT', body: { protocol: entry.protocol, models: model } });
    }
    const test = await account.api(`/api/ai/providers/${encodeURIComponent(id)}/test`, { method: 'POST', body: {} });
    if (!test.ok) throw new Error(`AI connection test failed (${test.kind || 'error'}): ${test.error}`);
    return { id, model, protocol: entry.protocol, base_url: mock ? 'scripted model (127.0.0.1)' : (AI.base || '(default)'), test: `ok, ${test.latency_ms} ms` };
  } catch (e) {
    throw new Error(redact(e.message || e));
  }
}

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  s.on('error', reject);
});
// runtime.mjs's launchRetina, keeping the DevTools port for f4-ipad-ink's
// startCapture: its keep-alive dot makes the screencast deliver frames while
// the page is still, so the take holds >= 30 fps.
async function launch() {
  const port = await freePort();
  const browser = await chromium.launch({ headless: true, args: [
    `--force-device-scale-factor=${DEVICE.scale}`, `--window-size=${DEVICE.width},${DEVICE.height}`,
    '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`] });
  browser.__cdpPort = port;
  return browser;
}

const union = boxes => {
  boxes = boxes.filter(b => b && b.width + b.height > 0);
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return plain({ x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y });
};
const pngSize = b64 => { const b = Buffer.from(b64.slice(0, 64), 'base64'); return b.toString('latin1', 1, 4) === 'PNG' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };

fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png']) fs.rmSync(path.join(OUT, f), { force: true });
if (INSPECT) for (const f of fs.readdirSync(OUT)) if (f.startsWith('inspect-')) fs.rmSync(path.join(OUT, f));
const slideB64 = fs.readFileSync(SLIDE).toString('base64');
const slideSize = pngSize(slideB64);

const server = new Server();
let mock = null, account, browser, context, page, capture;
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  if (capture) await capture.stop().catch(() => {});
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  if (account && providerId) await account.api(`/api/ai/providers/${encodeURIComponent(providerId)}`, { method: 'DELETE' }).catch(() => {});
  await server.stop();
  if (mock) await mock.close();
}
process.on('SIGINT', () => { shutdown().finally(() => process.exit(130)); });

const marks = {}, framing = {}, verified = {};
const problems = [];
try {
  if (MOCK) mock = await startModel({ log: s => console.log('  ' + s) });
  await server.start();
  const password = crypto.randomBytes(12).toString('hex');
  server.manage('create-user', 'media-demo', password);
  account = await new Account(server, 'media-demo', password).login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  const connection = await connectAi(account, mock);
  console.log(`AI connection: ${connection.protocol} · ${MOCK ? 'scripted' : connection.model} · ${connection.test}`);
  await account.api('/api/prefs/profile', { method: 'PATCH', body: { set: { theme: 'light', language: 'en', suggestTours: false } } });

  // Off camera: the fresh page, its first block and an empty one.
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  const pageId = note.id;
  await account.api(`/api/blocks/${pageId}/children`, { method: 'PUT', body: { blocks: [INTRO, ''].map(content => ({ content, children: [] })) } });
  const seeded = (await account.api(`/api/blocks/${pageId}/subtree`)).block.children || [];
  if (JSON.stringify(seeded.map(b => b.content)) !== JSON.stringify([INTRO, ''])) throw new Error(`Seeded blocks are ${JSON.stringify(seeded.map(b => b.content))}`);
  const eqId = seeded[1].id;

  browser = await launch();
  context = await account.context(browser, RETINA);
  context.__cdpPort = browser.__cdpPort;
  context.__device = DEVICE;
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: server.base });
  await context.addInitScript(scale => {
    try {
      localStorage.setItem('gamma-suggest-tours', '0');
      localStorage.setItem('gamma-ink-tools', '');
      localStorage.setItem('gamma-ui-scale', scale);
    } catch {}
  }, UI_SCALE);
  await addCursor(context);
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/') && r.status() >= 400) problems.push(`${r.status()} ${u.pathname}`);
  });
  const requests = [];
  page.on('request', r => {
    if (new URL(r.url()).pathname !== '/api/ai/chat' || r.method() !== 'POST') return;
    const b = r.postDataJSON() || {};
    requests.push({ prompt: b.prompt, page_id: b.page_id, focus_block_id: b.focus_block_id, model: b.model,
      images: (b.images || []).map(src => { const data = String(src).split(',')[1] || ''; return { type: String(src).slice(5, String(src).indexOf(';')), size: pngSize(data), bytes: Math.round(data.length * 3 / 4) }; }) });
  });

  await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
  const rows = page.locator('.blockRow');
  await rows.filter({ hasText: 'two-level atom' }).first().waitFor({ timeout: 60000 });
  const got = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  if (got.join() !== [DEVICE.width, DEVICE.height, DEVICE.scale].join()) throw new Error(`Window is ${got.join(' x ')}`);
  const uiScale = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim());
  if (+uiScale !== +UI_SCALE) throw new Error(`The interface size is ${uiScale}`);
  if (await page.locator('[data-page="1"]').count()) throw new Error('A PDF is showing');
  await openChat(page);
  const input = page.locator('.chatInput');
  await input.waitFor();
  if (await page.locator('.chatSetup').count()) throw new Error('The chat shows the setup card: no AI connection is visible to it');
  await page.waitForTimeout(2500);   // the login check runs 1.5 s after load
  if (await page.locator('.chatHealthStrip').count()) throw new Error(`The chat reports the AI connection unhealthy: ${await page.locator('.chatHealthStrip').innerText()}`);
  framing.chat = plain(await page.locator('.dockSlot').filter({ has: input }).first().boundingBox());
  verified.modelLabel = (await page.locator('.chatPanel').first().innerText().catch(() => '')).match(new RegExp(MOCK ? MOCK_MODEL : (connection.model || '^$')))?.[0] || '';

  // Off camera: the caret into the empty block.
  const eqRow = page.locator(`.blockRow[data-block-id="${eqId}"]`).first();
  const emptyRow = (await eqRow.count()) ? eqRow : rows.nth(1);
  const eb = await emptyRow.boundingBox();
  await page.mouse.move(eb.x + 60, eb.y + eb.height / 2);
  await page.mouse.down(); await page.mouse.up();
  const editor = page.locator('.blockEditorCm .cm-content');
  await editor.waitFor();
  const doc = () => page.evaluate(() => {
    const el = document.querySelector('.blockEditorCm .cm-content');
    // CodeMirror 6.4x keeps its view on the content DOM's tile.
    const view = el && (el.cmTile?.root?.view || el.cmView?.view);
    return el ? (view ? view.state.doc.toString() : '(no view)') : null;
  });
  if ((await doc()) !== '') throw new Error(`The block being edited holds ${JSON.stringify(await doc())}`);
  // The pointer rests below the notes, clear of the text and the popups.
  let pointer = [Math.round(eb.x + Math.min(eb.width * 0.55, 560)), Math.min(DEVICE.height - 90, Math.round(eb.y + 420))];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1200);
  if (INSPECT) await page.screenshot({ path: path.join(OUT, 'inspect-0-start.png') });

  // The page logs, every animation frame, what is drawn (wall-clock ms).
  await page.evaluate(() => {
    window.__f12 = [];
    let last = '';
    const box = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width ? { x: b.x, y: b.y, width: b.width, height: b.height } : null; };
    const tick = () => {
      const ac = document.querySelector('.latexAcPopup');
      const acSel = ac?.querySelector('.latexAcItem.selected .latexAcName')?.textContent || '';
      const preview = document.querySelector('.mathPreviewTip');
      const katex = [...document.querySelectorAll('.blockRow .blockRendered .katex-display')].filter(k => !k.closest('.aiGhostWrap'));
      const ghost = document.querySelector('.aiGhostWrap');
      const img = document.querySelectorAll('.chatImgPreview img').length;
      const approval = document.querySelector('.chatApproval:not(.sent)');
      const rows = document.querySelectorAll('.chatBubbleRow.ai');
      const row = rows[rows.length - 1];
      const bubble = row?.querySelector('.chatBubble.ai');
      const replyLen = bubble ? [...bubble.querySelectorAll('p, li')].reduce((n, e) => n + e.textContent.length, 0) : 0;
      const stop = !!document.querySelector('.chatStopBtn');
      const thinking = !!row?.querySelector('.chatThinking');
      const chip = document.querySelector('.chatSelChip.isCursor .chatSelChipText')?.textContent?.trim() || '';
      const key = [!!ac, acSel, !!preview, katex.length, !!ghost, ghost?.textContent?.length || 0, img, !!approval, !!row, replyLen, stop, thinking, chip].join('|');
      if (key !== last) {
        last = key;
        window.__f12.push({ t: Date.now(), ac: !!ac, acSel, acBox: box(ac), preview: !!preview, previewBox: box(preview),
          katex: katex.length, ghost: !!ghost, ghostLen: ghost?.textContent?.length || 0, img, approval: !!approval, row: !!row, replyLen, stop, thinking, chip });
      }
      window.__f12raf = requestAnimationFrame(tick);
    };
    tick();
  });

  // A full-window keep-alive besides startCapture's 1px dot: the capturer
  // locks onto a region the typing redraws on every key (the long source and
  // its preview) and then samples at the typing cadence, dropping frames for
  // ~0.13 s at a time and ~0.27 s after the last key (measured: the page's
  // own rAF had no gap). A white layer at opacity 0.001-0.002 over the whole
  // window damages every frame at 60 Hz, so the whole window is what it
  // samples. It lightens the darkest text by under half a level: invisible.
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.id = '__keepalive_full';
    d.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:.001;pointer-events:none;z-index:2147483646';
    document.body.appendChild(d);
    d.animate([{ opacity: 0.001 }, { opacity: 0.002 }], { duration: 400, iterations: Infinity, direction: 'alternate' });
  });
  if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
  const t0wall = INSPECT ? Date.now() : Date.now() - capture.clock() * 1000;
  const at = () => Math.round(Date.now() - t0wall) / 1000;
  const toClock = ms => Math.round(ms - t0wall) / 1000;
  const shot = async name => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };
  // Time-paced pointer samples (f6-reference.mjs), eased.
  async function glide(to, duration = 500) {
    const from = pointer, t = performance.now(), n = Math.ceil(duration / 16);
    for (let i = 1; i <= n; i++) {
      const u = i / n, e = u * u * (3 - 2 * u);
      pointer = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      await page.mouse.move(...pointer);
      const wait = t + duration * i / n - performance.now();
      if (wait > 0) await page.waitForTimeout(wait);
    }
  }
  async function when(fn, what, timeout = 8000) {
    const t = performance.now();
    while (performance.now() - t < timeout) {
      if (await fn()) return at();
      await page.waitForTimeout(16);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); };

  // 1. The page, the caret in the empty block.
  await page.waitForTimeout(150);
  marks.start = at();
  await page.waitForTimeout(650);

  // 2. The equation, with the formula editor's autocomplete.
  marks.type_start = at();
  const picks = [];
  const stepLog = [];
  for (const [op, arg, ms] of EQ_STEPS) {
    stepLog.push({ t: at(), op, arg });
    if (op === 'type') await page.keyboard.type(arg, { delay: ms ?? MATH_MS });
    else if (op === 'key') { await page.waitForTimeout(80); await page.keyboard.press(arg); await page.waitForTimeout(50); }
    else if (op === 'pause') await page.waitForTimeout(arg);
    else if (op === 'pick') {
      const sel = page.locator('.latexAcPopup .latexAcItem.selected .latexAcName');
      await when(async () => (await sel.count()) && (await sel.innerText()) === arg, `the completion ${arg}`, 3000);
      if (!picks.length) await shot('1-autocomplete');
      await page.waitForTimeout(125);
      await page.keyboard.press('Tab');
      picks.push(arg);
      await page.waitForTimeout(70);
    }
  }
  marks.eq_typed = at();
  const typedEq = await doc();
  if (typedEq !== EQ) throw new Error(`The equation block holds ${JSON.stringify(typedEq)}`);
  const previewEl = page.locator('.mathPreviewTip');
  if (!await previewEl.isVisible()) throw new Error('The live preview is not showing');
  framing.preview = plain(await previewEl.boundingBox());
  await shot('2-eq-typed');
  await page.waitForTimeout(450);

  // 3. Commit: past the closing $$, Shift+Enter starts the next block and the
  // equation renders.
  await page.keyboard.press('Control+End');
  await page.waitForTimeout(80);
  await page.keyboard.press('Shift+Enter');
  const katex0 = page.locator('.blockRow .blockRendered .katex-display').first();
  marks.eq_rendered = await when(() => katex0.isVisible(), 'the rendered equation');
  await when(async () => (await doc()) === '', 'the new empty block');
  await page.waitForTimeout(350);
  await shot('3-eq-rendered');

  // 4. The caption, typed fast; the caret stays on it.
  const captionStart = at();
  await page.keyboard.type(CAPTION, { delay: CAPTION_MS });
  marks.caption_typed = at();
  if ((await doc()) !== CAPTION) throw new Error(`The caption block holds ${JSON.stringify(await doc())}`);
  const cursorChip = page.locator('.chatSelChip.isCursor');
  await page.waitForTimeout(500);
  await shot('4-caption');

  // 5. Into the chat: paste the slide, type the request, send.
  const ib = await input.boundingBox();
  await glide([ib.x + Math.min(90, ib.width * 0.25), ib.y + ib.height / 2], 620);
  await page.waitForTimeout(100);
  await press();
  if (!await input.evaluate(el => el === document.activeElement)) throw new Error('The message box did not take the focus');
  // The picture goes on the clipboard just before the paste (headless's own clipboard).
  await clipboardImage(page, slideB64);
  await page.waitForTimeout(250);
  const pasteAt = Date.now();
  await page.keyboard.press('Control+v');
  const preview = page.locator('.chatImgPreview img').first();
  await when(() => preview.isVisible(), 'the pasted slide', 5000);
  const pastedSize = await preview.evaluate(img => [img.naturalWidth, img.naturalHeight]);
  if (await cursorChip.count() !== 1) throw new Error('The chat shows no "Block at your cursor" chip');
  const chipText = (await cursorChip.locator('.chatSelChipText').innerText()).replace(/\s+/g, ' ').trim();
  if (chipText !== CAPTION) throw new Error(`The cursor chip shows ${JSON.stringify(chipText)}`);
  // Off the text being typed, clear of the composer.
  await page.waitForTimeout(500);
  await shot('5-pasted');
  await glide([ib.x + ib.width * 0.6, ib.y - 150], 380);
  marks.ask_start = at();
  await page.keyboard.type(ASK, { delay: ASK_MS });
  marks.ask_typed = at();
  if ((await input.inputValue()) !== ASK) throw new Error(`The message box holds ${JSON.stringify(await input.inputValue())}`);
  framing.composer = plain(await page.locator('.chatComposer').first().boundingBox());
  framing.cursor_chip = plain(await cursorChip.boundingBox());
  await page.waitForTimeout(450);
  await shot('6-ask');
  const sentWall = Date.now();
  await page.keyboard.press('Enter');
  marks.ask_sent = toClock(sentWall);

  // 6. The approval card; Allow once; the block lands; the reply finishes.
  const card = page.locator('.chatApproval:not(.sent)').first();
  await card.waitFor({ timeout: MOCK ? 20000 : 240000 });
  const approvalWall = Date.now();
  await page.waitForTimeout(150);
  framing.approval = plain(await card.boundingBox());
  const approvalText = (await card.innerText()).replace(/\s+\n/g, '\n').trim();
  if (!approvalText.includes('Edit note blocks')) throw new Error(`The approval card reads ${JSON.stringify(approvalText)}`);
  await shot('7-approval');
  await page.waitForTimeout(1050);
  const allow = card.getByRole('button', { name: 'Allow once', exact: true });
  const ab = await allow.boundingBox();
  await glide([ab.x + ab.width * 0.45, ab.y + ab.height / 2], 520);
  await page.waitForTimeout(160);
  const allowWall = Date.now();
  await press();
  marks.allowed = toClock(allowWall);
  // The pointer leaves the button for the blank chat under where the reply ends.
  await page.waitForTimeout(120);
  await glide([framing.chat.x + framing.chat.width * 0.36, Math.min(framing.composer.y - 45, framing.approval.y + framing.approval.height + 20)], 520);
  await when(async () => (await page.evaluate(() => [...document.querySelectorAll('.blockRow .blockRendered .katex-display')].filter(k => !k.closest('.aiGhostWrap')).length)) >= 2, 'the inserted equation', MOCK ? 15000 : 120000);
  await when(async () => !(await page.locator('.chatStopBtn').count()) && !(await page.locator('.chatBubbleRow.ai .chatThinking').count()), 'the reply', MOCK ? 15000 : 240000);
  await page.waitForTimeout(120);
  const log = await page.evaluate(() => window.__f12);
  const first = (pred, from = 0) => log.find(s => s.t >= from && pred(s));
  const answeredEntry = first(s => !s.stop && !s.thinking && s.replyLen > 0 && s.row, allowWall);
  const answeredWall = answeredEntry ? answeredEntry.t : Date.now();
  const insertedEntry = first(s => s.katex >= 2, allowWall);
  const holdUntil = toClock(answeredWall) + 1.2;
  const ins = page.locator('.blockRow', { has: page.locator('.blockRendered .katex-display') }).filter({ hasText: 'sin' }).last();
  framing.inserted = plain(await ins.boundingBox());
  // (the pointer holds still through the end)
  while (at() < holdUntil + 0.3) await page.waitForTimeout(20);
  const stopped = at();
  await page.evaluate(() => cancelAnimationFrame(window.__f12raf));
  const frames = capture ? await capture.stop() : null; capture = null;
  await page.evaluate(() => document.getElementById('__keepalive_full')?.remove());
  await page.screenshot({ path: path.join(OUT, INSPECT ? 'inspect-8-end.png' : 'final.png') });

  // Marks from what was drawn: the first captured frame at or after it.
  const frameAt = t => frames ? +(frames.find(f => f.t >= t)?.t ?? t).toFixed(3) : +t.toFixed(3);
  const ac1 = first(s => s.ac && s.acBox);
  if (!ac1) throw new Error('The autocomplete never showed');
  marks.autocomplete_1 = frameAt(toClock(ac1.t));
  framing.autocomplete = plain(ac1.acBox);
  const rendered = first(s => s.katex >= 1);
  marks.eq_rendered = frameAt(toClock(rendered.t));
  marks.slide_pasted = frameAt(toClock(first(s => s.img >= 1, pasteAt).t));
  marks.approval = frameAt(toClock(first(s => s.approval, sentWall)?.t ?? approvalWall));
  const ghost = first(s => s.ghost, sentWall);
  if (ghost) marks.ghost = frameAt(toClock(ghost.t));
  marks.inserted = frameAt(toClock(insertedEntry ? insertedEntry.t : Date.now()));
  marks.answered = frameAt(toClock(answeredWall));
  marks.end = +(marks.answered + 1.2).toFixed(3);
  if (stopped < marks.end) throw new Error(`The capture stopped at ${stopped}, before the end of the hold`);
  for (const k of Object.keys(marks)) marks[k] = +(+marks[k]).toFixed(3);
  const order = ['start', 'type_start', 'autocomplete_1', 'eq_typed', 'eq_rendered', 'caption_typed', 'slide_pasted', 'ask_typed', 'ask_sent', 'approval', 'allowed', 'inserted', 'answered', 'end'];
  for (let i = 1; i < order.length; i++) if (!(marks[order[i]] >= marks[order[i - 1]])) throw new Error(`Mark ${order[i]} (${marks[order[i]]}) is before ${order[i - 1]} (${marks[order[i - 1]]})`);
  if (marks.end - marks.answered < 1.2 - 1e-6) throw new Error('The final hold is short');
  if (frames && frames.at(-1).t < marks.end - 0.2) throw new Error(`The last frame is at ${frames.at(-1).t}`);

  // Framing of the note's blocks, from the page as it ended.
  const boxOfRow = async text => plain(await page.locator('.blockRow').filter({ hasText: text }).last().boundingBox());
  framing.equation_block = plain(await page.locator('.blockRow', { has: page.locator('.blockRendered .katex-display') }).first().boundingBox());
  framing.caption_block = await boxOfRow(CAPTION);
  framing.intro_block = await boxOfRow('two-level atom');

  // ---- verify off camera ----------------------------------------------------
  const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
  const kids = block.children || [];
  const contents = kids.map(b => b.content);
  const ci = contents.indexOf(CAPTION);
  const inserted = kids[ci + 1];
  Object.assign(verified, {
    pageId, title: block.content, blocks: contents,
    typedEquation: contents[1] === EQ, typedEquationBlock: kids[1]?.id === eqId ? 'the seeded empty block' : kids[1]?.id,
    caption: ci === 2,
    insertedLatex: inserted?.content === LATEX, insertedAfterCaption: ci >= 0 && inserted?.content === LATEX && !(kids[ci].children || []).length,
    insertedBlockId: inserted?.id, topLevelBlocks: kids.length,
    picks, chipText, approvalText: approvalText.slice(0, 600),
    pastedPicture: { slide: SLIDE.replace(/\\/g, '/'), slideSize, pastedSize },
  });
  if (!verified.typedEquation) problems.push(`block 2 is ${JSON.stringify(contents[1])}`);
  if (!verified.caption) problems.push(`the caption is block ${ci + 1}`);
  if (!verified.insertedAfterCaption) problems.push(`the block after the caption is ${JSON.stringify(inserted?.content)}`);
  if (kids.length !== 4) problems.push(`the page has ${kids.length} top-level blocks`);
  // What the request carried, as sent and as the model got it.
  const req = requests[0];
  verified.request = req ? { ...req, prompt: req.prompt } : null;
  if (!req || requests.length !== 1) problems.push(`${requests.length} chat requests`);
  else {
    if (req.prompt !== ASK) problems.push(`the request asked ${JSON.stringify(req.prompt)}`);
    if (req.page_id !== pageId) problems.push('the request is not this page\'s');
    if (req.focus_block_id !== kids[ci]?.id) problems.push(`the request's cursor block is ${req.focus_block_id}`);
    if (req.images.length !== 1 || JSON.stringify(req.images[0].size) !== JSON.stringify(slideSize)) problems.push(`the request carried ${JSON.stringify(req.images)}`);
  }
  if (mock) {
    const calls = mock.calls.filter(c => c.stream);
    const call = calls.find(c => c.toolCall);
    verified.scripted = {
      turns: calls.map(c => ({ toolTurns: c.toolTurns, tools: c.tools.length, pageId: c.pageId, cursorId: c.cursorId, cursorText: c.cursorText,
        images: c.images, toolCall: c.toolCall, toolResults: c.toolResults, reply: c.reply })),
    };
    if (!call || call.images.length !== 1 || call.cursorId !== kids[ci]?.id || call.pageId !== pageId) problems.push('the scripted model did not get the picture, the page and the cursor block');
  }
  // The saved chat.
  let saved;
  for (let i = 0; i < 40; i++) {
    saved = await account.api(`/api/chats/${pageId}`).catch(() => null);
    if ((saved?.messages || []).some(m => m.role === 'ai' && m.text)) break;
    await page.waitForTimeout(250);
  }
  const messages = saved?.messages || [];
  const userMsg = messages.find(m => m.role === 'user');
  const aiMsg = messages.filter(m => m.role === 'ai').at(-1);
  verified.chat = { question: userMsg?.text, reply: aiMsg?.text,
    actions: (aiMsg?.actions || []).map(a => ({ tool: a.tool || a.kind, args: a.args, error: !!a.error, summary: a.summary, block_id: a.block_id })) };
  if (!(userMsg?.text || '').startsWith(ASK)) problems.push('the saved question differs');
  const createAction = verified.chat.actions.find(a => a.tool === 'create_block' && !a.error);
  if (!createAction) problems.push('no create_block action in the saved reply');
  verified.toolCall = createAction ? { name: 'create_block', args: createAction.args } : null;
  verified.reply = aiMsg?.text || '';
  if (!/^Added the display-math equation under/.test(verified.reply) && MOCK) problems.push(`the reply is ${JSON.stringify(verified.reply)}`);
  // After a reload both equations render as KaTeX.
  await page.reload();
  await page.locator('.blockRow').filter({ hasText: 'two-level atom' }).first().waitFor({ timeout: 60000 });
  await page.waitForFunction(() => document.querySelectorAll('.blockRendered .katex-display').length >= 2, null, { timeout: 15000 }).catch(() => {});
  const after = await page.evaluate(() => ({ katex: document.querySelectorAll('.blockRendered .katex-display').length, errors: document.querySelectorAll('.blockRendered .katex-error').length }));
  verified.reload = after;
  if (after.katex !== 2 || after.errors) problems.push(`after a reload: ${JSON.stringify(after)}`);
  verified.model = MOCK ? 'scripted' : `real:${connection.model}`;
  verified.connection = { protocol: connection.protocol, model: MOCK ? MOCK_MODEL : connection.model, base_url: connection.base_url, test: connection.test };
  verified.uiScale = +uiScale;

  if (INSPECT) {
    console.log(JSON.stringify({ marks, framing, verified, problems }, null, 1));
  } else {
    // Frame rate per mark window, and the longest gap between frames.
    const fl = frames;
    const windows = {};
    for (let i = 1; i < order.length; i++) {
      const a = marks[order[i - 1]], b = marks[order[i]];
      const inWin = fl.filter(f => f.t >= a && f.t < b);
      let gap = 0;
      for (let j = 1; j < fl.length; j++) if (fl[j].t > a && fl[j - 1].t < b) gap = Math.max(gap, Math.min(fl[j].t, b) - Math.max(fl[j - 1].t, a));
      windows[`${order[i - 1]}→${order[i]}`] = { fps: b > a ? +(inWin.length / (b - a)).toFixed(1) : null, maxGap: +gap.toFixed(3) };
    }
    const span = fl.at(-1).t - fl[0].t;
    const gaps = fl.slice(1).map((f, i) => f.t - fl[i].t);
    const typingGap = (a, b) => Math.max(0, ...fl.slice(1).map((f, i) => (f.t > a && fl[i].t < b) ? f.t - fl[i].t : 0));
    verified.diagnostics = { steps: stepLog };
    verified.capture = {
      frames: fl.length, fps: +(fl.length / span).toFixed(1), maxGap: +Math.max(...gaps).toFixed(3),
      typingMaxGap: +Math.max(typingGap(marks.type_start, marks.eq_typed), typingGap(captionStart, marks.caption_typed), typingGap(marks.ask_start, marks.ask_typed)).toFixed(3),
      windows,
    };
    if (verified.capture.typingMaxGap > 0.1) problems.push(`a ${verified.capture.typingMaxGap} s gap between frames while typing`);
    for (const [k, w] of Object.entries(windows)) if (w.fps != null && w.fps < 30) problems.push(`${w.fps} fps in ${k}`);

    // The contact sheet: a frame per beat.
    const beats = [marks.start + 0.2, marks.autocomplete_1 + 0.08, marks.type_start + (marks.eq_typed - marks.type_start) * 0.55, marks.eq_typed,
      marks.eq_rendered + 0.15, marks.caption_typed + 0.05, marks.slide_pasted + 0.2, marks.ask_typed + 0.05,
      (marks.ask_sent + marks.approval) / 2, marks.approval + 0.4, marks.allowed + 0.05, marks.inserted + 0.15, marks.answered + 0.1, marks.end - 0.05];
    execFileSync(path.resolve(PROJECT, '../../.venv/Scripts/python.exe'), [path.resolve(PROJECT, '../../tools/frames-sheet.py'), path.join(OUT, 'frames'),
      '--times', beats.map(t => t.toFixed(2)).join(','), '--out', path.join(OUT, 'contact.png')], { cwd: PROJECT, stdio: 'inherit' });
    verified.contactTimes = beats.map(t => +t.toFixed(2));
  }
  verified.problems = problems;
  verified.ok = !problems.length;
  if (!INSPECT && verified.ok) {
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DEVICE.width, height: DEVICE.height, scale: DEVICE.scale,
      marks, framing, verified }, null, 1));
  }
  console.log(JSON.stringify({ marks, capture: verified.capture, problems }, null, 1));
  if (problems.length && verified.diagnostics) console.log(JSON.stringify(verified.diagnostics));
  if (!verified.ok) { console.log('VERIFY FAILED'); process.exitCode = 1; }
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  console.error(redact(error.stack || error));
  if (problems.length) console.error(problems.join('\n'));
  process.exitCode = 1;
} finally {
  await shutdown();
}
