// N4 dictate-edit: a paragraph rewritten on a spoken request. The notes page
// on the desktop, 1440 x 900 at 2x, Chat docked beside it, interface 115%.
// A drag selects the paragraph (the chat attaches the selection); the chat's
// mic records the request from Chromium's fake microphone (a spoken take,
// dictation.wav, speech-audio.py); "Stop, transcribe and send" puts the
// transcript in the composer and sends it; the model asks to edit the
// selection, the approval card's Allow once lets it, and the paragraph becomes
// three bullet points in place.
//
//   node tools/record/n4-dictate-edit.mjs [--inspect]
//
// The model and the transcription are scripted (mock/notes-model.mjs): the
// dictation upload, the edit, its approval and its write are Gamma's own.
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/n4-dictate-edit/{frames/,
// timing.json, final.png}; timing.json last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  plain, boxOf, union, glide, takeClock, settleMarks, addCursor,
} from './lib.mjs';
import { startModel, connectModel } from './mock/notes-model.mjs';

const OUT = path.join(PROJECT, 'footage/n4-dictate-edit');
const INSPECT = process.argv.includes('--inspect');
const WAV = path.join(OUT, 'dictation.wav');
if (!fs.existsSync(WAV)) throw new Error('Run tools/record/speech-audio.py first');
const TITLE = 'Quantum optics · Lecture 3';
const HEADING = '## Rabi oscillations';
export const PARAGRAPH = 'When a two-level atom is driven by a resonant field, its population moves back and forth between the ground state $|g\\rangle$ and the excited state $|e\\rangle$ at the Rabi frequency $\\Omega$, which grows with the amplitude of the field, while a detuning $\\Delta$ from resonance makes the oscillation faster but shallower, so that the atom never fully reaches the excited state.';
export const DICTATION = 'Rewrite this paragraph as three short bullet points.';
export const BULLETS = '- On resonance the atom swings fully between $|g\\rangle$ and $|e\\rangle$ at the Rabi frequency $\\Omega$.\n- $\\Omega$ grows with the amplitude of the driving field.\n- A detuning $\\Delta$ makes the oscillation faster but shallower.';
export const REPLY = 'Done: the paragraph is now three bullet points.';
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

async function seed(account) {
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await account.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: [{ content: HEADING, children: [] }, { content: PARAGRAPH, children: [] }] } });
  return note.id;
}

// The model's turns: a request about a note selection gets edit_block on that
// selection (its block, its label); after the tool's result, one line.
function script(seen) {
  if (seen.toolTurns === 0) {
    const block = seen.ids.find(i => i.text.startsWith('When a two-level atom'));
    if (!/three short bullet/i.test(seen.all) || !seen.selection || !block || !seen.tools.includes('edit_block'))
      return { text: `I could not edit: ${JSON.stringify({ prompt: seen.prompt.slice(-120), selection: seen.selection, ids: seen.ids.map(i => i.text.slice(0, 20)) })}` };
    return { call: { name: 'edit_block', args: { block_id: block.id, mode: 'selection', selection: seen.selection, content: BULLETS } } };
  }
  const ok = seen.toolResults.some(r => !/error|refused|denied/i.test(r));
  return { text: ok ? REPLY : `The edit did not go through: ${seen.toolResults.at(-1)}` };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png', 'requests.jsonl']) fs.rmSync(path.join(OUT, f), { force: true });
  const model = await startModel({ script, dictation: DICTATION, log: s => console.log('  ' + s), dump: INSPECT ? path.join(OUT, 'requests.jsonl') : '' });
  const { server, account } = await startServer();
  const browser = await launchDevice(DESK, ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${WAV}%noloop`]);
  let context, page, capture;
  try {
    const connection = await connectModel(account, model);
    const pageId = await seed(account);
    context = await deviceContext(browser, account, DESK, { uiScale: '1.15', permissions: ['microphone'] });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    const para = page.locator('.blockRow').nth(1);
    await para.locator('.blockRendered').waitFor({ timeout: 60000 });
    await checkWindow(page, DESK);
    const mic = page.getByRole('button', { name: 'Start dictation' });
    await mic.waitFor();
    await page.mouse.move(1000, 760);
    await page.waitForTimeout(1200);
    await shot(page, '0-start');
    // Where the paragraph's text starts and ends on screen.
    const ends = await para.locator('.blockRendered').evaluate(el => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 2 });
      const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
      const r0 = document.createRange(); r0.setStart(nodes[0], 0); r0.setEnd(nodes[0], 1);
      const last = nodes.at(-1), r1 = document.createRange(); r1.setStart(last, last.length - 1); r1.setEnd(last, last.length);
      const a = r0.getBoundingClientRect(), b = r1.getBoundingClientRect();
      return { from: [a.left + 1, a.top + a.height / 2], to: [b.right - 0.5, b.top + b.height / 2] };
    });

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { at, when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = { paragraph: await boxOf(para) };
    let pointer = [1000, 760];
    const go = async (to, ms = 520) => { await glide(page, pointer, to, ms); pointer = to; };
    const press = async () => { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); };
    await page.waitForTimeout(120);
    mark('start');
    await page.waitForTimeout(400);

    // 1. A drag across the paragraph: the chat attaches the selection.
    await go(ends.from, 520);
    mark('select_start');
    await page.mouse.down();
    await glide(page, ends.from, ends.to, 900);
    await page.mouse.up();
    pointer = ends.to;
    // The drag opens the editor, whose source runs longer than the rendered line: take the selection to the block's end.
    await page.keyboard.press('Shift+Control+End');
    await when('selected', async () => (await page.getByText('Selection in this note').count()) > 0, 4000);
    const near = (loc, sel) => loc.evaluate((el, sel) => { const r = (el.closest(sel) || el).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, sel).then(plain);
    framing.composer = await near(mic, 'form, [class*="composer"], [class*="Composer"]');
    await shot(page, '1-selected');
    await page.waitForTimeout(350);

    // 2. The mic: the request spoken, then Stop, transcribe and send.
    const mb = await boxOf(mic);
    await go([mb.x + mb.width / 2, mb.y + mb.height / 2], 520);
    mark('mic_click');
    await press();
    const stopSend = page.getByRole('button', { name: 'Stop, transcribe and send' });
    await when('recording', () => stopSend.isVisible(), 4000);
    await shot(page, '2-recording');
    await page.waitForTimeout(3300);   // the take speaks for ~3 s
    const sb = await boxOf(stopSend);
    await go([sb.x + sb.width / 2, sb.y + sb.height / 2], 360);
    mark('mic_stop');
    await press();
    await when('transcript_in', async () => (await page.getByText(DICTATION).count()) > 0, 8000);
    await when('send', async () => model.calls.some(c => c.kind === 'chat' && c.stream), 8000);
    await shot(page, '3-sent');

    // 3. The edit card: Allow once.
    const allow = page.getByRole('button', { name: 'Allow once', exact: true });
    await when('approval', () => allow.isVisible(), 15000);
    framing.approval = await near(allow, '[class*="pproval"]');
    await shot(page, '4-approval');
    await page.waitForTimeout(500);
    const ab = await boxOf(allow);
    await go([ab.x + ab.width / 2, ab.y + ab.height / 2], 520);
    mark('allow');
    await press();
    await when('edited', async () => (await page.locator('.blockRow .blockRendered li').count()) >= 3, 10000);
    await go([1000, 780], 600);
    await when('reply', async () => (await page.getByText(REPLY).count()) > 0, 10000);
    framing.edited = await boxOf(page.locator('.blockRow').nth(1));
    await shot(page, '5-edited');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing, calls: model.calls }, null, 1));
      return;
    }

    // 4. Hold on the bullets, then stop.
    const holdUntil = Math.max(seen.edited + 1.8, seen.reply + 0.6);
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: the dictation went up and came back as the request;
    // the paragraph's block now holds the bullets, after a reload too.
    const stt = model.calls.filter(c => c.kind === 'stt');
    if (stt.length !== 1 || stt[0].bytes < 5000) throw new Error(`Transcriptions: ${JSON.stringify(stt)}`);
    const chats = model.calls.filter(c => c.kind === 'chat' && c.stream);
    if (!chats[0]?.toolCall || chats[0].toolCall.args.selection !== 'S1') throw new Error(`Model calls: ${JSON.stringify(chats.map(c => ({ prompt: c.prompt.slice(-200), call: c.toolCall })))}`);
    const { block } = await account.api(`/api/blocks/${pageId}/subtree`);
    const contents = (block.children || []).map(b => b.content);
    if (contents[1] !== BULLETS) throw new Error(`The paragraph's block holds ${JSON.stringify(contents[1])}`);
    await page.reload();
    await page.locator('.blockRow .blockRendered li').nth(2).waitFor({ timeout: 60000 });
    const meta = checkFrames(path.join(OUT, 'frames'), DESK);
    const verified = { pageId, model: connection.test?.model, dictationBytes: stt[0].bytes, sttModel: stt[0].model, request: DICTATION,
      call: chats[0].toolCall, block: contents[1], reload: true, frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'desktop: the notes, Chat docked right, interface 115%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing, verified }, null, 2));
    console.log('N4 recorded:', JSON.stringify(final), JSON.stringify({ ...verified, block: undefined }));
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
