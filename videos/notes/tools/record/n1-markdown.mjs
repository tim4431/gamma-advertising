// N1 markdown: Markdown that renders as you type. A notes page alone (no PDF,
// Chat closed) on the desktop, 1440 x 900 at 2x, interface 130%. The caret
// starts in the page's one empty block; a heading, a sentence with bold,
// inline math and a [[link]], a checked to-do with a highlight, and a display
// equation are typed key by key into it, a line each (Enter is a new line in
// a block). Every construct renders as soon as the caret leaves it
// (BlockCmEditor's live rendering); Escape closes the editor.
//
//   node tools/record/n1-markdown.mjs [--inspect]
//
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/n1-markdown/{frames/,
// timing.json, final.png}; timing.json last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  plain, boxOf, union, glide, takeClock, settleMarks, addCursor,
} from './lib.mjs';

const OUT = path.join(PROJECT, 'footage/n1-markdown');
const INSPECT = process.argv.includes('--inspect');
const TITLE = 'Quantum optics · Lecture 3';
const KEY_MS = Number(process.env.N1_KEY_MS || 24);
// What each block holds once typed, and how it is typed: the editor pairs `$`
// (a second `$` inside a fresh pair makes `$$…$$`) and `(` inside math, and
// steps over a closer typed at it, so the keys are the text with the closers
// left out where the editor writes them.
export const BLOCKS = [ // the block's lines
  '## Rabi oscillations',
  'A **driven atom** swings between $|g\\rangle$ and $|e\\rangle$, see [[Bloch sphere]].',
  '- [x] Derive ==the Rabi formula==',
  '$$P_e(t) = \\sin^2(\\Omega t/2)$$',
];
const KEYS = [
  [['type', '## Rabi oscillations']],
  [['type', 'A **driven atom** swings between '], ['type', '$'], ['type', '|g\\rangle'], ['esc'], ['type', '$'],
    ['type', ' and '], ['type', '$'], ['type', '|e\\rangle'], ['esc'], ['type', '$'], ['type', ', see [[Bloch sphere]].']],
  [['type', '- [x] Derive ==the Rabi formula==']],
  [['type', '$'], ['type', '$'], ['type', 'P_e(t'], ['type', ') = \\sin^2(\\Omega t/2'], ['type', ')'], ['esc'], ['end']],
];
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

async function seed(account) {
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const bloch = await account.api('/api/pages', { method: 'POST', body: { title: 'Bloch sphere' } });   // the [[link]]'s page
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await account.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: [{ content: '', children: [] }] } });
  return { pageId: note.id, blochId: bloch.id };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png']) fs.rmSync(path.join(OUT, f), { force: true });
  const { server, account } = await startServer();
  const browser = await launchDevice(DESK);
  let context, page, capture;
  try {
    const { pageId, blochId } = await seed(account);
    // A [[title]] typed is stored as the page's id, [[<id>]], and drawn as its title.
    const stored = BLOCKS.map(l => l.replace('[[Bloch sphere]]', `[[${blochId}]]`));
    context = await deviceContext(browser, account, DESK, { uiScale: '1.3' });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    await page.locator('.blockRow').first().waitFor({ timeout: 60000 });
    await checkWindow(page, DESK);
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    if (await chatClose.isVisible()) { await chatClose.click(); await chatClose.waitFor({ state: 'detached' }); }
    // The caret in the empty block, the pointer out of the way.
    await page.locator('.blockRow').first().click();
    await page.locator('.blockEditorCm .cm-content').first().waitFor();
    await page.mouse.move(1180, 760);
    await page.waitForTimeout(1200);
    await shot(page, '0-start');
    // CodeMirror 6.4x keeps its view on the content DOM's tile.
    const doc = () => page.locator('.blockEditorCm .cm-content').first().evaluate(el => (el.cmTile?.root?.view || el.cmView?.view)?.state.doc.toString() ?? '(no view)');

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { at, when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = {};
    await page.waitForTimeout(120);
    mark('start');
    await page.waitForTimeout(500);
    mark('type_start');
    // One block, a line at a time (Enter is a new line); each line renders as the caret leaves it.
    const names = ['heading_done', 'bold_done', 'list_done', 'display_done'];
    for (let b = 0; b < KEYS.length; b++) {
      for (const [op, arg] of KEYS[b]) {
        if (op === 'type') await page.keyboard.type(arg, { delay: KEY_MS });
        else if (op === 'esc') { await page.waitForTimeout(60); if (await page.locator('.latexAcPopup').isVisible().catch(() => false)) await page.keyboard.press('Escape'); }
        else if (op === 'end') await page.keyboard.press('End');
      }
      const want = stored.slice(0, b + 1).join('\n');
      for (let i = 0; i < 40 && await doc() !== want; i++) await page.waitForTimeout(25);   // a [[link]] resolves a moment after `]]`
      if (await doc() !== want) throw new Error(`After line ${b + 1} the block holds ${JSON.stringify(await doc())}, not ${JSON.stringify(want)}`);
      await page.waitForTimeout(b === KEYS.length - 1 ? 250 : 300);
      if (b < KEYS.length - 1) await page.keyboard.press('Enter');
      // Enter after a list item continues the list; Enter on the empty item ends it, as in Obsidian.
      if (/^- /.test(BLOCKS[b]) && b < KEYS.length - 1) { await page.waitForTimeout(220); await page.keyboard.press('Enter'); }
      seen[names[b]] = at();
      await page.waitForTimeout(200);
      await shot(page, `${b + 1}-line`);
    }
    // A click on the empty page below closes the editor: the block renders whole.
    await glide(page, [1180, 760], [980, 700], 420);
    await page.waitForTimeout(120);
    mark('click_away');
    await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up();
    await when('closed', async () => (await page.locator('.blockEditorCm').count()) === 0, 4000);
    mark('math_done');
    await when('rendered', async () => (await page.locator('.blockRendered .katex-display').count()) === 1 && (await page.locator('.blockRendered h2').count()) === 1, 4000);
    framing.typed = union(await page.locator('.blockRow').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })));
    framing.notes = union([{ x: 0, y: 48, width: DESK.width, height: 10 }, framing.typed]);   // the page's title and its block
    await shot(page, '9-final');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing }, null, 1));
      return;
    }

    const holdUntil = seen.rendered + 1.4;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: the block holds exactly the Markdown typed, and render after a reload.
    const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
    const contents = (block.children || []).map(b => b.content).filter(Boolean);
    if (JSON.stringify(contents) !== JSON.stringify([stored.join('\n')])) throw new Error(`Saved blocks are ${JSON.stringify(contents)}`);
    await page.reload();
    await page.locator('.blockRendered .katex-display').first().waitFor({ timeout: 60000 });
    const rendered = await page.evaluate(() => ({ h2: document.querySelectorAll('.blockRendered h2').length, strong: document.querySelectorAll('.blockRendered strong').length,
      mark: document.querySelectorAll('.blockRendered mark').length, katex: document.querySelectorAll('.blockRendered .katex').length,
      checkbox: document.querySelectorAll('.blockRendered input[type=checkbox]:checked').length }));
    const meta = checkFrames(path.join(OUT, 'frames'), DESK);
    const verified = { pageId, title: TITLE, block: contents[0], rendered, reload: true, frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'desktop: the notes page alone, Chat closed, interface 130%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing, verified }, null, 2));
    console.log('N1 recorded:', JSON.stringify(final), JSON.stringify(verified));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
    await server.stop();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
