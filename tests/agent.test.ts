import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  visibleEntries, entriesBlock, occasionsBlock, systemPrompt, validateToolCall, theirWords, cleanReply, type EntryRow,
} from '../supabase/functions/_shared/agent.ts';

const ME = 'me', DAN = 'dan', STRANGER = 'x';
const rows: EntryRow[] = [
  { id: '1', user_id: ME, content: 'My shared entry', is_shared: true, created_at: '2026-10-10T10:00:00Z' },
  { id: '2', user_id: ME, content: 'My private entry', is_shared: false, created_at: '2026-10-11T10:00:00Z' },
  { id: '3', user_id: DAN, content: 'Dan shared this', is_shared: true, created_at: '2026-10-09T10:00:00Z' },
  { id: '4', user_id: DAN, content: 'DAN PRIVATE SECRET', is_shared: false, created_at: '2026-10-08T10:00:00Z' },
  { id: '5', user_id: DAN, content: 'Dan null-shared', is_shared: null, created_at: '2026-10-07T10:00:00Z' },
  { id: '6', user_id: STRANGER, content: 'stranger shared', is_shared: true, created_at: '2026-10-06T10:00:00Z' },
  { id: '7', user_id: ME, content: '{"firstMet":"x"}', is_shared: true, tags: ['system_facts'], created_at: '2026-10-05T10:00:00Z' },
  { id: '8', user_id: ME, content: '   ', is_shared: true, created_at: '2026-10-04T10:00:00Z' },
];

test("privacy: Belluh never sees a partner's private entries or strangers' entries", () => {
  const seen = visibleEntries(ME, [DAN], rows).map(r => r.id);
  assert.deepEqual(seen.sort(), ['1', '2', '3']);
  const block = entriesBlock(visibleEntries(ME, [DAN], rows), { me: 'Maya', dan: 'Dan' }, ME, 'UTC');
  assert.ok(!block.includes('DAN PRIVATE SECRET'));
  assert.ok(!block.includes('stranger'));
  assert.ok(!block.includes('firstMet'));
});

test("privacy: without a connection, none of the other person's entries are visible", () => {
  assert.deepEqual(visibleEntries(ME, [], rows).map(r => r.id).sort(), ['1', '2']);
});

test("the viewer's own private entries are labelled so Belluh won't pass them on", () => {
  const block = entriesBlock(visibleEntries(ME, [DAN], rows), { me: 'Maya', dan: 'Dan' }, ME, 'UTC');
  assert.match(block, /Maya \(you\) \[private: only you can see this\]: My private entry/);
  assert.match(block, /^- 2026-10-11/m, 'newest first');
  assert.match(block, /Dan: Dan shared this/);
});

test('system prompt carries memories, dates, privacy and safety rules', () => {
  const p = systemPrompt({
    myName: 'Maya', partnerName: 'Dan', memories: ['Dan needs ten minutes after work'],
    entries: '- e', dates: occasionsBlock([{ label: "Dan's birthday", month: 10, day: 20, year: null, repeats_yearly: true }], { y: 2026, m: 10, d: 12 }, 'UTC'),
    today: '2026-10-12',
  });
  assert.match(p, /Dan needs ten minutes after work/);
  assert.match(p, /Dan's birthday: October 20 \(in 8 days\)/);
  assert.match(p, /never a third person in the relationship/);
  assert.match(p, /can't see private entries/);
  assert.match(p, /988/);
});

test('tool calls from the model are validated', () => {
  assert.deepEqual(validateToolCall('remember_fact', { fact: '  Loves  rainy days ', said: 'i love  rain' }), { name: 'remember_fact', fact: 'Loves rainy days', said: 'i love rain' });
  // Word for word, whatever the commas and capitals, in any language; and never on the strength of nothing
  assert.ok(theirWords('dan needs time, after work', ['Please remember that Dan needs time after work.'])); assert.ok(theirWords('肩を貸してくれた', ['帰りの電車で、ずっと肩を 貸してくれた。']));
  for (const q of ['', 'ok', 'Dan wants a film camera']) assert.equal(theirWords(q, ['what should i get dan? like $80']), false, q);
  assert.equal(validateToolCall('remember_fact', { fact: '' }), null);
  assert.equal(validateToolCall('forget_memory', { query: 'a' }), null);
  assert.deepEqual(validateToolCall('save_date', { label: 'Anniversary', month: 6, day: 3, repeats_yearly: true }),
    { name: 'save_date', label: 'Anniversary', month: 6, day: 3, year: null, repeats_yearly: true });
  assert.equal(validateToolCall('save_date', { label: 'Bad', month: 2, day: 30, repeats_yearly: true }), null);
  assert.equal(validateToolCall('save_date', { label: 'Bad', month: 13, day: 1 }), null);
  assert.equal(validateToolCall('send_money', { amount: 5 }), null);
  assert.equal(validateToolCall('draft_note_to_partner', { text: 'I missed you today.' })?.name, 'draft_note_to_partner');
});

test('markdown is stripped from replies', () => {
  assert.equal(cleanReply('## Hey\n**Bold** and *soft* words\n\n\n\nEnd'), 'Hey\nBold and soft words\n\nEnd');
  // Belluh talks like a person: no list bullets, emoji, dashes, arrows, leaked tool output or pasted links
  assert.equal(cleanReply('Here are two ideas:\n- A film camera 📷\n• Poetry books ✨'), 'Here are two ideas:\nA film camera\nPoetry books');
  assert.equal(cleanReply('Saturday works — dinner at 7 → then a walk 💕'), 'Saturday works, dinner at 7, then a walk');
  assert.equal(cleanReply('Done. {"ok":true,"note":"The ideas are shown under your reply"}'), 'Done.');
  assert.equal(cleanReply('Book it [on OpenTable](https://www.opentable.com/s?x=1) or here: https://maps.google.com/x.'), 'Book it on OpenTable or here.');
  assert.equal(cleanReply('Belluh: Open 5–7pm · closes early'), 'Open 5 to 7pm, closes early');
  assert.equal(cleanReply('1. Call his mom\n2) Pick up the cake'), 'Call his mom\nPick up the cake');
  assert.equal(cleanReply('Use `code` and _this_ ~~not~~ here\n---\n> quoted'), 'Use code and this not here\n\nquoted');
  assert.equal(cleanReply('| Day | Plan |\n|---|---|\n| Sat | Ramen |'), 'Day, Plan\nSat, Ramen');
  // ordinary writing is left alone
  const plain = "Dan's birthday is in 12 days. He wrote that he misses shooting film, so I'd start there. Want me to find a table for Saturday at 7?";
  assert.equal(cleanReply(plain), plain);
  assert.equal(cleanReply('It costs $69 at Retrospekt, and ships in 2-3 days.'), 'It costs $69 at Retrospekt, and ships in 2-3 days.');
});

import { buildGeminiBody } from '../supabase/functions/_shared/proxy.ts';

test('AI proxy: converts SDK-style requests and rejects anything else', () => {
  const ok = buildGeminiBody({ model: 'gemini-3-flash-preview', contents: 'hello', config: { responseMimeType: 'application/json', responseSchema: { type: 'OBJECT' } } });
  assert.ok(!('error' in ok));
  if (!('error' in ok)) {
    assert.equal(ok.model, 'gemini-3.8-flash', 'the old preview name maps to the current model');
    assert.deepEqual((ok.body as any).contents, [{ role: 'user', parts: [{ text: 'hello' }] }]);
    assert.equal((ok.body as any).generationConfig.responseMimeType, 'application/json');
  }
  const audio = buildGeminiBody({ model: 'x', contents: { parts: [{ inlineData: { mimeType: 'audio/webm', data: 'AAA' } }, { text: 'Transcribe' }] } });
  assert.ok(!('error' in audio) && audio.model === 'gemini-3.8-flash', 'unknown models fall back to the default');
  assert.ok('error' in buildGeminiBody({ contents: { parts: [{ inlineData: { mimeType: 'application/pdf', data: 'x' } }] } }));
  assert.ok('error' in buildGeminiBody({ contents: { parts: [{ functionCall: {} }] } }));
  assert.ok('error' in buildGeminiBody({ contents: 'x'.repeat(70_000) }));
  assert.ok('error' in buildGeminiBody({ contents: 42 }));
});

import { hideUnansweredDaily, factsBlock, notesBlock, weeksBlock } from '../supabase/functions/_shared/agent.ts';

test("Belluh can't give away today's answer before you've answered", () => {
  const now = new Date('2026-10-13T15:00:00Z');
  const q = 'What made you smile today?';
  const rows: EntryRow[] = [
    { id: 'a', user_id: 'd', content: 'DAN ANSWER', title: q, is_shared: true, created_at: '2026-10-13T12:00:00Z' },
    { id: 'b', user_id: 'd', content: 'old answer', title: 'Old question', is_shared: true, created_at: '2026-10-01T12:00:00Z' },
    { id: 'c', user_id: 'd', content: 'plain entry', is_shared: true, created_at: '2026-10-13T12:00:00Z' },
  ];
  assert.deepEqual(hideUnansweredDaily('m', rows, now).map(r => r.id), ['b', 'c']);
  const mine: EntryRow = { id: 'm1', user_id: 'm', content: 'mine', title: q, is_shared: true, created_at: '2026-10-13T13:00:00Z' };
  assert.deepEqual(hideUnansweredDaily('m', [...rows, mine], now).map(r => r.id).sort(), ['a', 'b', 'c', 'm1']);
});

test('the couple\'s story, notes and past weeks reach Belluh', () => {
  const names = { m: 'Maya', d: 'Dan' };
  assert.match(factsBlock([{ id: 'f', user_id: 'm', content: 'Together since 2021. Met at a climbing gym.', is_shared: true, tags: ['system_facts'], created_at: '2026-01-01T00:00:00Z' }], names)!, /Maya wrote: Together since 2021/);
  assert.equal(factsBlock([], names), null);
  assert.match(notesBlock([{ from_user: 'm', to_user: 'd', body: 'Miss you', created_at: '2026-10-12T10:00:00Z' }], names, 'UTC')!, /Maya to Dan: Miss you/);
  assert.match(weeksBlock([{ week_start: '2026-10-04', action: 'Walk after dinner.', checkins: [{ name: 'Maya', status: 'done' }] }])!, /"Walk after dinner\." \(Maya did it\)/);
  const p = systemPrompt({ myName: 'Maya', partnerName: 'Dan', memories: [], entries: '', dates: '', today: '2026-10-13', facts: 'Together since 2021.', notes: null, pastWeeks: null });
  assert.match(p, /Their story, in their words\nTogether since 2021\./);
  assert.match(p, /Earlier weeks\n\(This is their first week/);
});

test('in-app Belluh can do everything WhatsApp can with dates', () => {
  assert.deepEqual(validateToolCall('forget_date', { query: "  Dan's birthday " }), { name: 'forget_date', query: "Dan's birthday" });
  assert.equal(validateToolCall('forget_date', { query: 'x' }), null);
  assert.deepEqual(validateToolCall('set_reminders', { on: false }), { name: 'set_reminders', on: false });
  assert.equal(validateToolCall('set_reminders', { on: 'no' }), null);
  const block = occasionsBlock([{ label: "Dan's birthday", month: 10, day: 20, year: null, repeats_yearly: true, mentioned_at: '2026-03-03T10:00:00Z', source: 'whatsapp' }], { y: 2026, m: 10, d: 13 }, 'UTC');
  assert.match(block, /Dan's birthday: October 20 \(in 7 days; they first told you on 2026-03-03 on WhatsApp\)/);
});

import { sharedBetween, usSystemPrompt } from '../supabase/functions/_shared/agent.ts';

test('Us thread: Belluh only gets what both of them can see', () => {
  const now = new Date('2026-10-14T20:00:00Z');
  const row = (id: string, user_id: string, content: string, extra: Record<string, unknown> = {}) => ({ id, user_id, content, is_shared: true, tags: [], created_at: '2026-10-14T12:00:00Z', ...extra }) as never;
  const rows = [
    row('1', 'm', 'Maya shared this'),
    row('2', 'm', 'MAYA PRIVATE', { is_shared: false }),
    row('3', 'd', 'DAN PRIVATE', { is_shared: false }),
    row('4', 'd', 'Dan answered the daily question', { title: 'Q today' }),
    row('5', 'e', 'Someone else entirely'),
    row('6', 'm', '{"firstMet":"2020-01-01"}', { tags: ['system_facts'] }),
  ];
  const out = sharedBetween('m', 'd', rows, now).map((r: any) => r.content);
  assert.deepEqual(out, ['Maya shared this'], "no private entries, no strangers, and Dan's daily answer waits for Maya's");
  const both = sharedBetween('m', 'd', [...rows, row('7', 'm', 'Maya answered too', { title: 'Q today' })], now).map((r: any) => r.content);
  assert.ok(both.includes('Dan answered the daily question') && both.includes('Maya answered too'), 'once both answer, both are in');

  const p = usSystemPrompt({ names: ['Maya', 'Dan'], today: '2026-10-14', facts: null, weekly: null, pastWeeks: null, plans: null, entries: '- Maya shared this' });
  assert.match(p, /three-way chat with Maya and Dan/);
  assert.match(p, /Both of them see everything you write here/);
  assert.match(p, /that stays private/);
});

test('Belluh never shows tool output: echoes are caught, ordinary sentences are not', async () => {
  const { looksLikeToolEcho } = await import('../supabase/functions/_shared/gemini.ts');
  const { naturalFallback } = await import('../supabase/functions/_shared/agent.ts');
  for (const bad of ['Done. ok: true, note: The order is ready', '{"ok":true}', 'status: done', 'private_guidance says', 'already_saved', 'Done. {"x":1}', 'ok=true'])
    assert.ok(looksLikeToolEcho(bad), bad);
  for (const good of ["Dinner's ready to order below. I went with pho.", 'One note: bring a jacket, it gets cold by the water.', "Okay, that's done.", "I'd say yes, the 7pm works."])
    assert.ok(!looksLikeToolEcho(good), good);
  assert.equal(naturalFallback(['remember_fact', 'find_table']), 'The page to book your table is right below, filled in. Whether it is free shows there.');
  assert.equal(naturalFallback([]), null);
});

test('Backup AI: Gemini tools and turns translate to the OpenAI format and back', async () => {
  const { toJsonSchema, toOpenAIMessages, fromOpenAIMessage, toOpenAITools } = await import('../supabase/functions/_shared/backups.ts');
  assert.deepEqual(toJsonSchema({ type: 'OBJECT', properties: { at: { type: 'STRING', nullable: true }, ideas: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['ideas'] }),
    { type: 'object', properties: { at: { type: ['string', 'null'] }, ideas: { type: 'array', items: { type: 'string' } } }, required: ['ideas'] });
  assert.equal(toOpenAITools([{ name: 'order_food', description: 'd', parameters: { type: 'OBJECT', properties: {} } }])[0].function.parameters.type, 'object');
  const msgs = toOpenAIMessages('sys', [
    { role: 'user', parts: [{ text: 'order us dinner' }] },
    { role: 'model', parts: [{ text: 'thinking', thought: true } as any, { functionCall: { name: 'order_food', args: { what: 'pho' } } }] },
    { role: 'user', parts: [{ functionResponse: { name: 'order_food', response: { status: 'done' } } } as any] },
  ]);
  assert.deepEqual(msgs.map(m => m.role), ['system', 'user', 'assistant', 'tool']);
  assert.equal(msgs[2].content, null, 'hidden thoughts are never sent on');
  assert.equal(msgs[3].tool_call_id, msgs[2].tool_calls[0].id);
  assert.deepEqual(fromOpenAIMessage({ content: null, tool_calls: [{ function: { name: 'order_food', arguments: '{"what":"pho"}' } }] }), { role: 'model', parts: [{ functionCall: { name: 'order_food', args: { what: 'pho' } } }] });
  assert.deepEqual(fromOpenAIMessage({ content: 'Hi', tool_calls: [{ function: { name: 'x', arguments: 'not json' } }] })?.parts, [{ text: 'Hi' }, { functionCall: { name: 'x', args: {} } }]);
  assert.equal(fromOpenAIMessage({ content: '  ' }), null);
});

import { dayOf, rightNow, todayIs, whenSaid } from '../supabase/functions/_shared/agent.ts';

test('the day is theirs, not London’s: an evening in Los Angeles isn’t tomorrow yet', () => {
  const now = new Date('2026-12-25T04:20:00Z'), LA = 'America/Los_Angeles';   // twenty past eight in the evening, on the 24th
  assert.equal(todayIs(LA, now), 'Thursday, December 24, 2026'); assert.equal(todayIs('Asia/Tokyo', now), 'Friday, December 25, 2026');
  assert.equal(rightNow(LA, now), "It's 8:20 PM on Thursday, December 24, 2026, where they are (America/Los_Angeles). In a tool, today is 2026-12-24 and tomorrow is 2026-12-25 (Friday). The days after: Saturday 2026-12-26, Sunday 2026-12-27, Monday 2026-12-28, Tuesday 2026-12-29, Wednesday 2026-12-30, Thursday 2026-12-31.");
  assert.match(rightNow('America/New_York', new Date('2027-01-01T04:59:00Z')), /today is 2026-12-31 and tomorrow is 2027-01-01 \(Friday\)/);
  assert.equal(dayOf('2026-12-25T04:10:00Z', LA, now), '2026-12-24 (today)'); assert.equal(dayOf('2026-12-24T03:00:00Z', LA, now), '2026-12-23 (yesterday)'); assert.equal(dayOf('2026-12-20T20:00:00Z', LA, now), '2026-12-20');
  assert.deepEqual(['2026-12-26T02:00:00Z', '2026-12-25T06:00:00Z', '2026-12-28T01:00:00Z', '2027-01-09T17:00:00Z'].map(x => whenSaid(x, LA, now).replace(/\u202f/g, ' ')), ['tomorrow at 6:00 PM', 'tonight at 10:00 PM', 'Sunday at 5:00 PM', 'Sat, Jan 9 at 9:00 AM']);
  const row: EntryRow = { id: 'e', user_id: ME, content: 'He saved me the last dumpling.', is_shared: false, created_at: '2026-12-25T04:10:00Z' };
  assert.match(entriesBlock([row], { me: 'Maya' }, ME, LA, 40, now), /^- 2026-12-24 \(today\) Maya \(you\)/);
  assert.match(notesBlock([{ from_user: 'm', to_user: 'd', body: 'Miss you', created_at: '2026-12-25T04:10:00Z' }], { m: 'Maya', d: 'Dan' }, LA, now)!, /^- 2026-12-24 \(today\) Maya to Dan/);
  assert.match(systemPrompt({ myName: 'Maya', partnerName: 'Dan', memories: [], entries: '- e', dates: '', today: todayIs(LA, now), now: rightNow(LA, now) }), /- e\n\nRight now\nIt's 8:20 PM/);
});

import { alike, onlyThanks, saysDone } from '../supabase/functions/_shared/agent.ts';

test('words that say something is done are told apart from an offer, in every language Belluh speaks', () => {
  // What the real models answered, word for word, on December 24, 2026
  for (const x of ['Saved that for you. It sounds like a sweet moment. Do you want to share it with Tom?', 'I will remind you tomorrow at 6.', 'I have that set for tomorrow at 6.', "I'll remind you tomorrow at 6.", 'You are all set, I will remind you to set the alarm tonight at 10.', 'Got it.', 'Saved.', 'Kept that in your journal.', "That's in your journal now. It sounds like a sweet moment.", "Done. I've added that to your journal for today.", 'I have set that reminder for you, so you will hear from me tonight at 10.', 'That one stays with you for a while. I saved that in your journal.', 'I set a reminder for Sunday at five.',
    '明日、12月25日の18時に花を買うリマインドを設定しました。何を買うか決めていますか。', '明日の18時にリマインドしますね。', '明日18時に花を買うこと、リマインドしておきますね。', '明日の18時に、花を買うようにお知らせするね。', '日記に残しておきました。', '내일 6시에 알려 드릴게요.', '일기에 저장했어요.', '已经帮你记下了。', '好的，明天6点我会提醒你。', 'C’est noté.', 'J’ai enregistré ça dans ton journal.', 'Je te le rappelle demain à 18 h.', 'Te lo ricordo domani alle 18.', 'Ho salvato tutto nel tuo diario.', 'Ich habe das in dein Tagebuch eingetragen.', 'Ich erinnere dich morgen um 18 Uhr.', 'Te lo recordaré mañana a las 6.', 'Listo. Está en tu diario.', 'Guardei no seu diário.', 'Vou te lembrar amanhã às 18h.']) assert.equal(saysDone(x), true, x);
  for (const x of ['That film leaves a mark on you. If you want to keep that feeling in your journal before the night is over, I can save those words for you.', 'Would you like me to keep this in your journal so you can find it later?', "That sounds like a pretty good way to start Christmas Eve. Do you want to jot that down in your journal so you don't forget it?", 'Oh, Anna! That is the best news. Congratulations to you both.', 'It is Thursday, December 24, Christmas Eve.', 'Hey. Merry Christmas Eve. What are you and Tom up to tonight?', 'He remembered. That is the whole thing, really.',
    'この気持ち、日記に残しておきませんか。', 'そうですね。きれいな夕焼けでしたね。', '일기에 남겨 둘까요?', '要不要我帮你记到日记里？', 'Tu veux que je le garde dans ton journal ?', 'Vuoi che lo tenga nel tuo diario?', 'Soll ich das für dich festhalten?', '¿Quieres que lo guarde en tu diario?', 'Quer que eu guarde isso no seu diário?']) assert.equal(saysDone(x), false, x);
  assert.ok(alike('buy flowers', 'Buy flowers for Tom')); assert.ok(alike('花を買う', '花を買うこと')); assert.ok(!alike('buy flowers', 'call his mom')); assert.ok(!alike('set the alarm', 'water the plants'));
});

test('thanks asks for nothing, and a yes or a second ask does', () => {
  for (const x of ['thanks!', 'Thank you so much 🥰', 'ok thanks', 'good night', 'perfect, thank you Bella', 'gracias', 'Merci beaucoup !', 'danke', 'grazie mille', 'obrigada', 'ありがとう', 'おやすみ', '고마워', '谢谢', '晚安']) assert.equal(onlyThanks(x), true, x);
  for (const x of ['yes', 'yes please', 'ok', 'perfect!', 'sí', '好', 'はい', 'thanks! and remind me at 7 to call mom', 'thanks, journal that', '谢谢，再提醒我七点打电话', 'he said thanks for the dumplings']) assert.equal(onlyThanks(x), false, x);
  assert.match(systemPrompt({ myName: 'Maya', partnerName: 'Dan', memories: [], entries: '', dates: '', today: '', reminders: '- tomorrow at 6:00 PM: buy flowers' }), /Reminders you've set for them \(done, and they still stand\)\n- tomorrow at 6:00 PM: buy flowers/);
});

import { cleanReply as cleaned, toHerself } from '../supabase/functions/_shared/agent.ts';
test('What she was told is never read out to them', () => {
  const leak = 'Always use their names (Maya and Dan). If they asked for a plan, include the day and time as part of the sentence. End with a question or next step if it moves things forward. 명동에서 고기집 몇 곳을 찾아봤어요.';
  assert.match(toHerself(leak)!, /^Always use their names/); assert.equal(cleaned(leak), '명동에서 고기집 몇 곳을 찾아봤어요.'); assert.equal(cleaned('I used find_spots for this. Lolo is open until nine.'), 'Lolo is open until nine.');
  // All of it was one, on the live site: then there's nothing left, and she has words for that
  assert.equal(cleaned("Do not mention tools. The user is in the Mission, SF. New Year's Day is a holiday, so bookings are tricky. Keep it brief."), ''); assert.equal(cleaned('Okay, the user wants ramen. I should recommend two. Lolo is open until nine, Dan.'), 'Lolo is open until nine, Dan.');
  assert.equal(cleaned('Lolo is open until nine, Dan. The user prefers short answers. No emojis. Keep it warm.'), 'Lolo is open until nine, Dan.');
  for (const t of ['If they ask, tell them the truth.', 'Keep your reply short and kind, and sleep on it.', 'Say sorry first. Then the rest.', 'Never go to bed angry, my grandmother said.', 'Use the good glasses tonight.', 'End with dessert at Lolo.', 'Always take the window seat.', 'Include Dan in this one.', 'Lolo, then a walk. Which one sounds like you two?', 'Keep it short and tell him you miss him.', 'Be warm with him tonight.', 'If they call, let it ring. You two have the evening.', 'Avoid the bridge at six, it crawls.',
    'I should mention they close at nine.', 'The note is on the fridge, where you left it.', 'The prompt was his idea.', 'Say hello in their language when you meet her parents.', 'Remember the person who introduced you two.', 'Keep the tools in the garage and the garage locked.', 'Use the emoji she always sends you.', 'Say hi to the couple from Lisbon.', 'Use their names when you toast them.', 'Write it in their language, they will love that.', 'The function starts at eight, so leave at seven.', 'So let me see if Lolo has a table.']) { assert.equal(toHerself(t), null, t); assert.equal(cleaned(t), t); }
});
