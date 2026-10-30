// N3 latex: handwritten math to LaTeX in one click. The n1 page (its Markdown
// block) on the desktop, 1440 x 900 at 2x, Chat docked beside the notes. Off
// camera a Handwritten note (a sheet of paper among the notes) is added and the
// generalized Rabi formula is written on it with a real PEN (CDP, pointerType
// 'pen'; the strokes from tools/record/rabi-ink.json, handwriting.py). On
// camera: the handwriting's menu → Transcribe with AI; the chat sends it with
// its picture, the model writes the LaTeX into the handwriting's caption
// (Gamma's edit_block), and the caption renders under the ink.
//
//   node tools/record/n3-latex.mjs [--inspect]
//
// The model is scripted (mock/notes-model.mjs): Gamma's tools and the edit
// are real; its words are written in advance.
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/n3-latex/{frames/,
// timing.json, final.png}; timing.json last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  plain, boxOf, union, penStroke, penHover, glide, takeClock, settleMarks, addCursor,
} from './lib.mjs';
import { startModel, connectModel } from './mock/notes-model.mjs';

const OUT = path.join(PROJECT, 'footage/n3-latex');
const INSPECT = process.argv.includes('--inspect');
const TITLE = 'Quantum optics · Lecture 3';
const MARKDOWN = '## Rabi oscillations\nA **driven atom** swings between $|g\\rangle$ and $|e\\rangle$, see the Bloch sphere.\n- [x] Derive ==the Rabi formula==';
export const LATEX = 'P_e(t)=\\frac{\\Omega^2}{\\Omega^2+\\Delta^2}\\,\\sin^2\\!\\left(\\frac{\\sqrt{\\Omega^2+\\Delta^2}}{2}\\,t\\right)';
export const REPLY = `Your handwriting, as LaTeX:\n\n$$${LATEX}$$\n\n\`\`\`latex\n${LATEX}\n\`\`\``;
const INK = JSON.parse(fs.readFileSync(path.join(PROJECT, 'tools/record/rabi-ink.json'), 'utf8'));
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

async function seed(account) {
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await account.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: [{ content: MARKDOWN, children: [] }, { content: '', children: [] }] } });
  return note.id;
}

// The model's turn: a request to transcribe selected handwriting (its picture
// rides with it) gets the LaTeX, rendered and as source.
function script(seen) {
  if (/transcribe/i.test(seen.prompt) && seen.images > 0) return { text: REPLY };
  return { text: `I could not transcribe: ${JSON.stringify({ prompt: seen.prompt.slice(0, 80), images: seen.images })}` };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png', 'requests.jsonl']) fs.rmSync(path.join(OUT, f), { force: true });
  const model = await startModel({ script, log: s => console.log('  ' + s), dump: INSPECT ? path.join(OUT, 'requests.jsonl') : '' });
  const { server, account } = await startServer();
  const browser = await launchDevice(DESK);
  let context, page, capture;
  try {
    const connection = await connectModel(account, model);
    const pageId = await seed(account);
    context = await deviceContext(browser, account, DESK, { uiScale: '1.15' });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    await page.locator('.blockRow').first().waitFor({ timeout: 60000 });
    await checkWindow(page, DESK);

    // Off camera: the Handwritten note, and the formula written on it.
    await page.locator('.blockRow').nth(1).click();
    await page.locator('.blockEditorCm .cm-content').first().waitFor();
    await page.keyboard.type('/note', { delay: 40 });
    const item = page.locator('.slashMenu .slashMenuItem.selected .slashMenuLabel');
    await page.waitForFunction(() => document.querySelector('.slashMenu .slashMenuItem.selected .slashMenuLabel')?.innerText === 'Handwritten note');
    await page.keyboard.press('Enter');
    const sheet = page.locator('.noteSheet .nbSheet').first();
    await sheet.waitFor();
    await page.waitForTimeout(600);
    const sb = plain(await sheet.boundingBox());
    const w = Math.min(sb.width * 0.82, 660), k = w / INK.width;
    const ox = sb.x + (sb.width - w) / 2, oy = sb.y + 40;
    const cdp = await context.newCDPSession(page);
    for (const s of INK.strokes) {
      const pts = s.map(([x, y]) => [ox + x * k, oy + y * k]);
      await penHover(cdp, page, [pts[0][0] - 6, pts[0][1] - 8], pts[0], 20);
      await penStroke(cdp, page, pts, Math.max(40, Math.min(220, pts.length * 6)), { base: 0.45, swell: 0.08 });
    }
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1400, y: 880, button: 'none', buttons: 0, pointerType: 'pen' });
    await cdp.detach();
    await page.waitForTimeout(1500);
    await page.mouse.click(1100, 860);
    await page.waitForTimeout(800);
    await shot(page, '0-written');
    const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
    const tree = [];
    const walk = (b, d) => { tree.push({ d, id: b.id, content: (b.content || '').slice(0, 40), props: Object.keys(b.properties || {}) }); (b.children || []).forEach(c => walk(c, d + 1)); };
    walk(block, 0);
    const rows = await page.locator('.blockRow').evaluateAll(els => els.map(e => ({ cls: e.className, text: e.innerText.slice(0, 40), handle: !!e.querySelector('.dragHandle') })));
    if (INSPECT) fs.writeFileSync(path.join(OUT, 'inspect-tree.json'), JSON.stringify({ connection, tree, rows }, null, 1));
    const ink = union(await page.locator('.noteSheet .inkLayer path').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })));
    // The composer's automatic chip for the (empty) block at the cursor stays out of the message.
    const cursorOff = page.getByRole('button', { name: "Don't send the cursor block with this message" });
    if (await cursorOff.isVisible().catch(() => false)) await cursorOff.click();
    await page.mouse.move(1180, 820);
    await page.waitForTimeout(600);

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { at, when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = { ink, sheet: sb };
    let pointer = [1180, 820];
    const go = async (to, ms = 520) => { await glide(page, pointer, to, ms); pointer = to; };
    const press = async () => { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); };
    await page.waitForTimeout(120);
    mark('start');
    await page.waitForTimeout(450);

    // 1. The page's pen: the tool strip; the lasso.
    const penBtn = page.locator('.blockRow').nth(1).getByRole('button', { name: 'Write on this page' });
    const pb = await boxOf(penBtn);
    await go([pb.x + pb.width / 2, pb.y + pb.height / 2], 480);
    mark('tools_click');
    await press();
    const lassoBtn = page.getByRole('button', { name: /^Lasso/ });
    await lassoBtn.waitFor();
    await page.waitForTimeout(250);
    const lb = await boxOf(lassoBtn);
    await go([lb.x + lb.width / 2, lb.y + lb.height / 2], 420);
    mark('lasso_click');
    await press();
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(200);

    // 2. A loop around the formula (measured now: the strip moved the page down).
    const ink2 = union(await page.locator('.noteSheet .inkLayer path').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })));
    framing.ink = ink2;
    const cx = ink2.x + ink2.width / 2, cy = ink2.y + ink2.height / 2, rx = ink2.width / 2 + 34, ry = ink2.height / 2 + 30;
    const loop = Array.from({ length: 41 }, (_, i) => { const a = -Math.PI * 0.62 + i / 40 * 2.08 * Math.PI;
      return [cx + Math.cos(a) * rx * (1 + 0.02 * Math.sin(i * 1.7)), cy + Math.sin(a) * ry]; });
    await go(loop[0], 420);
    mark('lasso_start');
    await page.mouse.down();
    for (const p of loop.slice(1)) { await page.mouse.move(...p); await page.waitForTimeout(14); }
    await page.mouse.up();
    pointer = loop.at(-1);
    // The selection's menu: More (its second row), then Transcribe.
    const moreBtn = page.getByRole('button', { name: 'More', exact: true });
    await when('selected', () => moreBtn.isVisible(), 4000);
    await page.waitForTimeout(350);
    framing.selection = plain(await moreBtn.evaluate(b => { const r = b.parentElement.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
    await shot(page, '1-selected');
    const mb = await boxOf(moreBtn);
    await go([mb.x + mb.width / 2, mb.y + mb.height / 2], 420);
    mark('more_click');
    await press();
    const transcribeBtn = page.getByRole('button', { name: 'Transcribe', exact: true });
    await when('menu_open', () => transcribeBtn.isVisible(), 3000);
    await page.waitForTimeout(250);
    framing.menu = await boxOf(transcribeBtn);

    // 3. Transcribe: the chat sends the selection's picture and streams the LaTeX.
    const tb = framing.menu;
    await go([tb.x + tb.width / 2, tb.y + tb.height / 2], 460);
    mark('transcribe_click');
    await press();
    await when('sent', async () => model.calls.some(c => c.kind === 'chat' && c.stream), 8000);
    await when('stream_start', async () => (await page.getByText('Your handwriting, as LaTeX').count()) > 0, 8000);
    await go([1180, 860], 600);
    const answer = page.locator('.katex').filter({ hasText: 'Ω' }).last();
    await when('caption_done', async () => model.calls.some(c => c.reply) && (await answer.count()) > 0
      && (await page.getByText('P_e(t)=\\frac', { exact: false }).count()) > 0, 15000);
    await page.waitForTimeout(400);
    framing.chat = await boxOf(answer);
    framing.reply = union([framing.chat, await boxOf(page.getByText('Your handwriting, as LaTeX'))]);
    await shot(page, '2-answer');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing, calls: model.calls }, null, 1));
      return;
    }

    // 4. Hold on the handwriting beside its LaTeX, then stop.
    const holdUntil = seen.caption_done + 1.8;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: one streamed request carried the selection's picture
    // and the transcribe request; the reply on screen is the LaTeX; the
    // strokes are saved.
    const chats = model.calls.filter(c => c.kind === 'chat' && c.stream);
    if (chats.length !== 1 || !chats[0].images || !/transcribe/i.test(chats[0].prompt)) throw new Error(`Model calls: ${JSON.stringify(chats.map(c => ({ images: c.images, prompt: c.prompt })))}`);
    const { block: after } = await account.api(`/api/blocks/${pageId}/subtree`);
    let strokes = 0;
    const inks = [];
    const walkInk = b => { if (b.properties?.ink_url) inks.push(b.properties.ink_url); (b.children || []).forEach(walkInk); };
    walkInk(after);
    for (const url of inks) strokes += ((await account.api(url)).strokes || []).length;
    if (strokes !== INK.strokes.length) throw new Error(`${strokes} strokes saved, not ${INK.strokes.length}`);
    const meta = checkFrames(path.join(OUT, 'frames'), DESK);
    const verified = { pageId, model: connection.test?.model, request: chats[0].prompt, picture: chats[0].images, reply: REPLY, strokes,
      frameSize: [meta.width, meta.height], frames: frames.length, layout: 'desktop: the notes with a page of paper, Chat docked right, interface 115%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing, verified }, null, 2));
    console.log('N3 recorded:', JSON.stringify(final), JSON.stringify({ ...verified, reply: undefined }));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
    await server.stop();
    await model.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
