// Who answers, and how soon, when the best model is swamped (supabase/functions/_shared/gemini.ts). A fake Google on this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

const env: Record<string, string> = { GEMINI_API_KEY: 'test-key' };
(globalThis as any).Deno = { env: { get: (k: string) => env[k] } };
const { geminiFirst, chatWithTools, jsonAnswer, TALK, CALM } = await import('../supabase/functions/_shared/gemini.ts');

const [FAST, SPARE, BEST, OLD] = TALK();
let does: Record<string, (body: any) => { after?: number; status?: number; parts?: any[] }> = {}, asked: string[] = [], bodies: any[] = [];
const google = http.createServer((req, res) => {
  let raw = ''; req.on('data', c => { raw += c; }); req.on('end', () => {
    const m = /models\/([^:]+)/.exec(req.url!)![1], body = JSON.parse(raw); asked.push(m); bodies.push(body);
    const { after = 0, status = 200, parts = [{ text: m }] } = (does[m] ?? (() => ({ status: 404 })))(body);
    setTimeout(() => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(status === 200 ? { candidates: [{ content: { role: 'model', parts } }] } : { error: { code: status } })); }, after);
  });
});
await new Promise<void>(r => google.listen(0, '127.0.0.1', r));
env.GEMINI_API_BASE = `http://127.0.0.1:${(google.address() as AddressInfo).port}`;
test.after(() => { google.closeAllConnections(); google.close(); });
const clear = (d: typeof does) => { does = d; asked = []; bodies = []; };
const hello = () => ({ contents: [] });

test('the quick one answers somebody who is waiting, and nobody else is asked', async () => {
  clear({ [FAST]: () => ({}), [SPARE]: () => ({}), [BEST]: () => ({}) });
  assert.equal((await geminiFirst(hello))?.model, FAST); assert.deepEqual(asked, [FAST]);
});

test('when nobody is waiting, the best one is asked first', async () => {
  clear({ [FAST]: () => ({}), [BEST]: () => ({}) });
  assert.deepEqual(CALM(), [BEST, FAST, SPARE, OLD]);
  assert.equal((await geminiFirst(hello, { calm: true }))?.model, BEST); assert.deepEqual(asked, [BEST]);
});

test('a silent one is not waited for: its sister is asked as well, and speaks first', async () => {
  clear({ [FAST]: () => ({ after: 9000 }), [SPARE]: () => ({}) });
  const t = Date.now(), got = await geminiFirst(hello);
  assert.equal(got?.model, SPARE); assert.ok(Date.now() - t < 4500, `${Date.now() - t} ms`); assert.deepEqual(asked, [FAST, SPARE]);
});

test('the turn goes on with whoever answered, and another one is never shown its private notes', async () => {
  const signed = { functionCall: { name: 'save', args: {} }, thoughtSignature: 'mine' };
  clear({ [FAST]: b => (b.contents.length === 1 ? { parts: [signed] } : { status: 400 }), [SPARE]: () => ({ parts: [{ text: 'All saved.' }] }) });
  assert.equal(await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: 'hi' }] }], tools: [], runTool: async () => ({ ok: true }) }), 'All saved.');
  assert.deepEqual(asked, [FAST, FAST, SPARE]);
  assert.equal(bodies[1].contents[1].parts[0].thoughtSignature, 'mine'); assert.equal(bodies[2].contents[1].parts[0].thoughtSignature, 'skip_thought_signature_validator');
});

test('what was just done isn’t done twice, however often a model asks', async () => {
  const call = (text: string) => ({ functionCall: { name: 'write_entry', args: { text } } }); let ran = 0;
  clear({ [FAST]: b => (b.toolConfig?.functionCallingConfig?.mode === 'NONE' ? { parts: [{ text: 'It’s in your journal, just for you.' }] } : { parts: [call(b.contents.length === 1 ? 'We made dumplings.' : 'we made dumplings')] }) });
  assert.equal(await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: 'journal this' }] }], tools: [], runTool: async () => { ran++; return { ok: true }; } }), 'It’s in your journal, just for you.'); assert.equal(ran, 1);
});

test('one that said no is left alone for a while, and when nobody can, it is said who said what', async () => {
  clear({ [FAST]: () => ({ status: 429 }), [SPARE]: () => ({ status: 503 }), [BEST]: () => ({ parts: [{ text: '{"yes":true}' }] }) });
  assert.deepEqual(await jsonAnswer('s', 'p', { type: 'OBJECT' }), { yes: true }); assert.deepEqual(asked, [FAST, SPARE, BEST]);
  asked = []; assert.deepEqual(await jsonAnswer('s', 'p', { type: 'OBJECT' }), { yes: true }); assert.deepEqual(asked, [BEST], 'straight to the one that can');
  clear({ [BEST]: () => ({ status: 503 }) }); const tried: number[] = [];
  assert.equal(await jsonAnswer('s', 'p', { type: 'OBJECT' }, [], { tried }), null); assert.deepEqual(tried, [503, 404]);
});
