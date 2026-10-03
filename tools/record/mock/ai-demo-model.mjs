// A scripted, OpenAI-compatible chat model for the F11 AI demo take
// (f11-ai-demo.mjs --mock). It speaks Chat Completions SSE, the wire Gamma
// uses for an "openai" connection with its own base URL, and decides per
// request from the conversation it is sent:
//
//   - a question about a figure (any message that does not ask about refs
//     3-5): an answer with a page citation, no tools;
//   - "Read refs 3–5 and compare …": one turn with three search_papers calls
//     (one per reference title, so Gamma runs them as one batch); once the
//     searches come back, one turn with a fetch_paper call for each
//     reference whose arXiv id a search listed (another batch); once the
//     fetched texts are in, the comparison.
//
// Only the model's words are scripted. Gamma itself runs the tools (the real
// Crossref / arXiv / OpenAlex search, the real arXiv downloads), and this
// model checks the results it is sent: it fetches only ids the searches
// returned, and before answering it looks for every fact the answer states
// about a paper in THAT paper's fetched text and records what it found
// (GET /__log), so the recorder can refuse a take whose answer the fetched
// papers do not support; with any fact missing it answers that it could not
// read the paper instead. The answers quote the curated PDF verbatim
// (checked by the recorder with Gamma's own citation matcher).
//
// Streaming: a short pause before the first token, then token-sized pieces
// at about CPS characters per second with a little jitter. A Markdown link
// (a citation, with the "| " of the table row it opens), an arXiv id and a
// table's header with its delimiter row arrive as one piece each, so no
// half-written link or bare header row shows while it streams.
//
//   node tools/record/mock/ai-demo-model.mjs [--port N] [--page PAGE_ID] [--cps 120] [--model demo-model]
// prints {"port": N} on stdout once listening. No key, no network access.
// GET /__log: one entry per request; GET /__results: the tool results the
// model was sent for the reference question (full text, for debugging).
import http from 'node:http';
import { pathToFileURL } from 'node:url';

// The question Part B asks, as the model recognises it ("refs 3–5", an en
// dash or a hyphen).
export const ASKS_REFS = /\brefs?\.?\s*3\s*[–-]\s*5\b/i;

// References 3–5 of the curated paper (its p. 6), with the ids the real
// search lists for them.
export const REFS = [
  { n: 3, author: 'Jaksch', year: 2000, title: 'Fast quantum gates for neutral atoms', arxiv: 'quant-ph/0004038', doi: '10.1103/physrevlett.85.2208' },
  { n: 4, author: 'Urban', year: 2009, title: 'Observation of Rydberg blockade between two atoms', arxiv: '0805.0758', doi: '10.1038/nphys1178' },
  { n: 5, author: 'Levine', year: 2019, title: 'Parallel implementation of high-fidelity multiqubit gates with neutral atoms', arxiv: '1908.06101', doi: '10.1103/physrevlett.123.170503' },
];
// The curated PDF's own words the answers cite (pdf.js text of pages 2 and 6).
export const QUOTES = {
  fig1c: { page: 2, text: 'movement does not observably affect entanglement or coherence' },
  ref3: { page: 6, text: 'Jaksch, D. et al. Fast quantum gates for neutral atoms' },
  ref4: { page: 6, text: 'Urban, E. et al. Observation of Rydberg blockade between two atoms' },
  ref5: { page: 6, text: 'Levine, H. et al. Parallel implementation of high-fidelity multiqubit gates with neutral atoms' },
};
// Each fetched paper's title, as its own text spells it (whitespace folded).
export const TITLES = {
  3: /Fast quantum gates for neutral atoms/i,
  4: /Observation of Rydberg blockade between two atoms/i,
  5: /Parallel implementation of high-fidelity multi-?\s?qubit gates/i,
};
// What answer 2 says about each paper, and the words in THAT paper's
// fetched text (fetch_paper's result, whitespace folded) each claim rests
// on: all in its abstract or first paragraphs, which the saved chat keeps.
export const GROUNDING = {
  3: {
    'proposed fast two-qubit gates': /We propose several schemes for implementing a fast two-?qubit quantum gate for neutral atoms/,
    'via the Rydberg dipole–dipole interaction': /provided by the dipole-dipole interaction of atoms excited to low-lying Rydberg states/,
  },
  4: {
    'observed Rydberg blockade': /We report here on observation of Rydberg blockade between single neutral atoms/,
    'between two atoms over 10 µm apart': /a single Rb atom excited to the 79d5\/2 level blocks the subsequent excitation of a second atom located more than 10 [µμ]m away/,
  },
  5: {
    'controlled-phase gates': /Specifically, we realize the controlled-phase gate/,
    'run in parallel': /are implemented in parallel on several clusters of atoms/,
    'fidelity ≥ 97.4%': /extract gate fidelity ≥ 97\.4\(3\)%, averaged across five atom pairs/,
  },
};
// The year answer 2 gives each paper, as its search record lists it
// ("[Title](https://doi.org/…) — authors (2000, Physical Review Letters)").
export const YEARS = {
  3: /\[Fast Quantum Gates for Neutral Atoms\]\([^)]*\) — [^\n]*\(2000, /i,
  4: /\[Observation of Rydberg blockade between two atoms\]\([^)]*\) — [^\n]*\(2009, /i,
  5: /\[Parallel Implementation of High-Fidelity Multiqubit Gates with Neutral Atoms\]\([^)]*\) — [^\n]*\(2019, /i,
};
// (PDF text keeps a hyphenation mark as a control character: "neu\u0002tral".)
/** How a search listed a reference: by its arXiv id when a registry links one, else by its DOI (the search result
 *  offers fetch_paper(source="doi:…") then, and Gamma finds an open copy). The fetch_paper source to read it by. */
export const sourceFor = (r, listed) => {
  const l = String(listed || '').toLowerCase();
  if (l.includes(`arxiv:${r.arxiv}`.toLowerCase())) return `arXiv:${r.arxiv}`;
  if (l.includes(`doi:${r.doi}`.toLowerCase())) return `doi:${r.doi}`;
  return '';
};
export const isSourceOf = (r, source) => [`arxiv:${r.arxiv}`, `doi:${r.doi}`].includes(String(source || '').toLowerCase());
export const folded = (text) => String(text || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f­]/g, '').replace(/\s+/g, ' ');

const cite = (pageId, q, label = `p. ${q.page}`) =>
  `[${label}](/?page=${pageId}&pdf_page=${q.page}&quote=${encodeURIComponent(q.text)})`;

export function answers(pageId) {
  const ref = (n) => cite(pageId, QUOTES[`ref${n}`], `ref. ${n}`);
  return {
    figure: `Panel c: the two-atom parity oscillations of stationary and transported pairs lie on top of each other, so “movement does not observably affect entanglement or coherence” ${cite(pageId, QUOTES.fig1c)}. `
      + `Panel d: the Bell-state fidelity stays flat for moves slower than 200 μs and drops at higher speeds, where atom loss sets in.`,
    refs: 'I read all three; they go from proposal to working gates:\n\n'
      + '| Paper | What it showed |\n|---|---|\n'
      + `| ${ref(3)} Jaksch 2000 | Proposed fast two-qubit gates via the Rydberg dipole–dipole interaction |\n`
      + `| ${ref(4)} Urban 2009 | Observed Rydberg blockade between two atoms over 10 µm apart |\n`
      + `| ${ref(5)} Levine 2019 | Ran controlled-phase gates in parallel, fidelity ≥ 97.4% |\n\n`
      + 'So the clause rests on a proposal (2000), blockade seen between two atoms (2009) and parallel high-fidelity gates (2019).',
  };
}

// Token-sized pieces; links (with the "| " opening their table row),
// arXiv ids and a table's header with its delimiter row whole.
const ATOMS = /\|[^\n]*\|\n\|(?:\s*:?-+:?\s*\|)+|(?:\n\| )?\[[^\]]+\]\([^)]+\)|arXiv:[\w./-]*\d/g;
export function pieces(text) {
  const out = [];
  const words = (s) => { for (const m of s.matchAll(/\s*[^\s]{1,6}|\s+/g)) out.push(m[0]); };
  let i = 0;
  for (const m of text.matchAll(ATOMS)) {
    words(text.slice(i, m.index));
    out.push(m[0]);
    i = m.index + m[0].length;
  }
  words(text.slice(i));
  return out;
}
// What a piece shows: a link's label, a header row's cell text.
const visible = (p) => p.replace(/\]\([^)]*\)/g, '').replace(/[[|\-\n]/g, '').length;

const textOf = (content) => typeof content === 'string' ? content
  : Array.isArray(content) ? content.filter((p) => p.type === 'text').map((p) => p.text).join('\n') : '';

// The user's own words in a user turn: after the page context ("User
// question: "), before the selected passage Gamma appends.
export const askedIn = (message) => {
  const text = message.includes('User question: ') ? message.slice(message.lastIndexOf('User question: ') + 15) : message;
  return text.split(/\n\nThe user has selected the following/)[0].trim();
};

export function startModel({ port = 0, pageId, cps = 120, model = 'demo-model', host = '127.0.0.1' } = {}) {
  if (!pageId) throw new Error('startModel needs the curated page id');
  const script = answers(pageId);
  const log = [];
  const results = [];
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const server = http.createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    const url = req.url || '';
    if (req.method === 'GET' && url.startsWith('/__log')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(log));
    }
    if (req.method === 'GET' && url.startsWith('/__results')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify(results));
    }
    if (req.method === 'GET' && url.startsWith('/v1/models')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ object: 'list', data: [{ id: model, object: 'model', owned_by: 'scripted' }] }));
    }
    if (!url.startsWith('/v1/chat/completions')) { res.writeHead(404); return res.end(); }
    let j;
    try { j = JSON.parse(body || '{}'); } catch { res.writeHead(400); return res.end(); }
    const messages = j.messages || [];
    // The question: the last user turn that is not a tool's picture turn.
    const lastUser = messages.findLastIndex((m) => m.role === 'user' && !textOf(m.content).startsWith('The tool'));
    const after = messages.slice(lastUser + 1);
    // This reply's calls so far, each with its result: {id, name, args, result}.
    const calls = [];
    for (const m of after) {
      if (m.role === 'assistant') for (const c of m.tool_calls || []) {
        let args = {};
        try { args = JSON.parse(c.function?.arguments || '{}'); } catch {}
        calls.push({ id: c.id, name: c.function?.name, args, result: null });
      }
      if (m.role === 'tool') {
        const call = calls.find((c) => c.id === m.tool_call_id);
        if (call) call.result = textOf(m.content);
      }
    }
    const question = textOf(messages[lastUser]?.content);
    const asked = askedIn(question);
    const tools = (j.tools || []).map((t) => t.function?.name);
    const images = (Array.isArray(messages[lastUser]?.content) ? messages[lastUser].content : []).filter((p) => p.type === 'image_url').length;
    const promptChars = messages.reduce((n, m) => n + textOf(m.content).length, 0) + (j.tools ? JSON.stringify(j.tools).length : 0);
    const entry = { at: Date.now(), stream: !!j.stream, tools: tools.length, images, toolTurns: calls.filter((c) => c.result != null).length,
      asked: asked.slice(0, 200), selected: /The user has selected the following passage/.test(question) };
    log.push(entry);
    if (!j.stream) {
      // The connection test and the login check: one short reply.
      entry.kind = 'ping';
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ id: 'cmpl-ping', object: 'chat.completion', model,
        choices: [{ index: 0, message: { role: 'assistant', content: 'ok' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: Math.ceil(promptChars / 4), completion_tokens: 1 } }));
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const id = `chatcmpl-${log.length}`;
    const send = (choice, extra = {}) => res.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', model, choices: choice ? [{ index: 0, ...choice }] : [], ...extra })}\n\n`);
    const finish = (completion) => {
      send(null, { usage: { prompt_tokens: Math.ceil(promptChars / 4) + images * 850, completion_tokens: completion } });
      res.write('data: [DONE]\n\n');
      res.end();
    };
    // One assistant turn calling several tools: the calls at indexes 0, 1,
    // 2, … of `tool_calls`, each announced with its id and name, then its
    // arguments in pieces (the wire Gamma parses, ai_protocols/openai.py).
    const callAll = async (list) => {
      await sleep(450 + rand() * 120);
      let chars = 0;
      for (const [index, { name, args, tag }] of list.entries()) {
        const callId = `call_${tag}_${log.length}`;
        send({ delta: { ...(index ? {} : { role: 'assistant' }), tool_calls: [{ index, id: callId, type: 'function', function: { name, arguments: '' } }] }, finish_reason: null });
        const json = JSON.stringify(args);
        chars += json.length;
        for (let i = 0; i < json.length; i += 24) {
          send({ delta: { tool_calls: [{ index, function: { arguments: json.slice(i, i + 24) } }] }, finish_reason: null });
          await sleep(6);
        }
      }
      send({ delta: {}, finish_reason: 'tool_calls' });
      finish(Math.ceil(chars / 3) + 12 * list.length);
    };
    const say = async (text, ttft) => {
      await sleep(ttft);
      send({ delta: { role: 'assistant', content: '' }, finish_reason: null });
      for (const p of pieces(text)) {
        send({ delta: { content: p }, finish_reason: null });
        await sleep((Math.max(1, visible(p)) / cps) * 1000 * (0.75 + 0.5 * rand()));
      }
      send({ delta: {}, finish_reason: 'stop' });
      finish(Math.ceil(text.length / 4));
    };
    if (!ASKS_REFS.test(asked)) {
      entry.kind = 'answer:figure';
      return say(script.figure, 600);
    }
    const searches = calls.filter((c) => c.name === 'search_papers');
    const fetches = calls.filter((c) => c.name === 'fetch_paper');
    // Round 1: the three reference titles, searched at once. All three are
    // journal papers (p. 6: Phys. Rev. Lett., Nat. Phys.), so the search is
    // narrowed to published articles: OpenAlex and Crossref (whose records
    // carry the arXiv copy's id too), not arXiv's own search API, which
    // can leave a query hanging for its whole 20 s timeout.
    if (!searches.length && tools.includes('search_papers')) {
      entry.kind = 'call:search_papers×3';
      return callAll(REFS.map((r) => ({ name: 'search_papers', args: { query: r.title, kind: 'article' }, tag: `search_ref${r.n}` })));
    }
    // Round 2: each paper by the arXiv id a search listed for it (any of
    // the three: one record may turn up in another's search), else by the
    // DOI it listed, read at once.
    if (searches.length && !fetches.length && tools.includes('fetch_paper')) {
      const listed = searches.map((c) => c.result || '').join('\n');
      entry.searchFound = Object.fromEntries(REFS.map((r) => [r.n, sourceFor(r, listed)]));
      for (const c of searches) results.push({ tool: 'search_papers', args: c.args, result: c.result });
      const found = REFS.filter((r) => entry.searchFound[r.n]);
      if (found.length === REFS.length) {
        entry.kind = `call:fetch_paper×${found.length}`;
        return callAll(found.map((r) => ({ name: 'fetch_paper', args: { source: entry.searchFound[r.n], title: r.title }, tag: `fetch_ref${r.n}` })));
      }
      entry.kind = 'answer:not-found';
      const missing = REFS.filter((r) => !entry.searchFound[r.n]).map((r) => `ref. ${r.n}`).join(' and ');
      return say(`I could not find ${missing} on arXiv, so I cannot compare all three.`, 600);
    }
    // Round 3: the comparison, once every paper's text is in. Each claim
    // is checked against the text of the paper it is about.
    entry.grounding = {};
    entry.titles = {};
    entry.fetchedChars = {};
    const listed = searches.map((c) => c.result || '').join('\n');
    entry.years = Object.fromEntries(REFS.map((r) => [r.n, YEARS[r.n].test(listed)]));
    for (const r of REFS) {
      const call = fetches.find((c) => isSourceOf(r, c.args.source));
      const text = folded(call?.result || '');
      if (call) results.push({ tool: 'fetch_paper', ref: r.n, args: call.args, result: call.result });
      entry.fetchedChars[r.n] = text.length;
      entry.titles[r.n] = TITLES[r.n].test(text);
      entry.grounding[r.n] = Object.fromEntries(Object.entries(GROUNDING[r.n]).map(([k, re]) => [k, re.test(text)]));
    }
    const unread = REFS.filter((r) => !entry.titles[r.n] || !entry.years[r.n] || !Object.values(entry.grounding[r.n]).every(Boolean));
    if (unread.length) {
      entry.kind = 'answer:unsupported';
      return say(`I could not read ${unread.map((r) => `ref. ${r.n}`).join(' and ')} well enough to compare them.`, 600);
    }
    entry.kind = 'answer:refs';
    return say(script.refs, 600);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => resolve({ port: server.address().port, log, results, close: () => new Promise((r) => server.close(r)) }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
  const { port } = await startModel({ port: Number(arg('port', 0)), pageId: arg('page', 'fy0-h_BqOHcH'),
    cps: Number(arg('cps', 120)), model: arg('model', 'demo-model') });
  console.log(JSON.stringify({ port }));
}
