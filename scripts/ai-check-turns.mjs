// Bella's own turns, asked of the real quick model: what she says, which tools she reaches for, and how long it takes. The couple is made up.
import { readFileSync } from 'node:fs';
const KEY = process.env.GEMINI_API_KEY, API = 'https://generativelanguage.googleapis.com/v1beta'; if (!KEY) { console.log('no GEMINI_API_KEY'); process.exit(1); }
const { pool, turns } = JSON.parse(readFileSync(new URL('./ai-check-turns.json', import.meta.url))), only = process.env.ONLY ? new RegExp(process.env.ONLY) : /./;
const ask = async (m, body) => { const t = Date.now(); try { const r = await fetch(`${API}/models/${m}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body), signal: AbortSignal.timeout(40_000) }), j = await r.json().catch(() => null); return { status: r.status, j, ms: Date.now() - t }; } catch (e) { return { status: e.name, j: null, ms: Date.now() - t }; } };
const all = [];
for (const t of turns.filter(x => only.test(x.say))) {
  console.log(`\n>>> ${t.say}`);
  for (const [name, m, think] of [['quick', 'gemini-3.5-flash-lite', null], ...(/^(we had|book us|what should|我们异地)/.test(t.say) ? [['3.5', 'gemini-3.5-flash', 'LOW'], ['3.6', 'gemini-3.6-flash', 'LOW'], ['3.7', 'gemini-3.7-flash', 'LOW'], ['3.8', 'gemini-3.8-flash', 'LOW']] : [])]) {
    const r = await ask(m, { systemInstruction: { parts: [{ text: pool[t.system] }] }, contents: t.contents, tools: JSON.parse(pool[t.tools]), ...(t.mode ? { toolConfig: t.mode } : {}), generationConfig: { ...t.gen, ...(think ? { thinkingConfig: { thinkingLevel: think } } : {}) } });
    const ps = r.j?.candidates?.[0]?.content?.parts ?? [], said = ps.filter(p => p.text && !p.thought).map(p => p.text).join(''), did = ps.filter(p => p.functionCall).map(p => `${p.functionCall.name}(${JSON.stringify(p.functionCall.args)})`);
    all.push([name, r.ms]); console.log(`[${name}] ${r.status} ${(r.ms / 1000).toFixed(1)}s ${r.j?.usageMetadata?.promptTokenCount ?? ''}+${r.j?.usageMetadata?.candidatesTokenCount ?? ''}+${r.j?.usageMetadata?.thoughtsTokenCount ?? 0} ${r.j?.error?.message?.slice(0, 160) ?? ''}`); for (const d of did) console.log(`   does ${d}`); if (said) console.log(`   says ${said.replace(/\n/g, '\n        ')}`);
    await new Promise(ok => setTimeout(ok, 2200));
  }
}
for (const n of new Set(all.map(x => x[0]))) { const v = all.filter(x => x[0] === n).map(x => x[1]).sort((a, b) => a - b); console.log(`${n}: middle ${(v[v.length >> 1] / 1000).toFixed(1)}s, slowest ${(v.at(-1) / 1000).toFixed(1)}s`); }
