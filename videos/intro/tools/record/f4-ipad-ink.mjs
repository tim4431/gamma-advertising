// F4 ipad-ink: the curated paper on an iPad held landscape (1194 x 834 CSS at
// 2x, touch, iPad Safari's desktop-class UA). Landscape keeps the desktop
// docks, so Notes sits beside the PDF (Chat is closed to give Notes the
// column). A real PEN (CDP Input.dispatchMouseEvent, pointerType 'pen', with
// varying pressure) circles "non-local connectivity" with the handwriting
// tools closed; the ink block appears in Notes. Then F4b (f4b-phone.mjs)
// records the same page on a phone against the same server state.
//
//   node tools/record/f4-ipad-ink.mjs [--no-phone] [--inspect]
//
// Env: GAMMA_E2E_DIST (a private frontend build), optional DEMO_EXPORT.
// Writes footage/f4-ipad-ink/{frames/, timing.json, final.png}.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, ROOT as GAMMA } from '../../../../../gamma/tools/readme-media/runtime.mjs';
import { Server, Account } from '../../../../../gamma/frontend/tests/e2e/harness.mjs';

export const PROJECT = fileURLToPath(new URL('../../', import.meta.url));
export const PAGE_ID = 'fy0-h_BqOHcH';
export const CLAIM = 'non-local connectivity';
export const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
export const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
export const IPAD = { width: 1194, height: 834, scale: 2, userAgent: IPAD_UA };
export const PHONE = { width: 390, height: 844, scale: 3, userAgent: IPHONE_UA };

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  s.on('error', reject);
});

// A throwaway harness server with the curated demo imported, as record-ink.mjs does.
export async function startServer() {
  const archive = process.env.DEMO_EXPORT || path.join(GAMMA, 'artifacts/readme-media/demo.zip');
  if (!fs.existsSync(archive)) throw new Error('demo.zip not found; set DEMO_EXPORT');
  const server = new Server();
  await server.start();
  server.manage('create-user', 'media-demo', 'isolated-media-only');
  const account = await new Account(server, 'media-demo', 'isolated-media-only').login();
  await account.upload('/api/import-data', fs.readFileSync(archive), 'demo.zip', 'application/zip');
  return { server, account };
}

// runtime.mjs's retinaArgs at another window size and scale: the window is the
// viewport, so the screencast delivers frames at full device resolution.
export async function launchDevice(device) {
  const port = await freePort();
  const browser = await chromium.launch({ headless: true, args: [
    `--force-device-scale-factor=${device.scale}`, `--window-size=${device.width},${device.height}`,
    '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`, '--hide-scrollbars'] });
  browser.__cdpPort = port;
  return browser;
}
// A touch context with the device's UA (isMobile needs an emulated viewport,
// so the window stays the viewport; the phone layout follows its 390px width).
export async function deviceContext(browser, account, device) {
  const context = await account.context(browser, { viewport: null, colorScheme: 'light', locale: 'en-US',
    hasTouch: true, userAgent: device.userAgent });
  await context.addInitScript(() => {
    try { localStorage.setItem('gamma-suggest-tours', '0'); localStorage.setItem('gamma-ink-tools', ''); } catch {}
  });
  context.__cdpPort = browser.__cdpPort;
  context.__device = device;
  return context;
}
export async function checkWindow(page, device) {
  const got = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  if (got[0] !== device.width || got[1] !== device.height || got[2] !== device.scale) throw new Error(`Window is ${got.join(' x ')}`);
}

// Copy of runtime.mjs's startCapture, for a browser from launchDevice().
export async function startCapture(page, dir, { quality = 90 } = {}) {
  const context = page.context(), device = context.__device, port = context.__cdpPort;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const session = await context.newCDPSession(page);
  const { targetInfo } = await session.send('Target.getTargetInfo');
  await session.detach();
  const size = { width: device.width * device.scale, height: device.height * device.scale };
  // A screencast only sends a frame when the compositor draws one, so a still
  // page sends none. A 1px, all-but-transparent dot in the corner, nudged by a
  // compositor animation, keeps frames coming (~30 fps) without a visible change.
  await page.evaluate(() => {
    const d = document.createElement('div');
    d.id = '__keepalive';
    d.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;background:#000;opacity:.004;pointer-events:none;z-index:2147483647';
    document.body.appendChild(d);
    d.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-0.5px)' }], { duration: 400, iterations: Infinity, direction: 'alternate' });
  });
  const t0 = Date.now();
  const worker = new Worker(CAPTURE_WORKER, { eval: true, workerData: {
    url: `ws://127.0.0.1:${port}/devtools/page/${targetInfo.targetId}`, dir, t0, quality, ...size } });
  const next = () => new Promise((resolve, reject) => { worker.once('message', resolve); worker.once('error', reject); });
  const ready = await next();
  if (ready.error) { await worker.terminate(); throw new Error(ready.error); }
  return {
    clock: () => (Date.now() - t0) / 1000,
    async stop() {
      const done = next();
      worker.postMessage('stop');
      const { frames, error } = await done;
      await worker.terminate();
      await page.evaluate(() => document.getElementById('__keepalive')?.remove()).catch(() => {});
      if (error) throw new Error(error);
      if (frames.length < 2) throw new Error('The screencast delivered no frames');
      fs.writeFileSync(path.join(dir, 'frames.json'), JSON.stringify({ ...size, scale: device.scale, frames }));
      return frames;
    },
  };
}
const CAPTURE_WORKER = `
const { workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs'), path = require('node:path');
const { url, dir, t0, quality, width, height } = workerData;
const frames = [], writes = [];
let id = 0, error = null;
const ws = new WebSocket(url);
const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));
ws.onopen = () => send('Page.startScreencast', { format: 'jpeg', quality, maxWidth: width, maxHeight: height });
ws.onerror = e => { error = String(e.message || e.type); if (id <= 1) parentPort.postMessage({ error }); };
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.error) error = m.error.message;
  if (m.id === 1) parentPort.postMessage({ error });
  if (m.method !== 'Page.screencastFrame') return;
  send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
  const file = String(frames.length).padStart(6, '0') + '.jpg';
  frames.push({ t: (m.params.metadata.timestamp * 1000 - t0) / 1000, file });
  writes.push(fs.promises.writeFile(path.join(dir, file), Buffer.from(m.params.data, 'base64')));
};
parentPort.on('message', async () => {
  if (ws.readyState === 1) send('Page.stopScreencast');
  await Promise.all(writes);
  ws.close();
  parentPort.postMessage({ frames, error });
});
`;

// A JPEG's pixel size from its SOF marker.
export function jpegSize(file) {
  const b = fs.readFileSync(file);
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  throw new Error('no SOF in ' + file);
}
export function checkFrames(dir, device) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'frames.json'), 'utf8'));
  for (const f of [meta.frames[0], meta.frames.at(-1)]) {
    const s = jpegSize(path.join(dir, f.file));
    if (s.width !== device.width * device.scale || s.height !== device.height * device.scale) throw new Error(`Frame ${f.file} is ${s.width}x${s.height}`);
  }
  return meta;
}

export const phraseBox = (locator, phrase) => locator.evaluate((el, phrase) => {
  const text = el.firstChild, i = text.textContent.indexOf(phrase);
  const r = document.createRange();
  r.setStart(text, i); r.setEnd(text, i + phrase.length);
  const box = r.getBoundingClientRect();
  return { x: box.x, y: box.y, width: box.width, height: box.height };
}, phrase);
export const claimSpan = page => page.locator('[data-page="1"] .textLayer span').filter({ hasText: CLAIM }).first();
export const plain = b => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
export const boxOf = async (locator) => plain(await locator.first().boundingBox());

// record-ink.mjs's hand-plotted ellipse with an open seam, Catmull-Rom smoothed.
export function freehand(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      out.push(b.map((v, k) => 0.5 * ((2*v) + (-a[k]+c[k])*t + (2*a[k]-5*v+4*c[k]-d[k])*t*t + (-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
    }
  }
  return [...out, points.at(-1)];
}
export function circleAround(claim) {
  const cx = claim.x + claim.width / 2, cy = claim.y + claim.height / 2, rx = claim.width / 2 + 14, ry = claim.height / 2 + 9;
  return freehand(Array.from({ length: 13 }, (_, i) => {
    const a = -0.35 + i / 12 * 2.15 * Math.PI, wobble = 1 + 0.04 * Math.sin(i * 2.3);
    return [cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble - 1.5 * Math.cos(a)];
  }));
}
export const bounds = pts => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return plain({ x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) });
};

// A stylus stroke through CDP: pen down, time-paced moves with pressure
// rising and easing off (~0.5), pen up. A pen draws with the tools closed.
export async function penStroke(page, points, ms) {
  const cdp = await page.context().newCDPSession(page);
  const pen = (type, [x, y], force = 0) => cdp.send('Input.dispatchMouseEvent', {
    type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen', force, tiltX: 18, tiltY: -12 });
  const pressure = u => 0.42 + 0.14 * Math.sin(u * Math.PI) + 0.03 * Math.sin(u * 23);
  await pen('mousePressed', points[0], pressure(0));
  const t0 = Date.now(), n = Math.ceil(ms / 16);
  for (let i = 1; i <= n; i++) {
    const u = i / n, f = u * (points.length - 1), j = Math.min(points.length - 2, Math.floor(f)), r = f - j;
    await pen('mouseMoved', [0, 1].map(k => points[j][k] + (points[j + 1][k] - points[j][k]) * r), pressure(u));
    const wait = t0 + ms * i / n - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await pen('mouseReleased', points.at(-1));
  await cdp.detach();
}

// The page's saved ink block once `ready(ink)` holds.
export async function savedInk(account, ready, page) {
  for (let i = 0; i < 80; i++) {
    const tree = await account.api(`/api/blocks/${PAGE_ID}/subtree`);
    const block = tree.block.children?.find(b => b.properties?.ink_url?.endsWith('.ink'));
    const ink = block && await account.api(block.properties.ink_url);
    if (ink && ready(ink)) return { block, ink };
    await page.waitForTimeout(150);
  }
  throw new Error('The ink block did not reach the expected state');
}
export function pressures(stroke) {
  const n = stroke.ch.length, k = stroke.ch.indexOf('p');
  if (k < 0) return null;
  const ps = [];
  for (let i = k; i < stroke.pts.length; i += n) ps.push(stroke.pts[i] / 1000);
  return { min: Math.min(...ps), max: Math.max(...ps), samples: ps.length };
}

export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  return errors;
}
export async function openPaper(page, server, account) {
  await page.goto(`${server.base}/?page=${PAGE_ID}&ws=${account.ws}`);
  await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
}

// The iPad shot: writes footage/f4-ipad-ink/. With `filmed: false` it only
// draws the same stroke off camera (F4b run on its own).
export async function recordIpad({ server, account, out = path.join(PROJECT, 'footage/f4-ipad-ink'), inspect = false, filmed = true }) {
  const browser = await launchDevice(IPAD);
  let context, page, capture;
  try {
    context = await deviceContext(browser, account, IPAD);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await openPaper(page, server, account);
    await checkWindow(page, IPAD);
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    // A finger tap, as on the iPad (a mouse click in this touch context does not close it).
    if (await chatClose.isVisible()) await chatClose.tap();
    await page.waitForTimeout(400);
    if (await chatClose.isVisible()) await chatClose.evaluate(el => el.click());
    await chatClose.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Close Notes', exact: true }).waitFor();
    await page.waitForTimeout(1800);
    const framing = {};
    framing.claim = plain(await phraseBox(claimSpan(page), CLAIM));
    framing.pdf = plain(await page.locator('[data-page="1"]').evaluate(el => (el.closest('.dockSlot') || el.parentElement).getBoundingClientRect()));
    framing.notes = plain(await page.getByRole('button', { name: 'Close Notes', exact: true }).evaluate(el => (el.closest('.dockSlot') || el.closest('.dockWindow')).getBoundingClientRect()));
    const circle = circleAround(framing.claim);
    framing.ink = bounds(circle);
    if (inspect) {
      fs.mkdirSync(out, { recursive: true });
      await page.screenshot({ path: path.join(out, 'inspect.png') });
      console.log(JSON.stringify(framing));
      return;
    }
    if (!filmed) {
      await penStroke(page, circle, 1150);
      await page.locator('.blockInkCard').first().waitFor();
      await savedInk(account, ink => ink.strokes.length === 1, page);
      return;
    }
    fs.mkdirSync(out, { recursive: true });
    capture = await startCapture(page, path.join(out, 'frames'));
    const at = capture.clock, marks = {};
    await page.waitForTimeout(150);
    marks.start = at();
    await page.waitForTimeout(600);
    marks.ink_start = at();
    await penStroke(page, circle, 1150);
    marks.ink_end = at();
    await page.locator('.blockInkCard:not(.blockInkPending)').first().waitFor();
    const seen = at();
    await page.waitForTimeout(1700);
    const stopped = at();
    const frames = await capture.stop(); capture = null;
    // The DOM has the card a moment before a frame shows it: the mark is the
    // first captured frame at or after it appeared. A still page sends no
    // frames, so the last frame holds until `end`.
    marks.ink_block = +(frames.find(f => f.t >= seen)?.t ?? seen).toFixed(3);
    marks.end = +Math.min(stopped, marks.ink_block + 1.2).toFixed(3);
    if (marks.end - marks.ink_block < 1.2 - 1e-6) throw new Error('The ink block hold is short');
    framing.inkCard = await boxOf(page.locator('.blockInkCard'));
    await page.screenshot({ path: path.join(out, 'final.png') });
    // Verify off camera: the saved block holds one pen stroke, and after a
    // reload the page and Notes still show it.
    const { block, ink } = await savedInk(account, ink => ink.strokes.length === 1, page);
    await page.reload();
    await page.locator('[data-page="1"] .textLayer span').first().waitFor({ timeout: 60000 });
    await page.waitForFunction(() => document.querySelectorAll('[data-page="1"] .inkLayer path').length === 1);
    await page.locator('.blockInkCard').first().waitFor();
    const meta = checkFrames(path.join(out, 'frames'), IPAD);
    const stroke = ink.strokes[0];
    const verified = { inkBlock: block.id, strokes: ink.strokes.length, reload: true, pen: stroke.pen, channels: stroke.ch,
      pressure: pressures(stroke), frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'landscape desktop docks: PDF left, Notes docked right (Chat closed)' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(out, 'timing.json'), JSON.stringify({ fps: 30, width: IPAD.width, height: IPAD.height, scale: IPAD.scale,
      marks, framing, verified }, null, 2));
    console.log('F4 recorded:', JSON.stringify(marks), JSON.stringify(verified));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(PROJECT, 'footage', 'f4-failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
  }
}

// Not a top-level await: f4b-phone.mjs imports this module, which must finish
// evaluating before the dynamic import below can resolve.
async function main() {
  const { server, account } = await startServer();
  try {
    await recordIpad({ server, account, inspect: process.argv.includes('--inspect') });
    if (!process.argv.includes('--no-phone') && !process.argv.includes('--inspect')) {
      const { recordPhone } = await import('./f4b-phone.mjs');
      await recordPhone({ server, account });
    }
  } finally { await server.stop(); }
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase() === import.meta.url.toLowerCase()) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
