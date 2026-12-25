// ai-check.mjs: which of Google's models answer Belluh's key, how fast, and what they say when they don't. Prints model names,
// status codes and times, never the key or anything anyone wrote. Run by .github/workflows/ai-check.yml, or by hand with GEMINI_API_KEY.
import { readFileSync } from 'node:fs';
const KEY = process.env.GEMINI_API_KEY, API = 'https://generativelanguage.googleapis.com/v1beta'; if (!KEY) { console.log('no GEMINI_API_KEY'); process.exit(1); }
const ask = async (path, body, ms = 60_000) => { const t = Date.now(); try { const r = await fetch(`${API}/${path}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) }), j = await r.json().catch(() => null); return { status: r.status, j, ms: Date.now() - t }; } catch (e) { return { status: e.name, j: null, ms: Date.now() - t }; } };
const list = await ask('models?pageSize=400'), names = (list.j?.models ?? []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''));
console.log(`models this key sees: ${list.status}, ${names.length}`); console.log(names.filter(n => /flash|lite/.test(n) && !/image|tts|audio|live|robot|embed/.test(n)).join('  '));
const picture = readFileSync(new URL('../public/half/' + 'her-1120.webp', import.meta.url)).toString('base64');
const yes = { type: 'OBJECT', properties: { up: { type: 'BOOLEAN' }, why: { type: 'STRING', enum: ['fine', 'faces'] } }, required: ['up', 'why'] };
const words = { contents: [{ role: 'user', parts: [{ text: 'Say one warm sentence to a couple on day 1,243.' }] }], generationConfig: { maxOutputTokens: 2048 } };
const look = { systemInstruction: { parts: [{ text: 'You look at one picture and say whether it shows a human face. faces: it does not.' }] }, contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/webp', data: picture } }, { text: '{"names":["Maya","Dan"]}' }] }], generationConfig: { maxOutputTokens: 2048, responseMimeType: 'application/json', responseSchema: yes } };
const quotas = j => [...new Set((j?.error?.details ?? []).flatMap(d => (d.violations ?? []).map(v => `${v.quotaId ?? ''}=${v.quotaValue ?? ''}`)))].join(',');
for (const m of [...new Set(['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest', ...names.filter(n => /flash-lite$/.test(n))])]) {
  const out = []; for (const [k, b] of [['words', words], ['words', words], ['picture', look], ['picture', look], ['picture', look]]) { const r = await ask(`models/${m}:generateContent`, b), c = r.j?.candidates?.[0]; out.push(`${k} ${r.status}${r.j?.error ? ' ' + r.j.error.status + ' ' + quotas(r.j) : ` ${c?.finishReason ?? 'nothing'}`} ${(r.ms / 1000).toFixed(1)}s`); if (r.status === 404 || r.status === 429) break; }
  console.log(m.padEnd(28), out.join(' | '));
}
