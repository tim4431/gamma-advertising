// What this film's recorders share: Gamma's e2e harness (an isolated server
// over a throwaway data directory), a browser whose window is the device's
// viewport at its pixel ratio, the screencast capture, a pen through CDP, and
// the take's clock and marks. Gamma's root is GAMMA_ROOT (default: the
// checkout beside this repo); its private frontend build is GAMMA_E2E_DIST.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { Worker } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PROJECT = fileURLToPath(new URL('../../', import.meta.url));
export const GAMMA = path.resolve(process.env.GAMMA_ROOT || path.join(PROJECT, '../../../gamma'));
if (!process.env.GAMMA_E2E_DIST) throw new Error('Set GAMMA_E2E_DIST to a private frontend build of GAMMA_ROOT');
const load = rel => import(pathToFileURL(path.join(GAMMA, rel)).href);
export const { Server, Account } = await load('frontend/tests/e2e/harness.mjs');
export const { chromium, addCursor } = await load('tools/readme-media/runtime.mjs');

export const IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
export const IPAD = { width: 1194, height: 834, scale: 2, userAgent: IPAD_UA, touch: true };
export const DESK = { width: 1440, height: 900, scale: 2, touch: false };

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  s.on('error', reject);
});

// A throwaway harness server and one account on it.
export async function startServer() {
  const server = new Server();
  await server.start();
  await server.manage('create-user', 'media-demo', 'isolated-media-only');
  const account = await new Account(server, 'media-demo', 'isolated-media-only').login();
  return { server, account };
}

// The window is the viewport, so the screencast delivers frames at full device resolution.
export async function launchDevice(device, args = []) {
  const port = await freePort();
  const browser = await chromium.launch({ headless: true, args: [
    `--force-device-scale-factor=${device.scale}`, `--window-size=${device.width},${device.height}`,
    '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`, '--hide-scrollbars', ...args] });
  browser.__cdpPort = port;
  return browser;
}
export async function deviceContext(browser, account, device, { uiScale = '1.0', permissions = [] } = {}) {
  const context = await account.context(browser, { viewport: null, colorScheme: 'light', locale: 'en-US', permissions,
    ...(device.touch ? { hasTouch: true } : {}), ...(device.userAgent ? { userAgent: device.userAgent } : {}) });
  await context.addInitScript(scale => {
    try {
      localStorage.setItem('gamma-suggest-tours', '0');
      localStorage.setItem('gamma-ink-tools', '');
      localStorage.setItem('gamma-ui-scale', scale);
    } catch {}
  }, uiScale);
  context.__cdpPort = browser.__cdpPort;
  context.__device = device;
  return context;
}
export async function checkWindow(page, device) {
  const got = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  if (got[0] !== device.width || got[1] !== device.height || got[2] !== device.scale) throw new Error(`Window is ${got.join(' x ')}`);
}
export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) errors.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  return errors;
}

// The screencast in a worker thread (runtime.mjs's startCapture, for a browser from launchDevice()).
export async function startCapture(page, dir, { quality = 90 } = {}) {
  const context = page.context(), device = context.__device, port = context.__cdpPort;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const session = await context.newCDPSession(page);
  const { targetInfo } = await session.send('Target.getTargetInfo');
  await session.detach();
  const size = { width: device.width * device.scale, height: device.height * device.scale };
  // A still page sends no frames: a 1px, all-but-transparent dot nudged by a
  // compositor animation keeps them coming (~30 fps) without a visible change.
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

export const plain = b => b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), width: +b.width.toFixed(1), height: +b.height.toFixed(1) };
export const boxOf = async locator => plain(await locator.first().boundingBox());
export const union = boxes => {
  boxes = boxes.filter(b => b && b.width + b.height > 0);
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y));
  return plain({ x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y });
};

// A hand-plotted line through points, Catmull-Rom smoothed.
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

// A stylus through CDP (Input.dispatchMouseEvent with pointerType 'pen'):
// hover to the start, pen down, moves every 8 ms with a natural pressure,
// pen up. The moves are sent on schedule without waiting for each round trip.
const PEN = { pointerType: 'pen', tiltX: 22, tiltY: -14 };
export async function penStroke(cdp, page, points, ms, { base = 0.5, swell = 0.12, seed = 0 } = {}) {
  const pressure = u => {
    const ramp = Math.min(1, u / 0.07) * Math.min(1, (1 - u) / 0.12);
    return +(0.16 + (base - 0.16 + swell * Math.sin(u * Math.PI * 1.3 + seed) + 0.03 * Math.sin(u * 29 + seed)) * (0.35 + 0.65 * ramp)).toFixed(3);
  };
  const at = u => { const f = u * (points.length - 1), j = Math.min(points.length - 2, Math.floor(f)), r = f - j;
    return [0, 1].map(k => points[j][k] + (points[j + 1][k] - points[j][k]) * r); };
  const [x, y] = points[0];
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0, force: 0, ...PEN });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1, force: pressure(0), ...PEN });
  const t0 = performance.now(), n = Math.max(2, Math.ceil(ms / 8)), sent = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n, [px, py] = at(u);
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'left', buttons: 1, force: pressure(u), ...PEN }));
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await Promise.all(sent);
  const [ex, ey] = points.at(-1);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ex, y: ey, button: 'left', buttons: 0, clickCount: 1, force: 0, ...PEN });
}
// The pen lifted, hovering on to the next stroke's start.
export async function penHover(cdp, page, from, to, ms) {
  const t0 = performance.now(), n = Math.max(1, Math.ceil(ms / 16)), sent = [];
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = u * u * (3 - 2 * u);
    sent.push(cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from[0] + (to[0] - from[0]) * e, y: from[1] + (to[1] - from[1]) * e - 6 * Math.sin(u * Math.PI),
      button: 'none', buttons: 0, force: 0, ...PEN }));
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await Promise.all(sent);
}

// A finger drag through CDP touch events (Playwright has only tap): eased, 60 Hz.
export async function fingerDrag(cdp, page, from, to, ms, { curve = 0 } = {}) {
  const t0 = performance.now(), n = Math.max(2, Math.ceil(ms / 16));
  const pt = (x, y) => [{ x, y, radiusX: 9, radiusY: 9, force: 0.6, id: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(...from) });
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = u * u * (3 - 2 * u);
    const x = from[0] + (to[0] - from[0]) * e - curve * Math.sin(u * Math.PI) * (to[1] - from[1]) / 4;
    const y = from[1] + (to[1] - from[1]) * e + curve * Math.sin(u * Math.PI) * (to[0] - from[0]) / 4;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x, y) });
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

// An eased desktop pointer move (the capture shows the arrow cursor where the page puts it).
export async function glide(page, from, to, ms) {
  const n = Math.max(2, Math.ceil(ms / 16)), t0 = performance.now();
  for (let i = 1; i <= n; i++) {
    const u = i / n, e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    await page.mouse.move(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e);
    const wait = t0 + ms * i / n - performance.now();
    if (wait > 0) await page.waitForTimeout(wait);
  }
}

// The take's clock (the capture's when filming) and its marks: `when` polls a
// condition and stamps the moment it first held; `frameAt` moves a DOM
// change's moment to the first captured frame at or after it.
export function takeClock(page, getCapture) {
  const t0 = Date.now(), seen = {}, marks = {};
  const at = () => getCapture() ? getCapture().clock() : (Date.now() - t0) / 1000;
  async function when(name, fn, timeout = 8000) {
    const s = performance.now();
    while (performance.now() - s < timeout) {
      if (await fn()) return (seen[name] = at());
      await page.waitForTimeout(12);
    }
    throw new Error(`Timed out waiting for ${name}`);
  }
  const mark = name => (marks[name] = at());
  const hold = async until => { while (at() < until) await page.waitForTimeout(15); };
  return { at, when, mark, hold, seen, marks };
}
export function settleMarks(frames, seen, marks) {
  const frameAt = t => +(frames.find(f => f.t >= t)?.t ?? t).toFixed(3);
  const out = {};
  for (const [k, v] of Object.entries(marks)) out[k] = +v.toFixed(3);
  for (const [k, v] of Object.entries(seen)) out[k] = frameAt(v);
  return out;
}
