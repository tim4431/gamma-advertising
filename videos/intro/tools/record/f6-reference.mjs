// F6 reference: the AI chat reads a paper's reference for you.
//
// The curated paper (Bluvstein et al. 2022) is open with the AI Chat docked
// right. In the abstract the user drag-selects the clause "hyperfine states
// are used for robust quantum information storage, and excitation into
// Rydberg states is used for entanglement generation³⁻⁵" — a text selection
// in the PDF becomes a "PDF passage" chip in the chat (App.jsx: plain select
// replaces the chat's passages, and clicking into the chat keeps it) — then
// clicks into the message box and asks QUESTION. Gamma's agent finds entry 5
// of the reference list (Levine et al., PRL 123, 170503 (2019) = arXiv
// 1908.06101), identifies it (search_papers) and reads it (fetch_paper) while
// the steps pill says "Searching papers…" / "Fetching …"; the answer cites
// it. A page citation in the answer, if it quotes this PDF exactly, is
// hovered (preview) and clicked (the PDF jumps to the passage).
//
// Runs Gamma's isolated e2e backend (harness Server: free port, throwaway
// data dir, registry lookups on so search_papers reaches Crossref / arXiv)
// over the private build, with the curated demo.zip imported into a
// throwaway account. Never the developer's servers (9001 / 5173 / 9002).
//
// The AI connection comes from the environment at run time and is saved on
// the throwaway account through Gamma's own API — the one Settings → AI →
// Connections uses (POST /api/ai/providers; the model picked the way the
// connect dialog does, the first of POST /api/ai/model-catalog, when none is
// named; POST /api/ai/providers/<id>/test before recording). The variables
// are read once and removed from this process's environment, so the backend
// never inherits them (it reads GAMMA_AI_BASE_URL itself); the key is never
// printed, and the entry is deleted again before the server and its data
// dir go away.
//
//   GAMMA_AI_KIND      anthropic | openai          (required)
//   GAMMA_AI_KEY       the API key                  (required)
//   GAMMA_AI_MODEL     model id                     (optional; else the provider's first listed)
//   GAMMA_AI_BASE_URL  a gateway / proxy, as in the Connections dialog: without
//                      /v1, which Gamma appends (optional; else the service's own)
//   GAMMA_AI_EFFORT    low | medium | high          (optional; else the model's default)
//   F6_PAPER_WAIT=1    let a publisher-blocked fetch hold the reply on its
//                      card (default: the conversation does not wait, as
//                      after "Skip, and don't wait in this chat")
//   F6_DELEGATE=1      keep "Read long papers with a helper" on (default
//                      off, so the chat itself reads with fetch_paper and
//                      the pill says "Fetching …")
//   F6_QUESTION, F6_TYPE_MS  the question (≤ 60 chars) and the typing cadence
//   F6_OUT             another output folder (a test run)
//
// --rehearse needs no AI: it saves a dummy OpenAI-compatible connection whose
// base URL is a closed local port (so the chat shows its message box, not the
// setup card), runs the story through typing the question and stops before
// Send. Output goes to footage/f6-reference-rehearsal/.
//
// Run (Node 24), from gamma-advertising:
//   GAMMA_E2E_DIST=D:\Codes\Github\gamma\artifacts\readme-media\dist node tools/record/f6-reference.mjs --rehearse
//   GAMMA_E2E_DIST=… GAMMA_AI_KIND=anthropic GAMMA_AI_KEY=… node tools/record/f6-reference.mjs
// Writes footage/f6-reference[-rehearsal]/{frames/, timing.json, final.png,
// contact.png} (failure.png on failure).
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { VIEW, RETINA, launchRetina, startCapture, addCursor, openChat, CURATED } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAMMA = path.resolve(HERE, '../../../../../gamma');
const REHEARSE = process.argv.includes('--rehearse');
const OUT = process.env.F6_OUT ? path.resolve(process.env.F6_OUT)
  : path.resolve(HERE, '../../footage', REHEARSE ? 'f6-reference-rehearsal' : 'f6-reference');
const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
if (!fs.existsSync(archive)) throw new Error(`Demo export not found: ${archive}`);
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to the private build (gamma/artifacts/readme-media/dist)');

const pageId = CURATED.atoms;
// The abstract's clause, from the start of "hyperfine" to the end of its
// superscript citation "3–5" (third line of it).
const PASSAGE = { from: 'hyperfine states are', line2: 'used for robust quantum information storage',
  line3: 'used for entanglement generation', sup: /^\s*3\s*[–-]\s*5\s*$/ };
const PASSAGE_RE = /^hyperfine states are used for robust quantum information storage, and excitation into Rydberg states is used for entanglement generation\s*3\s*[–-]\s*5$/;
const QUESTION = process.env.F6_QUESTION || 'Read reference 5 and tell me how it stores qubits.';
const TYPE_MS = Number(process.env.F6_TYPE_MS || 35);
const REFERENCE = { number: 5, arxiv: '1908.06101', doi: '10.1103/PhysRevLett.123.170503',
  title: 'Parallel implementation of high-fidelity multi-qubit gates with neutral atoms',
  entry: 'Levine, H. et al. Parallel implementation of high-fidelity multiqubit gates with neutral atoms. Phys. Rev. Lett. 123, 170503 (2019).' };
const isReference = s => /1908\.06101|PhysRevLett\.123\.170503|parallel implementation of high-fidelity multi-?\s?qubit gates/i.test(s || '');

// ---- the AI connection, from the environment -------------------------------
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
if (!REHEARSE) {
  if (!['anthropic', 'openai'].includes(AI.kind)) throw new Error('Set GAMMA_AI_KIND to anthropic or openai (or run with --rehearse)');
  if (!AI.key) throw new Error('Set GAMMA_AI_KEY (or run with --rehearse)');
  if (AI.base && !/^https?:\/\//.test(AI.base)) throw new Error('GAMMA_AI_BASE_URL must start with http(s)://');
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of ['failure.png', 'final.png', 'timing.json', 'contact.png', 'contact.html']) fs.rmSync(path.join(OUT, f), { force: true });

const closedPort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  s.on('error', reject);
});

// Saves the connection on the throwaway account (the Connections dialog's
// requests); returns {id, model, protocol, test}. `providerId` is set as soon
// as the entry exists, so shutdown deletes it even when its test fails.
let providerId = '';
async function connectAi(account) {
  if (REHEARSE) {
    // Nothing listens on this port: the chat has a model to offer, and any
    // request to it fails at once. Never sent in a rehearsal.
    const port = await closedPort();
    const model = AI.model || 'gpt-5.2';
    const base_url = `http://127.0.0.1:${port}`;
    const { providers } = await account.api('/api/ai/providers', { method: 'POST', body: {
      protocol: 'openai', name: '', api_key: `sk-rehearsal-${crypto.randomBytes(9).toString('hex')}`, base_url, models: model } });
    providerId = providers.at(-1).id;
    return { id: providerId, model, protocol: 'openai', base_url, test: 'skipped (rehearsal)' };
  }
  try {
    const { providers } = await account.api('/api/ai/providers', { method: 'POST', body: {
      protocol: AI.kind, name: '', api_key: AI.key, base_url: AI.base, models: AI.model } });
    const id = providerId = providers.at(-1).id;
    let model = AI.model;
    if (!model) {
      // As the connect dialog: the first model of the provider's live list.
      const { models } = await account.api('/api/ai/model-catalog', { method: 'POST', body: { provider_id: id, protocol: AI.kind } });
      model = models?.[0];
      if (!model) throw new Error('The provider lists no chat model; set GAMMA_AI_MODEL');
      await account.api(`/api/ai/providers/${encodeURIComponent(id)}`, { method: 'PUT', body: { protocol: AI.kind, models: model } });
    }
    const test = await account.api(`/api/ai/providers/${encodeURIComponent(id)}/test`, { method: 'POST', body: {} });
    if (!test.ok) throw new Error(`AI connection test failed (${test.kind || 'error'}): ${test.error}`);
    return { id, model, protocol: AI.kind, base_url: AI.base || '(default)', test: `ok, ${test.latency_ms} ms` };
  } catch (e) {
    throw new Error(redact(e.message || e));
  }
}

const server = new Server({ env: { GAMMA_METADATA_LOOKUP: 'on' } });
let account, connection, browser, context, page, capture;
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
}
process.on('SIGINT', () => { shutdown().finally(() => process.exit(130)); });

const marks = {}, framing = {}, verified = { mode: REHEARSE ? 'rehearsal' : 'recording' };
const problems = [];
try {
  await server.start();
  const password = crypto.randomBytes(12).toString('hex');
  server.manage('create-user', 'media-demo', password);
  account = await new Account(server, 'media-demo', password).login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  await account.api(`/api/chats/${pageId}`, { method: 'DELETE' }).catch(() => {});
  connection = await connectAi(account);
  console.log(`AI connection: ${connection.protocol} · ${connection.model} · ${connection.test}`);
  // Account preferences (Settings): light English UI; the chat reads the
  // reference itself (fetch_paper) unless F6_DELEGATE; a rehearsal skips the
  // login check (its connection cannot answer).
  await account.api('/api/prefs/profile', { method: 'PATCH', body: { set: {
    theme: 'light', language: 'en', delegateReads: process.env.F6_DELEGATE === '1',
    aiLoginCheck: REHEARSE ? 'off' : 'ping', ...(AI.effort ? { chatEffort: AI.effort } : {}) } } });

  browser = await launchRetina();
  context = await account.context(browser, RETINA);
  await context.addInitScript(() => localStorage.setItem('gamma-ink-tools', ''));
  await addCursor(context);
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => problems.push(`pageerror: ${e.message}`));
  // A rehearsal's connection fails by design wherever the app asks it
  // something by itself (model facts, the slide citation).
  const expected = REHEARSE ? /\/api\/(ai\/model-info|ai\/health|metadata\/cite)/ : /^$/;
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/') && r.status() >= 400 && !expected.test(u.pathname)) problems.push(`${r.status()} ${u.pathname}`);
  });
  // What the question carried to the server.
  const requests = [];
  page.on('request', r => {
    if (new URL(r.url()).pathname !== '/api/ai/chat' || r.method() !== 'POST') return;
    const b = r.postDataJSON() || {};
    requests.push({ prompt: b.prompt, page_id: b.page_id, model: b.model, agent_scope: b.agent_scope,
      selections: (b.selections || []).map(s => ({ text: s.text, page: s.page })), paper_wait: b.paper_wait,
      delegate_reads: b.delegate_reads, web_search: b.permissions?.web_search ?? 'default', web_read: b.permissions?.web_read ?? 'default' });
  });
  if (!REHEARSE && process.env.F6_PAPER_WAIT !== '1') {
    // As after "Skip, and don't wait in this chat": a publisher wall leaves
    // its card under the reply instead of holding the reply for minutes.
    // (The request event above sees the body before this change.)
    await page.route('**/api/ai/chat', route => {
      const req = route.request();
      if (req.method() !== 'POST') return route.continue();
      verified.paperWaitSent = false;
      return route.continue({ postData: JSON.stringify({ ...req.postDataJSON(), paper_wait: false }) });
    });
  }

  await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
  await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
  // The chat takes the whole right dock.
  const notesClose = page.getByRole('button', { name: 'Close Notes', exact: true });
  if (await notesClose.isVisible()) await notesClose.click();
  await openChat(page);
  const input = page.locator('.chatInput');
  await input.waitFor();
  if (await page.locator('.chatSetup').count()) throw new Error('The chat shows the setup card: no AI connection is visible to it');
  // The login check runs 1.5 s after load.
  await page.waitForTimeout(3000);
  if (await page.locator('.chatHealthStrip').count()) throw new Error(`The chat reports the AI connection unhealthy: ${await page.locator('.chatHealthStrip').innerText()}`);
  const viewer = page.locator('.pdfViewer').first();
  framing.pdf = await viewer.boundingBox();
  framing.chat = await page.locator('.dockSlot').filter({ has: input }).first().boundingBox();
  framing.input = await input.boundingBox();

  // The clause's geometry: its first character, its three lines, the
  // superscript and the period after it (text-layer leaf spans).
  const geo = await page.evaluate((P) => {
    const spans = [...document.querySelectorAll('[data-page="1"] .textLayer span')].filter(s => !s.childElementCount);
    const box = el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; };
    const charBox = (el, i) => { const r = document.createRange(); r.setStart(el.firstChild, i); r.setEnd(el.firstChild, i + 1); return box(r); };
    const a = spans.find(s => s.textContent.includes(P.from));
    const b = spans.find(s => s.textContent.includes(P.line2));
    const ci = spans.findIndex(s => s.textContent.includes(P.line3));
    const si = ci >= 0 ? spans.findIndex((s, i) => i > ci && i < ci + 4 && new RegExp(P.sup).test(s.textContent)) : -1;
    const sup = spans[si], next = spans[si + 1];
    if (!a || !b || !sup || !next || !next.textContent.startsWith('.')) return null;
    return { first: charBox(a, a.textContent.indexOf(P.from)), sup: box(sup), dot: charBox(next, 0), rest: box(next),
      lineA: box(a), lineB: box(b), lineC: box(spans[ci]) };
  }, { ...PASSAGE, sup: PASSAGE.sup.source });
  if (!geo) throw new Error('The abstract clause was not found in the text layer');
  for (const k of ['first', 'dot']) if (geo[k].y < framing.pdf.y || geo[k].y + geo[k].height > framing.pdf.y + framing.pdf.height) throw new Error('The clause is not in the first view');

  // Off camera: this PDF's text, to keep only answer citations that quote it
  // exactly (record-native-agentic.mjs), so the hover can follow the answer.
  let cites = null;
  if (!REHEARSE) {
    const [{ getDocument }, { citationRuns, matchCitation }, { parseGammaLink }] = await Promise.all([
      import('../../../../../gamma/frontend/node_modules/pdfjs-dist/legacy/build/pdf.mjs'),
      import('../../../../../gamma/frontend/src/pdf/pdfCitation.js'),
      import('../../../../../gamma/frontend/src/shared/model/gammaLinks.js')]);
    const block = await account.api(`/api/blocks/${pageId}`);
    const pdfResponse = await account.api(block.properties.source_url, { raw: true });
    const pdf = await getDocument({ data: new Uint8Array(await pdfResponse.arrayBuffer()) }).promise;
    const runs = [];
    for (let n = 1; n <= pdf.numPages; n++) runs[n] = citationRuns((await (await pdf.getPage(n)).getTextContent()).items);
    await pdf.destroy();
    cites = { parseGammaLink, exact: (n, quote) => { const m = runs[n] && matchCitation(runs[n], quote); return !!m && m.status === 'matched' && !m.approximate; } };
  }

  let pointer = [300, 690];
  await page.mouse.move(...pointer);
  await page.waitForTimeout(1200);

  capture = await startCapture(page, path.join(OUT, 'frames'));
  const t0wall = Date.now() - capture.clock() * 1000;
  const at = () => Math.round(capture.clock() * 1000) / 1000;
  const toClock = ms => Math.round(ms - t0wall) / 1000;
  // Time-paced pointer samples (record-ink.mjs): smooth on any machine,
  // at an even speed along the path. `snap` places each sample (a drag
  // across text keeps to the lines).
  async function motion(points, duration, ease = false, snap = p => p) {
    const t0 = performance.now();
    const n = Math.ceil(duration / 16);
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
      const remaining = t0 + duration * i / n - performance.now();
      if (remaining > 0) await page.waitForTimeout(remaining);
    }
  }
  const glide = (to, ms = 320) => motion([pointer, to], ms, true);
  async function when(fn, what, timeout = 8000) {
    const t0 = performance.now();
    while (performance.now() - t0 < timeout) {
      if (await fn()) return at();
      await page.waitForTimeout(16);
    }
    throw new Error(`Timed out waiting for ${what}`);
  }
  const press = async () => { await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); };

  // 1. The paper at its first view, the chat docked right.
  marks.start = at();
  await page.waitForTimeout(800);

  // 2. Drag-select the clause: right along the rest of its first line (a
  // step back left there would shrink the selection to "h"), straight down
  // onto the second, then down-left to just after the superscript.
  marks.select_start = at();
  const P0 = [geo.first.x + Math.min(1.5, geo.first.width * 0.3), geo.first.y + geo.first.height / 2];
  const P1 = [geo.lineA.x + geo.lineA.width - 6, geo.lineA.y + geo.lineA.height / 2];
  const P2 = [Math.min(P1[0], geo.lineB.x + geo.lineB.width) - 8, geo.lineB.y + geo.lineB.height / 2];
  // On the left edge of the period after "3–5", on the line's middle: the
  // superscript's own box is too small to end on, and a point outside the
  // text lets pdf.js's end-of-content box run the selection to the page end.
  const P3 = [geo.dot.x + geo.dot.width * 0.2, geo.lineC.y + geo.lineC.height / 2];
  await glide(P0, 650);
  await page.waitForTimeout(200);
  marks.drag_start = at();
  await page.mouse.down();
  // A sample in the gap between two lines lands on no glyph, and pdf.js
  // then flashes a selection elsewhere on the page: every sample keeps to
  // the nearest of the clause's three lines (a few px, invisible).
  const bands = [geo.lineA, geo.lineB, geo.lineC].map(b => ({ y0: b.y + 2, y1: b.y + b.height - 2, x0: b.x + 1, x1: b.x + b.width - 1 }));
  bands[2].x1 = geo.rest.x + geo.rest.width - 1; // the line goes on past "generation" and the superscript
  const onLine = ([x, y]) => {
    const band = bands.reduce((best, b) => {
      const d = y < b.y0 ? b.y0 - y : y > b.y1 ? y - b.y1 : 0;
      return d < best.d ? { b, d } : best;
    }, { b: null, d: Infinity }).b;
    return [Math.min(band.x1, Math.max(band.x0, x)), Math.min(band.y1, Math.max(band.y0, y))];
  };
  await motion([P0, P1, P2, P3], 1100, true, onLine);
  await page.waitForTimeout(60);
  await page.mouse.up();
  marks.drag_end = at();
  const selected = (await page.evaluate(() => window.getSelection()?.toString() || '')).replace(/\s+/g, ' ').trim();
  if (!PASSAGE_RE.test(selected)) throw new Error(`The drag selected ${JSON.stringify(selected)}`);
  framing.sentence = await page.evaluate(() => {
    const rs = [...window.getSelection().getRangeAt(0).getClientRects()].filter(r => r.width > 1);
    const x = Math.min(...rs.map(r => r.left)), y = Math.min(...rs.map(r => r.top));
    return { x, y, width: Math.max(...rs.map(r => r.right)) - x, height: Math.max(...rs.map(r => r.bottom)) - y };
  });
  const chip = page.locator('.chatSelChip').filter({ has: page.locator('.chatSelChipLabel', { hasText: 'PDF passage' }) }).first();
  marks.passage_chip = await when(() => chip.isVisible(), 'the PDF passage chip');
  framing.chip = await chip.boundingBox();
  if (await page.locator('.plainTip').isVisible().catch(() => false)) framing.tip = await page.locator('.plainTip').boundingBox();
  await page.waitForTimeout(750);

  // 3. Into the message box; type the question.
  const ib = await input.boundingBox();
  await glide([ib.x + Math.min(70, ib.width * 0.2), ib.y + ib.height / 2], 700);
  await page.waitForTimeout(120);
  await press();
  marks.input_click = at();
  if (!await input.evaluate(el => el === document.activeElement)) throw new Error('The message box did not take the focus');
  if (!await chip.isVisible()) throw new Error('Clicking into the chat dropped the passage chip');
  // Off the text being typed, clear of the composer.
  await glide([ib.x + ib.width * 0.62, ib.y - 120], 380);
  marks.type_start = at();
  await page.keyboard.type(QUESTION, { delay: TYPE_MS });
  marks.typed = at();
  const typed = await input.inputValue();
  if (typed !== QUESTION) throw new Error(`The message box holds ${JSON.stringify(typed)}`);
  framing.composer = await page.locator('.chatComposer').first().boundingBox();
  const chipText = (await chip.locator('.chatSelChipText').innerText()).replace(/\s+/g, ' ').trim();
  const chipNote = (await chip.locator('.chatSelChipNote').innerText().catch(() => '')).trim();
  Object.assign(verified, { selected, chipText, chipNote, typed, question: QUESTION,
    reference: REFERENCE, connection: { protocol: connection.protocol, model: connection.model, test: connection.test } });

  if (REHEARSE) {
    // Stop before Send.
    await page.waitForTimeout(1500);
    marks.end = at();
    await capture.stop(); capture = null;
    await page.screenshot({ path: path.join(OUT, 'final.png') });
    verified.sent = false;
    verified.ok = PASSAGE_RE.test(chipText.replace(/\s+/g, ' ')) || chipText.includes('robust quantum information storage');
  } else {
    // 4. Send; the agent finds, identifies and reads reference 5. The page
    // logs, every animation frame, what the reply shows (wall-clock ms).
    await page.evaluate(() => {
      window.__f6 = [];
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
        const key = [!!row, live, label, textLen, stop, thinking].join('|');
        if (key !== last) {
          last = key;
          const b = live ? pill.getBoundingClientRect() : null;
          window.__f6.push({ t: Date.now(), row: !!row, live, label, textLen, stop, thinking,
            pill: b && { x: b.x, y: b.y, width: b.width, height: b.height } });
        }
        window.__f6raf = requestAnimationFrame(tick);
      };
      tick();
    });
    await page.waitForTimeout(450);
    const sentWall = Date.now();
    await page.keyboard.press('Enter');
    marks.ask_sent = toClock(sentWall);
    // The pointer rests in the blank margin between the page and the dock.
    await glide([framing.pdf.x + framing.pdf.width - 26, 470], 800);

    const started = Date.now();
    let seenLabel = '';
    for (;;) {
      await page.waitForTimeout(250);
      if (await page.locator('.chatErrorCard').count()) throw new Error('AI request failed: ' + redact(await page.locator('.chatErrorCard').first().innerText()));
      if (await page.locator('.chatApproval:not(.sent)').count()) throw new Error('The agent asked for approval: ' + await page.locator('.chatApproval').first().innerText());
      // (No auto-waiting locator reads here: a missing pill would stall 15 s.)
      const { label, done } = await page.evaluate(() => {
        const rows = document.querySelectorAll('.chatBubbleRow.ai');
        const row = rows[rows.length - 1];
        const live = row?.querySelector('.chatSteps.live');
        return { label: live?.querySelector('.chatPillText')?.textContent?.trim() || '',
          done: !!row && !document.querySelector('.chatStopBtn') && !row.querySelector('.chatThinking')
            && !live && row.querySelector('.chatBubble.ai').innerText.length > 60 };
      });
      if (label && label !== seenLabel) { seenLabel = label; console.log(`  ${((Date.now() - sentWall) / 1000).toFixed(1)} s  ${label}`); }
      if (done) break;
      if (Date.now() - started > 8 * 60000) throw new Error('The AI did not finish within 8 minutes');
    }
    await page.waitForTimeout(300);
    const log = await page.evaluate(() => window.__f6);
    // Marks from what was drawn.
    const first = (pred, from = 0) => log.find(s => s.t >= from && pred(s));
    const isFetch = s => /^Fetching/.test(s.label);
    const pill = first(s => s.live);
    if (pill) { marks.working_pill = toClock(pill.t); framing.pill = pill.pill; }
    const search = first(s => s.live && /^Searching papers/.test(s.label));
    if (search) marks.search_start = toClock(search.t);
    const fetch = first(s => s.live && isFetch(s));
    if (fetch) {
      marks.fetch_start = toClock(fetch.t);
      const lastFetch = log.findLastIndex(s => s.live && isFetch(s));
      const after = log.slice(lastFetch + 1).find(s => !(s.live && isFetch(s)));
      if (after) marks.fetch_done = toClock(after.t);
    }
    const lastLive = log.findLastIndex(s => s.live);
    const stepsEnd = lastLive >= 0 ? log.slice(lastLive + 1).find(s => !s.live) : null;
    if (stepsEnd) marks.steps_done = toClock(stepsEnd.t);
    const base = stepsEnd ? stepsEnd.textLen : 0;
    const answer = first(s => s.textLen > base, stepsEnd ? stepsEnd.t : sentWall);
    if (answer) marks.answer_start = toClock(answer.t);
    const finished = first(s => !s.stop && !s.thinking && !s.live && s.textLen > 0, answer ? answer.t : sentWall);
    marks.answer_done = finished ? toClock(finished.t) : at();
    framing.pills = [];
    for (const s of log) if (s.live && s.label && framing.pills.at(-1)?.label !== s.label) framing.pills.push({ t: toClock(s.t), label: s.label });
    const reply = page.locator('.chatBubbleRow.ai').last();
    framing.answer = await reply.boundingBox();
    verified.handoffCard = await page.locator('.chatHandoffHead').count() > 0;
    await page.waitForTimeout(1500);

    // 5. A page citation that quotes this PDF exactly: hover, then follow it.
    const citations = reply.locator('a.chatCite.gammaLink-citation');
    let citation = null;
    if (await citations.count()) {
      const scroller = await reply.evaluate(el => { for (let p = el.parentElement; p; p = p.parentElement) { if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { const b = p.getBoundingClientRect(); return { y: b.y, bottom: b.bottom }; } } return null; });
      const candidates = [];
      for (const candidate of await citations.all()) {
        const parsed = cites.parseGammaLink(await candidate.getAttribute('href'), server.base);
        if (parsed?.kind !== 'citation' || !parsed.quote || parsed.pageId !== pageId) continue;
        if (!cites.exact(parsed.page, parsed.quote)) continue;
        const b = await candidate.boundingBox();
        const visible = !!b && (!scroller || (b.y >= scroller.y && b.y + b.height <= scroller.bottom));
        candidates.push({ candidate, visible, page: parsed.page, quote: parsed.quote });
      }
      const pick = candidates.find(c => c.visible) || candidates[0];
      if (pick) {
        citation = pick.candidate;
        if (!pick.visible) { await citation.scrollIntoViewIfNeeded(); await page.waitForTimeout(600); }
        verified.citation = { page: pick.page, quote: pick.quote, href: await citation.getAttribute('href') };
      }
    }
    if (citation) {
      const cb = await citation.boundingBox();
      framing.citation = cb;
      await glide([cb.x + cb.width / 2, cb.y + cb.height / 2], 700);
      const preview = page.locator('.chatCitePreview');
      marks.cite_hover = await when(() => preview.isVisible(), 'the citation preview', 4000);
      framing.preview = await preview.boundingBox();
      await page.waitForTimeout(1600);
      marks.cite_click = at();
      await press();
      const markEl = page.locator('.pdfCitationMark').first();
      marks.cite_jump = await when(() => markEl.isVisible(), 'the cited passage in the PDF', 20000);
      await page.waitForTimeout(500);
      framing.passage = await page.locator('.pdfCitationMark').evaluateAll(es => {
        const bs = es.map(e => e.getBoundingClientRect());
        const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y));
        return { x, y, width: Math.max(...bs.map(b => b.right)) - x, height: Math.max(...bs.map(b => b.bottom)) - y };
      });
      verified.citationNotice = await page.locator('.pdfCitationNotice').allTextContents();
      await page.waitForTimeout(1500);
    } else {
      await page.waitForTimeout(1500);
    }
    marks.end = at();
    await page.evaluate(() => cancelAnimationFrame(window.__f6raf));
    await capture.stop(); capture = null;
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // 6. Verify off camera, from the saved chat.
    let saved;
    for (let i = 0; i < 40; i++) {
      saved = await account.api(`/api/chats/${pageId}`).catch(() => null);
      if ((saved?.messages || []).some(m => m.role === 'ai' && m.text)) break;
      await page.waitForTimeout(250);
    }
    const messages = saved?.messages || [];
    const user = messages.find(m => m.role === 'user');
    const reply0 = messages.filter(m => m.role === 'ai').at(-1);
    const actions = reply0?.actions || [];
    const calls = actions.map(a => ({ tool: a.tool || a.kind, args: a.args, error: !!a.error, summary: a.summary }));
    const reads = actions.filter(a => ['fetch_paper', 'read_paper'].includes(a.tool) && !a.error && isReference(JSON.stringify(a)));
    const answerText = reply0?.text || '';
    const mentions = { levine: /Levine/.test(answerText), title: isReference(answerText),
      reference5: /\b(ref(erence)?\.?\s*5|\[5\])/i.test(answerText) };
    await page.reload();
    // The reader reopens where the citation took it.
    await page.locator('.textLayer span').first().waitFor({ timeout: 60000 });
    await openChat(page);
    const reloaded = await page.locator('.chatBubbleRow.ai').first().waitFor({ timeout: 15000 }).then(() => true, () => false);
    Object.assign(verified, {
      sent: true, requests: requests.length,
      request: requests[0] ? { ...requests[0], ...(verified.paperWaitSent === false ? { paper_wait: false } : {}) } : null,
      savedQuestion: user?.text, toolCalls: calls,
      readTheReference: reads.map(a => ({ tool: a.tool, source: a.args?.source, summary: a.summary })),
      answerMentions: mentions, answerChars: answerText.length, answerHead: answerText.slice(0, 400), reloaded,
    });
    const passageSent = (requests[0]?.selections || []).some(s => s.text.includes('robust quantum information storage'));
    // The saved question is the typed text, then the passage quoted under it.
    verified.ok = !!(reads.length && (mentions.levine || mentions.title || mentions.reference5)
      && (user?.text || '').startsWith(QUESTION) && passageSent && reloaded);
  }

  // The contact sheet: one frame per beat.
  const beats = [['start', marks.start + 0.3], ['select', (marks.drag_start + marks.drag_end) / 2],
    ['passage_chip', marks.passage_chip + 0.3], ['typing', marks.type_start + 1.2], ['typed', marks.typed + 0.2],
    ['ask_sent', marks.ask_sent + 0.3], ['working_pill', marks.working_pill + 0.2], ['search', marks.search_start + 0.3],
    ['fetching', marks.fetch_start + 0.3], ['fetch_done', marks.fetch_done + 0.2], ['answer_start', marks.answer_start + 1],
    ['answer_done', marks.answer_done + 0.5], ['cite_hover', marks.cite_hover + 0.5], ['cite_jump', marks.cite_jump + 0.5],
    ['end', marks.end - 0.05]].filter(([, t]) => Number.isFinite(t));
  await contactSheet(browser, OUT, beats);

  if (problems.length) { verified.problems = problems; verified.ok = false; }
  const { width, height, scale } = VIEW;
  fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width, height, scale, marks, framing, verified }, null, 1));
  console.log(JSON.stringify({ marks, verified: { ...verified, toolCalls: verified.toolCalls?.map(c => `${c.tool}(${JSON.stringify(c.args || {}).slice(0, 120)})`) } }, null, 1));
  if (!verified.ok) { console.log('VERIFY FAILED'); process.exitCode = 1; }
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
  console.error(redact(error.stack || error));
  process.exitCode = 1;
} finally {
  await shutdown();
}

// A sheet of the frames shown at `beats` ([label, seconds]), 4 across,
// rendered by the browser from the frames dir (no image library needed).
async function contactSheet(browser, dir, beats) {
  const { frames } = JSON.parse(fs.readFileSync(path.join(dir, 'frames', 'frames.json'), 'utf8'));
  const at = t => { let f = frames[0]; for (const x of frames) { if (x.t <= t) f = x; else break; } return f; };
  const cols = 4, w = 480, h = 300;
  const tiles = beats.map(([label, t]) => { const f = at(t);
    return `<div class="t"><img src="frames/${f.file}"><span>${label} · ${f.t.toFixed(2)} s</span></div>`; }).join('');
  const html = `<!doctype html><style>body{margin:0;background:#fff}.g{display:grid;grid-template-columns:repeat(${cols},${w}px)}`
    + `.t{position:relative;width:${w}px;height:${h}px;outline:1px solid #ccc}.t img{width:${w}px;height:${h}px;display:block}`
    + `.t span{position:absolute;left:0;top:0;background:#000;color:#fff;font:12px/1.4 system-ui,sans-serif;padding:1px 6px}</style><div class="g">${tiles}</div>`;
  const file = path.join(dir, 'contact.html');
  fs.writeFileSync(file, html);
  const ctx = await browser.newContext({ viewport: { width: cols * w, height: Math.ceil(beats.length / cols) * h } });
  try {
    const p = await ctx.newPage();
    await p.goto(pathToFileURL(file).href);
    await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
    await p.screenshot({ path: path.join(dir, 'contact.png'), scale: 'css', fullPage: true });
  } finally {
    await ctx.close();
    fs.rmSync(file, { force: true });
  }
}
