// Who answers, and how soon, when the best model is swamped (supabase/functions/_shared/gemini.ts). A fake Google on this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

const env: Record<string, string> = { GEMINI_API_KEY: 'test-key' };
(globalThis as any).Deno = { env: { get: (k: string) => env[k] } };
const { geminiFirst, chatWithTools, jsonAnswer, restFor, TALK, CALM } = await import('../supabase/functions/_shared/gemini.ts');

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
  assert.equal(got?.model, SPARE); assert.ok(Date.now() - t < 2200, `${Date.now() - t} ms`); assert.deepEqual(asked, [FAST, SPARE]);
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

test('an empty answer is a slip: the same one is asked once more, and somebody waiting is never told nothing for half a minute', async () => {
  const no = () => ({ status: 400 }); let n = 0; clear({ [FAST]: () => (n++ ? {} : { parts: [] }), [SPARE]: () => ({}) }); assert.equal((await geminiFirst(hello))?.model, FAST); assert.deepEqual(asked, [FAST, FAST]);
  n = 0; clear({ [FAST]: () => (n++ ? {} : { parts: [{ text: 'let me think', thought: true }] }) }); assert.equal((await geminiFirst(hello))?.model, FAST, 'thoughts alone are no answer');
  // Everybody says no at once: a moment later they're all asked again
  n = 0; clear({ [FAST]: no, [SPARE]: () => (n++ ? {} : no()), [BEST]: no, [OLD]: no }); const t = Date.now(); assert.equal((await geminiFirst(hello))?.model, SPARE); assert.ok(Date.now() - t < 1500, `${Date.now() - t} ms`);
});

test('how long one that said no is left alone depends on what it said', () => {
  const minute = '{"error":{"code":429,"details":[{"quotaId":"GenerateRequestsPerMinutePerProjectPerModel-FreeTier"},{"retryDelay": "23s"}]}}';
  assert.equal(restFor(429, minute), 23_000); assert.equal(restFor(429, minute.replace('PerMinute', 'PerDay')), 1800_000); assert.equal(restFor(429), 30_000); assert.equal(restFor(404), 3600_000); assert.equal(restFor(503), 180_000); assert.equal(restFor(400), 0);
});

test('she said it was done and it wasn’t: she’s told so, and does it; and if she only says it again, she’s given nothing but the tools', async () => {
  const set = { functionCall: { name: 'remind_me', args: { text: 'buy flowers', at: '2026-12-25T18:00' } } }, tools = [{ name: 'remind_me' }, { name: 'send_flowers' }], check = (said: string, ran: readonly string[]) => (!ran.length && /remind you/.test(said) ? { why: 'It says so, but no tool did it.', only: ['remind_me'] } : null);
  const go = async (stubborn: boolean, message = 'remind me to buy flowers tomorrow at 6') => {
    let ran = 0; clear({ [FAST]: b => {
      const last = b.contents.at(-1).parts, told = b.contents.filter((c: any) => /no tool did it/.test(c.parts[0]?.text ?? '')).length, only = b.toolConfig?.functionCallingConfig;
      if (last[0].functionResponse) return { parts: [{ text: 'I’ll remind you tomorrow at 6.' }] };
      if (only?.mode === 'ANY') { assert.deepEqual(only.allowedFunctionNames, ['remind_me'], 'only what’s for them alone'); return { parts: [set] }; }
      return { parts: told && !stubborn ? [set] : [{ text: 'I will remind you tomorrow at 6.' }] };
    } });
    const said = await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: message }] }], tools, check, runTool: async () => { ran++; return { ok: true }; } }); return [ran, said, asked.length];
  };
  assert.deepEqual(await go(false), [1, 'I’ll remind you tomorrow at 6.', 3]); assert.deepEqual(await go(true), [1, 'I’ll remind you tomorrow at 6.', 4]);
  // It was tried and didn't work: she can't say it did
  clear({ [FAST]: b => (b.contents.some((c: any) => /no tool did it/.test(c.parts[0]?.text ?? '')) ? { parts: [{ text: 'That day has passed. Which one did you mean?' }] } : b.contents.length === 1 ? { parts: [set] } : { parts: [{ text: 'I will remind you.' }] }) });
  assert.equal(await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: 'remind me yesterday' }] }], tools, check, runTool: async () => ({ ok: false, error: 'Use a future time.' }) }), 'That day has passed. Which one did you mean?');
  clear({ [FAST]: () => ({ parts: [{ text: 'What a night.' }] }) }); assert.equal(await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: 'we cried' }] }], tools, check, runTool: async () => ({ ok: true }) }), 'What a night.'); assert.equal(asked.length, 1, 'nobody is asked twice for an ordinary answer');
});

test('one that said no is left alone for a while, and when nobody can, it is said who said what', async () => {
  clear({ [FAST]: () => ({ status: 429 }), [SPARE]: () => ({ status: 503 }), [BEST]: () => ({ parts: [{ text: '{"yes":true}' }] }) });
  assert.deepEqual(await jsonAnswer('s', 'p', { type: 'OBJECT' }), { yes: true }); assert.deepEqual(asked, [FAST, SPARE, BEST]);
  asked = []; assert.deepEqual(await jsonAnswer('s', 'p', { type: 'OBJECT' }), { yes: true }); assert.deepEqual(asked, [BEST], 'straight to the one that can');
  clear({ [BEST]: () => ({ status: 503 }) }); const tried: number[] = [];
  assert.equal(await jsonAnswer('s', 'p', { type: 'OBJECT' }, [], { tried }), null); assert.deepEqual(tried, [503, 404]);
});

test('looks asked for together run together, what changes something runs in its turn, and each step is told', async () => {
  const call = (name: string, args = {}) => ({ functionCall: { name, args } }), order: string[] = [], steps: string[] = [];
  let n = 0; clear({ [FAST]: () => (n++ ? { parts: [{ text: 'Dry until two, and both of you are free on Tuesday.' }] } : { parts: [call('look_outside'), call('when_free'), call('remind_me')] }) });
  const t = Date.now(), said = await chatWithTools({
    system: 's', contents: [{ role: 'user', parts: [{ text: 'plan it' }] }], tools: [{ name: 'look_outside' }, { name: 'when_free' }, { name: 'remind_me' }], looks: new Set(['look_outside', 'when_free']),
    onStep: s => steps.push(`${s.name} ${s.state}`), runTool: async name => { order.push(`${name}+`); await new Promise(r => setTimeout(r, 120)); order.push(`${name}-`); return { ok: name !== 'when_free' }; },
  });
  assert.equal(said, 'Dry until two, and both of you are free on Tuesday.');
  assert.deepEqual(order.slice(0, 2), ['look_outside+', 'when_free+'], 'side by side'); assert.ok(Date.now() - t < 340);
  assert.ok(order.indexOf('remind_me+') > order.indexOf('look_outside-'), 'after the looks before it');
  assert.ok(steps.includes('look_outside done') && steps.includes('when_free failed') && steps.includes('remind_me done'));
});

test('a bigger job goes to the best model and gets more steps; a tool that breaks is a step that failed, not a turn that ended', async () => {
  const call = (name: string, args = {}) => ({ functionCall: { name, args } }); let steps = 0;
  clear({ [FAST]: () => ({ parts: [call('take_time', { goal: 'Saturday' })] }), [BEST]: () => (steps++ < 8 ? { parts: [call('find_spots', { what: `n${steps}` })] } : { parts: [{ text: 'It is all laid out.' }] }) });
  const ran: string[] = [], said = await chatWithTools({ system: 's', contents: [{ role: 'user', parts: [{ text: 'plan our saturday' }] }], tools: [{ name: 'take_time' }, { name: 'find_spots' }], deeper: 'take_time', ran, runTool: async (_n, a: any) => { if (a?.what === 'n3') throw new Error('the map is down'); return { ok: true }; } });
  assert.equal(said, 'It is all laid out.'); assert.equal(ran.filter(x => x === 'find_spots').length, 7);
});
