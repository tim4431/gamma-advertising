// What the agent film's takes share beyond lib.mjs: the paper (tools/record/paper/, a small LaTeX project) copied into
// a git repository of its own and built for real (latexmk, SyncTeX on), and the computer: Gamma's e2e harness server
// as the desktop app's own server is (synced folders on, no shell secret, a desktop user agent), with local agents on
// and Gamma's own stand-ins for Codex and Claude Code (backend/tests/fake_agents/) in place of the CLIs, scripted by
// FAKE_AGENT. The stand-ins edit the files on disk, call Gamma's tools over HTTP and stream their replies as the CLIs
// do; a command they report is run here, by the recorder, when the take reaches it (build(), plot()).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { PROJECT, GAMMA, Server, Account } from './lib.mjs';

export const PAPER_SRC = path.join(PROJECT, 'tools/record/paper');
export const FAKES = path.join(GAMMA, 'backend/tests/fake_agents');
// Claude Code's stand-in is the film's copy (agents/fake_claude.py: a search that finds, its own model key).
export const FILM_AGENTS = path.join(PROJECT, 'tools/record/agents');
// Codex's models as the composer's chip lists them: one, plainly the default (the stand-in's own are "GPT Fake").
const CODEX_MODELS = [{ id: 'default', model: 'default', displayName: 'Default', description: 'Codex, a stand-in',
  hidden: false, isDefault: true, defaultReasoningEffort: 'medium',
  supportedReasoningEfforts: ['low', 'medium', 'high'].map((e) => ({ reasoningEffort: e, description: e })) }];
export const PYTHON = process.env.GAMMA_E2E_PYTHON || path.join(GAMMA, 'backend/venv/Scripts/python.exe');
// The plot script's interpreter: the repo's venv (matplotlib).
export const PLOT_PY = process.env.PLOT_PYTHON || path.join(PROJECT, '../../.venv/Scripts/python.exe');
// The computer as the film names it (its host name; Gamma shows it as "Codex on LAB-PC").
export const HOST = process.env.FILM_HOST || 'LAB-PC';
export const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Gamma/1.0.0 '
  + 'Chrome/138.0.0.0 Electron/38.0.0 Safari/537.36';

// A file written as an editor that finished a while ago, so a round takes it at once.
export const settle = (file) => { const t = new Date(Date.now() - 10_000); fs.utimesSync(file, t, t); };
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === '.git' ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);

/** The paper's figure (scripts/plot_rabi.py) and its PDF (latexmk), in `dir`. */
export function plot(dir) {
  execFileSync(PLOT_PY, [path.join(dir, 'scripts/plot_rabi.py')], { cwd: dir, stdio: 'pipe' });
}
export function build(dir) {
  execFileSync('latexmk', ['-pdf', '-synctex=1', '-interaction=nonstopmode', '-silent', 'main.tex'], { cwd: dir, stdio: 'pipe' });
  execFileSync('latexmk', ['-c'], { cwd: dir, stdio: 'pipe' });   // the aux files go; main.pdf and main.synctex.gz stay
}

const run = promisify(execFile);
/** build() and plot() without blocking the take's clock. */
export async function buildAsync(dir) {
  await run('latexmk', ['-pdf', '-synctex=1', '-interaction=nonstopmode', '-silent', 'main.tex'], { cwd: dir });
  await run('latexmk', ['-c'], { cwd: dir });
}
export const plotAsync = (dir) => run(PLOT_PY, [path.join(dir, 'scripts/plot_rabi.py')], { cwd: dir });

/** The edits A3's Codex makes, one per comment: the empty outlook written (a comment on the .tex), the passage's
 *  citation (a comment on the PDF), the simulation drawn over the data (a comment on the figure,
 *  tools/record/fig-edits.json, which runs scripts/simulate.py). */
export const OUTLOOK = { path: 'sections/outlook.tex', old: '% TODO: the gate this pair makes, and the next measurement.',
  new: 'A $\\pi$--$2\\pi$--$\\pi$ pulse sequence on this pair makes a controlled-Z gate, since the blockade stops the\n'
    + 'target\'s $2\\pi$ rotation whenever the control is excited. Next we will move the tweezers apart, map the\n'
    + 'blockade against $R$ and find its edge near $R_b$.' };
export const CITE = { path: 'sections/intro.tex', old: 'one atom can be excited at a time.', new: 'one atom can be excited at a time~\\cite{jaksch2000,lukin2001}.' };
export const FIG = JSON.parse(fs.readFileSync(path.join(PROJECT, 'tools/record/fig-edits.json'), 'utf8'));

/** The paper in a fresh directory `<parent>/<name>`: its sources, a git repository with one commit, the figure and
 *  the PDF built, every file settled. */
export function makePaper(parent, name = 'blockade-paper', { after = [] } = {}) {
  const dir = path.join(parent, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(PAPER_SRC, dir, { recursive: true });
  // `after`: edits an earlier take made, already in the paper ([{path, old, new}])
  for (const e of after) {
    const f = path.join(dir, e.path), text = fs.readFileSync(f, 'utf8');
    if (!text.includes(e.old)) throw new Error(`${e.path} lacks ${JSON.stringify(e.old)}`);
    fs.writeFileSync(f, text.replace(e.old, e.new));
  }
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('-c', 'user.name=Lin Zhou', '-c', 'user.email=lin@example.org', 'add', '-A');
  git('-c', 'user.name=Lin Zhou', '-c', 'user.email=lin@example.org', 'commit', '-q', '-m', 'Draft for the referees');
  plot(dir);
  build(dir);
  for (const f of walk(dir)) settle(f);
  return dir;
}

// Python's socket.gethostname() as the film names the computer (a sitecustomize on the server's PYTHONPATH).
function hostShim(disk) {
  const dir = path.join(disk, 'host-shim');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'sitecustomize.py'),
    'import os, socket\n_n = os.environ.get("FILM_HOST")\nif _n:\n    socket.gethostname = lambda: _n\n');
  return dir;
}

/** The computer's server: synced folders, local agents, the stand-ins scripted by `fake`; `agentLog` gets what they
 *  heard. `env` adds to it (a NAS's grace, say). */
export async function startComputer(disk, fake, { env = {} } = {}) {
  const agentLog = path.join(disk, 'agent.jsonl');
  const server = new Server({ env: {
    GAMMA_FOLDER_LINKS: '1', GAMMA_SHELL_SECRET: '', GAMMA_LOCAL_AGENTS: '1',
    GAMMA_AGENT_CODEX: JSON.stringify([PYTHON, path.join(FAKES, 'fake_codex.py')]),
    GAMMA_AGENT_CLAUDE: JSON.stringify([PYTHON, path.join(FILM_AGENTS, 'fake_claude.py')]),
    CODEX_HOME: path.join(disk, 'codex'),
    FAKE_AGENT: JSON.stringify({ log: agentLog, distinct: true, models: CODEX_MODELS, ...fake }),
    FILM_HOST: HOST, PYTHONPATH: hostShim(disk),
    ...env,
  } });
  await server.start();
  return { server, agentLog };
}
export async function startPlain({ env = {} } = {}) {
  const server = new Server({ env });
  await server.start();
  return server;
}
export async function login(server, name = 'lin', pw = 'isolated-media-only') {
  await server.manage('create-user', name, pw);
  return new Account(server, name, pw).login();
}
export const tempDisk = (tag) => fs.mkdtempSync(path.join(os.tmpdir(), `gamma-film-${tag}-`));
