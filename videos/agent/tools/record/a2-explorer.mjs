// A2 explorer: the paper's synced folder, the PDF beside the Files window, its directories open: one click each
// opens intro.tex in the code view, the simulation script and the figure it draws.
// Desktop 1440 x 900 at 2x, interface 115%.
//
//   node tools/record/a2-explorer.mjs [--inspect]
//
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/a2-explorer/{frames/, timing.json, final.png}.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  boxOf, plain, takeClock, settleMarks, addCursor,
} from './lib.mjs';
import { makePaper, startComputer, login, tempDisk, DESKTOP_UA } from './stage.mjs';
import { hand, openFilesWindow, treeRow, waitForPdf } from './ui.mjs';

const INSPECT = process.argv.includes('--inspect');
const OUT2 = path.join(PROJECT, 'footage/a2-explorer');
const shot = async (page, out, name) => { if (INSPECT) await page.screenshot({ path: path.join(out, `inspect-${name}.png`) }); };
const IGNORE = '*\n!*/\n!*.tex\n!*.pdf\n!*.md\n!*.bib\n!*.png\n!*.csv\n!*.py\n';

async function main() {
  for (const out of [OUT2]) {
    fs.mkdirSync(out, { recursive: true });
    for (const f of fs.readdirSync(out)) if (/^(inspect-|timing\.json|final\.png|failure\.png)/.test(f)) fs.rmSync(path.join(out, f));
  }
  const disk = tempDisk('a2');
  const dir = makePaper(disk);
  const { server } = await startComputer(disk, { chat: 'Done.' });
  const user = await login(server);
  const browser = await launchDevice(DESK);
  let context, page, capture, out = OUT2;
  try {
    fs.writeFileSync(path.join(dir, '.gammaignore'), IGNORE);
    const link = await user.api('/api/folder-links', { method: 'POST', body: { path: dir, new_folder: true, pull: true, push: 'everything' } });
    await user.api(`/api/folder-links/${link.id}/sync?wait=1`, { method: 'POST' });
    const W = link.folder_id;
    // Codex on for this computer: the chat beside the folder offers it, not an AI service to connect
    const codex = await user.api('/api/local-agents/codex', { method: 'PATCH', body: { enabled: true } });
    if (!codex.enabled) throw new Error(`Codex: ${JSON.stringify(codex)}`);
    // ---- A2 ----
    out = OUT2;
    const files = (await user.api(`/api/folders/${W}/pages?limit=500`)).pages;
    const main = files.find((p) => p.properties?.file_name === 'main.pdf');
    context = await deviceContext(browser, user, { ...DESK, userAgent: DESKTOP_UA }, { uiScale: '1.15' });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?ws=${user.ws}&page=${main.id}`);
    await waitForPdf(page, 1);
    await openFilesWindow(page);
    // the docks on the right closed: the Files window, the page
    for (let i = 0; i < 4; i++) {
      const x = page.locator('.dockWindow:not(:has(.filesPanel)) .dockClose, .dockWindow:not(:has(.filesPanel)) button[aria-label^="Close"]').first();
      if (!(await x.count())) break;
      await x.click();
      await page.waitForTimeout(300);
    }
    const files2 = page.locator('.filesPanel');
    for (const name of ['sections', 'figures', 'scripts']) {
      const row = treeRow(page, name, files2);
      if ((await row.getAttribute('aria-expanded')) !== 'true') { await row.click(); await page.waitForTimeout(400); }
    }
    await treeRow(page, 'main.pdf', files2).click();
    await waitForPdf(page, 1);
    await page.waitForTimeout(1500);
    await shot(page, OUT2, '0-start');
    const me2 = hand(page, [900, 700]);
    await page.mouse.move(...me2.at);
    if (!INSPECT) capture = await startCapture(page, path.join(OUT2, 'frames'));
    const clock = takeClock(page, () => capture);
    const framing2 = { files: await boxOf(files2) };
    await page.waitForTimeout(150);
    clock.mark('start');
    await page.waitForTimeout(450);
    const opens = [
      ['intro.tex', 'tex', () => page.locator('.docTextView .cm-content').first().isVisible()],
      ['simulate.py', 'py', async () => /Schroedinger/.test(await page.locator('.docTextView').first().innerText().catch(() => ''))],
      ['rabi.png', 'png', () => page.locator('.imgViewer img').first().isVisible()],
    ];
    for (const [name, key, ready] of opens) {
      const row = treeRow(page, name, files2);
      clock.mark(`${key}_click`);
      await me2.click(row.locator('.fileTreeName'), 520);
      await clock.when(`${key}_open`, ready, 15000);
      await page.waitForTimeout(250);
      await shot(page, OUT2, `1-${key}`);
      framing2[key] = { x: 0, y: 0, width: 1440, height: 900 };
      await page.waitForTimeout(900);
    }
    if (INSPECT) return;
    const holdUntil = clock.seen.png_open + 1.6;
    await clock.hold(holdUntil);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, clock.seen, clock.marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT2, 'final.png') });
    const meta = checkFrames(path.join(OUT2, 'frames'), DESK);
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT2, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing: framing2, verified: { opened: opens.map((o) => o[0]), frameSize: [meta.width, meta.height], frames: frames.length } }, null, 2));
    console.log('a2-explorer recorded:', JSON.stringify(final));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
    await server.stop();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
