// N5 transcribe: a lecture's recording written out as notes. The notes page
// on the desktop, 1440 x 900 at 2x, Chat closed, interface 130%: the n1
// Markdown block, then a recording block (seeded through the API: the
// lecture's audio, lecture.webm from speech-audio.py, stored as a recording's
// segment and named in the block's `recording` property, as the recorder
// leaves one). On camera: the card's menu → Transcribe; Gamma's transcribe job
// sends the audio to the speech-to-text connection and writes the transcript
// under the recording, a note per stretch of speech, each stamped with its
// moment.
//
//   node tools/record/n5-transcribe.mjs [--inspect]
//
// The transcription is scripted (mock/notes-model.mjs answers whisper-1's
// verbose_json with lecture.json's segments); the upload, the job and the
// notes are Gamma's own.
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/n5-transcribe/{frames/,
// timing.json, final.png}; timing.json last, once the take is verified.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, startServer, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  plain, boxOf, union, glide, takeClock, settleMarks, addCursor,
} from './lib.mjs';
import { startModel, connectModel } from './mock/notes-model.mjs';

const OUT = path.join(PROJECT, 'footage/n5-transcribe');
const INSPECT = process.argv.includes('--inspect');
const WEBM = path.join(OUT, 'lecture.webm');
if (!fs.existsSync(WEBM)) throw new Error('Run tools/record/speech-audio.py first');
const LECTURE = JSON.parse(fs.readFileSync(path.join(OUT, 'lecture.json'), 'utf8'));
const TITLE = 'Quantum optics · Lecture 3';
const MARKDOWN = '## Rabi oscillations\nA **driven atom** swings between $|g\\rangle$ and $|e\\rangle$, see the Bloch sphere.\n- [x] Derive ==the Rabi formula==';
const REC_TITLE = 'Lecture 3 · recording';
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

async function seed(account) {
  await account.api('/api/prefs/open-tabs', { method: 'PUT', body: { value: [] } }).catch(() => {});
  const bytes = fs.readFileSync(WEBM);
  const file = await account.upload('/api/upload-file', bytes, 'lecture.webm', 'audio/webm');
  const dur = Math.round(LECTURE.duration * 1000), started = Date.now() - 50 * 60 * 1000;
  const recording = { started, segments: [{ url: file.url, started, dur, bytes: bytes.length, mime: 'audio/webm' }], state: 'done', dur };
  const note = await account.api('/api/pages', { method: 'POST', body: { title: TITLE } });
  await account.api(`/api/blocks/${note.id}/children`, { method: 'PUT', body: { blocks: [
    { content: MARKDOWN, children: [] },
    { content: REC_TITLE, properties: { recording }, children: [] },
  ] } });
  const { block } = await account.api(`/api/blocks/${note.id}/subtree`);
  const rec = (block.children || []).find(b => b.properties?.recording);
  if (!rec) throw new Error('The recording block was not seeded with its property');
  return { pageId: note.id, recId: rec.id };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of ['timing.json', 'final.png', 'failure.png']) fs.rmSync(path.join(OUT, f), { force: true });
  const model = await startModel({ script: () => ({ text: 'ok' }), lecture: LECTURE.segments, log: s => console.log('  ' + s), pace: { sttMs: 900 } });
  const { server, account } = await startServer();
  const browser = await launchDevice(DESK);
  let context, page, capture;
  try {
    const connection = await connectModel(account, model);
    const { pageId, recId } = await seed(account);
    context = await deviceContext(browser, account, DESK, { uiScale: '1.3' });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${server.base}/?page=${pageId}&ws=${account.ws}`);
    const card = page.locator('.recordingCard').first();
    await card.waitFor({ timeout: 60000 });
    await checkWindow(page, DESK);
    const chatClose = page.getByRole('button', { name: 'Close Chat', exact: true });
    if (await chatClose.isVisible()) { await chatClose.click(); await chatClose.waitFor({ state: 'detached' }); }
    await page.mouse.move(1100, 760);
    await page.waitForTimeout(1200);
    await shot(page, '0-start');

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { at, when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = { card: await boxOf(page.locator('.blockRow').filter({ has: card }).first()) };
    let pointer = [1100, 760];
    const go = async (to, ms = 520) => { await glide(page, pointer, to, ms); pointer = to; };
    const press = async () => { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); };
    await page.waitForTimeout(120);
    mark('start');
    await page.waitForTimeout(500);

    // 1. The card's menu, then Transcribe.
    const menuBtn = card.getByRole('button', { name: 'Recording actions' });
    const mb = await boxOf(menuBtn);
    await go([mb.x + mb.width / 2, mb.y + mb.height / 2], 560);
    mark('menu_click');
    await press();
    const item = page.getByRole('menuitem', { name: /Transcribe/ }).or(page.locator('[aria-label="Recording actions"]').getByText('Transcribe', { exact: true })).first();
    await when('menu_open', () => item.isVisible(), 3000);
    await shot(page, '1-menu');
    await page.waitForTimeout(350);
    const ib = await boxOf(item);
    await go([ib.x + Math.min(60, ib.width / 2), ib.y + ib.height / 2], 380);
    mark('transcribe_click');
    await press();
    await go([1100, 820], 600);

    // 2. The transcript lands under the recording.
    const transcript = page.locator('.blockRow').filter({ hasText: 'Today we look at Rabi oscillations' });
    await when('transcript_first', async () => (await transcript.count()) > 0, 20000);
    await page.waitForTimeout(600);
    const rows = page.locator('.blockRow');
    seen.transcript_done = at();
    framing.transcript = union(await rows.evaluateAll(els => els.slice(2).map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })));
    await shot(page, '2-transcript');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing, calls: model.calls }, null, 1));
      return;
    }

    // 3. Hold, then stop.
    const holdUntil = seen.transcript_done + 1.8;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });

    // Verify off camera: one timed transcription of the stored audio; the
    // recording's children are its transcript paragraphs, each stamped.
    const stt = model.calls.filter(c => c.kind === 'stt');
    if (stt.length !== 1 || !stt[0].verbose) throw new Error(`Transcriptions: ${JSON.stringify(stt)}`);
    const { block } = await account.api(`/api/blocks/${recId}/subtree`);
    const paras = (block.children || []).filter(b => b.properties?.transcript);
    const text = paras.map(b => b.content).join(' ');
    if (!paras.length || !paras.every(b => Number.isFinite(b.properties.t0)) || !LECTURE.segments.every(s => text.includes(s.text.trim())))
      throw new Error(`The transcript: ${JSON.stringify(paras.map(b => [b.content, b.properties]))}`);
    const meta = checkFrames(path.join(OUT, 'frames'), DESK);
    const verified = { pageId, recId, model: stt[0].model, paragraphs: paras.length, words: text.split(/\s+/).length,
      frameSize: [meta.width, meta.height], frames: frames.length, layout: 'desktop: the notes page alone, Chat closed, interface 130%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing, verified }, null, 2));
    console.log('N5 recorded:', JSON.stringify(final), JSON.stringify(verified));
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
