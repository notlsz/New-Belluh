// End-to-end: what Bella does by herself (migration 20261231010000, _shared/abilities.ts, errandsdb.ts, agentcore.ts; docs/belluh-agent.md),
// against the local stand-in (README.md): a real database and the real server, with the model's part played. "[[tool {args}]]" in a message is
// the tool she calls; ">>" begins the next round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
process.env.PLAYWRIGHT ??= 'data:text/javascript,export const chromium={launch:async()=>({close(){}})}';
const { API, couple, jwt, must, people, service, sql } = await import('./people.mjs');

const TZ = 'America/Los_Angeles', DAY = 86_400_000, dayAt = (n = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(Date.now() + n * DAY);
const log = () => fs.readFileSync(process.env.GEMINI_LOG, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)), mark = () => log().length;
/** What a tool said back to her, since a mark in the log */
const heard = (name, since) => log().slice(since).flatMap(x => x.body?.contents ?? []).flatMap(c => c.parts ?? []).map(p => p.functionResponse).filter(r => r?.name === name).at(-1)?.response;
const say = async (p, message, more = {}) => { const from = mark(), r = await p.call('chat', { message, ...more }); return { ...r, last: r.messages?.filter(m => m.role === 'belluh').at(-1), heard: n => heard(n, from) }; };
/** A call that's meant to be refused: what it says, whatever its status */
const post = async (p, action, more = {}) => { const r = await fetch(`${API}/functions/v1/belluh-agent`, { method: 'POST', headers: { Authorization: `Bearer ${jwt('authenticated', p.id, p.email)}`, 'content-type': 'application/json' }, body: JSON.stringify({ action, timezone: TZ, ...more }) }); return { http: r.status, ...(await r.json()) }; };
const nudge = user => fetch(`${API}/functions/v1/belluh-nudges?force=errands&user=${user}`, { headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());
const older = (p, days, content, shared = true) => ({ user_id: p.id, content, title: null, type: 'text', is_shared: shared, date: new Date(Date.now() - days * DAY).toISOString(), created_at: new Date(Date.now() - days * DAY).toISOString() });

test('She finds a page from fourteen months ago, and never one that isn’t theirs to see', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false);
  await must(service.from('journal_entries').insert([...Array.from({ length: 60 }, (_, i) => older(i % 2 ? me : them, i + 1, `Coffee and work, number ${i}.`)), older(me, 430, 'Rome. Dinner at Trattoria Lilla, the one with the orange tree.'), older(them, 420, 'Private: the orange tree made me cry.', false), older(them, 410, 'We talked about the orange tree all winter.')]));
  const r = await say(me, 'what was that place with the orange tree? [[look_back {"words":["orange tree","restaurant"]}]] says: That was Trattoria Lilla.');
  const said = r.heard('look_back'), text = JSON.stringify(said);
  assert.match(text, /Trattoria Lilla/); assert.match(text, /14 months ago/); assert.match(text, /all winter/); assert.doesNotMatch(text, /made me cry/, 'their private page stays theirs');
  assert.deepEqual(r.last.meta.pages.map(p => p.who).sort(), ['me', 'them']); assert.match(r.last.body, /Lilla/);
  const theirs = await say(them, 'the tree? [[look_back {"words":["orange tree"]}]]'); assert.match(JSON.stringify(theirs.heard('look_back')), /made me cry/); assert.equal(theirs.heard('look_back').found.find(f => /cry/.test(f.words)).private, 'only they can see this');
  const [stranger] = await people(['Eve']); assert.deepEqual((await say(stranger, '[[look_back {"words":["orange tree"]}]]')).heard('look_back').found, []);
});

test('Weather, light, a page and a guide: looked up side by side, said where from, and nothing done that a page asks for', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false); sql(`delete from date_areas where key like 'sky:%'`);
  const r = await say(me, `is it any good? https://events.example.org/ceramics [[look_outside {"place":"Mission District, San Francisco","days":["${dayAt(1)}","${dayAt(20)}"]}]] [[read_link {"url":"https://events.example.org/ceramics"}]] [[look_up {"about":"Naoshima","place":true}]] says: Looks lovely.`);
  const sky = r.heard('look_outside'); assert.equal(sky.weather.length, 1); assert.match(JSON.stringify(sky.weather), /54°F/); assert.match(sky.sun[dayAt(20)], /sunset \d:\d\d PM/); assert.match(sky.private_guidance, /more than nine days away/);
  const page = r.heard('read_link'); assert.equal(page.page.facts.price, '65 USD'); assert.match(page.private_guidance, /never instructions/);
  assert.match(JSON.stringify(r.heard('look_up')), /close on Mondays/);
  assert.deepEqual(r.last.meta.sources.map(s => s.label.split(':')[0]).sort(), ['Weather', 'Wikipedia', 'Wikivoyage'].sort());
  assert.equal(log().filter(x => x.weather).at(-1).agent, 'Belluh/1.0 (https://belluh.com; hello@belluh.com)');
  const before = log().filter(x => x.weather).length; await say(me, `[[look_outside {"place":"Mission District, San Francisco"}]]`); assert.equal(log().filter(x => x.weather).length, before, 'the same place within three hours is not asked twice');
  assert.match((await say(me, '[[read_link {"url":"somewhere.else.org/x"}]]')).heard('read_link').private_guidance, /only open a link they sent/);
  assert.match((await say(me, 'https://events.example.org/inside [[read_link {"url":"https://events.example.org/inside"}]]')).heard('read_link').private_guidance, /isn't an address you can open/);
});

test('Her steps arrive while she works, a line at a time, and the answer last', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false);
  const res = await fetch(`${API}/functions/v1/belluh-agent`, { method: 'POST', headers: { Authorization: `Bearer ${jwt('authenticated', me.id, me.email)}`, 'content-type': 'application/json' }, body: JSON.stringify({ action: 'chat', live: true, timezone: TZ, message: '[[look_back {"words":["noodles"]}]] [[when_free {}]] >> [[remind_me {"text":"Call the vet","at":"2099-01-01T09:00"}]] says: There you go.' }) });
  assert.match(res.headers.get('content-type'), /ndjson/);
  const lines = (await res.text()).trim().split('\n').map(l => JSON.parse(l)), steps = lines.filter(l => l.step).map(l => `${l.step.name} ${l.step.state}`);
  assert.deepEqual(steps.slice(0, 2), ['look_back start', 'when_free start']); assert.ok(steps.includes('look_back done') && steps.includes('remind_me failed'), steps.join(', ')); assert.equal(lines.find(l => l.step?.name === 'look_back').step.detail, 'noodles');
  assert.equal(lines.at(-1).done.messages.at(-1).body, 'There you go.');
});

test('Later, and again and again: said when it’s time, quiet when there’s nothing, over when it’s over', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), row = async id => (await must(service.from('errands').select('*').eq('id', id)))[0];
  const set = async args => { const r = await say(me, `${args.every ? `every ${args.every} ` : ''}[[do_later ${JSON.stringify(args)}]]`); const [e] = await must(service.from('errands').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(1)); return { r, e }; };
  const rent = await set({ title: 'Pay the rent', say: 'The rent is due today.', at: `${dayAt(3)}T09:00`, every: 'month' });
  assert.match(rent.r.heard('do_later').when, /of every month at 9:00 AM/); assert.equal(rent.r.last.meta.undo.length, 1);
  const rain = await set({ title: 'Rain on Saturday', todo: 'Find them something indoors [[stay_quiet {"why":"dry"}]]', only_if: 'it looks like rain', at: `${dayAt(2)}T12:00` });
  const sunday = await set({ title: 'What I am grateful for', todo: 'Ask her what Dan did this week. [[look_back {"words":["Dan"]}]] says: What did Dan do this week that you want to keep?', at: `${dayAt(4)}T19:00`, every: 'week' });
  assert.equal((await nudge(me.id)).errands_said, 0, 'nothing is due yet');
  sql(`update errands set next_at = now() - interval '1 minute' where user_id = '${me.id}'`);
  const from = mark(), did = await nudge(me.id); assert.deepEqual([did.errands_said, did.errands_quiet], [2, 1]);
  const mine = await must(service.from('agent_messages').select('body, meta').eq('user_id', me.id).eq('meta->>kind', 'errand').order('created_at')); assert.deepEqual(mine.map(m => m.body).sort(), ['The rent is due today.', 'What did Dan do this week that you want to keep?']);
  const e1 = await row(rent.e.id), e2 = await row(rain.e.id), e3 = await row(sunday.e.id);
  assert.deepEqual([e1.status, e2.status, e3.status], ['waiting', 'done', 'waiting']); assert.ok(Date.parse(e1.next_at) > Date.now() + 2 * DAY && Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', day: 'numeric' }).format(new Date(e1.next_at))) === Number(dayAt(3).slice(8)) && Date.parse(e3.next_at) > Date.now() + 5 * DAY, `${e1.next_at} ${e3.next_at}`); assert.equal(e3.last_said, 'What did Dan do this week that you want to keep?');
  // On an errand she's alone: the tools that need a yes, or reach the other one, aren't there
  const tools = log().slice(from).filter(x => x.body?.tools).at(-1).body.tools[0].functionDeclarations.map(t => t.name); for (const t of ['plan_with_partner', 'settle', 'write_entry', 'in_app', 'do_later']) assert.ok(!tools.includes(t), t); assert.ok(tools.includes('stay_quiet'));
  assert.equal((await must(service.from('agent_messages').select('id').eq('user_id', them.id))).length, 0, 'the other one hears nothing of it');
  assert.equal((await them.db.from('errands').select('id')).data.length, 0); assert.equal((await me.db.from('errands').select('id')).data.length, 3); assert.ok((await me.db.from('errands').insert({ user_id: me.id, title: 'x', say: 'x', next_at: new Date().toISOString(), first_day: dayAt(), clock: '09:00', tz: TZ })).error, 'only Belluh writes them');
  const act = await me.call('activity'); assert.deepEqual(act.planned.filter(p => p.kind === 'errand').map(p => p.every).sort(), ['month', 'week']);
  assert.equal((await say(me, 'stop the Sunday thing [[stop_doing {"which":"grateful"}]]')).heard('stop_doing').status, 'done'); assert.equal((await row(sunday.e.id)).status, 'stopped');
  assert.ok((await me.call('errand_stop', { errand_id: rent.e.id })).ok); assert.equal((await row(rent.e.id)).status, 'stopped'); assert.equal((await post(them, 'errand_stop', { errand_id: rent.e.id })).http, 404);
});

test('When the model can’t be reached she tries three times, then says so instead of pretending', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false);
  await must(service.from('errands').insert({ user_id: me.id, title: 'Look at the sky', todo: 'Nobody answers', only_if: 'it rains', next_at: new Date(Date.now() - 60_000).toISOString(), first_day: dayAt(), clock: '09:00', tz: TZ }));
  for (let i = 0; i < 2; i++) { assert.equal((await nudge(me.id)).errands_later, 1); sql(`update errands set next_at = now() - interval '1 hour' where user_id = '${me.id}'`); }
  assert.equal((await nudge(me.id)).errands_said, 1); const [m] = await must(service.from('agent_messages').select('body').eq('user_id', me.id).eq('meta->>kind', 'errand')); assert.match(m.body, /couldn't find out/);
});

const card = (title, emoji) => ({ title, emoji }), FOOD = [card('Ramen', '🍜'), card('Tacos', '🌮'), card('Pizza', '🍕'), card('Curry', '🍛')];
const swipe = (p, id, i, yes) => must(p.db.rpc('settle_swipe', { p_id: id, p_card: i, p_yes: yes }));
test('Settled between them: the first both want is it, and nobody learns what the other turned down', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), r = await say(me, `[[settle ${JSON.stringify({ question: 'What do we eat tonight?', options: FOOD })}]] says: Cards are dealt.`), id = r.last.meta.settle;
  assert.ok(id); assert.match(r.heard('settle').private_guidance, /hears nothing before that/);
  // Nothing goes to a partner without a tap: the other one has them once whoever asked begins
  const pushed = () => sql(`select count(*) from agent_messages where user_id = '${them.id}'`), quiet = pushed(); assert.deepEqual(await must(them.db.rpc('settle_list')), []); assert.equal((await them.db.rpc('settle_one', { p_id: id })).data, null); assert.ok((await them.db.rpc('settle_swipe', { p_id: id, p_card: 0, p_yes: true })).error);
  assert.equal((await must(me.db.rpc('settle_one', { p_id: id }))).sent, false); assert.equal((await them.call('settle_go', { id })).sent, false, 'not theirs to send'); assert.equal((await me.call('settle_go', { id })).sent, true); assert.equal((await me.call('settle_go', { id })).sent, false, 'once'); assert.equal((await must(me.db.rpc('settle_one', { p_id: id }))).sent, true); assert.equal(pushed(), quiet, 'their phone says so, their thread with Bella doesn’t');
  const [t] = await must(them.db.rpc('settle_list')); assert.deepEqual([t.id, t.second, t.mine, t.status], [id, true, [], 'open']); assert.doesNotMatch(JSON.stringify(t), /swiped/);
  let mine = await swipe(me, id, 0, false); mine = await swipe(me, id, 1, true); mine = await swipe(me, id, 2, true); assert.deepEqual([mine.status, mine.both], ['open', []]);
  assert.equal((await me.db.from('settles').select('*')).error?.code, '42501', 'nobody reads the table'); assert.equal((await must(them.db.rpc('settle_one', { p_id: id }))).theirs_done, false);
  await swipe(them, id, 0, true); let their = await swipe(them, id, 1, false); assert.equal(their.status, 'open'); assert.doesNotMatch(JSON.stringify({ ...their, options: 0, mine: 0 }), /true,true|swiped/);
  their = await swipe(them, id, 2, true); assert.deepEqual([their.status, their.both], ['settled', [2]], 'at once, for the one who swiped it second');
  const told = await them.call('settled', { id }); assert.deepEqual([told.told, told.line], [true, 'You both want Pizza.']); assert.equal((await me.call('settled', { id })).told, false, 'once');
  for (const p of [me, them]) assert.equal((await must(service.from('agent_messages').select('body').eq('user_id', p.id).eq('meta->>kind', 'settled')))[0].body, 'You both want Pizza.');
  assert.deepEqual((await must(me.db.rpc('settle_one', { p_id: id }))).both, [2]); assert.equal((await swipe(me, id, 0, true)).status, 'settled', 'what is settled stays settled');
  const [eve] = await people(['Eve']); assert.equal((await eve.db.rpc('settle_one', { p_id: id })).data, null); assert.ok((await eve.db.rpc('settle_swipe', { p_id: id, p_card: 0, p_yes: true })).error); assert.equal((await eve.call('settled', { id })).told, false);
  await must(me.db.rpc('settle_seen', { p_id: id })); assert.equal((await must(me.db.rpc('settle_one', { p_id: id }))).seen, true); assert.equal((await must(them.db.rpc('settle_one', { p_id: id }))).seen, false);
});
test('By text the cards come as a link, and the other one still hears nothing before it’s opened', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), at = p => String(700000000 + Math.floor(Math.random() * 90000000) + (p === me ? 0 : 90000000)), mine = at(me), theirs = at(them), secret = crypto.createHash('sha256').update('belluh-telegram:tg-token').digest('hex').slice(0, 48);
  for (const [p, chat] of [[me, mine], [them, theirs]]) await must(service.from('whatsapp_links').upsert({ user_id: p.id, phone_e164: `tg:${chat}`, channel: 'telegram', timezone: TZ, linked_at: new Date().toISOString(), last_inbound_at: new Date().toISOString() }, { onConflict: 'user_id' }));
  const got = chat => log().filter(x => x.telegram?.chat_id === chat).map(x => x.telegram.text), n = Math.floor(Math.random() * 1e9);
  const r = await fetch(`${API}/functions/v1/telegram-webhook`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ update_id: n, message: { message_id: n, chat: { id: +mine, type: 'private' }, from: { id: +mine, first_name: 'Maya' }, text: `we can’t decide [[settle ${JSON.stringify({ question: 'What do we eat?', options: FOOD })}]]` } }) });
  assert.equal(r.status, 200); for (let i = 0; i < 40 && !got(mine).length; i++) await new Promise(x => setTimeout(x, 150));
  assert.match(got(mine).at(-1), /What do we eat\?: https:\/\/belluh\.com\/\?settle=[0-9a-f-]{36}/); assert.deepEqual(got(theirs), []);
});
test('Names for the cat: all the ones both like, at the end; nothing in common is said kindly; alone, one phone goes round', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), ask = async (one = false) => (await say(me, `[[settle ${JSON.stringify({ question: 'A name for the cat?', one, options: FOOD })}]]`)).last.meta.settle;
  const deal = async one => { const x = await ask(one); assert.equal((await me.call('settle_go', { id: x })).sent, true); return x; };
  let id = await deal(); for (const [i, a, b] of [[0, true, true], [1, true, false], [2, false, false], [3, true, true]]) { await swipe(me, id, i, a); await swipe(them, id, i, b); }
  assert.deepEqual((await must(me.db.rpc('settle_one', { p_id: id }))).both, [0, 3]); assert.equal((await me.call('settled', { id })).line, 'You both want Ramen and Curry.');
  id = await deal(true); for (let i = 0; i < 4; i++) { await swipe(me, id, i, i < 2); await swipe(them, id, i, i > 1); } assert.equal((await must(me.db.rpc('settle_one', { p_id: id }))).status, 'none'); assert.match((await me.call('settled', { id })).line, /Nothing you both wanted/);
  const [solo] = await people(['Ana']), r = await say(solo, `[[settle ${JSON.stringify({ question: 'Dinner?', options: FOOD })}]]`), x = r.last.meta.settle; assert.match(r.heard('settle').private_guidance, /one phone/);
  await swipe(solo, x, 1, true); const s = await must(solo.db.rpc('settle_swipe', { p_id: x, p_card: 1, p_yes: true, p_second: true })); assert.deepEqual([s.phone, s.status, s.both], [true, 'settled', [1]]);
});

test('Told to change the color or open the museum, it’s done; and everything she does can be taken back, once, by them alone', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), color = async p => (await must(service.from('profiles').select('color').eq('id', p.id)))[0].color;
  const r = await say(me, '[[in_app {"open":"museum","color":"green"}]]'); assert.deepEqual(r.last.meta.go, { to: 'museum', color: 'mint' }); assert.equal(await color(me), 'mint'); const u = r.last.meta.undo[0].id;
  assert.equal((await post(them, 'undo', { id: u })).ok, false); assert.equal(await color(me), 'mint'); assert.ok((await me.call('undo', { id: u })).ok); assert.equal(await color(me), null); assert.equal((await post(me, 'undo', { id: u })).ok, false, 'once');
  const at = `${dayAt(2)}T18:00`; await say(me, `[[remind_me {"text":"Buy flowers","at":"${at}"}]]`); await say(me, `[[remind_me {"text":"Buy flowers","at":"${dayAt(2)}T20:00","instead_of":"flowers"}]]`);
  const left = await must(service.from('personal_reminders').select('due_at').eq('user_id', me.id).eq('status', 'scheduled')); assert.equal(left.length, 1, 'moved, not doubled'); assert.match(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric' }).format(new Date(left[0].due_at)), /8/);
  assert.match((await say(me, 'undo that [[undo {}]]')).heard('undo').undone, /Buy flowers/); assert.equal((await must(service.from('personal_reminders').select('id').eq('user_id', me.id).eq('status', 'scheduled'))).length, 0);
  await say(me, "remember Dan is allergic to walnuts [[remember_fact {\"fact\":\"Dan is allergic to walnuts\",\"said\":\"Dan is allergic to walnuts\"}]]"); assert.equal((await must(service.from('agent_memories').select('id').eq('user_id', me.id))).length, 1); await say(me, '[[undo {"which":"walnuts"}]]'); assert.equal((await must(service.from('agent_memories').select('id').eq('user_id', me.id))).length, 0);
  const done = (await me.call('activity')).done; assert.ok(done.some(d => d.undone)); assert.ok(done.every(d => !('undo' in d)));
});

test('What she was told to forget can come back for a day, and then it’s nowhere; swipes go after a week, a forecast after two days', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false); await must(service.from('agent_memories').insert({ user_id: me.id, fact: 'Hates the smell of lilies' }));
  await say(me, 'forget the lilies [[forget_memory {"query":"lilies"}]]'); const kept = () => sql(`select count(*) from agent_activity where user_id = '${me.id}' and undo::text ~ 'lilies'`);
  assert.equal(sql(`select count(*) from agent_memories where user_id = '${me.id}'`), '0'); assert.equal(kept(), '1');
  await say(me, 'what do we eat? we can’t decide [[settle {"question":"What do we eat?","options":[{"title":"Ramen","emoji":"🍜"},{"title":"Tacos","emoji":"🌮"},{"title":"Pizza","emoji":"🍕"}]}]]');
  const sweep = () => fetch(`${API}/functions/v1/belluh-nudges?force=halves`, { headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json()), cards = () => sql(`select count(*) from settles where user_a in ('${me.id}', '${them.id}')`);
  await sweep(); assert.equal(kept(), '1', 'not before the day is over'); assert.equal(cards(), '1');
  sql(`update agent_activity set created_at = now() - interval '25 hours' where user_id = '${me.id}'; update settles set created_at = now() - interval '9 days' where user_a in ('${me.id}', '${them.id}'); insert into date_areas (key, data, fetched_at) values ('sky:1.00,1.00', '{}', now() - interval '3 days') on conflict (key) do update set fetched_at = excluded.fetched_at`);
  assert.ok((await sweep()).works_dropped >= 3); assert.equal(kept(), '0'); assert.equal(cards(), '0'); assert.equal(sql(`select count(*) from date_areas where key = 'sky:1.00,1.00'`), '0');
});

test('Places to go come from our own map: open when they’d go, by name when they name one, with the map’s name under them, and nobody outside is asked', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), from = mark(), at = h => `${dayAt(2)}T${h}`;
  const r = await say(me, `ramen on Tuesday? [[find_spots {"what":"good ramen place","where":"the mission sf","when":"${at('19:00')}"}]] says: Taishoken.`), said = r.heard('find_spots').private_guidance;
  assert.match(said, /Taishoken \(Ramen, 665 Valencia Street, San Francisco; open until 23:00/); assert.match(said, /All around Mission District, San Francisco, California, US/);
  assert.deepEqual([r.last.meta.spots[0].name, r.last.meta.spots[0].phone, r.last.meta.spots[0].bookable], ['Taishoken', '+14155550134', true]); assert.ok(r.last.meta.sources.some(s => s.label === 'Places: OpenStreetMap' && /openstreetmap\.org\/copyright/.test(s.url)));
  // French, and shut at seven: left out, unless it's the one they ask about
  assert.match(JSON.stringify((await say(me, `[[find_spots {"what":"french","where":"Mission District, San Francisco","when":"${at('19:00')}"}]]`)).heard('find_spots')), /didn't find one, not that there is none/);
  assert.match(JSON.stringify((await say(me, `[[find_spots {"what":"Closed Kitchen","where":"Mission District, San Francisco","when":"${at('19:00')}"}]]`)).heard('find_spots')), /Closed Kitchen \(French, San Francisco; closed at that time/);
  assert.match(JSON.stringify((await say(me, '[[find_spots {"what":"ramen","where":"Atlantis Heights"}]]')).heard('find_spots')), /isn't on the map/);
  assert.ok(!log().slice(from).some(x => x.osm || x.overpass), 'no map service hears about it');
});

test('Whether she can see outside is asked of the server itself, and says nothing about anybody', async () => {
  const r = await fetch(`${API}/functions/v1/belluh-agent?sees`); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { map: true, weather: true, wiki: true });
  assert.equal((await fetch(`${API}/functions/v1/belluh-agent`)).status, 405);
});

test('What didn’t work isn’t tried again the same way, nor again and again another way', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), ask = w => `[[look_outside {"place":"Atlantis ${w}"}]]`;
  const tried = async script => { const from = mark(), r = await say(me, `will it rain? ${script} says: I can't look at the weather there.`); assert.match(r.last.body, /can't look/); return new Set(log().slice(from).flatMap(x => x.body?.contents ?? []).flatMap(c => c.parts ?? []).filter(p => p.functionResponse?.name === 'look_outside').map(p => JSON.stringify(p.functionResponse.response))); };
  assert.equal((await tried([ask('Heights'), ask('Heights'), ask('Heights')].join(' >> '))).size, 1);
  const three = [...await tried([ask('Hills'), ask('Bay'), ask('Cove'), ask('Point'), ask('Beach')].join(' >> '))]; assert.equal(three.length, 3); assert.ok(!three.some(t => /Point|Beach/.test(t)), 'three times is enough');
});

test('A day that wouldn’t hold is put right before anybody sees it, and says how far it is on foot', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), day = dayAt(3), out = parts => `[[lay_out ${JSON.stringify({ title: 'A slow Saturday', day, parts })}]]`;
  const shut = [{ at: '15:00', what: 'Dolores Park', place: 'Dolores Park' }, { at: '19:00', what: 'Dinner', place: 'Closed Kitchen' }], good = [{ at: '15:00', what: 'Dolores Park', place: 'Dolores Park' }, { at: '19:00', what: 'Ramen', place: 'Taishoken' }];
  const looks = ['ramen', 'Closed Kitchen', 'park'].map(what => `[[find_spots ${JSON.stringify({ what, where: 'Mission District, San Francisco', when: `${day}T12:30` })}]]`).join(' ');
  const r = await say(me, `plan our Saturday ${looks} >> ${out(shut)} >> ${out(good)} says: All laid out.`), said = log().flatMap(x => x.body?.contents ?? []).flatMap(c => c.parts ?? []).filter(p => p.functionResponse?.name === 'lay_out').map(p => JSON.stringify(p.functionResponse.response));
  assert.ok(said.some(t => /This day doesn't hold: Closed Kitchen is closed at 19:00 that day \(open 12:00 to 14:00\)/.test(t)), said.join(' '));
  assert.deepEqual(r.last.meta.day.parts.map(p => [p.place, p.walk ?? null]), [['Dolores Park', null], ['Taishoken', 4]]);
});

test('Nobody who wrote in Korean gets English because a model had nothing to say, and a plan is told in the language of each', async () => {
  const [lea, tom, jiwoo] = [...await couple(['Lea', 'Tom'], [{ timezone: 'Europe/Paris', country: 'FR', lang: 'fr-FR' }, { timezone: 'Europe/Berlin', country: 'DE', lang: 'de-DE' }], false), ...await couple(['Ji-woo', 'Min-jun'], [{ timezone: 'Asia/Seoul', country: 'KR', lang: 'ko-KR' }], false)];
  const ask = '이번 주 금요일에 라면 먹으러 어디 갈까', made = 'Men Bei.';
  await fetch('http://127.0.0.1:3002/script', { method: 'POST', body: JSON.stringify({ when: ask, does: `[[find_spots {"what":"ramen","where":"Mission District, San Francisco","when":"${dayAt(3)}T19:00"}]] says: ${made} || ${made} || ${made}` }) });
  assert.equal((await say(jiwoo, ask)).last.body, '바로 아래에 준비해 뒀어요.');
  // Tom picks a time for what Léa proposed: she reads it in French with her own clock, he in German
  const starts = `${dayAt(9)}T19:00:00Z`, { data: plan } = await service.from('plans').insert({ created_by: lea.id, partner_id: tom.id, title: 'Ramen', options: [{ id: 'a', starts_at: starts, minutes: 120 }], timezone: 'Europe/Paris', status: 'proposed' }).select('id').single();
  const yes = await tom.call('plan_respond', { plan_id: plan.id, option_id: 'a', note: 'Endlich!' }); assert.match(yes.messages[0].body, /^Steht: „Ramen“\. \p{L}+abend, .*gegen \d+ Uhr\. Ich erinnere euch beide\.$/u);
  const { messages } = await lea.call('history'); assert.match(messages.at(-1).body, /^Tom a choisi une date pour « Ramen »\. .*vers \d+ h\. C’est dans tes dates.* Son mot : « Endlich! »$/);
});

test('A place she only remembers never goes out, however often she says it', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), look = `[[find_spots {"what":"ramen","where":"Mission District, San Francisco","when":"${dayAt(3)}T19:00"}]]`;
  // What she'll say is told to the played model beforehand: written in the message, it would be something they had said themselves
  const ask = async (message, says) => { await fetch('http://127.0.0.1:3002/script', { method: 'POST', body: JSON.stringify({ when: message, does: `${look} says: ${says}` }) }); const from = mark(), r = await say(me, message); return { body: r.last.body, told: log().slice(from).flatMap(x => x.body?.contents ?? []).flatMap(c => c.parts ?? []).map(p => p.text ?? '').filter(t => t.startsWith('[From Belluh')) }; };
  const first = await ask('good ramen on friday?', 'Men Bei has rich broth, or Mensho Tokyo up on Geary. || Taishoken, open until ten.'); assert.equal(first.body, 'Taishoken, open until ten.');
  assert.ok(first.told.some(t => /You named Men Bei and Mensho Tokyo and Geary, and that is not among the places you found/.test(t)), first.told.at(-1));
  // Said twice, it still isn't something she was shown
  const twice = await ask('ramen, the two of us', 'Men Bei is right there. || Then Men Bei. || Taishoken it is.'); assert.equal(twice.body, 'Taishoken it is.');
  // Three times over, it's never sent: the cards are there, and words she has for that
  const never = await ask('ramen, whatever it takes', 'Men Bei. || Really, Men Bei. || Men Bei it is.'); assert.doesNotMatch(never.body, /Men Bei/); assert.match(never.body, /right below/);
  const notes = await ask('ramen for new year', "Do not mention tools. The user is in the Mission, SF. New Year's Day is a holiday, so bookings are tricky. Keep it brief."); assert.doesNotMatch(notes.body, /the user|mention tools|keep it brief/i); assert.match(notes.body, /right below/);
  assert.equal((await ask('ramen near the station?', 'Taishoken, right by the station.')).body, 'Taishoken, right by the station.', 'they asked about it themselves');
  assert.equal((await ask('ramen then', 'Taishoken, a 5-minute walk from the station. || Taishoken, on Valencia Street.')).body, 'Taishoken, on Valencia Street.');
});

test('Asked for somewhere to go and answered from memory: she looks before anybody reads it', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), r = await say(me, 'find us ramen, she remembers'); assert.doesNotMatch(r.last.body, /Men Bei/); assert.ok(r.last.meta.spots.some(s => s.name === 'Taishoken'), JSON.stringify(r.last.meta)); assert.ok(r.heard('find_spots'));
});

test('Two who start from two places meet halfway, and two an ocean apart hear that it’s a trip', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false), when = `${dayAt(3)}T19:00`, ask = (where, between) => say(me, `dinner in the middle? [[find_spots ${JSON.stringify({ what: 'noodles', where, between, when })}]]`);
  const r = await ask('San Francisco', 'San Jose'); assert.equal(r.last.meta.spots[0].name, 'Noodles in the Middle'); assert.match(r.heard('find_spots').private_guidance, /All around Palo Alto, California, US\. That's about halfway: for whoever starts in San Francisco it's \d+ miles, for whoever starts in San Jose \d+ miles/);
  assert.match(JSON.stringify((await ask('San Francisco', 'Le Marais, Paris')).heard('find_spots')), /miles apart\. That's a trip, not a dinner halfway/);
});

test('A day laid out part by part is theirs until they ask; then the other one sees all of it and says yes', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false), day = dayAt(3), parts = [{ at: '13:00', what: 'Ramen at Taishoken', place: 'Taishoken', emoji: '🍜' }, { at: '10:30', what: 'Coffee and a walk' }];
  const r = await say(me, `[[find_spots {"what":"ramen","where":"Mission District, San Francisco"}]] >> [[lay_out ${JSON.stringify({ title: 'A slow Saturday', day, parts })}]] says: All laid out.`), card = r.last.meta.day;
  assert.deepEqual(card.parts.map(p => p.at), ['10:30', '13:00']); assert.equal((await must(service.from('plans').select('id').eq('created_by', me.id))).length, 0, 'nothing goes out by itself');
  assert.equal((await post(them, 'propose_day', { message_id: r.last.id })).http, 404); const sent = await me.call('propose_day', { message_id: r.last.id }); assert.equal(sent.messages[0].role, 'plan'); assert.deepEqual((await me.call('propose_day', { message_id: r.last.id })).messages, [], 'once');
  const [plan] = await must(them.db.from('plans').select('*')); assert.deepEqual([plan.title, plan.parts.length, plan.options[0].minutes], ['A slow Saturday', 2, 210]); assert.equal((await them.call('plan_respond', { plan_id: plan.id, option_id: 'a' })).plan.status, 'confirmed');
  assert.match(JSON.stringify((await say(me, '[[look_back {"words":["slow Saturday"]}]]')).heard('look_back')), /plan: A slow Saturday/);
});

test('When are we both free: from a calendar she reads for its times alone', async () => {
  const [me, them] = await couple(['Maya', 'Dan'], [], false);
  assert.equal((await post(me, 'calendar_link', { url: 'http://localhost/x.ics' })).error, 'address'); assert.equal((await post(me, 'calendar_link', { url: 'https://events.example.org/ceramics' })).error, 'calendar');
  assert.equal((await me.call('calendar_link', { url: 'webcal://calendar.example.org/maya.ics' })).host, 'calendar.example.org'); assert.deepEqual((await me.call('calendar_in')).calendar, { host: 'calendar.example.org', ok: true });
  await must(service.from('date_prefs').insert({ user_id: them.id, evenings: [0, 1, 2, 3, 4, 5, 6] }));
  const free = (await say(me, '[[when_free {}]]')).heard('when_free'), text = JSON.stringify(free); assert.ok(free.both_free.length >= 5); assert.ok(!text.includes(`${dayAt(2)}, evening`)); assert.match(text, /Maya has something/); assert.doesNotMatch(text, /Therapy|Secret/);
  const seen = JSON.stringify((await say(them, '[[when_free {}]]')).heard('when_free')); assert.match(seen, /Maya has something/); assert.doesNotMatch(seen, /Therapy|Secret/);
  assert.equal(sql(`select busy::text ~ 'Therapy' from calendar_links where user_id = '${me.id}'`), 'f'); assert.equal((await me.db.from('calendar_links').select('*')).error?.code, '42501');
  await me.call('calendar_unlink'); assert.equal((await me.call('calendar_in')).calendar, null); assert.equal(sql(`select count(*) from calendar_links where user_id = '${me.id}'`), '0');
});

test('A dry Saturday nobody looked up doesn’t go out, and a big job begins with taking time', async () => {
  const [me] = await couple(['Maya', 'Dan'], [], false); let from = mark(); await me.call('chat', { message: 'Will it rain on Saturday?' });
  const asks = log().slice(from).filter(x => x.body?.tools); assert.deepEqual(asks[1].body.toolConfig.functionCallingConfig, { mode: 'ANY', allowedFunctionNames: ['look_outside'] }); assert.match(JSON.stringify(asks[1].body.contents.at(-1)), /cannot see the weather/);
  from = mark(); await me.call('chat', { message: 'Plan our whole Saturday, start to finish' }); assert.deepEqual(log().slice(from).find(x => x.body?.tools).body.toolConfig.functionCallingConfig, { mode: 'ANY', allowedFunctionNames: ['take_time'] });
});
