// A scripted OpenAI-compatible model for F12 notes-flow (f12-notes-flow.mjs
// --mock). Only the model's words are scripted: it answers Gamma's tool loop
// over /v1/chat/completions (SSE, as a real compatible server streams), and
// Gamma itself offers the tools, shows the approval card and makes the edit.
//
// Turn 1 (no tool result yet): it reads the request as a model would — the
// page id from the context ("Gamma page ID: …"), the cursor block from "The
// user's cursor is on this note block …: - [<id>] …", the pasted picture as
// an image_url part of the last user message — and calls Gamma's note tool
// create_block {parent_id: <page>, after_id: <cursor block>, content: LATEX},
// the arguments streamed in small chunks (Gamma previews the block as they
// arrive). If the request lacks any of those it answers with a sentence
// saying so instead, so the take fails its checks.
// Turn 2 (after the tool result): reply(), streamed.
// Anything non-streamed (the connection test) gets "ok"; GET /v1/models
// lists MODEL.
//
//   node tools/record/mock/notes-flow-model.mjs      # prints its port
//   import { startModel } from './mock/notes-flow-model.mjs'
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const MODEL = 'scripted-notes';
export const LATEX = '$$P_e(t)=\\frac{\\Omega^2}{\\Omega^2+\\Delta^2}\\sin^2\\left(\\frac{\\sqrt{\\Omega^2+\\Delta^2}}{2}t\\right)$$';
export const reply = cursorText => `Added the display-math equation under “${cursorText}” — the generalized Rabi formula from your slide.`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The text of a chat-completions message (a string or a parts array).
const textOf = m => typeof m?.content === 'string' ? m.content
  : Array.isArray(m?.content) ? m.content.filter(p => p.type === 'text').map(p => p.text).join('\n') : '';

// What the request tells the model.
export function readRequest(body) {
  const messages = body.messages || [];
  const all = messages.map(textOf).join('\n');
  const tools = (body.tools || []).map(t => t.function?.name).filter(Boolean);
  const page = all.match(/Gamma page ID:\s*([A-Za-z0-9_-]+)/)?.[1] || '';
  const cursor = all.match(/The user's cursor is on this note block[^\n]*\n- \[([A-Za-z0-9_-]+)\] ([^\n]*)/);
  const last = messages.filter(m => m.role === 'user').at(-1);
  const images = Array.isArray(last?.content) ? last.content.filter(p => p.type === 'image_url').map(p => p.image_url?.url || '') : [];
  return {
    stream: !!body.stream, model: body.model, tools, toolTurns: messages.filter(m => m.role === 'tool').length,
    toolResults: messages.filter(m => m.role === 'tool').map(textOf),
    pageId: page, cursorId: cursor?.[1] || '', cursorText: (cursor?.[2] || '').trim(),
    images: images.map(u => ({ type: u.slice(5, u.indexOf(';')), bytes: Math.round((u.length - u.indexOf(',') - 1) * 3 / 4) })),
    prompt: textOf(last).slice(-600),
  };
}

// `pace` (ms / chars): firstToken, argChunk + argMs (the tool call's
// arguments), afterTool, textChunk + textMs (the reply).
export function startModel({ port = 0, log = () => {}, pace = {} } = {}) {
  const P = { firstToken: 900, argChunk: 5, argMs: 26, afterTool: 650, textChunk: 4, textMs: 30, ...pace };
  const calls = [];
  const server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const url = req.url || '';
    if (req.method === 'GET' && url.startsWith('/v1/models')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ object: 'list', data: [{ id: MODEL, object: 'model', owned_by: 'scripted' }] }));
    }
    if (!(req.method === 'POST' && url.startsWith('/v1/chat/completions'))) { res.writeHead(404); return res.end(); }
    let body;
    try { body = JSON.parse(raw || '{}'); } catch { res.writeHead(400); return res.end(); }
    const seen = readRequest(body);
    const entry = { t: Date.now(), ...seen };
    calls.push(entry);
    log(`model: stream=${seen.stream} tools=${seen.tools.length} toolTurns=${seen.toolTurns} page=${seen.pageId || '-'} cursor=${seen.cursorId || '-'} images=${seen.images.length}`);
    if (!seen.stream) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ id: 'chatcmpl-test', object: 'chat.completion', model: MODEL,
        choices: [{ index: 0, message: { role: 'assistant', content: 'ok' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 12, completion_tokens: 1, total_tokens: 13 } }));
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const id = `chatcmpl-${Date.now().toString(36)}`;
    const chunk = (choices, extra = {}) => res.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', model: MODEL, choices, ...extra })}\n\n`);
    const send = (delta, finish = null) => chunk([{ index: 0, delta, finish_reason: finish }]);
    const done = usage => { chunk([], { usage }); res.write('data: [DONE]\n\n'); res.end(); };
    const t0 = Date.now();
    const streamText = async text => {
      send({ role: 'assistant', content: '' });
      for (let i = 0; i < text.length; i += P.textChunk) {
        send({ content: text.slice(i, i + P.textChunk) });
        await sleep(P.textMs);
      }
      send({}, 'stop');
      entry.reply = text; entry.replyMs = Date.now() - t0;
    };
    await sleep(seen.toolTurns ? P.afterTool : P.firstToken);
    const missing = [!seen.tools.includes('create_block') && 'the create_block tool', !seen.pageId && 'the page id',
      !seen.cursorId && 'the cursor block', !seen.images.length && 'the picture'].filter(Boolean);
    if (seen.toolTurns === 0 && !missing.length) {
      // The call: the ids first and the LaTeX last, so the preview can place the block.
      const args = JSON.stringify({ parent_id: seen.pageId, after_id: seen.cursorId, content: LATEX });
      send({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: `call_${Date.now().toString(36)}`, type: 'function', function: { name: 'create_block', arguments: '' } }] });
      for (let i = 0; i < args.length; i += P.argChunk) {
        send({ tool_calls: [{ index: 0, function: { arguments: args.slice(i, i + P.argChunk) } }] });
        await sleep(P.argMs);
      }
      send({}, 'tool_calls');
      entry.toolCall = { name: 'create_block', arguments: JSON.parse(args) };
      entry.callMs = Date.now() - t0;
      return done({ prompt_tokens: 3400, completion_tokens: 96, total_tokens: 3496 });
    }
    if (seen.toolTurns === 0) await streamText(`I could not add it: the request is missing ${missing.join(', ')}.`);
    else {
      const ok = seen.toolResults.some(r => /^ok\b/.test(r));
      const first = calls.find(c => c.toolTurns === 0 && c.cursorText);
      await streamText(ok ? reply(first?.cursorText || seen.cursorText) : `The edit did not go through: ${seen.toolResults.at(-1) || 'no result'}`);
    }
    return done({ prompt_tokens: 3600, completion_tokens: 40, total_tokens: 3640 });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({
      port: server.address().port, calls,
      close: () => new Promise(r => { server.closeAllConnections?.(); server.close(() => r()); }),
    }));
  });
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href.toLowerCase() === import.meta.url.toLowerCase()) {
  const m = await startModel({ log: s => console.error(s) });
  console.log(m.port);
}
