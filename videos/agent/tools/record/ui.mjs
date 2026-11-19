// Gamma's UI as the agent film's takes drive it: the docks, the Files window, the PDF's margin, a hand's pointer and
// keys. Selectors follow Gamma's own browser suite (frontend/tests/e2e/scenarios/explorer.mjs, localAgents.mjs).
import { glide, boxOf } from './lib.mjs';

/** The pointer, moved by eased glides from where it last was; clicks are a press and a release. */
export function hand(page, start = [1100, 760]) {
  let at = start;
  return {
    get at() { return at; },
    async to(p, ms = 520) { await glide(page, at, p, ms); at = p; },
    async toBox(b, ms = 520, dx = 0.5, dy = 0.5) { await this.to([b.x + b.width * dx, b.y + b.height * dy], ms); },
    async press() { await page.mouse.down(); await page.waitForTimeout(70); await page.mouse.up(); },
    async click(locator, ms = 520) { const b = await boxOf(locator); await this.toBox(b, ms); await this.press(); return b; },
    async park(p = [1380, 860], ms = 600) { await this.to(p, ms); },
  };
}

/** Text typed key by key, as a person types it (a little uneven). */
export async function typeLike(page, text, ms = 55) {
  for (let i = 0; i < text.length; i++) {
    await page.keyboard.type(text[i]);
    await page.waitForTimeout(ms * (0.7 + 0.6 * ((i * 7919) % 13) / 13));
  }
}

/** The View menu's row `name` (a checkbox row such as Files, Notes, AI Chat), the menu closed after it. */
export async function viewMenu(page, name) {
  await page.locator('[data-guide="header.view"]').click();
  const menu = page.locator('.menuPopover');
  await menu.locator('.ctxMenuItem', { hasText: name }).first().click();
  if (await menu.isVisible().catch(() => false)) await page.keyboard.press('Escape');
}
/** A dock window (Notes, Chat, Files, Comments) closed by its own × when it is open. */
export async function closeDock(page, title) {
  const win = page.locator('.dockWindow', { has: page.locator(`.dockTitle:text-is("${title}"), .dockWindowTitle:text-is("${title}")`) });
  if (!(await win.count())) return false;
  const x = win.first().getByRole('button', { name: /^Close/ }).first();
  if (await x.count()) { await x.click(); return true; }
  return false;
}
export const chatDock = (page) => page.locator('.dockWindow:has(.chatPanel)');
export async function openChat(page) {
  if (!(await chatDock(page).count())) await viewMenu(page, 'AI Chat');
  await chatDock(page).waitFor();
  return chatDock(page);
}
export async function openFilesWindow(page) {
  if (!(await page.locator('.filesPanel .fileTree').count())) {
    await page.locator('[data-guide="header.view"]').click();
    const menu = page.locator('.menuPopover');
    await menu.getByRole('menuitemcheckbox', { name: 'Files', exact: true }).click();
    if (await menu.isVisible().catch(() => false)) await page.keyboard.press('Escape');
  }
  await page.locator('.filesPanel .fileTree').waitFor({ timeout: 15000 });
}
/** The Files window's (or the folder view's) row of a file or directory by its name. */
export const treeRow = (page, name, within = page) => within.locator('.fileTree [role="treeitem"]')
  .filter({ has: page.locator(`.fileTreeName:text-is("${name}")`) }).first();

/** A PDF page's text layer holds `text`. */
export const pdfHas = (page, n, text) => page.evaluate(([n, text]) =>
  [...document.querySelectorAll(`[data-page="${n}"] .textLayer span`)].some((s) => s.textContent.includes(text)), [n, text]);
export const waitForPdf = (page, n = 1, timeout = 60000) =>
  page.locator(`[data-page="${n}"] .textLayer span`).first().waitFor({ timeout });

/** Where `needle` sits on PDF page `n`, in viewport px (its span scrolled into view first): the drag's ends. */
export const pdfPhrase = (page, n, needle) => page.evaluate(([n, needle]) => {
  const span = [...document.querySelectorAll(`[data-page="${n}"] .textLayer span`)].find((s) => s.textContent.includes(needle));
  if (!span?.firstChild) return null;
  const off = span.textContent.indexOf(needle);
  const range = document.createRange();
  range.setStart(span.firstChild, off);
  range.setEnd(span.firstChild, off + needle.length);
  const r = range.getBoundingClientRect();
  return { from: [r.left - 2, r.top + r.height / 2], to: [r.right - 1, r.top + r.height / 2], box: { x: r.left, y: r.top, width: r.width, height: r.height } };
}, [n, needle]);
