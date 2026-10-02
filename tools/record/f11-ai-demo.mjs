// F11 AI demo: one continuous AI-chat take on the curated paper (Bluvstein
// et al. 2022, "A quantum processor based on coherent transport of entangled
// atom arrays"), the AI Chat docked right, Notes closed, light English UI,
// a 1440 x 900 window at 2x.
//
// Part A, a figure. The PDF opens on Fig. 1 (page 2) with the chat as wide
// as in the README capture. A Ctrl+drag box around panels c and d drops the
// figure into the chat; the user types "What do panels c and d show?" and
// sends it. The answer streams with a p. 2 citation on a verbatim caption
// quote; hovering the chip previews the quote, clicking it jumps the PDF to
// the highlighted passage.
// Part B, a cited paper. The PDF scrolls to page 1's abstract; a drag
// selects the clause "hyperfine states are used for robust quantum
// information storage, and excitation into Rydberg states is used for
// entanglement generation³⁻⁵" (a "PDF passage" chip in the chat); the user
// asks "Read reference 5 and explain how it stores qubits." The agent
// searches the registries (search_papers) and reads arXiv 1908.06101
// (fetch_paper) while the steps pill names each step; the answer names the
// paper and explains it. A click on the steps pill expands every call.
//
// Runs Gamma's isolated e2e backend (harness Server: free port, throwaway
// data dir, registry lookups on so search_papers reaches Crossref / arXiv /
// OpenAlex) over the private build, with the curated demo.zip imported into
// a throwaway account. Never the developer's servers (9001 / 5173 / 9002).
//
// The model:
//   --mock   starts the scripted model (mock/ai-demo-model.mjs) on a free
//            port and connects to it as an OpenAI-compatible service. Its
//            words are scripted; Gamma runs the tools for real.
//   else     GAMMA_AI_KIND (anthropic | openai), GAMMA_AI_KEY, optional
//            GAMMA_AI_MODEL / GAMMA_AI_BASE_URL / GAMMA_AI_EFFORT, as in
//            f6-reference.mjs. Read once, removed from the environment, never
//            printed; the entry is deleted before the server goes away.
// The connection is saved through Gamma's own API (POST /api/ai/providers,
// tested with POST /api/ai/providers/<id>/test), as Settings -> AI does.
//
//   GAMMA_E2E_DIST=D:\Codes\Github\gamma\artifacts\readme-media\dist node tools/record/f11-ai-demo.mjs --mock
// Options: --inspect (set up, screenshot, stop before the take), F11_OUT
// (another output folder), F11_DEBUG (a folder for the saved chat, the p. 6
// jump and an unverified timing), F11_CPS (the scripted model's characters per
// second, default 50), F11_MODEL_ID (the scripted model's id, default
// demo-model), F11_QUALITY (the frames' JPEG quality, default 85: at 90 the
// text-dense frames of Part B take long enough to encode and send that the
// screencast falls under 30 fps), F11_TRACE (with F11_DEBUG: a Chrome trace
// of the take).
// Writes footage/f11-ai-demo/{frames/, final.png, contact.png, timing.json};
// timing.json last, once the take is verified (failure.png on failure).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import { Worker } from 'node:worker_threads';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { chromium, VIEW, RETINA, addCursor, openChat, CURATED } from '../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../gamma/frontend/tests/e2e/harness.mjs';
import { REFERENCE, QUOTES, GROUNDING, folded } from './mock/ai-demo-model.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../..');
const GAMMA = path.resolve(PROJECT, '../gamma');
const MOCK = process.argv.includes('--mock');
const INSPECT = process.argv.includes('--inspect');
// F11_DEBUG: a folder for the saved chat and the unverified timing (debugging).
const DEBUG = process.env.F11_DEBUG ? path.resolve(process.env.F11_DEBUG) : '';
if (DEBUG) fs.mkdirSync(DEBUG, { recursive: true });
const OUT = process.env.F11_OUT ? path.resolve(process.env.F11_OUT) : path.join(PROJECT, 'footage/f11-ai-demo');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');

const pageId = CURATED.atoms;
const QUESTION1 = 'What do panels c and d show?';
const QUESTION2 = 'Read reference 5 and explain how it stores qubits.';
// The abstract's clause (f6-reference.mjs): from "hyperfine" to the end of
// its superscript citation "3–5", over three lines.
const PASSAGE = { from: 'hyperfine states are', line2: 'used for robust quantum information storage',
  line3: 'used for entanglement generation', sup: /^\s*3\s*[–-]\s*5\s*$/ };
const PASSAGE_RE = /^hyperfine states are used for robust quantum information storage, and excitation into Rydberg states is used for entanglement generation\s*3\s*[–-]\s*5$/;
const TYPE_MS = 52;          // typing cadence (ms per key, jittered)
const QUALITY = Number(process.env.F11_QUALITY || 85); // the frames' JPEG quality
const SASH_X = 790;          // the README capture's split: PDF left, chat right
const round = (v) => Math.round(v * 1000) / 1000;
const plain = (b) => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };

// ---- the AI connection -----------------------------------------------------
const AI = {
  kind: (process.env.GAMMA_AI_KIND || '').trim().toLowerCase(),
  key: (process.env.GAMMA_AI_KEY || '').trim(),
  model: (process.env.GAMMA_AI_MODEL || '').trim(),
  base: (process.env.GAMMA_AI_BASE_URL || '').trim(),
  effort: (process.env.GAMMA_AI_EFFORT || '').trim(),
};
for (const k of ['GAMMA_AI_KIND', 'GAMMA_AI_KEY', 'GAMMA_AI_MODEL', 'GAMMA_AI_BASE_URL', 'GAMMA_AI_EFFORT']) delete process.env[k];
const redact = (s) => {
  let text = String(s ?? '');
  if (AI.key.length >= 6) text = text.split(AI.key).join('***');
  return text.replace(/\b(sk|key|xai|gsk)-[A-Za-z0-9_\-]{6,}/g, '$1-***');
};
if (!MOCK) {
  if (!['anthropic', 'openai'].includes(AI.kind)) throw new Error('Set GAMMA_AI_KIND to anthropic or openai, or run with --mock');
  if (!AI.key) throw new Error('Set GAMMA_AI_KEY, or run with --mock');
  if (AI.base && !/^https?:\/\//.test(AI.base)) throw new Error('GAMMA_AI_BASE_URL must start with http(s)://');
}

// The scripted model as a child process: its streaming timers stay off the
// recorder's event loop. Resolves {port, proc, log()}.
function startMockModel() {
  const proc = spawn(process.execPath, [path.join(HERE, 'mock/ai-demo-model.mjs'), '--page', pageId,
    '--cps', process.env.F11_CPS || '50', '--model', process.env.F11_MODEL_ID || 'demo-model'], { stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise((resolve, reject) => {
    let out = '';
    proc.on('error', reject);
    proc.on('exit', (code) => reject(new Error(`The scripted model exited (${code})`)));
    proc.stdout.on('data', (d) => {
      out += d;
      const m = out.match(/\{"port":(\d+)\}/);
      if (m) {
        const port = Number(m[1]);
        resolve({ port, proc, log: async () => (await fetch(`http://127.0.0.1:${port}/__log`)).json() });
      }
    });
  });
}

let providerId = '';
async function connectAi(account, mock) {
  const conf = mock
    ? { protocol: 'openai', api_key: `sk-scripted-${crypto.randomBytes(9).toString('hex')}`, base_url: `http://127.0.0.1:${mock.port}`, models: process.env.F11_MODEL_ID || 'demo-model' }
    : { protocol: AI.kind, api_key: AI.key, base_url: AI.base, models: AI.model };
  try {
    const { providers } = await account.api('/api/ai/providers', { method: 'POST', body: { name: '', ...conf } });
    const id = providerId = providers.at(-1).id;
    let model = conf.models;
    if (!model) {
      // As the connect dialog: the first model of the provider's live list.
      const { models } = await account.api('/api/ai/model-catalog', { method: 'POST', body: { provider_id: id, protocol: conf.protocol } });
      model = models?.[0];
      if (!model) throw new Error('The provider lists no chat model; set GAMMA_AI_MODEL');
      await account.api(`/api/ai/providers/${encodeURIComponent(id)}`, { method: 'PUT', body: { protocol: conf.protocol, models: model } });
    }
    const test = await account.api(`/api/ai/providers/${encodeURIComponent(id)}/test`, { method: 'POST', body: {} });
    if (!test.ok) throw new Error(`AI connection test failed (${test.kind || 'error'}): ${test.error}`);
    return { id, model, protocol: conf.protocol, base_url: mock ? conf.base_url : (AI.base || '(default)'), test: `ok, ${test.latency_ms} ms` };
  } catch (e) {
    throw new Error(redact(e.message || e));
  }
}

// The 2x window (runtime.mjs's launchRetina, whose DevTools port is private
// to it): the window is the viewport, devicePixelRatio 2, the GPU on, and a
// DevTools port of our own for the capture worker. Tour offers off, as there.
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  s.on('error', reject);
});
async function launchBrowser() {
  const port = await freePort();
  const b = await chromium.launch({ headless: true, args: [`--force-device-scale-factor=${VIEW.scale}`,
    `--window-size=${VIEW.width},${VIEW.height}`, '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`] });
  b.__cdpPort = port;
  const newContext = b.newContext.bind(b);
  b.newContext = async (options) => {
    const c = await newContext(options);
    await c.addInitScript(() => { try { localStorage.setItem('gamma-suggest-tours', '0'); } catch {} });
    return c;
  };
  return b;
}

// The screencast (runtime.mjs's capture worker) with two changes:
// - f4-ipad-ink.mjs's keep-alive: a screencast only sends a frame when the
//   compositor draws one, so a still page sends none. A 1 px, all-but-
//   transparent dot in a corner, nudged by a compositor animation, keeps
//   frames coming without a visible change. (The compositor still skips
//   frames now and then while nothing on screen changes; the take's gap
//   check below compares the frames on either side of each gap.)
// - The frames stay in memory until the capture stops: no 30 MB/s of new
//   files for the system to scan and index while the browser encodes the
//   next frames. (Spills to disk past 3 GB.)
const CAPTURE_WORKER = `
const { workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const { url, dir, t0, quality, width, height } = workerData;
const frames = [], held = [];
let id = 0, error = null, bytes = 0, stopping = false;
const ws = new WebSocket(url);
const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
ws.onopen = () => send('Page.startScreencast', { format: 'jpeg', quality, maxWidth: width, maxHeight: height });
ws.onerror = e => { if (stopping) return; error = String(e.message || e.type); if (id <= 1) parentPort.postMessage({ error }); };
ws.onmessage = ({ data }) => {
  if (stopping) return;
  const m = JSON.parse(data);
  if (m.error) error = m.error.message;
  if (m.id === 1) parentPort.postMessage({ error });
  if (m.method !== 'Page.screencastFrame') return;
  send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  const file = String(frames.length).padStart(6, '0') + '.jpg';
  frames.push({ t: (m.params.metadata.timestamp * 1000 - t0) / 1000, file });
  const jpeg = Buffer.from(m.params.data, 'base64');
  if (bytes > 3e9) fs.writeFileSync(path.join(dir, file), jpeg);
  else { held.push([file, jpeg]); bytes += jpeg.length; }
};
parentPort.on('message', async () => {
  if (ws.readyState === 1) send('Page.stopScreencast');
  stopping = true;
  ws.close();
  for (let i = 0; i < held.length; i += 16) {
    await Promise.all(held.slice(i, i + 16).map(([file, jpeg]) => fs.promises.writeFile(path.join(dir, file), jpeg)));
  }
  parentPort.postMessage({ frames, error });
});
`;
async function startCapture(page, dir, { quality = 90 } = {}) {
  const port = page.context().browser().__cdpPort;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.id = '__keepalive';
    d.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;background:#000;opacity:.004;pointer-events:none;z-index:2147483647';
    document.body.appendChild(d);
    d.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-0.5px)' }], { duration: 400, iterations: Infinity, direction: 'alternate' });
  });
  const session = await page.context().newCDPSession(page);
  const { targetInfo } = await session.send('Target.getTargetInfo');
  await session.detach();
  const size = { width: VIEW.width * VIEW.scale, height: VIEW.height * VIEW.scale };
  const t0 = Date.now();
  const worker = new Worker(CAPTURE_WORKER, { eval: true, workerData: {
    url: `ws://127.0.0.1:${port}/devtools/page/${targetInfo.targetId}`, dir, t0, quality, ...size } });
  const next = () => new Promise((resolve, reject) => { worker.once('message', resolve); worker.once('error', reject); });
  const ready = await next();
  if (ready.error) { await worker.terminate(); throw new Error(ready.error); }
  let stopped = null;
  return {
    clock: () => (Date.now() - t0) / 1000,
    stop() { return stopped ||= stopNow(); },
  };
  // Once: a second call (the shutdown after a failure) gets the same result.
  async function stopNow() {
    const done = next();
    worker.postMessage('stop');
    const { frames, error } = await done;
    await worker.terminate();
    await page.evaluate(() => document.getElementById('__keepalive')?.remove()).catch(() => {});
    if (error) throw new Error(error);
    if (frames.length < 2) throw new Error('The screencast delivered no frames');
    fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ ...size, scale: VIEW.scale, frames }));
    return frames;
  }
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png', 'inspect.png']) fs.rmSync(path.join(OUT, f), { force: true });

const server = new Server({ env: { GAMMA_METADATA_LOOKUP: 'on' } });
let mock, account, connection, browser, context, page, capture;
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  if (capture) await capture.stop().catch(() => {});
  if (context) await context.close().catch(() => {});
  if (browser) await browser.close().catch(() => {});
  // The key leaves the account before the data dir is removed.
  if (account && providerId) await account.api(`/api/ai/providers/${encodeURIComponent(providerId)}`, { method: 'DELETE' }).catch(() => {});
  await server.stop();
  if (mock) { mock.proc.removeAllListeners('exit'); mock.proc.kill(); }
}
process.on('SIGINT', () => { shutdown().finally(() => process.exit(130)); });

const marks = {}, framing = {}, verified = {};
const problems = [];
try {
  if (MOCK) mock = await startMockModel();
  await server.start();
  const password = crypto.randomBytes(12).toString('hex');
  server.manage('create-user', 'media-demo', password);
  account = await new Account(server, 'media-demo', password).login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  await account.api(`/api/chats/${pageId}`, { method: 'DELETE' }).catch(() => {});
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  connection = await connectAi(account, mock);
  console.log(`AI connection: ${connection.protocol} · ${connection.model} · ${connection.test}${MOCK ? ' (scripted model)' : ''}`);
  // Light English UI; the chat reads the reference itself with fetch_paper
  // ("Read long papers with a helper" off), so the pill says "Fetching …".
  await account.api('/api/prefs/profile', { method: 'PATCH', body: { set: {
    theme: 'light', language: 'en', delegateReads: false, aiLoginCheck: 'ping',
    ...(AI.effort && !MOCK ? { chatEffort: AI.effort } : {}) } } });

  // Off camera: this PDF's text, for checking answer citations against it
  // with Gamma's own matcher (record-native-agentic.mjs).
  const [{ getDocument }, { citationRuns, matchCitation }, { parseGammaLink }] = await Promise.all([
    import('../../../gamma/frontend/node_modules/pdfjs-dist/legacy/build/pdf.mjs'),
    import('../../../gamma/frontend/src/pdf/pdfCitation.js'),
    import('../../../gamma/frontend/src/shared/model/gammaLinks.js')]);
  const block = await account.api(`/api/blocks/${pageId}`);
  const pdfResponse = await account.api(block.properties.source_url, { raw: true });
  const pdf = await getDocument({ data: new Uint8Array(await pdfResponse.arrayBuffer()), verbosity: 0 }).promise;
  const runs = [];
  for (let n = 1; n <= pdf.numPages; n++) runs[n] = citationRuns((await (await pdf.getPage(n)).getTextContent()).items);
  await pdf.destroy();
  const exact = (n, quote) => { const m = runs[n] && matchCitation(runs[n], quote); return !!m && m.status === 'matched' && !m.approximate; };
  // Citations in a reply's Markdown: [{page, quote, exact}].
  const citationsIn = (text) => [...(text || '').matchAll(/\]\((\/\?page=[^)\s]+)\)/g)].map((m) => {
    const p = parseGammaLink(m[1], server.base);
    return p?.kind === 'citation' ? { href: m[1], pageId: p.pageId, page: p.page, quote: p.quote, exact: !!p.quote && exact(p.page, p.quote) } : null;
  }).filter(Boolean);
  if (MOCK) for (const q of Object.values(QUOTES)) if (!exact(q.page, q.text)) throw new Error(`The scripted quote is not on p. ${q.page}: ${q.text}`);

  browser = await launchBrowser();
  context = await account.context(browser, RETINA);
  await context.addInitScript(() => { try { localStorage.setItem('gamma-ink-tools', ''); localStorage.setItem('gamma-theme', 'light'); } catch {} });
  await addCursor(context);
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  const win = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  if (win[0] !== VIEW.width || win[1] !== VIEW.height || win[2] !== VIEW.scale) throw new Error(`The window is ${win.join(' x ')}`);
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/') && r.status() >= 400) problems.push(`${r.status()} ${u.pathname}`);
  });
  // What each question carried to the server.
  const requests = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname !== '/api/ai/chat' || r.method() !== 'POST') return;
    const b = r.postDataJSON() || {};
    requests.push({ prompt: b.prompt, page_id: b.page_id, model: b.model, agent_scope: b.agent_scope, images: (b.images || []).length,
      selections: (b.selections || []).map((s) => ({ text: s.text, page: s.page })), paper_wait: b.paper_wait,
      delegate_reads: b.delegate_reads, web_search: b.permissions?.web_search ?? 'default', web_read: b.permissions?.web_read ?? 'default' });
  });
  // As after "Skip, and don't wait in this chat": a publisher wall leaves its
  // card under the reply instead of holding the reply (f6-reference.mjs).
  await page.route('**/api/ai/chat', (route) => {
    const req = route.request();
    if (req.method() !== 'POST') return route.continue();
    return route.continue({ postData: JSON.stringify({ ...req.postDataJSON(), paper_wait: false }) });
  });

  await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
  await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
  const notesClose = page.getByRole('button', { name: 'Close Notes', exact: true });
  if (await notesClose.isVisible()) await notesClose.click();
  await openChat(page);
  const input = page.locator('.chatInput');
  await input.waitFor();
  if (await page.locator('.chatSetup').count()) throw new Error('The chat shows the setup card: no AI connection is visible to it');
  // The README capture's split (record-native-agentic.mjs): the sash to x = 790.
  const sash = page.locator('[role="separator"][data-panel-group-direction="horizontal"]').first();
  const sb = await sash.boundingBox();
  await page.mouse.move(sb.x + 2, sb.y + 200);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(sb.x + 2 + (SASH_X - sb.x - 2) * i / 20, sb.y + 200);
  await page.mouse.up();
  // Open on Figure 1 (page 2), as the README capture does.
  const pageBox = page.getByRole('textbox', { name: 'Current page', exact: true });
  await page.waitForTimeout(800);
  const page2Top = () => page.evaluate(() => {
    const p = document.querySelector('[data-page="2"]'), v = document.querySelector('.pdfViewer');
    return p && v ? p.getBoundingClientRect().top - v.getBoundingClientRect().top : null;
  });
  for (let i = 0; i < 4; i++) {
    await pageBox.fill('2');
    await pageBox.press('Enter');
    await page.waitForTimeout(1000);
    const top = await page2Top();
    if (top !== null && Math.abs(top) < 40) break;
  }
  await page.locator('[data-page="2"] .textLayer span').first().waitFor({ timeout: 60000 });
  // The login check runs 1.5 s after load.
  await page.waitForTimeout(3000);
  if (await page.locator('.chatHealthStrip').count()) throw new Error(`The chat reports the AI connection unhealthy: ${await page.locator('.chatHealthStrip').innerText()}`);
  framing.pdf = plain(await page.locator('.pdfViewer').first().boundingBox());
  framing.chat = plain(await page.locator('.dockSlot').filter({ has: input }).first().boundingBox());
  framing.composer = plain(await page.locator('.chatComposer').first().boundingBox());
  const send = page.getByRole('button', { name: 'Send', exact: true });
  const sheet = await page.locator('[data-page="2"]').first().boundingBox();
  // Fig. 1c,d: the parity and fidelity plots (record-native-agentic.mjs's
  // box, relative to the page; it scales with the page's width).
  const box = { x: sheet.x + sheet.width * 0.515, y: sheet.y + sheet.width * 0.365, width: sheet.width * 0.43, height: sheet.width * 0.22 };
  framing.figure = plain(box);
  if (box.y < framing.pdf.y || box.y + box.height > framing.pdf.y + framing.pdf.height) throw new Error('Fig. 1c,d is not in the first view');
  if (INSPECT) {
    await page.screenshot({ path: path.join(OUT, 'inspect.png') });
    console.log(JSON.stringify({ framing, sheet }, null, 1));
    throw Object.assign(new Error('inspect'), { inspect: true });
  }

  let pointer = [box.x - 140, box.y + box.height + 150];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1000);

  // The page logs, every animation frame, what the last reply shows
  // (wall-clock ms), for marks taken from what was drawn.
  await page.evaluate(() => {
    window.__f11 = [];
    let last = '';
    const tick = () => {
      const rows = document.querySelectorAll('.chatBubbleRow.ai');
      const row = rows[rows.length - 1];
      const pill = row?.querySelector('.chatSteps');
      const live = !!pill?.classList.contains('live');
      const label = pill?.querySelector('.chatPillText')?.textContent?.trim() || '';
      const bubble = row?.querySelector('.chatBubble.ai');
      const textLen = bubble ? [...bubble.querySelectorAll('p, li, pre, td, h1, h2, h3, h4')].reduce((n, e) => n + e.textContent.length, 0) : 0;
      const stop = !!document.querySelector('.chatStopBtn');
      const thinking = row?.querySelector('.chatThinking span')?.textContent?.trim() || '';
      const key = [rows.length, live, label, textLen, stop, thinking].join('|');
      if (key !== last) {
        last = key;
        const b = pill?.getBoundingClientRect();
        window.__f11.push({ t: Date.now(), rows: rows.length, live, label, textLen, stop, thinking,
          pill: b ? { x: b.x, y: b.y, width: b.width, height: b.height } : null });
      }
      window.__f11raf = requestAnimationFrame(tick);
    };
    tick();
  });

  const TRACE = process.env.F11_TRACE && DEBUG;
  if (TRACE) await browser.startTracing(page, { path: path.join(DEBUG, 'trace.json'), screenshots: false,
    categories: ['gpu.capture', 'media', 'viz', 'toplevel', 'devtools.timeline', 'cc'] });
  capture = await startCapture(page, path.join(OUT, 'frames'), { quality: QUALITY });
  if (TRACE) await page.evaluate(() => performance.mark('f11-capture-start'));
  const t0wall = Date.now() - capture.clock() * 1000;
  const at = () => round(capture.clock());
  const toClock = (ms) => round((ms - t0wall) / 1000);
  // When the pointer moved, the wheel turned or a key went down (capture
  // clock): a gap in the frames around one of them is a stutter.
  const inputs = [];
  // Time-paced pointer samples, 16 ms apart, eased (record-ink.mjs): smooth
  // on any machine. `snap` places each sample.
  async function motion(points, duration, ease = true, snap = (p) => p) {
    const start = performance.now();
    const n = Math.max(1, Math.ceil(duration / 16));
    const lens = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    for (let i = 1; i <= n; i++) {
      let u = i / n;
      if (ease) u = u * u * (3 - 2 * u);
      let d = u * total, j = 0;
      while (j < lens.length - 1 && d > lens[j]) d -= lens[j++];
      const f = lens[j] ? Math.min(1, d / lens[j]) : 1;
      pointer = snap(points[j].map((v, k) => v + (points[j + 1][k] - v) * f));
      await page.mouse.move(...pointer);
      inputs.push(at());
      const remaining = start + duration * i / n - performance.now();
      if (remaining > 0) await page.waitForTimeout(remaining);
    }
  }
  const glide = (to, ms = 500) => motion([pointer, to], ms);
  const center = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  async function when(fn, what, timeout = 8000) {
    const start = performance.now();
    while (performance.now() - start < timeout) {
      if (await fn()) return at();
      await page.waitForTimeout(16);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); };
  const hold = (s) => page.waitForTimeout(s * 1000);
  // A wheel scroll of the chat transcript under the pointer, eased, in
  // 16 ms steps: by `dy` px, or down to its end. The chat follows a reply
  // only while it is scrolled to the end (ChatDock: any upward scroll, even
  // the browser clamping it when the composer's chips go, stops that; back
  // at the end it follows again).
  const transcript = page.locator('.chatMessages').first();
  const transcriptState = () => transcript.evaluate((el) => ({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight }));
  async function wheelChat(dy = 'end', ms = 520) {
    const { top, max } = await transcriptState();
    const total = Math.round(dy === 'end' ? max - top : Math.min(dy, max - top));
    if (total <= 1) return 0;
    const n = Math.ceil(ms / 16);
    const start = performance.now();
    let sent = 0;
    for (let i = 1; i <= n; i++) {
      const u = i / n, e = u * u * (3 - 2 * u);
      const step = Math.round(total * e) - sent;
      if (step) { await page.mouse.wheel(0, step); sent += step; inputs.push(at()); }
      const remaining = start + ms * i / n - performance.now();
      if (remaining > 0) await page.waitForTimeout(remaining);
    }
    return total;
  }
  let seed = 3;
  const jitter = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  async function typeText(text) {
    for (const ch of text) {
      await page.keyboard.type(ch);
      inputs.push(at());
      await page.waitForTimeout(TYPE_MS * (0.6 + 0.8 * jitter()) + (ch === ' ' ? 25 : 0));
    }
  }
  // Waits for the streaming reply (the last AI row) to finish.
  // Waits for the streaming reply (the last AI row) to finish. `follow`:
  // the pointer rests on the chat and wheels it down whenever the reply
  // grows past its end (the chat itself stops following when a live row it
  // was showing shrinks: the browser clamps the scroll, which reads as an
  // upward scroll).
  async function reply(rowsBefore, label, follow = false) {
    const started = Date.now();
    let seenLabel = '';
    for (;;) {
      await page.waitForTimeout(120);
      if (follow) {
        const st = await transcriptState();
        if (st.max - st.top > 6) {
          verified.follows = (verified.follows || 0) + 1;
          await wheelChat('end', 380);
        }
      }
      if (await page.locator('.chatErrorCard').count()) throw new Error('AI request failed: ' + redact(await page.locator('.chatErrorCard').first().innerText()));
      if (await page.locator('.chatApproval:not(.sent)').count()) throw new Error('The agent asked for approval: ' + await page.locator('.chatApproval').first().innerText());
      const s = await page.evaluate((n) => {
        const rows = document.querySelectorAll('.chatBubbleRow.ai');
        const row = rows[rows.length - 1];
        const live = row?.querySelector('.chatSteps.live');
        return { label: live?.querySelector('.chatPillText')?.textContent?.trim() || '',
          done: rows.length > n && !document.querySelector('.chatStopBtn') && !row.querySelector('.chatThinking')
            && !live && row.querySelector('.chatBubble.ai').innerText.length > 60 };
      }, rowsBefore);
      if (s.label && s.label !== seenLabel) { seenLabel = s.label; console.log(`  ${label}: ${((Date.now() - started) / 1000).toFixed(1)} s  ${s.label}`); }
      if (s.done) return;
      if (Date.now() - started > 6 * 60000) throw new Error(`The ${label} reply did not finish within 6 minutes`);
    }
  }
  const rowCount = () => page.locator('.chatBubbleRow.ai').count();
  const unionRects = (selector) => page.locator(selector).evaluateAll((es) => {
    const bs = es.map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0);
    const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
    return { x, y, width: Math.max(...bs.map((b) => b.right)) - x, height: Math.max(...bs.map((b) => b.bottom)) - y };
  });

  // 1. Fig. 1 on page 2, the chat docked right.
  marks.start = at();
  await hold(0.5);

  // 2. Ctrl+drag a box around panels c and d into the chat.
  await glide([box.x, box.y], 650);
  await hold(0.25);
  await page.keyboard.down('Control');
  await page.mouse.down();
  marks.drag_start = at();
  await motion([[box.x, box.y], [box.x + box.width, box.y + box.height]], 800);
  await hold(0.06);
  await page.mouse.up();
  await page.keyboard.up('Control');
  marks.drop = at();
  const figureChip = page.locator('.chatImgPreview img').first();
  marks.figure_attached = await when(() => figureChip.isVisible(), 'the figure in the chat');
  framing.figure_chip = plain(await page.locator('.chatImgPreview').first().boundingBox());
  framing.composer = plain(await page.locator('.chatComposer').first().boundingBox());
  verified.figureChips = { images: await page.locator('.chatImgPreview').count(),
    passages: await page.locator('.chatSelChip').count() };
  await hold(0.5);

  // 3. Into the message box; the question; Send.
  let ib = await input.boundingBox();
  await glide([ib.x + Math.min(90, ib.width * 0.2), ib.y + ib.height / 2], 600);
  await hold(0.1);
  await press();
  marks.input_click = at();
  if (!await input.evaluate((el) => el === document.activeElement)) throw new Error('The message box did not take the focus');
  marks.type_start = at();
  await typeText(QUESTION1);
  marks.ask_typed = at();
  if (await input.inputValue() !== QUESTION1) throw new Error(`The message box holds ${JSON.stringify(await input.inputValue())}`);
  await hold(0.3);
  await glide(center(await send.boundingBox()), 450);
  await hold(0.12);
  const rows1 = await rowCount();
  await press();
  marks.ask_sent = at();
  // The pointer rests in the PDF's margin while the answer streams.
  await glide([framing.pdf.x + framing.pdf.width - 30, 600], 700);

  // 4. The answer streams.
  await reply(rows1, 'answer 1');
  let log = await page.evaluate(() => window.__f11);
  const sentWall1 = t0wall + marks.ask_sent * 1000;
  const firstAfter = (pred, from) => log.find((s) => s.t >= from && pred(s));
  const a1 = firstAfter((s) => s.rows > rows1 && s.textLen > 0, sentWall1);
  if (a1) marks.answer1_start = toClock(a1.t);
  const a1done = firstAfter((s) => s.rows > rows1 && !s.stop && !s.thinking && s.textLen > 0, a1 ? a1.t : sentWall1);
  marks.answer1_done = a1done ? toClock(a1done.t) : at();
  const reply1 = page.locator('.chatBubbleRow.ai').last();
  framing.answer1 = plain(await reply1.boundingBox());
  await hold(0.8);

  // 5. Hover, then click, the p. 2 chip: the PDF jumps to the passage.
  const chip1 = reply1.locator('a.chatCite.gammaLink-citation').first();
  if (!await chip1.count()) throw new Error('The first answer has no citation chip');
  const href1 = await chip1.getAttribute('href');
  const parsed1 = parseGammaLink(href1, server.base);
  if (parsed1?.page !== 2 || !exact(2, parsed1.quote)) throw new Error(`The first citation does not quote p. 2 exactly: ${href1}`);
  framing.cite1_chip = plain(await chip1.boundingBox());
  await glide(center(framing.cite1_chip), 650);
  const preview = page.locator('.chatCitePreview');
  marks.cite1_hover = await when(() => preview.isVisible(), 'the citation preview', 4000);
  framing.cite1_preview = plain(await preview.boundingBox());
  await hold(1.1);
  marks.cite1_click = at();
  await press();
  const citeMark = page.locator('.pdfCitationMark').first();
  marks.cite1_jump = await when(() => citeMark.isVisible(), 'the cited passage in the PDF', 20000);
  await hold(0.35);
  framing.cited_passage = plain(await unionRects('.pdfCitationMark'));
  verified.cite1 = { page: parsed1.page, quote: parsed1.quote, href: href1, exact: true,
    marks: await page.locator('.pdfCitationMark').count(), notice: await page.locator('.pdfCitationNotice').allTextContents(),
    markPage: await citeMark.evaluate((el) => el.closest('[data-page]')?.getAttribute('data-page')) };
  if (verified.cite1.notice.length) throw new Error(`The p. 2 citation did not resolve exactly: ${verified.cite1.notice.join(' ')}`);
  await hold(0.6);

  // 6. Up to page 1's abstract: an eased scroll of the PDF, the pointer on it.
  const scrollPlan = await page.evaluate((from) => {
    const span = [...document.querySelectorAll('[data-page="1"] .textLayer span')].find((s) => !s.childElementCount && s.textContent.includes(from));
    if (!span) return null;
    let sc = span.parentElement;
    while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (!sc) return null;
    const sr = sc.getBoundingClientRect(), r = span.getBoundingClientRect();
    // The clause's first line at 44% of the PDF's height.
    const to = Math.max(0, sc.scrollTop + (r.top - sr.top) - sr.height * 0.44);
    sc.setAttribute('data-f11-scroller', '');
    return { from: sc.scrollTop, to };
  }, PASSAGE.from);
  if (!scrollPlan) throw new Error('The PDF scroller or the abstract clause was not found');
  marks.scroll_to_claim = at();
  await page.evaluate(({ to, ms }) => {
    const sc = document.querySelector('[data-f11-scroller]');
    const from = sc.scrollTop, t0 = performance.now();
    window.__f11scroll = false;
    // Quintic in and out: the last 0.3 s move it by a few px, so a frame the
    // capture drops as the PDF settles shows no jump.
    const ease = (u) => (u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2);
    const step = (now) => {
      const u = Math.min(1, (now - t0) / ms);
      sc.scrollTop = from + (to - from) * ease(u);
      if (u < 1) requestAnimationFrame(step); else window.__f11scroll = true;
    };
    requestAnimationFrame(step);
  }, { to: scrollPlan.to, ms: 1500 });
  // Its last 0.15 s move the PDF by under 0.2 px.
  const scrollMoving = [marks.scroll_to_claim, marks.scroll_to_claim + 1.35];
  await glide([framing.pdf.x + framing.pdf.width * 0.55, framing.pdf.y + framing.pdf.height * 0.62], 900);
  await when(() => page.evaluate(() => window.__f11scroll === true), 'the scroll to the abstract', 5000);
  marks.claim_in_view = at();
  await page.locator('[data-page="1"] .textLayer span').first().waitFor();
  await hold(0.5);

  // 7. Drag-select the clause (f6-reference.mjs): right along its first
  // line, down onto the second, then down-left to the period after "3–5".
  const geo = await page.evaluate((P) => {
    const spans = [...document.querySelectorAll('[data-page="1"] .textLayer span')].filter((s) => !s.childElementCount);
    const bx = (el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; };
    const charBox = (el, i) => { const r = document.createRange(); r.setStart(el.firstChild, i); r.setEnd(el.firstChild, i + 1); return bx(r); };
    const a = spans.find((s) => s.textContent.includes(P.from));
    const b = spans.find((s) => s.textContent.includes(P.line2));
    const ci = spans.findIndex((s) => s.textContent.includes(P.line3));
    const si = ci >= 0 ? spans.findIndex((s, i) => i > ci && i < ci + 4 && new RegExp(P.sup).test(s.textContent)) : -1;
    const sup = spans[si], next = spans[si + 1];
    if (!a || !b || !sup || !next || !next.textContent.startsWith('.')) return null;
    return { first: charBox(a, a.textContent.indexOf(P.from)), sup: bx(sup), dot: charBox(next, 0), rest: bx(next),
      lineA: bx(a), lineB: bx(b), lineC: bx(spans[ci]) };
  }, { ...PASSAGE, sup: PASSAGE.sup.source });
  if (!geo) throw new Error('The abstract clause was not found in the text layer');
  for (const k of ['first', 'dot']) if (geo[k].y < framing.pdf.y || geo[k].y + geo[k].height > framing.pdf.y + framing.pdf.height) throw new Error('The clause is not in view after the scroll');
  const P0 = [geo.first.x + Math.min(1.5, geo.first.width * 0.3), geo.first.y + geo.first.height / 2];
  const P1 = [geo.lineA.x + geo.lineA.width - 6, geo.lineA.y + geo.lineA.height / 2];
  const P2 = [Math.min(P1[0], geo.lineB.x + geo.lineB.width) - 8, geo.lineB.y + geo.lineB.height / 2];
  // The end: inside the period after "3–5", before its middle, on whole
  // pixels (the input lands on integer CSS px; a point a fraction left of the
  // period falls between spans, and pdf.js then selects to the page's end).
  let endX = Math.floor(geo.dot.x + geo.dot.width * 0.45);
  if (endX <= geo.dot.x) endX = Math.ceil(geo.dot.x + 0.01);
  const endY = Math.round(geo.rest.y + geo.rest.height / 2);
  // The point must hit the span that starts with the period.
  for (let i = 0; i < 3; i++) {
    const hit = await page.evaluate(([x, y]) => document.elementsFromPoint(x, y).some((el) => el.matches?.('.textLayer span') && el.textContent.startsWith('.') && !el.childElementCount), [endX, endY]);
    if (hit) break;
    endX += 1;
  }
  const P3 = [endX, endY];
  marks.select_start = at();
  await glide(P0, 600);
  await hold(0.18);
  await page.mouse.down();
  marks.select_drag = at();
  // Every sample keeps to the nearest of the clause's three lines: a sample
  // between lines lands on no glyph and pdf.js flashes a selection elsewhere.
  const bands = [geo.lineA, geo.lineB, geo.lineC].map((b) => ({ y0: b.y + 2, y1: b.y + b.height - 2, x0: b.x + 1, x1: b.x + b.width - 1 }));
  bands[2].x1 = geo.rest.x + geo.rest.width - 1;
  const onLine = ([x, y]) => {
    const band = bands.reduce((best, b) => {
      const d = y < b.y0 ? b.y0 - y : y > b.y1 ? y - b.y1 : 0;
      return d < best.d ? { b, d } : best;
    }, { b: null, d: Infinity }).b;
    return [Math.min(band.x1, Math.max(band.x0, x)), Math.min(band.y1, Math.max(band.y0, y))];
  };
  await motion([P0, P1, P2, P3], 1100, true, onLine);
  await hold(0.06);
  await page.mouse.up();
  marks.select_end = at();
  const selected = (await page.evaluate(() => window.getSelection()?.toString() || '')).replace(/\s+/g, ' ').trim();
  if (!PASSAGE_RE.test(selected)) throw new Error(`The drag selected ${JSON.stringify(selected)}`);
  framing.claim = plain(await page.evaluate(() => {
    const rs = [...window.getSelection().getRangeAt(0).getClientRects()].filter((r) => r.width > 1);
    const x = Math.min(...rs.map((r) => r.left)), y = Math.min(...rs.map((r) => r.top));
    return { x, y, width: Math.max(...rs.map((r) => r.right)) - x, height: Math.max(...rs.map((r) => r.bottom)) - y };
  }));
  const passageChip = page.locator('.chatSelChip').filter({ has: page.locator('.chatSelChipLabel', { hasText: 'PDF passage' }) }).first();
  marks.passage_chip = await when(() => passageChip.isVisible(), 'the PDF passage chip');
  framing.passage_chip = plain(await passageChip.boundingBox());
  await hold(0.7);

  // 8. The second question; Send.
  ib = await input.boundingBox();
  await glide([ib.x + Math.min(90, ib.width * 0.2), ib.y + ib.height / 2], 650);
  await hold(0.1);
  await press();
  if (!await input.evaluate((el) => el === document.activeElement)) throw new Error('The message box did not take the focus');
  if (!await passageChip.isVisible()) throw new Error('Clicking into the chat dropped the passage chip');
  marks.type2_start = at();
  await typeText(QUESTION2);
  marks.ask2_typed = at();
  if (await input.inputValue() !== QUESTION2) throw new Error(`The message box holds ${JSON.stringify(await input.inputValue())}`);
  const chipText = (await passageChip.locator('.chatSelChipText').innerText()).replace(/\s+/g, ' ').trim();
  const chipNote = (await passageChip.locator('.chatSelChipNote').innerText().catch(() => '')).trim();
  framing.composer2 = plain(await page.locator('.chatComposer').first().boundingBox());
  await hold(0.3);
  await glide(center(await send.boundingBox()), 450);
  await hold(0.12);
  const rows2 = await rowCount();
  await press();
  marks.ask2_sent = at();
  // Onto the chat: should the question land below the fold (the chat stops
  // following when its content shrinks), a wheel down to its end, from
  // where it follows the reply again.
  const tb = await transcript.boundingBox();
  await glide([tb.x + tb.width - 70, tb.y + tb.height * 0.62], 420);
  marks.chat_wheel = at();
  verified.chatWheel = { px: await wheelChat('end', 480) };
  await hold(0.15);
  const stuck = await transcriptState();
  if (stuck.max - stuck.top > 40) verified.chatWheel.more = await wheelChat('end', 300);
  // The pointer rests on the chat's right edge, off its text, while the
  // agent works (there it can wheel the chat on).
  await glide([tb.x + tb.width - 7, tb.y + tb.height * 0.55], 600);

  // 9-10. The agent's steps, then the answer.
  await reply(rows2, 'answer 2', true);
  log = await page.evaluate(() => window.__f11);
  const sentWall2 = t0wall + marks.ask2_sent * 1000;
  const mine = (s) => s.rows > rows2;
  const search = firstAfter((s) => mine(s) && s.live && /^Searching papers/.test(s.label), sentWall2);
  if (search) { marks.search_pill = toClock(search.t); framing.steps_pill_live = plain(search.pill); }
  const fetch = firstAfter((s) => mine(s) && s.live && /^Fetching/.test(s.label), sentWall2);
  if (fetch) marks.fetch_pill = toClock(fetch.t);
  if (fetch) {
    const after = firstAfter((s) => !(s.live && /^Fetching/.test(s.label)), fetch.t + 1);
    if (after) marks.fetch_done = toClock(after.t);
  }
  const lastLive = log.findLastIndex((s) => mine(s) && s.live);
  const stepsEnd = lastLive >= 0 ? log.slice(lastLive + 1).find((s) => !s.live) : null;
  if (stepsEnd) marks.steps_done = toClock(stepsEnd.t);
  const base = stepsEnd ? stepsEnd.textLen : 0;
  const a2 = firstAfter((s) => mine(s) && s.textLen > base, stepsEnd ? stepsEnd.t : sentWall2);
  if (a2) marks.answer2_start = toClock(a2.t);
  const a2done = firstAfter((s) => mine(s) && !s.stop && !s.thinking && !s.live && s.textLen > 0, a2 ? a2.t : sentWall2);
  marks.answer2_done = a2done ? toClock(a2done.t) : at();
  framing.pills = [];
  for (const s of log) if (mine(s) && s.t >= sentWall2 && s.label && framing.pills.at(-1)?.label !== s.label) framing.pills.push({ t: toClock(s.t), live: s.live, label: s.label });
  const reply2 = page.locator('.chatBubbleRow.ai').last();
  framing.answer2 = plain(await reply2.boundingBox());
  const stepsPill = reply2.locator('.chatSteps').first();
  framing.steps_pill = plain(await stepsPill.boundingBox());
  await hold(1.0);

  // 11. Expand the steps pill: every call with its arguments and output.
  // Then the pointer moves off it, right along the pill's row, and stays
  // there for the hold.
  await glide(center(framing.steps_pill), 650);
  await hold(0.25);
  await press();
  const toolChips = reply2.locator('.chatToolAction');
  marks.steps_expanded = await when(async () => await toolChips.count() >= 2 && await toolChips.first().isVisible(), 'the expanded steps');
  await glide([framing.chat.x + framing.chat.width - 70, framing.steps_pill.y + framing.steps_pill.height / 2], 450);
  framing.steps_expanded = plain(await reply2.locator('.chatStepsWrap').first().boundingBox());
  framing.answer2_expanded = plain(await reply2.boundingBox());
  verified.stepChips = await reply2.locator('.chatToolActionHead').allInnerTexts();
  // The expanded steps push the answer down: a wheel brings its end back.
  const tb2 = await transcript.boundingBox();
  const below = framing.answer2_expanded.y + framing.answer2_expanded.height - (tb2.y + tb2.height);
  if (below > 0) {
    await hold(0.1);
    marks.chat_wheel2 = at();
    verified.chatWheel2 = { px: await wheelChat(Math.ceil(below + 16), 450) };
    await hold(0.25);
    framing.steps_expanded = plain(await reply2.locator('.chatStepsWrap').first().boundingBox());
    framing.answer2_expanded = plain(await reply2.boundingBox());
  }
  await hold(1.2);
  marks.end = at();
  await page.evaluate(() => cancelAnimationFrame(window.__f11raf));
  await capture.stop(); capture = null;
  if (TRACE) await browser.stopTracing();
  await page.screenshot({ path: path.join(OUT, 'final.png') });

  // ---- verification, off camera -------------------------------------------
  // The saved chat: both questions, both answers, the tools that ran.
  let saved;
  for (let i = 0; i < 40; i++) {
    saved = await account.api(`/api/chats/${pageId}`).catch(() => null);
    if ((saved?.messages || []).filter((m) => m.role === 'ai' && m.text).length >= 2) break;
    await page.waitForTimeout(250);
  }
  if (DEBUG) fs.writeFileSync(path.join(DEBUG, 'saved-chat.json'), JSON.stringify(saved, null, 1));
  const messages = saved?.messages || [];
  const users = messages.filter((m) => m.role === 'user');
  const ais = messages.filter((m) => m.role === 'ai');
  const actions = ais[1]?.actions || [];
  const calls = actions.map((a) => ({ tool: a.tool || a.kind, args: a.args, error: !!a.error, summary: a.summary,
    url: a.url, version: a.version, ms: a.ms, resultChars: (a.result || '').length }));
  const searchCall = actions.find((a) => a.tool === 'search_papers');
  const fetchCall = actions.find((a) => a.tool === 'fetch_paper');
  const fetchedText = fetchCall?.result || '';
  const searchResults = Number((searchCall?.summary || '').match(/(\d+) results?/)?.[1] || 0);
  verified.toolCalls = calls;
  verified.tools = {
    order: actions.map((a) => a.tool),
    search_papers: searchCall && { args: searchCall.args, error: !!searchCall.error, summary: searchCall.summary, results: searchResults,
      listsReference: (searchCall.result || '').includes(REFERENCE.arxiv), resultChars: (searchCall.result || '').length },
    fetch_paper: fetchCall && { args: fetchCall.args, error: !!fetchCall.error, summary: fetchCall.summary, url: fetchCall.url, version: fetchCall.version,
      ms: fetchCall.ms, resultChars: fetchedText.length, titleOnPdf: /Parallel implementation of high-fidelity multi-?\s?qubit gates/i.test(fetchedText),
      grounding: Object.fromEntries(Object.entries(GROUNDING).map(([k, re]) => [k, re.test(folded(fetchedText))])) },
  };
  const cites1 = citationsIn(ais[0]?.text), cites2 = citationsIn(ais[1]?.text);
  verified.answers = [ais[0]?.text || '', ais[1]?.text || ''];
  verified.citations = { answer1: cites1, answer2: cites2 };

  // The second answer's chip, followed: the PDF opens on p. 6 at the entry.
  const chip2 = page.locator('.chatBubbleRow.ai').last().locator('a.chatCite.gammaLink-citation').first();
  if (await chip2.count()) {
    await chip2.scrollIntoViewIfNeeded();
    await chip2.click();
    await page.locator('.pdfCitationMark').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(400);
    verified.cite2 = { href: await chip2.getAttribute('href'),
      markPage: await page.locator('.pdfCitationMark').first().evaluate((el) => el.closest('[data-page]')?.getAttribute('data-page')),
      marked: (await page.locator('.pdfCitationMark').count()) > 0, notice: await page.locator('.pdfCitationNotice').allTextContents() };
    if (DEBUG) await page.screenshot({ path: path.join(DEBUG, 'cite2.png') });
  }
  verified.passage = { selected, chipText, chipNote,
    sent: (requests[1]?.selections || []).map((s) => s.text.replace(/\s+/g, ' ')),
    saved: (users[1]?.text || '').includes('robust quantum information storage') };
  verified.requests = requests.map((r) => ({ prompt: r.prompt, images: r.images, selections: r.selections.length,
    web_search: r.web_search, web_read: r.web_read, delegate_reads: r.delegate_reads }));
  verified.savedQuestions = users.map((u) => u.text);
  verified.figureSent = requests[0]?.images === 1 && (users[0]?.images?.length || 0) === 1;
  if (mock) verified.modelLog = (await mock.log()).filter((e) => e.stream);
  verified.model = MOCK ? 'scripted' : `real:${connection.model}`;
  verified.connection = { protocol: connection.protocol, model: connection.model, test: connection.test,
    ...(MOCK ? { endpoint: 'tools/record/mock/ai-demo-model.mjs (local, scripted words)' } : {}) };

  // The capture: frames per second and the longest gap, per mark window.
  const { frames } = JSON.parse(fs.readFileSync(path.join(OUT, 'frames', 'frames.json'), 'utf8'));
  const windows = [];
  const ordered = Object.entries(marks).sort((a, b) => a[1] - b[1]);
  const statsOf = (a, b) => {
    const fs_ = frames.filter((f) => f.t >= a && f.t <= b);
    let gap = 0;
    for (let i = 1; i < fs_.length; i++) gap = Math.max(gap, fs_[i].t - fs_[i - 1].t);
    // Gaps that straddle the window's edges count too.
    const before = frames.filter((f) => f.t < a).at(-1), afterF = frames.find((f) => f.t > b);
    if (before && fs_[0]) gap = Math.max(gap, fs_[0].t - before.t);
    if (afterF && fs_.at(-1)) gap = Math.max(gap, afterF.t - fs_.at(-1).t);
    return { frames: fs_.length, fps: b > a ? +(fs_.length / (b - a)).toFixed(1) : null, maxGap: +gap.toFixed(3) };
  };
  for (let i = 0; i < ordered.length - 1; i++) {
    const [ka, a] = ordered[i], [kb, b] = ordered[i + 1];
    if (b - a < 0.05) continue;
    windows.push({ from: ka, to: kb, ...statsOf(a, b) });
  }
  const all = statsOf(marks.start, marks.end);
  // A gap only shows when the frames on either side differ: the screencast
  // sends nothing while nothing on screen changes (the keep-alive dot is
  // invisible). Each gap over 0.1 s is compared pixel by pixel (|Δ| > 24 of
  // 255, more than 40 px).
  const longGaps = [];
  for (let i = 1; i < frames.length; i++) if (frames[i].t - frames[i - 1].t > 0.1) longGaps.push([frames[i - 1].file, frames[i].file, +frames[i - 1].t.toFixed(3), +(frames[i].t - frames[i - 1].t).toFixed(3)]);
  const visibleGaps = longGaps.length ? JSON.parse(execFileSync(path.join(PROJECT, '.venv/Scripts/python.exe'), ['-c', `
import json, sys, os
from PIL import Image, ImageChops
d, gaps = sys.argv[1], json.loads(sys.argv[2])
out = []
for a, b, t, g in gaps:
    diff = ImageChops.difference(Image.open(os.path.join(d, a)).convert('L'), Image.open(os.path.join(d, b)).convert('L')).point(lambda v: 255 if v > 24 else 0)
    n = diff.histogram()[255]
    box = diff.getbbox()
    out.append({'t': t, 'gap': g, 'changedPx': n, 'box': [round(v / 2) for v in box] if box else None})
print(json.dumps(out))
`, path.join(OUT, 'frames'), JSON.stringify(longGaps)], { encoding: 'utf8' })) : [];
  // A gap during motion: the frames differ, and the pointer, the wheel or
  // the keyboard was moving inside it, or the PDF was scrolling, or an
  // answer was streaming. (A still gap that ends on a changed frame is the
  // app redrawing, e.g. the PDF page re-rendered once the scroll settled.)
  const moving = [scrollMoving, [marks.answer1_start, marks.answer1_done], [marks.answer2_start, marks.answer2_done]];
  for (const g of visibleGaps) {
    const t1 = g.t + g.gap;
    g.during = inputs.some((t) => t > g.t && t < t1) ? 'input'
      : moving.some(([a, b]) => g.t < b && t1 > a) ? 'scroll/stream' : 'still';
  }
  const shown = visibleGaps.filter((g) => g.changedPx > 40 && g.during !== 'still');
  verified.capture = { quality: QUALITY, frames: frames.length, fps: all.fps, maxGap: all.maxGap, minWindowFps: Math.min(...windows.map((w) => w.fps)),
    worstGap: Math.max(...windows.map((w) => w.maxGap)), worstMotionGap: Math.max(0, ...shown.map((g) => g.gap)),
    gapsOver100ms: visibleGaps, windows };

  // Marks snap to the first frame that shows them.
  const frameAt = (t) => round(frames.find((f) => f.t >= t - 0.0005)?.t ?? t);
  for (const k of Object.keys(marks)) marks[k] = k === 'end' ? round(marks[k]) : frameAt(marks[k]);

  const checks = {
    figure: verified.figureSent,
    answer1Cites: cites1.length >= 1 && cites1.every((c) => c.pageId === pageId && c.page === 2 && c.exact),
    cite1Jump: verified.cite1.markPage === '2' && !verified.cite1.notice.length,
    passage: PASSAGE_RE.test(chipText.replace(/\s+/g, ' ')) && verified.passage.sent.some((s) => PASSAGE_RE.test(s)) && verified.passage.saved,
    questions: (users[0]?.text || '').startsWith(QUESTION1) && (users[1]?.text || '').startsWith(QUESTION2),
    searchRan: !!searchCall && !searchCall.error && searchResults > 0 && verified.tools.search_papers.listsReference,
    fetchRan: !!fetchCall && !fetchCall.error && /1908\.06101/.test(fetchCall.url || fetchCall.summary || '') && verified.tools.fetch_paper.titleOnPdf,
    toolOrder: verified.tools.order.join(',') === 'search_papers,fetch_paper',
    grounded: !!fetchCall && Object.values(verified.tools.fetch_paper.grounding).every(Boolean),
    answer2Cites: cites2.length >= 1 && cites2.every((c) => c.pageId === pageId && c.page === 6 && c.exact),
    cite2Jump: verified.cite2?.markPage === '6' && verified.cite2?.marked && !verified.cite2?.notice.length,
    answer2Names: /Levine/.test(ais[1]?.text || '') && /1908\.06101/.test(ais[1]?.text || ''),
    pills: !!marks.search_pill && !!marks.fetch_pill && framing.pills.some((p) => /^Fetching arxiv:1908\.06101/.test(p.label)),
    expanded: verified.stepChips.length === 2,
    smooth: all.fps >= 30 && verified.capture.worstMotionGap <= 0.15,
  };
  if (mock) checks.modelGrounding = verified.modelLog.some((e) => e.kind === 'answer:reference' && Object.values(e.grounding || {}).every(Boolean));
  verified.checks = checks;
  if (problems.length) verified.problems = problems;
  verified.ok = Object.values(checks).every(Boolean) && !problems.length;

  // The contact sheet: one frame per beat (tools/frames-sheet.py).
  const beats = [marks.start + 0.3, (marks.drag_start + marks.drop) / 2, marks.figure_attached + 0.3, marks.ask_typed,
    (marks.answer1_start + marks.answer1_done) / 2, marks.answer1_done + 0.3, marks.cite1_hover + 0.4, marks.cite1_jump + 0.4,
    marks.scroll_to_claim + 0.65, marks.passage_chip + 0.3, marks.ask2_typed, (marks.search_pill ?? marks.ask2_sent) + 0.3,
    (marks.fetch_pill ?? marks.ask2_sent) + 0.03, (marks.answer2_start + marks.answer2_done) / 2, marks.answer2_done + 0.3,
    marks.end - 0.05].filter(Number.isFinite);
  execFileSync(path.join(PROJECT, '.venv/Scripts/python.exe'), [path.join(PROJECT, 'tools/frames-sheet.py'), path.join(OUT, 'frames'),
    '--times', beats.map((t) => t.toFixed(3)).join(','), '--out', path.join(OUT, 'contact.png')], { stdio: 'inherit' });

  const { width, height, scale } = VIEW;
  console.log(JSON.stringify({ marks, checks, capture: { fps: all.fps, worstGap: verified.capture.worstGap, minWindowFps: verified.capture.minWindowFps },
    pills: framing.pills, tools: verified.tools, answers: verified.answers }, null, 1));
  if (verified.ok) {
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
    console.log(`F11 recorded: ${path.join(OUT, 'timing.json')}`);
  } else {
    if (DEBUG) fs.writeFileSync(path.join(DEBUG, 'failed-timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
    console.log('VERIFY FAILED:', Object.entries(checks).filter(([, v]) => !v).map(([k]) => k).join(', '), problems.join('; '));
    process.exitCode = 1;
  }
} catch (error) {
  if (error.inspect) {
    console.log('inspect: stopped before the take');
  } else {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
    console.error(redact(error.stack || error));
    process.exitCode = 1;
  }
} finally {
  await shutdown();
}
