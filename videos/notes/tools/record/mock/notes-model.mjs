// A scripted OpenAI-compatible model for the notes film's AI takes (n3-latex,
// n4-dictate-edit, n5-transcribe). Only the model's words are scripted: it
// answers Gamma's tool loop over /v1/chat/completions (SSE, as a real
// compatible server streams) and its speech-to-text over
// /v1/audio/transcriptions; Gamma itself offers the tools, shows the approval
// card, makes the edit and writes the transcript.
//
// What it reads from a request, as a model would: the tools offered, the block
// ids in Gamma's context ("[<id>] …" outline lines), a note selection's label
// ("S1"), whether a picture of handwriting came with it. `script(seen)` picks
// the turn: { call: {name, args} } for a tool call, or { text } for a reply.
// Speech-to-text answers `dictation` as plain JSON, or `lecture` as
// verbose_json segments when Gamma asks for timestamps.
//
//   import { startModel } from './mock/notes-model.mjs'
import fs from 'node:fs';
import http from 'node:http';

export const MODEL = 'scripted-notes';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const textOf = m => typeof m?.content === 'string' ? m.content
  : Array.isArray(m?.content) ? m.content.filter(p => p.type === 'text').map(p => p.text).join('\n') : '';

export function readRequest(body) {
  const messages = body.messages || [];
  const all = messages.map(textOf).join('\n');
  const last = messages.filter(m => m.role === 'user').at(-1);
  const images = Array.isArray(last?.content) ? last.content.filter(p => p.type === 'image_url').length : 0;
  return {
    stream: !!body.stream, tools: (body.tools || []).map(t => t.function?.name).filter(Boolean),
    toolTurns: messages.filter(m => m.role === 'tool').length,
    toolResults: messages.filter(m => m.role === 'tool').map(textOf),
    ids: [...all.matchAll(/^\s*-?\s*\[([A-Za-z0-9_-]{8,16})\]\s*(.*)$/gm)].map(m => ({ id: m[1], text: m[2].slice(0, 120) })),
    selection: all.match(/\b(S\d+)\b[^\n]*\n?/)?.[1] || '',
    pageId: all.match(/Gamma page ID:\s*([A-Za-z0-9_-]+)/)?.[1] || '',
    images, prompt: textOf(last).slice(-400), all,
  };
}

// `pace`: firstToken, argChunk + argMs (a tool call's arguments), afterTool,
// textChunk + textMs (a reply); sttMs (a transcription's wait).
export function startModel({ script, dictation = '', lecture = [], log = () => {}, pace = {}, dump = '' } = {}) {
  const P = { firstToken: 700, argChunk: 6, argMs: 24, afterTool: 450, textChunk: 5, textMs: 26, sttMs: 600, ...pace };
  const calls = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const url = req.url || '';
    if (req.method === 'GET' && url.startsWith('/v1/models')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ object: 'list', data: [{ id: MODEL, object: 'model', owned_by: 'scripted' }, { id: 'whisper-1', object: 'model', owned_by: 'scripted' }] }));
    }
    if (req.method === 'POST' && url.startsWith('/v1/audio/transcriptions')) {
      const form = raw.toString('latin1');
      const verbose = /name="response_format"\r\n\r\nverbose_json/.test(form);
      const model = form.match(/name="model"\r\n\r\n([^\r]+)/)?.[1] || '';
      calls.push({ t: Date.now(), kind: 'stt', verbose, model, bytes: raw.length });
      log(`stt: model=${model} verbose=${verbose} bytes=${raw.length}`);
      await sleep(P.sttMs);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (verbose) return res.end(JSON.stringify({ text: lecture.map(s => s.text).join(' '), segments: lecture }));
      return res.end(JSON.stringify({ text: dictation }));
    }
    if (!(req.method === 'POST' && url.startsWith('/v1/chat/completions'))) { res.writeHead(404); return res.end(); }
    let body;
    try { body = JSON.parse(raw.toString('utf8') || '{}'); } catch { res.writeHead(400); return res.end(); }
    const seen = readRequest(body);
    if (dump) fs.appendFileSync(dump, JSON.stringify({ t: Date.now(), ...seen, all: seen.all.slice(-6000) }) + '\n');
    const entry = { t: Date.now(), kind: 'chat', ...seen, all: undefined };
    calls.push(entry);
    log(`model: stream=${seen.stream} tools=${seen.tools.length} toolTurns=${seen.toolTurns} ids=${seen.ids.length} sel=${seen.selection || '-'} images=${seen.images}`);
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
    await sleep(seen.toolTurns ? P.afterTool : P.firstToken);
    const turn = script(seen, calls) || { text: 'I could not tell what to do with this request.' };
    if (turn.call) {
      const args = JSON.stringify(turn.call.args);
      send({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: `call_${Date.now().toString(36)}`, type: 'function', function: { name: turn.call.name, arguments: '' } }] });
      for (let i = 0; i < args.length; i += P.argChunk) {
        send({ tool_calls: [{ index: 0, function: { arguments: args.slice(i, i + P.argChunk) } }] });
        await sleep(P.argMs);
      }
      send({}, 'tool_calls');
      entry.toolCall = turn.call;
      return done({ prompt_tokens: 3400, completion_tokens: 96, total_tokens: 3496 });
    }
    send({ role: 'assistant', content: '' });
    for (let i = 0; i < turn.text.length; i += P.textChunk) {
      send({ content: turn.text.slice(i, i + P.textChunk) });
      await sleep(P.textMs);
    }
    send({}, 'stop');
    entry.reply = turn.text;
    return done({ prompt_tokens: 3600, completion_tokens: 40, total_tokens: 3640 });
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({
      port: server.address().port, calls,
      close: () => new Promise(r => { server.closeAllConnections?.(); server.close(() => r()); }),
    }));
  });
}

// Connect Gamma to the scripted model, as Settings → AI → Other service does:
// an OpenAI-protocol entry at its address with its one chat model, tested.
export async function connectModel(account, model) {
  const key = `sk-scripted-${Math.random().toString(36).slice(2, 12)}`;
  const { providers } = await account.api('/api/ai/providers', { method: 'POST', body: { protocol: 'openai', name: '', api_key: key, base_url: `http://127.0.0.1:${model.port}`, models: MODEL } });
  const id = providers.at(-1).id;
  const test = await account.api(`/api/ai/providers/${encodeURIComponent(id)}/test`, { method: 'POST', body: {} });
  return { id, test };
}
