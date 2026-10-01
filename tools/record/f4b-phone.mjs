// F4b phone: the same paper page on a phone held upright (390 x 844 CSS at
// 3x, touch, iPhone Safari UA). Gamma's compact shell (.phoneUI) shows the
// PDF or the Notes full screen with a bottom tab bar; this still shot opens
// the page's Notes from the bar, where the ink block drawn in F4 sits.
//
// Normally run from f4-ipad-ink.mjs (same server and account, right after F4
// drew the ink). On its own it starts its own server and draws the same pen
// stroke off camera first:
//
//   node tools/record/f4b-phone.mjs [--view pdf] [--inspect]
//
// Writes footage/f4b-phone/{frames/, timing.json, final.png}.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  PROJECT, PHONE, CLAIM, startServer, recordIpad, launchDevice, deviceContext, checkWindow, startCapture, checkFrames,
  openPaper, watchErrors, savedInk, boxOf, plain, phraseBox, claimSpan,
} from './f4-ipad-ink.mjs';

export async function recordPhone({ server, account, out = path.join(PROJECT, 'footage/f4b-phone'), view = 'notes', inspect = false }) {
  const browser = await launchDevice(PHONE);
  let context, page, capture;
  try {
    context = await deviceContext(browser, account, PHONE);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await openPaper(page, server, account);
    await checkWindow(page, PHONE);
    if (!await page.locator('.phoneUI').count()) throw new Error('Gamma did not use the compact (phone) shell');
    await page.waitForFunction(() => document.querySelectorAll('[data-page="1"] .inkLayer path').length === 1);
    const framing = {};
    if (view === 'notes') {
      await page.locator('.phoneBottomBar').getByRole('button', { name: 'Notes', exact: true }).tap();
      await page.locator('.blockInkCard:not(.blockInkPending)').first().waitFor();
    }
    await page.waitForTimeout(1500);
    fs.mkdirSync(out, { recursive: true });
    if (inspect) { await page.screenshot({ path: path.join(out, `inspect-${view}.png`) }); return; }
    capture = await startCapture(page, path.join(out, 'frames'));
    const at = capture.clock, marks = {};
    await page.waitForTimeout(150);
    marks.open = at();
    await page.waitForTimeout(2500);
    marks.end = at();
    const frames = await capture.stop(); capture = null;
    if (view === 'notes') {
      framing.inkCard = await boxOf(page.locator('.blockInkCard'));
      framing.notes = plain(await page.locator('.blockInkCard').first().evaluate(el => (el.closest('.dockWindow') || el.closest('.dockWindowBody') || document.body).getBoundingClientRect()));
    } else {
      framing.claim = plain(await phraseBox(claimSpan(page), CLAIM));
      framing.ink = plain(await page.locator('[data-page="1"] .inkLayer path').first().boundingBox());
    }
    framing.bottomBar = await boxOf(page.locator('.phoneBottomBar'));
    await page.screenshot({ path: path.join(out, 'final.png') });
    const { block, ink } = await savedInk(account, ink => ink.strokes.length === 1, page);
    const meta = checkFrames(path.join(out, 'frames'), PHONE);
    if (errors.length) throw new Error(errors.join('\n'));
    const verified = { inkBlock: block.id, strokes: ink.strokes.length, sameServerAsF4: true, frameSize: [meta.width, meta.height],
      frames: frames.length, layout: `compact phone shell (.phoneUI), ${view === 'notes' ? 'Notes tab full screen' : 'PDF tab full width'}` };
    fs.writeFileSync(path.join(out, 'timing.json'), JSON.stringify({ fps: 30, width: PHONE.width, height: PHONE.height, scale: PHONE.scale,
      marks, framing, verified }, null, 2));
    console.log('F4b recorded:', JSON.stringify(marks), JSON.stringify(verified));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(PROJECT, 'footage', 'f4b-failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase() === import.meta.url.toLowerCase()) {
  const i = process.argv.indexOf('--view'), view = i > 0 ? process.argv[i + 1] : 'notes';
  const { server, account } = await startServer();
  try {
    await recordIpad({ server, account, filmed: false });
    await recordPhone({ server, account, view, inspect: process.argv.includes('--inspect') });
    if (process.argv.includes('--inspect')) await recordPhone({ server, account, view: view === 'notes' ? 'pdf' : 'notes', inspect: true });
  } finally { await server.stop(); }
}
