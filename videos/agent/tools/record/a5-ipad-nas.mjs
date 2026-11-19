// A5 iPad → Codex on LAB-PC: two Gammas, as Gamma's own remote-chat scenario runs them. A NAS (a plain server) holds
// the folder "blockade-paper"; LAB-PC (the desktop app's own server: synced folders, local agents, the stand-ins)
// keeps it as a synced folder of the NAS, shows itself there and has Codex on. On an iPad, signed in to the NAS: the
// paper's PDF, its chip "Synced folder on LAB-PC" and its card; the chat's chip set to Codex on LAB-PC; a request
// typed and sent; the turn runs on LAB-PC, which edits main.tex; the recorder builds there and the folder syncs to the
// NAS; the iPad's PDF is the new version and Codex's reply comes back. iPad 1194 x 834 at 2x, touch, iPad Safari's UA.
//
//   node tools/record/a5-ipad-nas.mjs [--inspect]
//
// Env: GAMMA_ROOT, GAMMA_E2E_DIST. Writes footage/a5-ipad-nas/{frames/, timing.json, final.png}.
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT, IPAD, launchDevice, deviceContext, checkWindow, startCapture, checkFrames, watchErrors,
  boxOf, plain, takeClock, settleMarks,
} from './lib.mjs';
import { makePaper, startComputer, startPlain, login, tempDisk, buildAsync, OUTLOOK, CITE, FIG, HOST } from './stage.mjs';
import { typeLike, waitForPdf } from './ui.mjs';

const SHOT = 'a5-ipad-nas';
const OUT = path.join(PROJECT, 'footage', SHOT);
const INSPECT = process.argv.includes('--inspect');
export const ASK = 'Give the measured ratio in the abstract, not just √2.';
const OLD = 'oscillates $\\sqrt{2}$ times faster';
const NEW = 'oscillates $1.40(3) \\approx \\sqrt{2}$ times faster';
export const REPLY = 'The abstract now gives the measured ratio, 1.40(3) ≈ √2, in main.tex:26, and main.pdf is rebuilt.';
const shot = async (page, name) => { if (INSPECT) await page.screenshot({ path: path.join(OUT, `inspect-${name}.png`) }); };

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/^(inspect-|timing\.json|final\.png|failure\.png)/.test(f)) fs.rmSync(path.join(OUT, f));
  const disk = tempDisk('a5');
  const dir = makePaper(disk, 'blockade-paper', { after: [OUTLOOK, CITE, ...FIG] });   // as A3's three comments left it
  const mainTex = path.join(dir, 'main.tex');
  if (!fs.readFileSync(mainTex, 'utf8').includes(OLD)) throw new Error('main.tex lacks the abstract\'s sqrt(2)');
  const nas = await startPlain({ env: { GAMMA_COMPUTER_GRACE_S: '3' } });
  const { server: pc, agentLog } = await startComputer(disk, {
    edits: [{ path: 'main.tex', old: OLD, new: NEW }],
    commands: ['latexmk -pdf main.tex'],
    chat: REPLY, delay: 26, typing: 0.05,   // the turn outlasts the real build below
  });
  const browser = await launchDevice(IPAD);
  let context, page, capture;
  try {
    const lin = await login(nas);                 // lin on the NAS
    const owner = await login(pc);                // lin's own account on LAB-PC, the desktop window's
    const folderId = await lin.folder('blockade-paper');
    const filesOf = async () => (await lin.api(`/api/folders/${folderId}/pages?limit=500`)).pages;
    // as the desktop shell's makeRemoteWorkFolder: a write token on the NAS, the synced folder on LAB-PC
    const token = await lin.api('/api/integrations/tokens', { method: 'POST',
      body: { name: 'Gamma desktop: blockade-paper synced folder', scope: 'write', expires_in_days: 365 } });
    const link = await owner.api('/api/folder-links', { method: 'POST', body: { folder: folderId, path: dir, notes: true, pull: true,
      push: 'everything', choose: true, remote_url: nas.base, workspace: lin.ws, token: token.token, token_id: token.id } });
    if (!link.work) throw new Error(`not a work folder: ${JSON.stringify(link)}`);
    await owner.api(`/api/folder-links/${link.id}/selection`, { method: 'PUT', body: { base_hash: '', selection: { base: 'preset', changes: [
      { format: 'latex', on: true }, { path: 'figures/', on: true }, { path: 'data/', on: true }, { path: 'scripts/', on: true }] } } });
    const sync = () => owner.api(`/api/folder-links/${link.id}/sync?wait=1`, { method: 'POST' });
    let main = null;
    for (let i = 0; i < 90 && !main; i++) {
      const now = await owner.api(`/api/folder-links/${link.id}`);
      if (now.status?.last_error) throw new Error(`the round failed: ${now.status.last_error}`);
      main = (await filesOf()).find((p) => p.properties?.file_name === 'main.pdf');
      if (!main) await new Promise((r) => setTimeout(r, 500));
    }
    if (!main) throw new Error('main.pdf never reached the NAS');
    // as the desktop shell's showComputer: a computer token of the NAS, handed to LAB-PC
    const minted = await lin.api('/api/integrations/tokens', { method: 'POST',
      body: { name: `Gamma desktop: ${HOST}`, scope: 'computer', expires_in_days: 365 } });
    const made = await owner.api('/api/computer-links', { method: 'POST',
      body: { remote_url: nas.base, workspace: lin.ws, token: minted.token, token_id: minted.id } });
    const codex = await owner.api('/api/local-agents/codex', { method: 'PATCH', body: { enabled: true } });
    if (!codex.enabled) throw new Error(`Codex: ${JSON.stringify(codex)}`);
    for (let i = 0; i < 120; i++) {
      // 404 until the channel is up and the NAS knows the computer's agents
      const c = (await lin.api(`/api/local-agents/chat?bucket=${main.id}`).catch(() => ({})))?.computer;
      const l = (await owner.api('/api/computer-links')).links.find((x) => x.id === made.link.id);
      if (c?.ready && l?.status?.state === 'connected') break;
      if (i === 119) throw new Error(`the chat's computer: ${JSON.stringify(c)}`);
      await new Promise((r) => setTimeout(r, 500));
    }
    const docHash = async () => (await filesOf()).find((p) => p.id === main.id)?.properties?.doc?.hash;
    const hash0 = await docHash();

    context = await deviceContext(browser, lin, IPAD, { uiScale: '1.0' });
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errors = watchErrors(page);
    await page.goto(`${nas.base}/?ws=${lin.ws}&page=${main.id}`);
    await waitForPdf(page, 1);
    await checkWindow(page, IPAD);
    await page.waitForTimeout(1500);
    await shot(page, '0-open');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect-dom.json'), JSON.stringify(await page.evaluate(() => ({
        chips: [...document.querySelectorAll('[class*="vault"], [class*="Vault"], [class*="computer"]')].map((e) => e.className + ' | ' + e.textContent.slice(0, 80)).slice(0, 30),
        docks: [...document.querySelectorAll('.dockWindow')].map((d) => d.className + ' | ' + d.textContent.slice(0, 80)),
      })), null, 1));
    }
    const vaultChip = page.locator('.vaultComputerChip').first();   // titled "Synced folder on LAB-PC"
    await vaultChip.waitFor({ timeout: 20000 });

    if (!INSPECT) capture = await startCapture(page, path.join(OUT, 'frames'));
    const { when, mark, hold, seen, marks } = takeClock(page, () => capture);
    const framing = { chip: await boxOf(vaultChip) };
    await page.waitForTimeout(150);
    mark('start');
    await page.waitForTimeout(700);

    // 1. The folder's chip: Synced folder on LAB-PC, its card.
    mark('chip_tap');
    await vaultChip.tap();
    await page.waitForTimeout(1200);
    framing.card = await boxOf(page.locator('.popover, .vaultPopover, [role="dialog"]').last()).catch(() => null);
    framing.title = await page.evaluate(() => document.querySelector('.vaultComputerChip')?.getAttribute('title') || '');
    await shot(page, '1-card');
    await page.waitForTimeout(900);
    mark('card_close');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    // Notes closed: the chat takes the column
    const notesX = page.locator('.dockWindow:not(:has(.chatPanel))').first().locator('.dockClose, button[aria-label^="Close"]').first();
    if (await notesX.count()) { mark('notes_close'); await notesX.tap(); await page.waitForTimeout(600); }

    // 2. The chat: Codex on LAB-PC.
    let dock = page.locator('.dockWindow:has(.chatPanel), .chatPanel').first();
    if (!(await dock.count())) {
      await page.getByRole('button', { name: 'View', exact: true }).tap();
      await page.locator('.menuPopover .ctxMenuItem', { hasText: 'AI Chat' }).tap();
      await page.waitForTimeout(400);
      if (await page.locator('.menuPopover').isVisible().catch(() => false)) await page.keyboard.press('Escape');
      dock = page.locator('.dockWindow:has(.chatPanel), .chatPanel').first();
    }
    await dock.waitFor();
    framing.chat = await boxOf(dock);
    await shot(page, '2-chat');
    const chip = dock.locator('.chatModelChip .uiSelectBtn');
    await chip.waitFor();
    if (!(await dock.locator('.computerStrip').count())) {
      mark('model_tap');
      await chip.tap();
      const pick = page.getByRole('menuitemradio', { name: new RegExp(`^Codex on ${HOST}`) });
      await when('menu', () => pick.isVisible(), 5000);
      await shot(page, '3-menu');
      await page.waitForTimeout(700);
      mark('pick_tap');
      await pick.tap();
    }
    await when('strip', async () => (await dock.locator('.computerStrip').innerText().catch(() => '')).includes(`Codex on ${HOST}`), 10000);
    framing.strip = await boxOf(dock.locator('.computerStrip'));
    await page.waitForTimeout(400);

    // 3. The request, typed and sent.
    const box = dock.getByRole('textbox', { name: /^Message Codex/ });
    await box.tap();
    mark('type_start');
    await typeLike(page, ASK, 40);
    mark('typed');
    await shot(page, '4-typed');
    await page.waitForTimeout(350);
    mark('send_tap');
    await dock.getByRole('button', { name: 'Send', exact: true }).tap();
    await when('working', async () => /working/i.test(await dock.innerText()), 20000);
    await shot(page, '5-working');

    // 4. On LAB-PC: the edit, the build, the sync to the NAS; on the iPad: the new PDF, the reply.
    await when('edited', () => fs.readFileSync(mainTex, 'utf8').includes('1.40(3) \\approx'), 30000);
    const built = buildAsync(dir).then(() => { mark('built'); return sync(); }).then(() => mark('synced'));
    await Promise.all([
      built,
      when('pdf_new', async () => (await docHash()) !== hash0, 60000),
      when('reply', async () => (await dock.locator('.chatBubble.ai', { hasText: 'measured ratio' }).count()) > 0, 60000),
    ]);
    await when('reply_done', async () => (await dock.locator('.chatBubble.ai', { hasText: 'is rebuilt' }).count()) > 0, 30000);
    await page.waitForTimeout(1200);
    framing.abstract = await boxOf(page.locator('[data-page="1"]')).catch(() => null);
    framing.reply = await boxOf(dock.locator('.chatBubble.ai').last());
    await shot(page, '6-reply');
    if (INSPECT) {
      fs.writeFileSync(path.join(OUT, 'inspect.json'), JSON.stringify({ seen, marks, framing }, null, 1));
      return;
    }
    const holdUntil = Math.max(seen.reply_done, seen.pdf_new) + 2.2;
    await hold(holdUntil + 0.15);
    const frames = await capture.stop(); capture = null;
    const final = settleMarks(frames, seen, marks);
    final.end = +holdUntil.toFixed(3);
    await page.screenshot({ path: path.join(OUT, 'final.png') });
    const heard = fs.readFileSync(agentLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const turns = heard.filter((e) => e.in?.method === 'turn/start');
    if (turns.length !== 1) throw new Error(`turns on LAB-PC: ${turns.length}`);
    const meta = checkFrames(path.join(OUT, 'frames'), IPAD);
    const verified = { nasPage: main.id, computer: HOST, ranOn: 'LAB-PC (the computer server)', pdf: [hash0, await docHash()],
      source: NEW, frameSize: [meta.width, meta.height], frames: frames.length, layout: 'iPad on the NAS, touch, interface 100%' };
    if (errors.length) throw new Error(errors.join('\n'));
    fs.writeFileSync(path.join(OUT, 'timing.json'), JSON.stringify({ fps: 30, width: IPAD.width, height: IPAD.height, scale: IPAD.scale,
      marks: final, framing, verified }, null, 2));
    console.log(`${SHOT} recorded:`, JSON.stringify(final), JSON.stringify(verified));
  } catch (error) {
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
    throw error;
  } finally {
    if (capture) await capture.stop().catch(() => {});
    if (context) await context.close();
    await browser.close();
    await pc.stop();
    await nas.stop();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
