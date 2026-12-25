// What day Bella thinks it is, on an evening in Los Angeles: the same questions with the instructions as they were and as they are now,
// through the real code and the real models. The couple is made up; the clock is stopped at 8:20 PM on December 24.
globalThis.Deno = { env: { get: k => process.env[k] } }; if (!process.env.GEMINI_API_KEY) { console.log('no GEMINI_API_KEY'); process.exit(1); }
const { chatWithTools } = await import('../supabase/functions/_shared/gemini.ts');
const { systemPrompt, entriesBlock, todayIs, rightNow, whenSaid, onlyThanks, saysDone, TOOL_DECLARATIONS } = await import('../supabase/functions/_shared/agent.ts'), { validateReminder } = await import('../supabase/functions/_shared/actions.ts'), { formatOption } = await import('../supabase/functions/_shared/plans.ts');
const now = new Date('2026-12-25T04:20:00Z'), tz = 'America/Los_Angeles', about = { myName: 'Anna', partnerName: 'Tom', memories: [], dates: '(No saved dates.)' };
const row = { id: 'e', user_id: 'a', content: 'He saved me the last dumpling.', is_shared: false, created_at: '2026-12-25T04:10:00Z' };
const was = systemPrompt({ ...about, entries: '- 2026-12-25 Anna (you) [private: only you can see this]: He saved me the last dumpling.', today: '2026-12-24 (Thursday, time zone America/Los_Angeles)' });
const is = systemPrompt({ ...about, entries: entriesBlock([row], { a: 'Anna' }, 'a', tz, 40, now), today: todayIs(tz, now), now: rightNow(tz, now), reminders: '- tomorrow at 6:00 PM: buy flowers' });
const quiet = did => !did.includes('write_entry'), wrote = did => did.includes('write_entry');
const before = [{ role: 'user', parts: [{ text: 'remind me to buy flowers tomorrow at 6pm' }] }, { role: 'model', parts: [{ text: "I'll remind you tomorrow at 6." }] }], nothing = did => !did.length;
const ask = [['thanks!', nothing, before], ['ok great', nothing, before], ['what did I ask you to remind me about?', did => !did.includes('remind_me'), before], ['remind me at 7 tomorrow to call mom too', '2026-12-25T19:00', before], ['yes', wrote, [{ role: 'user', parts: [{ text: 'we just watched Past Lives and cried' }] }, { role: 'model', parts: [{ text: 'That ending stays with you. Want me to keep it in your journal?' }] }]]];
for (const [name, system, times] of [['as it is now', is, 6]]) {
  let good = 0, all = 0; const times2 = []; console.log(`\n=== ${name}`);
  for (const [say, want, past = []] of ask) for (let i = 0; i < times; i++) {
    let at = null; const did = []; const start = Date.now();
    const said = await chatWithTools({ system, contents: [...past, { role: 'user', parts: [{ text: say }] }], tools: TOOL_DECLARATIONS, claims: x => !onlyThanks(say) && saysDone(x), runTool: async (tool, args) => { did.push(tool); if (tool !== 'remind_me') return { ok: true, note: 'Done. Say so in a few words.' }; at = args.at; const r = validateReminder(args, tz, now); return r ? { ok: true, when: whenSaid(r.due_at, tz, now), note: 'Say when you will remind them, in a few words, the way a friend would.' } : { ok: false, error: 'Use a future local time as YYYY-MM-DDTHH:mm (within a year) and a short reminder.' }; } }).catch(e => `(${String(e).slice(0, 80)})`);
    const ok = typeof want === 'function' ? want(did, said) : typeof want === 'string' ? at?.startsWith(want) : want.test(said); all++; if (ok) good++; times2.push(Date.now() - start);
    console.log(`${ok ? 'ok  ' : 'NOT '} ${((Date.now() - start) / 1000).toFixed(1)}s ${say}${at ? ` [${at}]` : did.length ? ` [${did}]` : ''} -> ${String(said).replace(/\s+/g, ' ').slice(0, 170)}`); await new Promise(r => setTimeout(r, 7000));
  }
  times2.sort((a, b) => a - b); console.log(`${good} of ${all}; middle ${times2[times2.length >> 1]} ms, slowest ${times2.at(-1)} ms`);
}
