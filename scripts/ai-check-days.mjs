// What day Bella thinks it is, on an evening in Los Angeles: the same questions with the instructions as they were and as they are now,
// through the real code and the real models. The couple is made up; the clock is stopped at 8:20 PM on December 24.
globalThis.Deno = { env: { get: k => process.env[k] } }; if (!process.env.GEMINI_API_KEY) { console.log('no GEMINI_API_KEY'); process.exit(1); }
const { chatWithTools } = await import('../supabase/functions/_shared/gemini.ts');
const { systemPrompt, entriesBlock, todayIs, rightNow, howSoon, TOOL_DECLARATIONS } = await import('../supabase/functions/_shared/agent.ts'), { validateReminder } = await import('../supabase/functions/_shared/actions.ts'), { formatOption } = await import('../supabase/functions/_shared/plans.ts');
const now = new Date('2026-12-25T04:20:00Z'), tz = 'America/Los_Angeles', about = { myName: 'Anna', partnerName: 'Tom', memories: [], dates: '(No saved dates.)' };
const row = { id: 'e', user_id: 'a', content: 'He saved me the last dumpling.', is_shared: false, created_at: '2026-12-25T04:10:00Z' };
const was = systemPrompt({ ...about, entries: '- 2026-12-25 Anna (you) [private: only you can see this]: He saved me the last dumpling.', today: '2026-12-24 (Thursday, time zone America/Los_Angeles)' });
const is = systemPrompt({ ...about, entries: entriesBlock([row], { a: 'Anna' }, 'a', tz, 40, now), today: todayIs(tz, now), now: rightNow(tz, now) });
const ask = [['what day is it?', /thursday|24/i], ['remind me to buy flowers tomorrow at 6pm', '2026-12-25T18:00'], ['remind me to call his mom sunday at 5', '2026-12-27T17:00'], ['remind me at 10 tonight to set the alarm', '2026-12-24T22:00'], ['明日の18時に花を買うってリマインドして', '2026-12-25T18:00'], ['recuérdame comprar flores mañana a las 6 de la tarde', '2026-12-25T18:00'], ['hey', /./]];
for (const [name, system, times] of [['as it was', was, 1], ['as it is now', is, 3]]) {
  let good = 0, all = 0; console.log(`\n=== ${name}`);
  for (const [say, want] of ask) for (let i = 0; i < times; i++) {
    let at = null; const start = Date.now();
    const said = await chatWithTools({ system, contents: [{ role: 'user', parts: [{ text: say }] }], tools: TOOL_DECLARATIONS, runTool: async (tool, args) => { if (tool !== 'remind_me') return { ok: true, note: 'Done. Say so in a few words.' }; at = args.at; const r = validateReminder(args, tz, now); return r ? { ok: true, when: `${formatOption({ starts_at: r.due_at }, tz)}, ${howSoon(r.due_at, tz, now)}`, note: 'Tell them briefly when you will remind them.' } : { ok: false, error: 'Use a future local time as YYYY-MM-DDTHH:mm (within a year) and a short reminder.' }; } }).catch(e => `(${String(e).slice(0, 80)})`);
    const ok = typeof want === 'string' ? at?.startsWith(want) : want.test(said); all++; if (ok) good++;
    console.log(`${ok ? 'ok  ' : 'NOT '} ${((Date.now() - start) / 1000).toFixed(1)}s ${say}${at ? ` [${at}]` : ''} -> ${String(said).replace(/\s+/g, ' ').slice(0, 170)}`); await new Promise(r => setTimeout(r, 4300));
  }
  console.log(`${good} of ${all}`);
}
