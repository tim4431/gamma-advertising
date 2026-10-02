// A scripted, OpenAI-compatible chat model for the F11 AI demo take
// (f11-ai-demo.mjs --mock). It speaks Chat Completions SSE, the wire Gamma
// uses for an "openai" connection with its own base URL, and decides per
// request from the conversation it is sent:
//
//   - a question about a figure (any message that does not ask about
//     reference 5): an answer with a page citation, no tools;
//   - "Read reference 5 ...": a search_papers call for reference 5's title,
//     then, once Gamma returns that search with arXiv 1908.06101 in it, a
//     fetch_paper call for it, then, once Gamma returns the fetched text,
//     the answer.
//
// Only the model's words are scripted. Gamma itself runs the tools (the real
// Crossref / arXiv / OpenAlex search, the real arXiv download), and this
// model checks the results it is sent: before answering it looks for every
// fact the answer states in the fetched text and records what it found
// (GET /__log), so the recorder can refuse a take whose answer the fetched
// paper does not support. The answers quote the curated PDF verbatim
// (checked by the recorder with Gamma's own citation matcher).
//
// Streaming: a short pause before the first token, then token-sized pieces
// at about CPS characters per second with a little jitter. A Markdown link
// (a citation) and an arXiv id arrive as one piece, so no half-written link
// shows while it streams.
//
//   node tools/record/mock/ai-demo-model.mjs [--port N] [--page PAGE_ID] [--cps 50] [--model demo-model]
// prints {"port": N} on stdout once listening. No key, no network access.
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export const REFERENCE = {
  title: 'Parallel implementation of high-fidelity multiqubit gates with neutral atoms',
  arxiv: '1908.06101',
};
// The curated PDF's own words the answers cite (pdf.js text of pages 2 and 6).
export const QUOTES = {
  fig1c: { page: 2, text: 'movement does not observably affect entanglement or coherence' },
  ref5: { page: 6, text: 'Levine, H. et al. Parallel implementation of high-fidelity multiqubit gates with neutral atoms' },
};
// What answer 2 says about the fetched paper, and the words in the fetched
// text (fetch_paper's result, whitespace folded) each claim rests on. All of
// them are in its abstract and first paragraphs, which the saved chat keeps.
export const GROUNDING = {
  'two long-lived hyperfine states': /qubits are encoded in long-lived hyperfine states \|0/,
  'one atom per optical tweezer': /individual neutral atoms trapped in optical tweezers/,
  'entangled through Rydberg states': /The gates are mediated by excitation to strongly interacting Rydberg states/,
  'controlled-phase gate of two global pulses': /the controlled-phase gate, is implemented with a novel protocol consisting of just two global laser pulses/,
  'run in parallel on several atom pairs': /implemented in parallel on several clusters of atoms/,
  'fidelity of at least 97.4%': /gate fidelity ≥ 97\.4\(3\)%, averaged across five atom pairs/,
};
// (PDF text keeps a hyphenation mark as a control character: "neu\u0002tral".)
export const folded = (text) => String(text || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u00ad]/g, '').replace(/\s+/g, ' ');

const cite = (pageId, q, label = `p. ${q.page}`) =>
  `[${label}](/?page=${pageId}&pdf_page=${q.page}&quote=${encodeURIComponent(q.text)})`;

export function answers(pageId) {
  return {
    figure: `Panel c: the two-atom parity oscillations of stationary and transported pairs lie on top of each other, so “movement does not observably affect entanglement or coherence” ${cite(pageId, QUOTES.fig1c)}. `
      + `Panel d: the Bell-state fidelity stays flat for moves slower than 200 μs and drops at higher speeds, where atom loss sets in.`,
    reference: `Reference 5 is Levine et al., “${REFERENCE.title}”, Phys. Rev. Lett. 123, 170503 (2019) ${cite(pageId, QUOTES.ref5)}.\n\n`
      + `I read its arXiv version (arXiv:${REFERENCE.arxiv}): each qubit is stored in two long-lived hyperfine states of a single neutral atom held in an optical tweezer, and qubits are entangled by exciting them to strongly interacting Rydberg states. `
      + `Its controlled-phase gate takes just two global laser pulses, runs in parallel on several atom pairs and reaches a fidelity of at least 97.4%.`,
  };
}

// Token-sized pieces; links and arXiv ids whole.
export function pieces(text) {
  const out = [];
  const words = (s) => { for (const m of s.matchAll(/\s*[^\s]{1,6}|\s+/g)) out.push(m[0]); };
  let i = 0;
  for (const m of text.matchAll(/\[[^\]]+\]\([^)]+\)|arXiv:\d{4}\.\d{4,5}/g)) {
    words(text.slice(i, m.index));
    out.push(m[0]);
    i = m.index + m[0].length;
  }
  words(text.slice(i));
  return out;
}
const visible = (p) => p.replace(/\]\([^)]*\)$/, '').replace(/^\[/, '').length;

const textOf = (content) => typeof content === 'string' ? content
  : Array.isArray(content) ? content.filter((p) => p.type === 'text').map((p) => p.text).join('\n') : '';

export function startModel({ port = 0, pageId, cps = 50, model = 'demo-model', host = '127.0.0.1' } = {}) {
  if (!pageId) throw new Error('startModel needs the curated page id');
  const script = answers(pageId);
  const log = [];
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
    const toolResults = after.filter((m) => m.role === 'tool').map((m) => textOf(m.content));
    const question = textOf(messages[lastUser]?.content);
    const tools = (j.tools || []).map((t) => t.function?.name);
    const images = (Array.isArray(messages[lastUser]?.content) ? messages[lastUser].content : []).filter((p) => p.type === 'image_url').length;
    const promptChars = messages.reduce((n, m) => n + textOf(m.content).length, 0) + (j.tools ? JSON.stringify(j.tools).length : 0);
    const entry = { at: Date.now(), stream: !!j.stream, tools: tools.length, images, toolTurns: toolResults.length,
      question: question.split('\n').filter((l) => l.trim()).slice(-3).join(' ').slice(0, 300) };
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
    const call = async (name, args) => {
      await sleep(850 + rand() * 300);
      const callId = `call_${name}_${log.length}`;
      send({ delta: { role: 'assistant', tool_calls: [{ index: 0, id: callId, type: 'function', function: { name, arguments: '' } }] }, finish_reason: null });
      const json = JSON.stringify(args);
      for (let i = 0; i < json.length; i += 24) {
        send({ delta: { tool_calls: [{ index: 0, function: { arguments: json.slice(i, i + 24) } }] }, finish_reason: null });
        await sleep(12);
      }
      send({ delta: {}, finish_reason: 'tool_calls' });
      finish(Math.ceil(json.length / 3) + 12);
    };
    const say = async (text, ttft) => {
      await sleep(ttft);
      send({ delta: { role: 'assistant', content: '' }, finish_reason: null });
      for (const p of pieces(text)) {
        send({ delta: { content: p }, finish_reason: null });
        await sleep((Math.max(1, visible(p)) / cps) * 1000 * (0.7 + 0.6 * rand()));
      }
      send({ delta: {}, finish_reason: 'stop' });
      finish(Math.ceil(text.length / 4));
    };
    const aboutReference = /\breference\s*5\b/i.test(question);
    if (!aboutReference) {
      entry.kind = 'answer:figure';
      return say(script.figure, 1100);
    }
    if (toolResults.length === 0 && tools.includes('search_papers')) {
      entry.kind = 'call:search_papers';
      return call('search_papers', { query: REFERENCE.title });
    }
    if (toolResults.length === 1 && tools.includes('fetch_paper')) {
      // Only what the search found is fetched.
      const found = toolResults[0].includes(REFERENCE.arxiv);
      entry.searchFound = found;
      if (found) {
        entry.kind = 'call:fetch_paper';
        return call('fetch_paper', { source: `arxiv:${REFERENCE.arxiv}`, title: REFERENCE.title });
      }
    }
    // The answer, once the fetched text is in. Each claim is checked against it.
    const fetched = toolResults.slice(1).join('\n');
    entry.grounding = Object.fromEntries(Object.entries(GROUNDING).map(([k, re]) => [k, re.test(folded(fetched))]));
    entry.fetchedChars = fetched.length;
    if (toolResults.length < 2 || !Object.values(entry.grounding).every(Boolean)) {
      entry.kind = 'answer:unsupported';
      return say('I could not read reference 5 well enough to answer from it.', 900);
    }
    entry.kind = 'answer:reference';
    return say(script.reference, 1200);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => resolve({ port: server.address().port, log, close: () => new Promise((r) => server.close(r)) }));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
  const { port } = await startModel({ port: Number(arg('port', 0)), pageId: arg('page', 'fy0-h_BqOHcH'),
    cps: Number(arg('cps', 50)), model: arg('model', 'demo-model') });
  console.log(JSON.stringify({ port }));
}
