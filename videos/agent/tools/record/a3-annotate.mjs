// A3 annotate: the story of Gamma's own README demo "Work with an agent on your computer" (gamma's
// tools/readme-media/record-agent-collab.mjs), on the film's paper: three files of the synced folder open as tabs
// (the PDF, the figure, the empty outlook's source), each commented where it is read and sent to Codex on this
// computer, and its answers read in the Inbox.
//   1. sections/outlook.tex, an empty section: its heading dragged over, Comment, "Fill this in: …", Send to Codex
//      ticked; Codex writes the section, which shows in the source;
//   2. main.pdf (its tab): a passage dragged over, "Cite the original blockade proposals here.", the tick
//      remembered; the thread closed, the rebuilt PDF in view, the citation in;
//   3. figures/rabi.png (its tab): a region dragged over the pair's data, "Overlay the simulation …"; Codex runs
//      the simulation and the figure redraws in view;
//   4. the Inbox holds Codex's three replies.
// Desktop 1440 x 900 at 2x, interface 115%, no docks (the comments take the margin).
//
//   node tools/record/a3-annotate.mjs [--inspect]
//
// Codex is Gamma's own stand-in (fake_codex.py) with one turn scripted per comment (its edits, the commands it
// reports, its answer); the recorder runs those commands when each edit lands (latexmk; the plot script, which runs
// scripts/simulate.py, then latexmk) and syncs the folder. Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes
// footage/a3-annotate/{frames/, timing.json, final.png}.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, DESK, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  boxOf, plain, takeClock, settleMarks, addCursor,
} from './lib.mjs';
import { makePaper, startComputer, login, tempDisk, buildAsync, plotAsync, OUTLOOK, CITE, FIG, DESKTOP_UA } from './stage.mjs';
import { hand, typeLike } from './ui.mjs';

const SHOT = 'a3-annotate';
const OUT = path.join(PROJECT, 'footage', SHOT);
const INSPECT = process.argv.includes('--inspect');
export const ASK = {
  tex: 'Fill this in: the gate this pair makes, then our next step.',
  pdf: 'Cite the original blockade proposals here.',
  fig: 'Overlay the simulation for V/h = 210 MHz, and move the legend off the data.',
};
export const REPLY = {
  tex: 'Wrote the outlook in sections/outlook.tex:3–5: the CZ gate from a π–2π–π sequence, then mapping the blockade against R.',
  pdf: 'Cited Jaksch et al. (2000) and Lukin et al. (2001) at the end of this sentence, sections/intro.tex:8, and rebuilt main.pdf.',
  fig: 'Ran scripts/simulate.py for V/h = 210 MHz and drew both curves over the data in figures/rabi.png, the legend above the plot; rebuilt main.pdf.',
};
const HEADING = '\\section{Outlook}';
const PASSAGE = 'only one atom can be excited at a time';
const IGNORE = '*\n!*/\n!*.tex\n!*.pdf\n!*.md\n!*.bib\n!*.png\n!*.csv\n!*.py\n';
const CODE = '.docTextView .docTextHost > .cm-editor > .cm-scroller > .cm-content';
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

/** The first and last characters of `phrase` in `root` (a PDF's text layer, a code view), for a real drag over it. */
const phraseEnds = (page, root, phrase) => page.locator(root).first().evaluate((el, phrase) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let text = '';
  while (walker.nextNode()) { nodes.push([walker.currentNode, text.length]); text += walker.currentNode.textContent; }
  const at = text.indexOf(phrase);
  if (at < 0) return null;
  const box = (index) => {
    const [node, start] = nodes.findLast(([, s]) => s <= index);
    const r = document.createRange();
    r.setStart(node, index - start); r.setEnd(node, index - start + 1);
    const b = r.getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height };
  };
  const a = box(at), b = box(at + phrase.length - 1);
  return { from: [a.x - 1, a.y + a.height / 2], to: [b.x + b.width + 1, b.y + b.height / 2],
    box: { x: a.x, y: Math.min(a.y, b.y), width: b.x + b.width - a.x, height: Math.max(a.y + a.height, b.y + b.height) - Math.min(a.y, b.y) } };
}, phrase);

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/^(inspect-|timing\.json|final\.png|failure\.png)/.test(f)) fs.rmSync(path.join(OUT, f));
  const disk = tempDisk('a3');
  const dir = makePaper(disk);
  fs.writeFileSync(path.join(dir, '.gammaignore'), IGNORE);
  const read = (rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
  const { server, agentLog } = await startComputer(disk, {
    chat: 'Done.', delay: 2,
    turns: {
      [ASK.tex]: { edits: [OUTLOOK], commands: ['latexmk -pdf main.tex'], chat: REPLY.tex, delay: 20, typing: 0 },
      [ASK.pdf]: { edits: [CITE], commands: ['latexmk -pdf main.tex'], chat: REPLY.pdf, delay: 22, typing: 0 },
      [ASK.fig]: { edits: FIG, commands: ['python scripts/plot_rabi.py', 'latexmk -pdf main.tex'], chat: REPLY.fig, delay: 28, typing: 0 },
    },
  });
  const user = await login(server);
  const browser = await launchDevice(DESK);
  let context, page, capture;
  try {
    const link = await user.api('/api/folder-links', { method: 'POST', body: { path: dir, new_folder: true, pull: true, push: 'everything' } });
    const sync = () => user.api(`/api/folder-links/${link.id}/sync?wait=1`, { method: 'POST' });
    await sync();
    const pageOf = async (rel) => ((await user.api(`/api/files?q=${encodeURIComponent(rel)}`)).files || [])
      .find((f) => f.path === rel || f.path.endsWith(`/${rel}`));
    const files = {};
    for (const [key, rel] of Object.entries({ pdf: 'main.pdf', fig: 'figures/rabi.png', tex: 'sections/outlook.tex' })) {
      for (let i = 0; i < 60 && !files[key]; i++) { files[key] = await pageOf(rel); if (!files[key]) await new Promise((r) => setTimeout(r, 500)); }
      if (!files[key]) throw new Error(`no page for ${rel}`);
    }
    const codex = await user.api('/api/local-agents/codex', { method: 'PATCH', body: { enabled: true } });
    if (!codex.enabled || !codex.ready) throw new Error(`Codex: ${JSON.stringify(codex)}`);

    context = await deviceContext(browser, user, { ...DESK, userAgent: DESKTOP_UA }, { uiScale: '1.15' });
    // no docks: the comments take the margin (gamma's demo does the same)
    await context.addInitScript(() => { try { localStorage.setItem('gamma-layout', JSON.stringify({ left: [], right: [], bottom: [] })); } catch {} });
    await addCursor(context);
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    const open = async (key, ready) => {
      await page.goto(`${server.base}/?ws=${user.ws}&page=${files[key].id}`, { waitUntil: 'networkidle' });
      await page.waitForFunction(ready, null, { timeout: 30000 });
      await page.waitForTimeout(900);
    };
    await open('pdf', () => document.querySelectorAll('[data-page="1"] .textLayer span').length > 10);
    await open('fig', () => document.querySelector('.imgViewer img')?.complete);
    await open('tex', () => document.querySelectorAll('.docTextView .docTextHost > .cm-editor > .cm-scroller > .cm-content > .cm-line').length > 2);
    await checkWindow(page, DESK);
    const tabs = (await page.locator('.tabStrip .tab').allInnerTexts()).map((t) => t.trim());
    const tab = (name) => page.locator('.tabStrip .tab', { hasText: name }).first();
    // The PDF scrolled from its own tab until the passage sits mid-window (it opens at the page's top, the passage at
    // the window's foot, under the captions' band), then back to the source's tab, where the story starts.
    await tab('main').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-page="1"] .textLayer span').length > 10, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    await page.mouse.move(700, 500);
    for (let i = 0; i < 12; i++) {
      const at = await phraseEnds(page, '[data-page="1"] .textLayer', PASSAGE);
      if (at && at.box.y < 600) break;
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(250);
    }
    const placed = await phraseEnds(page, '[data-page="1"] .textLayer', PASSAGE);
    if (!placed || placed.box.y > 640 || placed.box.y < 300) throw new Error(`the passage sits at ${JSON.stringify(placed?.box)}`);
    await tab('outlook.tex').click();
    await page.waitForFunction(() => document.querySelectorAll('.docTextView .docTextHost > .cm-editor > .cm-scroller > .cm-content > .cm-line').length > 2, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    await shot(page, '0-start');

    // The commands each turn reports, run when its edit lands; the folder synced after each.
    const done = {};
    let failed = null;
    const builder = (async () => {
      const until = async (fn) => { while (!fn()) await new Promise((r) => setTimeout(r, 120)); };
      await until(() => read('sections/outlook.tex').includes('controlled-Z'));
      done.texEdit = true; await sync(); done.texSynced = true;
      await buildAsync(dir); await sync(); done.texBuilt = true;
      await until(() => read('sections/intro.tex').includes('\\cite{jaksch2000'));
      await buildAsync(dir); await sync(); done.pdfBuilt = true;
      await until(() => read('scripts/plot_rabi.py').includes('rabi_pair'));
      await plotAsync(dir); await sync(); done.figPlotted = true;
      await buildAsync(dir); await sync(); done.figBuilt = true;
    })().catch((e) => { failed = e; });

    const me = hand(page, [1150, 760]);
    await page.mouse.move(...me.at);
    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = {};
    const ok = (fn) => async () => { if (failed) throw failed; return fn(); };
    await page.waitForTimeout(150);
    mark('start');
    await page.waitForTimeout(600);

    // 1. The empty section's source: its heading, a comment for Codex, Send to Codex ticked.
    const heading = await phraseEnds(page, CODE, HEADING);
    if (!heading) throw new Error('no heading in the code view');
    framing.heading = plain(heading.box);
    framing.code = await boxOf(page.locator('.docTextView'));
    mark('select_tex');
    await me.to(heading.from, 600);
    await page.mouse.down();
    await me.to(heading.to, 650);
    await page.mouse.up();
    await me.to([heading.to[0] + 6, heading.to[1] + 8], 120);
    const tip = page.locator('.plainTip');
    await when('tip_tex', () => tip.first().isVisible(), 5000);
    await page.waitForTimeout(300);
    mark('comment_tex');
    await me.click(tip.getByRole('button', { name: 'Comment on this passage' }), 420);
    const fresh = () => page.locator('.commentNew').last();
    await when('field_tex', () => fresh().locator('.commentField').isVisible(), 6000);
    await page.waitForTimeout(250);
    mark('type_tex');
    await typeLike(page, ASK.tex, 40);
    mark('typed_tex');
    await page.waitForTimeout(250);
    if (!(await fresh().locator('.commentSendTo input').isChecked())) {
      mark('tick');
      await me.click(fresh().locator('.commentSendTick'), 500);
      await when('ticked', () => fresh().locator('.commentSendTo input').isChecked(), 3000);
    }
    framing.texCard = await boxOf(fresh());
    await page.waitForTimeout(350);
    await shot(page, '1-tex-typed');
    mark('send_tex');
    await me.click(fresh().locator('.commentSend').last(), 380);
    await when('working_tex', async () => /Codex/.test(await page.locator('.commentTurn .stateTag').first().innerText().catch(() => '')), 15000);
    await me.to([1000, 700], 500);
    await when('tex_filled', ok(async () => (await page.locator(CODE).innerText().catch(() => '')).includes('controlled-Z')), 60000);
    framing.texFilled = plain((await phraseEnds(page, CODE, 'controlled-Z'))?.box ?? heading.box);
    await page.waitForTimeout(1500);
    mark('tex_read');
    await shot(page, '2-tex-filled');

    // 2. The PDF: a passage, a comment, the tick remembered; closed; the rebuilt PDF with the citation.
    mark('to_pdf');
    await me.click(tab('main'), 600);
    await when('pdf_shown', ok(async () => (await page.locator('[data-page="1"] .textLayer span').count()) > 10), 20000);
    await page.waitForTimeout(1000);
    const passage = await phraseEnds(page, '[data-page="1"] .textLayer', PASSAGE);
    if (!passage || passage.box.y > 680) throw new Error(`the passage is not in view: ${JSON.stringify(passage?.box)}`);
    framing.passage = plain(passage.box);
    mark('select_pdf');
    await me.to(passage.from, 600);
    await page.mouse.down();
    await me.to(passage.to, 700);
    await page.mouse.up();
    await me.to([passage.to[0] + 6, passage.to[1] + 8], 120);
    await when('tip_pdf', () => tip.first().isVisible(), 5000);
    await page.waitForTimeout(300);
    mark('comment_pdf');
    await me.click(tip.getByRole('button', { name: 'Comment on this passage' }), 420);
    await when('field_pdf', () => fresh().locator('.commentField').isVisible(), 6000);
    await page.waitForTimeout(250);
    mark('type_pdf');
    await typeLike(page, ASK.pdf, 40);
    mark('typed_pdf');
    const pdfTicked = await fresh().locator('.commentSendTo input').isChecked();
    framing.pdfCard = await boxOf(fresh());
    await page.waitForTimeout(300);
    await shot(page, '3-pdf-typed');
    await page.keyboard.press('Shift+Enter');
    mark('sent_pdf');
    await page.waitForTimeout(1000);
    await page.keyboard.press('Escape');
    await me.to([1300, 500], 450);
    mark('pdf_closed');
    await when('pdf_fixed', ok(async () => (await page.locator('[data-page="1"] .textLayer').first().textContent().catch(() => '')).includes('[4, 5]')), 90000);
    framing.passageAfter = plain((await phraseEnds(page, '[data-page="1"] .textLayer', PASSAGE))?.box ?? passage.box);
    await page.waitForTimeout(1600);
    mark('pdf_read');
    await shot(page, '4-pdf-fixed');

    // 3. The figure: a region over the pair's data, a comment; the simulation drawn in view.
    mark('to_fig');
    await me.click(tab('rabi.png'), 600);
    const img = page.locator('.imgViewer img').first();
    await when('fig_shown', ok(async () => img.evaluate((el) => el.complete && el.naturalWidth > 0).catch(() => false)), 20000);
    await page.waitForTimeout(900);
    const src0 = await img.getAttribute('src');
    const box = await boxOf(page.locator('.imgViewer .imgBox'));
    framing.figure = box;
    const r0 = [box.x + box.width * 0.52, box.y + box.height * 0.2], r1 = [box.x + box.width * 0.95, box.y + box.height * 0.82];
    framing.region = { x: r0[0], y: r0[1], width: r1[0] - r0[0], height: r1[1] - r0[1] };
    mark('region');
    await me.to(r0, 600);
    await page.mouse.down();
    await me.to(r1, 750);
    await page.mouse.up();
    const regionTip = page.locator('.plainTip.imgRegionTip');
    await when('tip_fig', () => regionTip.isVisible(), 5000);
    await page.waitForTimeout(300);
    mark('comment_fig');
    await me.click(regionTip.getByRole('button', { name: 'Comment on this region', exact: true }), 420);
    await when('field_fig', () => fresh().locator('.commentField').isVisible(), 6000);
    await page.waitForTimeout(250);
    mark('type_fig');
    await typeLike(page, ASK.fig, 36);
    mark('typed_fig');
    const figTicked = await fresh().locator('.commentSendTo input').isChecked();
    framing.figCard = await boxOf(fresh());
    await page.waitForTimeout(300);
    await shot(page, '5-fig-typed');
    await page.keyboard.press('Shift+Enter');
    mark('sent_fig');
    await page.waitForTimeout(800);
    await me.to([1240, 130], 600);
    await when('working_fig', ok(async () => /Codex is working/.test(await page.locator('.commentTurn .stateTag').first().innerText().catch(() => ''))), 60000);
    await when('fig_new', ok(async () => {
      const s = await img.getAttribute('src').catch(() => src0);
      return s !== src0 && (await img.evaluate((el) => el.complete && el.naturalWidth > 0).catch(() => false));
    }), 90000);
    await page.waitForTimeout(1800);
    mark('fig_read');
    await shot(page, '6-fig-new');

    // 4. The Inbox: Codex's three answers.
    await when('badge3', ok(async () => (await page.locator('[data-guide="header.inbox"] .inboxBadge').innerText().catch(() => '')).trim() === '3'), 90000);
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const bell = page.locator('[data-guide="header.inbox"]');
    framing.bell = await boxOf(bell);
    mark('to_inbox');
    await me.click(bell, 520);
    await when('inbox', async () => (await page.locator('.inboxPopover .inboxRow').count()) >= 3, 10000);
    await page.waitForTimeout(400);
    framing.inbox = await boxOf(page.locator('.inboxPopover'));
    await shot(page, '7-inbox');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing, tabs, pdfTicked, figTicked }, null, 1));
      return;
    }
    const holdUntil = seen.inbox + 2.4;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });
    await builder;
    if (failed) throw failed;

    // Verified off camera: the three files hold Codex's edits; each thread's reply is Codex's; the turns were three.
    const threads = {};
    for (const key of ['tex', 'pdf', 'fig']) {
      const t = ((await user.api(`/api/pages/${files[key].id}/comments?state=all`)).threads || []).find((th) => th.comments[0]?.body === ASK[key]);
      if (!t || t.comments[1]?.agent !== 'Codex' || t.comments[1]?.body !== REPLY[key]) throw new Error(`${key} thread: ${JSON.stringify(t)}`);
      threads[key] = t.id;
    }
    const heard = fs.readFileSync(agentLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const turns = heard.filter((e) => e.in?.method === 'turn/start').length;
    if (turns !== 3) throw new Error(`turns: ${turns}`);
    if (!pdfTicked || !figTicked) throw new Error('the tick was not remembered');
    const meta = checkFrames(path.join(OUT, 'frames'), DESK);
    const verified = { tabs, threads, turns, outlook: read('sections/outlook.tex').includes('controlled-Z'), cite: read('sections/intro.tex').includes('\\cite{jaksch2000'),
      simulated: read('scripts/plot_rabi.py').includes('rabi_pair'), frameSize: [meta.width, meta.height], frames: frames.length,
      layout: 'desktop: three tabs, no docks, interface 115%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: DESK.width, height: DESK.height, scale: DESK.scale,
      marks: final, framing, verified }, null, 2));
    console.log(`${SHOT} recorded:`, JSON.stringify(final), JSON.stringify(verified));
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
main().catch((error) => { console.error(error); process.exitCode = 1; });
