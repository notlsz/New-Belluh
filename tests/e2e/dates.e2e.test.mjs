// End-to-end: the standing date, against the same local stand-in as api.e2e.test.mjs (see README.md). Two people, one
// evening neither of them planned: set up, answered, on, over, and the next one. In one city and in two, by app and by
// text, alone before a partner joins, with payments off and on. It makes its own couples. Needs psql.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const URL_ = 'http://127.0.0.1:3000', SECRET = 'belluh-local-test-secret-0123456789abcdef', DAY = 86_400_000, HOUR = 3_600_000;
const jwt = (role, sub = '', email = '') => {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const h = b({ alg: 'HS256', typ: 'JWT' }), p = b({ role, ...(sub ? { sub, email } : {}), aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 });
  return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`;
};
const client = token => createClient(URL_, jwt('anon'), { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
const service = client(jwt('service_role')), anon = client(jwt('anon'));
const log = () => fs.readFileSync(process.env.GEMINI_LOG, 'utf8');
const must = async q => { const { data, error } = await q; assert.equal(error, null, error?.message); return data; };
const sql = q => execFileSync('psql', ['-q', '-t', '-A', '-d', process.env.PGDATABASE ?? 'belluh', '-c', q]).toString().trim();
const phoneOf = id => `+1555${String(parseInt(id.slice(0, 8), 16) % 1e7).padStart(7, '0')}`;

/** People with accounts; `ids` lets a test choose whose id sorts first */
async function people(names, settings = [], ids = names.map(() => crypto.randomUUID())) {
  sql(`insert into auth.users (id, email) values ${ids.map((id, i) => `('${id}', '${names[i].toLowerCase()}-${id.slice(0, 6)}@test.com')`).join(', ')}`);
  await must(service.from('profiles').upsert(ids.map((id, i) => ({ id, email: `${id.slice(0, 6)}@test.com`, full_name: `${names[i]} Test`, partner_name: names[1 - i] ?? null }))));
  await must(service.from('agent_settings').upsert(ids.map((id, i) => ({ user_id: id, timezone: 'America/Los_Angeles', country: 'US', lang: 'en-US', reminders_enabled: true, proactivity: 'normal', ...settings[i] }))));
  return ids.map(id => { const c = client(jwt('authenticated', id, `${id.slice(0, 6)}@test.com`)); return { id, db: c, call: async (action, more = {}, fn = 'belluh-agent') => { const { data, error } = await c.functions.invoke(fn, { body: { action, timezone: 'America/Los_Angeles', ...more } }); return error ? { error: await error.context?.json?.().catch(() => null) ?? String(error), status: error.context?.status } : data; } }; });
}
async function couple(names, settings, ids) {
  const [a, b] = await people(names, settings, ids);
  await must(service.from('partner_connections').insert({ user_id: a.id, partner_id: b.id, status: 'connected' }));
  await must(service.from('journal_entries').insert([[a, 'We walked home the long way and it was perfect', true], [b, 'Dreaming of noodles again', true], [b, 'I have been hiding how tired I am', false]].map(([p, content, is_shared]) => ({ user_id: p.id, content, title: null, type: 'text', is_shared, date: new Date().toISOString() }))));
  return [a, b];
}
const SF = { every: 'week', evenings: [0, 1, 2, 3, 4, 5, 6], budget: 80, place: 'Mission District, San Francisco' };
const round = (user, fn = 'belluh-nudges') => fetch(`${URL_}/functions/v1/${fn}?force=dates&user=${user}`, { headers: { 'x-cron-secret': 'cron-test' } }).then(r => r.json());
const heard = async p => (await must(service.from('agent_messages').select('body, meta, created_at').eq('user_id', p.id).eq('meta->>kind', 'date').order('created_at'))).map(m => ({ about: m.meta.about, body: m.body }));
const nights = async p => must(service.from('date_nights').select('*').or(`user_a.eq.${p.id},user_b.eq.${p.id}`).order('created_at'));
/** Puts an evening in the past (or anywhere), as if the days had gone by */
const shift = (id, hours) => must(service.from('date_nights').update({ starts_at: new Date(Date.now() + hours * HOUR).toISOString(), on_day: new Date(Date.now() + hours * HOUR).toISOString().slice(0, 10) }).eq('id', id));

/** 0 is Sunday, on their clock */
const weekday = n => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short' }).format(new Date(n.starts_at)));

test('Set up in one go: a real place, open that evening, from tomorrow, and the other one hears only once there is a yes', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  assert.equal((await sam.call('dates')).dates.setup, null);
  const { dates: v } = await sam.call('dates_start', { ...SF, avoid: 'shellfish' });
  assert.equal(v.setup.every, 'week'); assert.equal(v.setup.place, SF.place); assert.equal(v.setup.avoid, 'shellfish'); assert.equal(v.pay.on, false); assert.equal(v.pay.left, null);
  const n = v.night;
  assert.equal(n.status, 'open'); assert.equal(n.title, 'Ramen, then the long way home'); assert.deepEqual(n.stops.map(s => s.name), ['Taishoken', 'Dolores Park']); assert.equal(n.stops[0].at, '665 Valencia Street'); assert.equal(n.cost, '$45');
  assert.ok(Date.parse(n.starts_at) > Date.now() + 12 * HOUR && Date.parse(n.starts_at) < Date.now() + 2 * DAY); assert.match(n.stops[0].map, /^https:\/\/www\.google\.com\/maps/); assert.equal(n.mine, false);
  assert.deepEqual(await heard(maya), [], 'nothing to Maya yet');

  // What the model saw: both people's shared words, nobody's private ones, and the place that is shut is not on the list
  const asked = JSON.parse(log().trim().split('\n').filter(l => l.includes('Make three different ideas')).at(-1)).body.contents[0].parts[0].text;
  assert.match(asked, /Dreaming of noodles again/); assert.ok(!asked.includes('hiding how tired')); assert.ok(!asked.includes('Closed Kitchen')); assert.match(asked, /Never mention it[\s\S]*Sam: shellfish/);

  const { dates: v2 } = await sam.call('dates_answer', { night_id: n.id, answer: 'in' });
  assert.equal(v2.night.mine, true); assert.equal(v2.night.status, 'open');
  await round(sam.id);
  const [m, ...rest] = await heard(maya);
  assert.equal(rest.length, 0, 'once'); assert.equal(m.about, 'idea');
  assert.match(m.body, /^Sam asked me to plan you two a date every week, so neither of you has to\. Here’s the first\.\n/); assert.match(m.body, /Ramen, then the long way home\.\nTaishoken, then Dolores Park, \d+ min on foot\./); assert.match(m.body, /About \$45 for both of you\.\nSam’s in\. Are you\?$/);

  // Maya sees the same evening, and not what Sam avoids
  const { dates: hers } = await maya.call('dates');
  assert.equal(hers.night.partner, true); assert.equal(hers.night.mine, false); assert.equal(hers.setup.avoid, null); assert.equal(hers.setup.mine, false); assert.equal(hers.setup.picked, false);
  assert.ok(!JSON.stringify(hers).includes('shellfish')); assert.ok(!JSON.stringify(await heard(maya)).includes('shellfish'));
});

test('Both in: it is on, in both calendars, said to the other, once; then a word that day, and how it was', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' });
  const { dates: v } = await maya.call('dates_answer', { night_id: n.id, answer: 'in' });
  assert.equal(v.night.status, 'on'); assert.equal(v.night.book.state, 'none'); assert.match(v.night.book.url, /opentable\.com.*Taishoken/);
  await round(sam.id); await round(sam.id);                                     // at night it waits for the morning
  const on = (await heard(sam)).filter(m => m.about === 'on');
  assert.equal(on.length, 1); assert.match(on[0].body, /^It’s on\. .+: Ramen, then the long way home\. I’ll remind you both that day\.$/);
  const plans = await must(service.from('plans').select('*').or(`created_by.eq.${sam.id},partner_id.eq.${sam.id}`));
  assert.equal(plans.length, 1); assert.equal(plans[0].status, 'confirmed'); assert.match(plans[0].details, /Taishoken, 665 Valencia Street\nDolores Park/);
  const token = await must(maya.db.rpc('my_calendar_token', { p_reset: false })), ics = await (await fetch(`${URL_}/functions/v1/belluh-calendar?token=${token}`)).text();
  assert.match(ics, /SUMMARY:Ramen\\, then the long way home/);

  // We've booked it: one table, both see who, and it isn't in the calendar twice
  await maya.call('dates_booked', { night_id: n.id }); await sam.call('dates_booked', { night_id: n.id });
  assert.deepEqual([(await maya.call('dates')).dates.night.book.by, (await sam.call('dates')).dates.night.book.by], ['me', 'partner']);
  assert.equal((await (await fetch(`${URL_}/functions/v1/belluh-calendar?token=${token}`)).text()).match(/BEGIN:VEVENT/g).length, 1);

  // The day itself (three hours from now, or it would already be tomorrow somewhere): a word to each, once
  const late = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })).getHours() >= 20;
  if (!late) {
    await shift(n.id, 3); await round(sam.id); await round(sam.id);
    for (const p of [sam, maya]) { const d = (await heard(p)).filter(m => m.about === 'day'); assert.equal(d.length, 1); assert.match(d[0].body, /What did you almost tell me this year\?$/); }
  }
  // The morning after
  await shift(n.id, -20); await round(sam.id); await round(sam.id);
  for (const p of [sam, maya]) assert.deepEqual((await heard(p)).filter(m => m.about === 'after').map(m => m.body), ['How was it? Ramen, then the long way home.']);
  assert.equal((await sam.call('dates')).dates.after.id, n.id);
  await sam.call('dates_felt', { night_id: n.id, felt: 'loved' });
  let his = (await sam.call('dates')).dates, hers = (await maya.call('dates')).dates;
  assert.equal(his.after, null); assert.equal(his.count, 1); assert.equal(his.past[0].loved, false); assert.ok(!JSON.stringify(hers).includes('"felt'), 'Maya is not told what Sam said'); assert.equal(hers.past[0].loved, false);
  hers = (await maya.call('dates_felt', { night_id: n.id, felt: 'loved' })).dates;
  assert.equal(hers.past[0].loved, true); assert.deepEqual(hers.past[0].places, ['Taishoken', 'Dolores Park']);
});

test('The next one comes by itself, about four days ahead, somewhere they have not been, and never twice', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  for (const p of [sam, maya]) await p.call('dates_answer', { night_id: n.id, answer: 'in' });
  await shift(n.id, -20);
  assert.equal((await round(sam.id)).dates_planned, undefined, 'a week later is not four days away');
  await shift(n.id, -4 * 24);
  const runs = await Promise.all([round(sam.id), round(maya.id), round(sam.id)]);
  assert.equal(runs.reduce((s, r) => s + (r.dates_planned ?? 0), 0), 1, 'three runs at once, one idea');
  const all = await nights(sam); assert.equal(all.length, 2);
  const next = all[1];
  assert.ok(!next.idea.stops.some(s => ['Taishoken', 'Dolores Park'].includes(s.name)), `somewhere new, not ${next.idea.stops.map(s => s.name)}`);
  for (const p of [sam, maya]) { const ideas = (await heard(p)).filter(m => m.about === 'idea'); assert.ok(!/asked me to plan/.test(ideas.at(-1).body)); }
  assert.ok((await heard(sam)).filter(m => m.about === 'idea').length >= 1);
});

test('Another idea: the next one is ready at once; a wish makes new ones; a yes to the old one does not count for the new', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' }); await round(sam.id);
  const calls = () => (log().match(/Make three different ideas/g) ?? []).length, before = calls();
  const { dates: v } = await maya.call('dates_answer', { night_id: n.id, answer: 'other' });
  assert.equal(calls(), before, 'no waiting on a model'); assert.equal(v.night.title, 'A film, then a slice of something'); assert.equal(v.night.mine, false); assert.equal(v.night.partner, false, 'Sam said yes to ramen, not to this');
  const { dates: w } = await maya.call('dates_answer', { night_id: n.id, answer: 'other', hint: 'home' });
  assert.equal(calls(), before + 1); assert.equal(w.night.home, true); assert.deepEqual(w.night.stops, []); assert.equal(w.night.book, null);
  await maya.call('dates_answer', { night_id: n.id, answer: 'in' }); await round(sam.id);
  const last = (await heard(sam)).at(-1);
  assert.match(last.body, /^Another idea, then\.\n.+: Pasta, a record, phones in a drawer\.\nAt home\.\n[\s\S]*Maya’s in\. Are you\?$/);
  for (let i = 0; i < 4; i++) await sam.call('dates_answer', { night_id: n.id, answer: 'other', hint: 'something with music' });
  const end = await sam.call('dates_answer', { night_id: n.id, answer: 'other' });
  assert.equal(end.no_more, true); assert.equal(end.dates.night.more, false);
});

test('Not this week: it is off, the other hears it without a reason, and calling it off later clears the calendar', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' }); await round(sam.id);
  const { dates: v } = await maya.call('dates_answer', { night_id: n.id, answer: 'no' });
  assert.equal(v.night, null); assert.equal((await heard(sam)).at(-1).body, 'Maya can’t this time. I’ll have another evening for you two.');
  const [ana, ben] = await couple(['Ana', 'Ben']);
  const { dates: { night: m } } = await ana.call('dates_start', { ...SF });
  for (const p of [ana, ben]) await p.call('dates_answer', { night_id: m.id, answer: 'in' });
  await ben.call('dates_answer', { night_id: m.id, answer: 'no' });
  assert.equal((await must(service.from('plans').select('status').eq('created_by', ana.id)))[0].status, 'cancelled'); assert.equal((await ana.call('dates')).dates.night, null);
  assert.equal((await ana.call('dates_answer', { night_id: n.id, answer: 'in' })).status, 404, 'nobody answers for another couple');
});

test('Two cities, two languages: an hour that is fair to both, a table near each, each in their own words', async () => {
  const [sam, ren] = await couple(['Sam', 'Ren'], [{}, { timezone: 'Asia/Tokyo', country: 'JP', lang: 'ja-JP' }]);
  const { dates: v } = await sam.call('dates_start', { ...SF, their_place: 'Nakameguro, Tokyo' });
  const n = v.night, hour = (tz) => Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(n.starts_at)));
  assert.equal(v.setup.apart, true); assert.equal(v.setup.their_place, 'Nakameguro, Tokyo'); assert.equal(n.apart, true); assert.equal(n.their_tz, 'Asia/Tokyo');
  for (const tz of ['America/Los_Angeles', 'Asia/Tokyo']) assert.ok(hour(tz) >= 7 && hour(tz) <= 23, `${hour(tz)} in ${tz}`);
  assert.equal(n.stops[0].name, 'Taishoken'); assert.equal(n.theirs.name, '麺処ほん田'); assert.equal(n.book, null);
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' });
  const his = (await ren.call('dates', { timezone: 'Asia/Tokyo' })).dates.night;
  assert.equal(his.stops[0].name, '麺処ほん田', 'his own place first'); assert.equal(his.theirs.name, 'Taishoken'); assert.equal(his.tz, 'Asia/Tokyo'); assert.equal(his.title, '[Japanese] Same noodles, two cities');
  await service.from('date_nights').update({ created_at: new Date(Date.now() - DAY).toISOString() }).eq('id', n.id); await round(sam.id);
  const m = (await heard(ren))[0];
  assert.match(m.body, /^Samさんに頼まれて、毎週、/); assert.match(m.body, /ごろ: \[Japanese\] Same noodles, two cities\./); assert.match(m.body, /あなたは麺処ほん田。SamさんはTaishoken。/); assert.match(m.body, /Samさんは行くそうです。あなたは？$/);
});

test('Before a partner joins, the date is the invitation: the day and what it is, never where', async () => {
  // Both ways round, because the pair is stored smaller id first
  for (const ids of [['10000000-0000-4000-8000-', 'f0000000-0000-4000-8000-'], ['f1000000-0000-4000-8000-', '11000000-0000-4000-8000-']].map(p => p.map(x => x + crypto.randomBytes(6).toString('hex')))) {
    const [sam, maya] = await people(['Sam', 'Maya'], [], ids);
    const token = await must(sam.db.rpc('create_partner_invite'));
    assert.equal(await must(anon.rpc('invite_date', { p_token: token })), null, 'no date, nothing');
    const { dates: v } = await sam.call('dates_start', { ...SF });
    assert.equal(v.solo, true); assert.equal(v.night.title, 'Ramen, then the long way home');
    assert.equal(await must(anon.rpc('invite_date', { p_token: token })), null, 'not until Sam is in');
    await sam.call('dates_answer', { night_id: v.night.id, answer: 'in' });
    const seen = await must(anon.rpc('invite_date', { p_token: token }));
    assert.equal(seen.words.en.title, 'Ramen, then the long way home'); assert.equal(Date.parse(seen.starts_at), Date.parse(v.night.starts_at)); assert.ok(!/Taishoken|Dolores|Valencia|noodles/.test(JSON.stringify(seen)), 'never where, or why');
    assert.equal(await must(anon.rpc('invite_date', { p_token: 'nope' })), null);
    await must(maya.db.rpc('accept_partner_invite', { p_token: token }));
    const hers = (await maya.call('dates')).dates;
    assert.equal(hers.solo, false); assert.equal(hers.night.id, v.night.id); assert.equal(hers.night.partner, true, 'Sam’s yes came along'); assert.equal(hers.night.mine, false); assert.equal(hers.night.stops[0].name, 'Taishoken');
    assert.equal((await maya.call('dates_answer', { night_id: v.night.id, answer: 'in' })).dates.night.status, 'on');
    assert.equal(await must(anon.rpc('invite_date', { p_token: token })), null, 'a used link says nothing');
  }
});

test('When either has written about fear or a crisis she suggests nothing, and nothing shows that she did not', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  await must(service.from('journal_entries').insert({ user_id: maya.id, content: 'He grabbed my arm again and I am scared of him', type: 'text', is_shared: false, date: new Date().toISOString() }));
  const { dates: v } = await sam.call('dates_start', { ...SF });
  assert.equal(v.night, null); assert.equal((await nights(sam)).length, 0); assert.ok(!/scared|safe|fear/i.test(JSON.stringify(v)));
  assert.equal((await round(sam.id)).dates_planned, undefined); assert.deepEqual([await heard(sam), await heard(maya)], [[], []]);
  assert.equal((await must(service.from('date_rhythms').select('not_before').or(`user_a.eq.${sam.id},user_b.eq.${sam.id}`)))[0].not_before !== null, true);
});

test('No model tonight: still a real evening, with only the names of places in it, and the invitation keeps them out', async () => {
  const [sam] = await people(['Sam'], []);
  await must(service.from('journal_entries').insert({ user_id: sam.id, content: 'no model tonight', type: 'text', is_shared: true, date: new Date().toISOString() }));
  const token = await must(sam.db.rpc('create_partner_invite')), { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  assert.equal(n.plain, true); assert.match(n.title, /, then /); assert.equal(n.why, null); assert.equal(n.cost, null);
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' });
  assert.equal((await must(anon.rpc('invite_date', { p_token: token }))).words.en.title, null);
});

test('A place that is not on the map is said so, and nothing is set up; free things only means free things only', async () => {
  const [sam] = await couple(['Sam', 'Maya']);
  assert.deepEqual(await sam.call('dates_place', { place: 'Atlantis Heights' }), { found: false });
  assert.deepEqual(await sam.call('dates_place', { place: SF.place }), { found: true, country: 'US', name: 'Mission District, San Francisco' }); assert.equal((await sam.call('dates_place', { place: 'the castro sf' })).name, 'Castro, San Francisco', 'what was understood is read back');
  const bad = await sam.call('dates_start', { ...SF, place: 'Atlantis Heights' });
  assert.equal(bad.status, 422); assert.equal(bad.error.need, 'place'); assert.equal((await sam.call('dates')).dates.setup, null);
  assert.equal((await sam.call('dates_start', { every: 'week', evenings: [5] })).error.need, 'place');
  for (let i = 0; i < 27; i++) await sam.call('dates_place', { place: SF.place });
  assert.equal((await sam.call('dates_place', { place: SF.place })).found, null, 'thirty an hour, then the map is left alone');
  const heard = log(); assert.match(heard, /"map":"bytes=\d+-\d+"/); assert.ok(!heard.includes('"osm"') && !heard.includes('"overpass"'), 'no map service hears where anybody lives');
});

test('The other one’s own evenings count, changing the setup plans again, and pausing stops it for both', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  const { dates: v } = await maya.call('dates_start', { evenings: [2], place: SF.place, avoid: 'loud rooms' });
  assert.deepEqual(v.setup.evenings, [2]); assert.equal(v.setup.every, 'week', 'what Sam chose stays'); assert.notEqual(v.night?.id, n.id);
  const now = (await nights(sam)).filter(x => x.status === 'open'); assert.equal(now.length, 1);
  assert.equal(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long' }).format(new Date(now[0].starts_at)), 'Tuesday'); assert.ok(!JSON.stringify((await sam.call('dates')).dates).includes('loud rooms'));
  assert.equal((await maya.call('dates_pause', { paused: true })).dates.setup.paused, true); assert.equal((await sam.call('dates')).dates.night, null); await round(sam.id); assert.equal((await nights(sam)).filter(x => x.status === 'open').length, 0);
  assert.ok((await sam.call('dates_pause', { paused: false })).dates.setup.paused === false);
});

test('The one who didn’t set it up says which evenings suit her without being asked where, and keeps the evening she said yes to', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  assert.equal((await maya.call('dates')).dates.setup.picked, false);
  await maya.call('dates_answer', { night_id: n.id, answer: 'in' });
  const other = (weekday(n) + 3) % 7;
  const { dates: v } = await maya.call('dates_start', { evenings: [other] });
  assert.equal(v.setup.picked, true); assert.deepEqual(v.setup.evenings, [other]); assert.equal(v.setup.place, SF.place); assert.equal(v.night.id, n.id, 'she said yes to this one'); assert.equal(v.night.mine, true);
  // Before saying yes, an evening that doesn't suit her is planned again
  const [ana, ben] = await couple(['Ana', 'Ben']), { dates: { night: m } } = await ana.call('dates_start', { ...SF });
  const on = weekday(m);
  assert.equal((await ben.call('dates_start', { evenings: [on, (on + 1) % 7] })).dates.night.id, m.id, 'this one suits him already');
  const again = (await ben.call('dates_start', { evenings: [(on + 2) % 7] })).dates.night; assert.notEqual(again.id, m.id); assert.equal(weekday(again), (on + 2) % 7);
});

test('Where you go out is one thing for the two of you, whoever changes it; two cities is two, and one again if they say so', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']), TOKYO = 'Nakameguro, Tokyo';
  const where = async () => { const [a, b] = [(await sam.call('dates')).dates.setup, (await maya.call('dates')).dates.setup]; return [a.place, a.their_place, b.place, b.their_place, a.apart]; };
  await sam.call('dates_start', { ...SF }); assert.deepEqual(await where(), [SF.place, null, SF.place, null, false]);
  await maya.call('dates_start', { place: 'Castro, San Francisco', their_place: null }); assert.deepEqual(await where(), ['Castro, San Francisco', null, 'Castro, San Francisco', null, false], 'she changed it for both');
  await maya.call('dates_start', { place: TOKYO, their_place: 'Castro, San Francisco' }); assert.deepEqual(await where(), ['Castro, San Francisco', TOKYO, TOKYO, 'Castro, San Francisco', true], 'she moved');
  assert.equal((await sam.call('dates')).dates.night.their_tz, 'Asia/Tokyo');
  await sam.call('dates_start', { place: SF.place, their_place: TOKYO }); assert.deepEqual(await where(), [SF.place, TOKYO, TOKYO, SF.place, true], 'he changed his own');
  await maya.call('dates_start', { place: SF.place, their_place: null }); assert.deepEqual(await where(), [SF.place, null, SF.place, null, false], 'she came home');
  await sam.call('dates_start', { place: SF.place, their_place: TOKYO }); assert.deepEqual(await where(), [SF.place, TOKYO, TOKYO, SF.place, true], 'and he can say it for her until she does');
});

test('Changing your mind three times still leaves one evening, and she doesn’t take it for silence', async () => {
  const [sam] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  let last = n;
  for (const change of [{ budget: 40 }, { hour: '20:00' }, { budget: 150 }, { place: 'Castro, San Francisco', their_place: null }]) {
    last = (await sam.call('dates_start', change)).dates.night; assert.ok(last, `an evening after ${JSON.stringify(change)}`);
  }
  assert.equal((await nights(sam)).length, 1, 'the ones before never were');
  await round(sam.id); const v = (await sam.call('dates')).dates; assert.equal(v.setup.paused, false); assert.equal(v.night.id, last.id);
});

test('Whoever had heard of an evening hears what it became: changed, moved with the table still booked, or paused', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']), told = async () => (await heard(maya)).map(m => m.body);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' }); await service.from('date_nights').update({ created_at: new Date(Date.now() - DAY).toISOString() }).eq('id', n.id); await round(sam.id);
  assert.equal((await told()).length, 1);
  await sam.call('dates_start', { hour: '20:00' }); await round(sam.id);
  assert.equal((await told()).length, 2); assert.match((await told())[1], /^Sam changed the plan\.\n.*around 8: Ramen/s);
  // On, with a table, and then he moves it to another day
  let v = (await sam.call('dates')).dates; await sam.call('dates_answer', { night_id: v.night.id, answer: 'in' }); v = (await maya.call('dates_answer', { night_id: v.night.id, answer: 'in' })).dates; assert.equal(v.night.status, 'on');
  await sam.call('dates_booked', { night_id: v.night.id });
  const plan = v.night.plan, before = (await told()).length;
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(Date.parse(v.night.starts_at) + 2 * DAY));
  await sam.call('chat', { message: `Can we move our date to ${day}?` });
  const now = await nights(sam); assert.equal(now.length, 1); assert.equal(now[0].status, 'open'); assert.equal(now[0].on_day, day); await round(sam.id);
  assert.match(log().trim().split('\n').filter(l => l.includes('functionResponse')).at(-1), /Taishoken: your table is still booked/, 'and Bella is told to say so');
  assert.match((await told()).slice(before).join('\n'), /Sam changed the plan\./); assert.equal((await must(service.from('plans').select('status').eq('id', plan)))[0].status, 'cancelled');
  assert.equal((await must(service.from('bookings').select('status').eq('user_id', sam.id)))[0].status, 'dismissed');
  await sam.call('dates_pause', { paused: true }); assert.match((await told()).at(-1), /^Sam paused your dates for now\.$/); assert.equal((await maya.call('dates')).dates.setup.paused, true);
});

test('Calling off an evening with a table booked says so once, and once a month still means next week after "not this week"', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF, every: 'month' });
  for (const p of [sam, maya]) await p.call('dates_answer', { night_id: n.id, answer: 'in' }); await maya.call('dates_booked', { night_id: n.id });
  const r = await sam.call('dates_answer', { night_id: n.id, answer: 'no' });
  assert.equal(r.said, 'Taishoken: your table is still booked. Let them know you’re not coming.'); assert.equal(r.dates.night, null);
  assert.equal((await maya.call('dates_answer', { night_id: n.id, answer: 'no' })).said, undefined);
  await round(sam.id); const next = (await nights(sam)).find(x => x.status === 'open');
  if (next) assert.ok(Date.parse(next.starts_at) - Date.parse(n.starts_at) < 12 * DAY); else assert.ok(Date.parse(n.starts_at) - Date.now() < 3 * DAY, 'not due yet');
});

test('Changing something while it’s paused doesn’t start it again', async () => {
  const [sam] = await couple(['Sam', 'Maya']);
  await sam.call('dates_start', { ...SF }); await sam.call('dates_pause', { paused: true });
  const { dates: v } = await sam.call('dates_start', { every: 'month', budget: 150 });
  assert.equal(v.setup.every, 'month'); assert.equal(v.setup.paused, true); assert.equal(v.night, null);
  assert.ok((await sam.call('dates_pause', { paused: false })).dates.night);
});

test('Three ideas nobody answers, and she stops asking', async () => {
  const [sam] = await couple(['Sam', 'Maya']);
  await sam.call('dates_start', { ...SF });
  const [n] = await nights(sam), { id, created_at, ...row } = n;
  await shift(id, 2); assert.equal((await round(sam.id)).dates_let_go, 1, 'let go before the evening itself');
  await must(service.from('date_nights').insert([-9, -16].map(d => ({ ...row, status: 'off', starts_at: new Date(Date.now() + d * DAY).toISOString(), on_day: new Date(Date.now() + d * DAY).toISOString().slice(0, 10) }))));
  assert.equal((await round(sam.id)).dates_rested, 1); assert.equal((await sam.call('dates')).dates.setup.paused, true);
});

test('By text: IN, ANOTHER and NOT THIS WEEK, with the buttons to match', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']), phone = phoneOf(maya.id);
  await must(service.from('whatsapp_links').insert({ user_id: maya.id, phone_e164: phone, channel: 'whatsapp', timezone: 'America/Los_Angeles', reminders_enabled: true, last_inbound_at: new Date().toISOString() }));
  const text = async body => {
    const raw = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ id: `wamid.${crypto.randomUUID()}`, from: phone.slice(1), type: 'text', text: { body } }] } }] }] });
    await fetch(`${URL_}/functions/v1/whatsapp-webhook`, { method: 'POST', body: raw, headers: { 'content-type': 'application/json', 'x-hub-signature-256': `sha256=${crypto.createHmac('sha256', 'wa-secret').update(raw).digest('hex')}` } });
    for (let i = 0; i < 40; i++) { const out = log().trim().split('\n').filter(l => l.includes('"whatsapp"') && l.includes(phone.slice(1))).map(l => JSON.parse(l).whatsapp?.text?.body).filter(Boolean); if (out.length > seen) { seen = out.length; return out.at(-1); } await new Promise(r => setTimeout(r, 250)); }
    return null;
  };
  let seen = 0;
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  assert.ok(!/It’s on|You’re in/.test(await text('In') ?? ''), 'nothing was asked yet, so "In" is just talking');
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' }); await round(sam.id);
  const sent = log().trim().split('\n').filter(l => l.includes('"whatsapp"') && l.includes(phone.slice(1))).map(l => JSON.parse(l).whatsapp?.text?.body).filter(Boolean); seen = sent.length;
  assert.match(sent.at(-1), /Sam’s in\. Are you\?\n\nReply IN, ANOTHER or NOT THIS WEEK\.$/);
  assert.match(await text('Another, cheaper please'), /^Another idea, then\.\n[\s\S]*Reply IN, ANOTHER or NOT THIS WEEK\.$/);
  assert.equal(await text('IN'), 'You’re in. I’ll tell you as soon as Sam is.');
  await sam.call('dates_answer', { night_id: n.id, answer: 'in' });
  assert.equal((await sam.call('dates')).dates.night.status, 'on');
  await shift(n.id, -20); await round(sam.id); seen = log().trim().split('\n').filter(l => l.includes('"whatsapp"') && l.includes(phone.slice(1))).map(l => JSON.parse(l).whatsapp?.text?.body).filter(Boolean).length;
  assert.equal(await text('LOVED IT'), 'I’ll remember that one.');
});

test('In conversation: Bella sets it up and changes it from what they say', async () => {
  const [sam] = await couple(['Sam', 'Maya']);
  const r = await sam.call('chat', { message: 'Plan us something every week, I am tired of being the one who plans' });
  assert.ok(r.messages.length >= 2); const v = (await sam.call('dates')).dates; assert.equal(v.setup.every, 'week'); assert.equal(v.night.title, 'Ramen, then the long way home');
  await sam.call('chat', { message: 'Can we do somewhere cheaper this time?' }); assert.notEqual((await sam.call('dates')).dates.night.cost, '$45');
  assert.match(log().trim().split('\n').at(-1), /Their standing date/, 'she knows where it is up to');
});

test('Her call to the restaurant: one tap, one table, kept with the evening', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF });
  for (const p of [sam, maya]) await p.call('dates_answer', { night_id: n.id, answer: 'in' });
  assert.equal((await maya.call('dates')).dates.night.book.call, true);
  const r = await maya.call('dates_call', { night_id: n.id });
  assert.equal(r.dates.night.book.state, 'calling'); assert.match(r.said, /Calling Taishoken now for 2/);
  assert.equal((await sam.call('dates_call', { night_id: n.id })).dates.night.book.state, 'calling'); assert.equal((await must(service.from('bookings').select('id').eq('night_id', n.id))).length, 1, 'two taps, one call');
});

test('Payments on: two dates are on us, then Duo; one pays and both are covered; one tap to stop', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']), agent = 'paid-agent';
  let v = (await sam.call('dates_start', { ...SF }, agent)).dates;
  assert.equal(v.pay.on, true); assert.equal(v.pay.left, 2); assert.equal(v.pay.month, '$29.99'); assert.equal(v.pay.year, '$179.99');
  for (let i = 0; i < 2; i++) {
    const n = (await nights(sam)).find(x => x.status === 'open'); assert.ok(n, `date ${i + 1} is planned`);
    for (const p of [sam, maya]) await p.call('dates_answer', { night_id: n.id, answer: 'in' }, agent);
    await shift(n.id, i ? -20 : -24 * 4); await round(sam.id, 'paid-nudges');
    if (i) for (const p of [sam, maya]) await p.call('dates_felt', { night_id: n.id, felt: 'loved' }, agent);
  }
  v = (await maya.call('dates', {}, agent)).dates; assert.equal(v.count, 2); assert.equal(v.pay.left, 0); assert.equal(v.pay.stopped, true);
  await round(sam.id, 'paid-nudges'); await round(sam.id, 'paid-nudges');
  const keep = (await heard(sam)).filter(m => m.about === 'keep'); assert.equal(keep.length, 1); assert.match(keep[0].body, /\$29\.99 a month for both of you, and you can stop whenever you like/); assert.equal((await heard(maya)).filter(m => m.about === 'keep').length, 0);
  assert.equal((await nights(sam)).filter(x => x.status === 'open').length, 0);
  assert.equal((await sam.call('dates')).dates.pay.on, false, 'with payments off, nothing is limited');

  // Maya pays; what she's charged is what she was shown
  const pay = (p, action, more) => p.call(action, more, 'belluh-pay');
  const { url } = await pay(maya, 'checkout', { every: 'month' }), cs = url.split('/').at(-1);
  const sent = JSON.parse(log().trim().split('\n').filter(l => l.includes('checkout/sessions') && l.includes('"POST"')).at(-1)); assert.equal(sent.stripe['line_items[0][price_data][unit_amount]'], '2999'); assert.equal(sent.version, '2026-12-16.endive');
  assert.equal((await pay(maya, 'done', { session: cs })).pay.duo, false, 'not before it is paid');
  const { subscription } = await (await fetch(`http://127.0.0.1:3002/stripe/__pay/${cs}`, { method: 'POST' })).json();
  assert.equal((await pay(sam, 'done', { session: cs })).pay.duo, false, 'somebody else’s checkout is not his to finish');
  assert.equal((await pay(maya, 'done', { session: cs })).pay.duo, true);
  const his = (await pay(sam, 'status')).pay; assert.equal(his.duo, true); assert.equal(his.mine, false); assert.deepEqual(await pay(sam, 'checkout', { every: 'year' }), { already: true }); assert.equal((await pay(sam, 'stop')).status, 404, 'only whoever pays can stop it');
  await service.from('date_rhythms').update({ not_before: null }).or(`user_a.eq.${sam.id},user_b.eq.${sam.id}`);
  const last = (await nights(sam)).at(-1); await shift(last.id, -24 * 5); await round(sam.id, 'paid-nudges'); assert.equal((await nights(sam)).filter(x => x.status === 'open').length, 1, 'they keep coming');

  const stopped = (await pay(maya, 'stop')).pay; assert.equal(stopped.ending, true); assert.equal(stopped.duo, true, 'and still theirs until then'); assert.equal((await pay(maya, 'keep')).pay.ending, false); assert.match((await pay(maya, 'portal')).url, /^https:\/\/billing\.stripe\.com/);

  // Stripe's word on what changed: signed, or it isn't Stripe
  const hook = (event, secret = 'whsec_local') => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000); return fetch(`${URL_}/functions/v1/stripe-webhook`, { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}` } }); };
  await fetch(`http://127.0.0.1:3002/stripe/__set/${subscription}`, { method: 'POST', body: new URLSearchParams({ json: JSON.stringify({ status: 'canceled', ended_at: Math.floor(Date.now() / 1000) }) }) });
  const event = { type: 'customer.subscription.deleted', data: { object: { id: subscription, status: 'active' } } };
  assert.equal((await hook(event, 'whsec_wrong')).status, 400); assert.equal((await pay(sam, 'status')).pay.duo, true);
  assert.equal((await hook(event)).status, 200); assert.equal((await pay(sam, 'status')).pay.duo, false, 'what Stripe says when asked, not what the event claims');
});

test('Until day 999,999: paid once, theirs for good, what they had by the month isn’t renewed, and money given back ends it', async () => {
  const [sam, maya, zoe] = [...await couple(['Sam', 'Maya']), ...(await couple(['Zoe', 'Kim'])).slice(0, 1)], pay = (p, action, more) => p.call(action, more, 'belluh-pay'), at = path => fetch(`http://127.0.0.1:3002/stripe/${path}`, { method: 'POST' }).then(r => r.json());
  const hook = event => { const body = JSON.stringify(event), t = Math.floor(Date.now() / 1000); return fetch(`${URL_}/functions/v1/stripe-webhook`, { method: 'POST', body, headers: { 'stripe-signature': `t=${t},v1=${crypto.createHmac('sha256', 'whsec_local').update(`${t}.${body}`).digest('hex')}` } }); };
  const first = (await pay(maya, 'status')).pay; assert.equal(first.ever, '$365'); assert.equal(first.aDay, '$1');
  // Maya has it by the month; Sam makes it last
  const month = (await pay(maya, 'checkout', { every: 'month' })).url.split('/').at(-1), { subscription } = await at(`__pay/${month}`); assert.equal((await pay(maya, 'done', { session: month })).pay.every, 'month');
  const { url } = await pay(sam, 'checkout', { every: 'ever' }), cs = url.split('/').at(-1), sent = JSON.parse(log().trim().split('\n').filter(l => l.includes('checkout/sessions') && l.includes('"POST"')).at(-1)).stripe; assert.deepEqual([sent.mode, sent['line_items[0][price_data][unit_amount]'], sent['line_items[0][price_data][product]'], sent['line_items[0][price_data][recurring][interval]']], ['payment', '36500', 'belluh_ever', undefined]);
  assert.equal((await pay(sam, 'done', { session: cs })).pay.every, 'month', 'not before it is paid'); const { charge } = await at(`__pay/${cs}`); assert.equal((await pay(zoe, 'done', { session: cs })).pay.duo, false, 'somebody else’s checkout'); let his = (await pay(sam, 'done', { session: cs })).pay; assert.deepEqual([his.duo, his.every, his.paid, his.until, his.mine], [true, 'ever', '$365', null, true]); assert.equal((await pay(sam, 'done', { session: cs })).pay.duo, true, 'looked at twice, it’s one');
  const hers = (await pay(maya, 'status')).pay; assert.deepEqual([hers.duo, hers.every, hers.mine], [true, 'ever', false]); assert.equal((await must(service.from('subscriptions').select('ending').eq('id', subscription).single())).ending, true, 'nobody pays twice'); assert.deepEqual(await pay(maya, 'checkout', { every: 'ever' }), { already: true }); assert.deepEqual(await pay(maya, 'checkout', { every: 'year' }), { already: true });
  assert.equal((await pay(sam, 'stop')).status, 404, 'there’s nothing to stop'); assert.match((await pay(sam, 'portal')).url, /^https:\/\/billing\.stripe\.com/, 'but there’s a receipt'); assert.equal((await must(service.from('subscriptions').select('id').eq('payer', sam.id))).length, 1);
  // The webhook alone is enough, and money that went back, all of it, takes it with it
  const other = (await pay(zoe, 'checkout', { every: 'ever' })).url.split('/').at(-1), paid = await at(`__pay/${other}`); assert.equal((await hook({ type: 'checkout.session.completed', data: { object: { id: other, mode: 'payment', metadata: { ever: zoe.id } } } })).status, 200); assert.equal((await pay(zoe, 'status')).pay.every, 'ever');
  assert.equal((await hook({ type: 'charge.refunded', data: { object: { id: paid.charge, metadata: { ever: zoe.id } } } })).status, 200); assert.equal((await pay(zoe, 'status')).pay.duo, true, 'not on an event’s word'); await at(`__refund/${paid.charge}`); await hook({ type: 'charge.refunded', data: { object: { id: paid.charge, metadata: { ever: zoe.id } } } }); assert.equal((await pay(zoe, 'status')).pay.duo, false); assert.ok(charge);
});

test('Where Duo isn’t sold yet, nobody is asked to pay and nothing stops; whoever pays elsewhere is told before it renews', async () => {
  const PARIS = { timezone: 'Europe/Paris', country: 'FR', lang: 'fr-FR' }, [lea, tom] = await couple(['Lea', 'Tom'], [PARIS, PARIS]);
  let v = (await lea.call('dates_start', { ...SF, place: 'Le Marais, Paris' }, 'paid-agent')).dates; assert.equal(v.pay.on, false); assert.equal(v.pay.left, null);
  for (let i = 0; i < 3; i++) {
    const n = (await nights(lea)).find(x => x.status === 'open'); assert.ok(n, `date ${i + 1} is planned`);
    for (const p of [lea, tom]) await p.call('dates_answer', { night_id: n.id, answer: 'in' }, 'paid-agent');
    await shift(n.id, -24 * 7 * (4 - i)); await service.from('date_rhythms').update({ not_before: null }).or(`user_a.eq.${lea.id},user_b.eq.${lea.id}`); await round(lea.id, 'paid-nudges');
  }
  v = (await lea.call('dates', {}, 'paid-agent')).dates; assert.equal(v.count, 3); assert.equal(v.pay.stopped, false);
  assert.equal((await lea.call('checkout', { every: 'month' }, 'belluh-pay')).status, 409); assert.equal((await lea.call('status', {}, 'belluh-pay')).pay.on, false);
  assert.equal((await heard(lea)).filter(m => m.about === 'keep').length, 0);

  const [sam] = await couple(['Sam', 'Maya']);
  await must(service.from('subscriptions').insert({ id: `sub_${sam.id.slice(0, 8)}`, payer: sam.id, customer: 'cus_1', status: 'active', every: 'year', currency: 'USD', amount: 17999, paid_until: new Date(Date.now() + 20 * DAY).toISOString() }));
  await round(sam.id, 'paid-nudges'); await round(sam.id, 'paid-nudges');
  const told = await must(service.from('agent_messages').select('body').eq('user_id', sam.id).eq('meta->>kind', 'duo')); assert.equal(told.length, 1);
  assert.match(told[0].body, /^A reminder: Duo renews on \w+ \d+, \d{4} for \$179\.99\. If you’d rather stop, it’s two taps on your own page\.$/);
});

test('An account that is deleted stops paying first, and is kept if Stripe cannot be reached', async () => {
  const [sam] = await couple(['Sam', 'Maya']), pay = (action, more) => sam.call(action, more, 'belluh-pay');
  const { url } = await pay('checkout', { every: 'year' }), cs = url.split('/').at(-1);
  const { subscription } = await (await fetch(`http://127.0.0.1:3002/stripe/__pay/${cs}`, { method: 'POST' })).json(); await pay('done', { session: cs });
  const down = d => fetch('http://127.0.0.1:3002/stripe/__down', { method: 'POST', body: new URLSearchParams({ down: d }) }), del = () => sam.db.functions.invoke('delete-account', { body: { confirm: true } });
  await down('1'); const { error } = await del(); await down('0');
  assert.equal(error.context.status, 503); assert.equal((await must(service.from('profiles').select('id').eq('id', sam.id))).length, 1);
  await del();
  const gone = JSON.parse(log().trim().split('\n').filter(l => l.includes(`subscriptions/${subscription}`)).at(-1)); assert.equal(gone.method, 'DELETE');
});

test('Nobody reads these tables directly, and two people who part have nothing more planned for them', async () => {
  const [sam, maya] = await couple(['Sam', 'Maya']);
  const { dates: { night: n } } = await sam.call('dates_start', { ...SF, avoid: 'shellfish' });
  for (const p of [sam, maya]) await p.call('dates_answer', { night_id: n.id, answer: 'in' });
  for (const t of ['date_rhythms', 'date_prefs', 'date_nights', 'date_areas', 'subscriptions']) for (const who of [maya.db, anon]) { const { data, error } = await who.from(t).select('*').limit(1); assert.ok(error || !data?.length, t); }
  for (const [f, a] of [['date_say_once', { p_night: n.id, p_who: 'a', p_what: 'x' }]]) assert.ok((await maya.db.rpc(f, a)).error, f);
  await must(maya.db.from('partner_connections').delete().or(`user_id.eq.${sam.id},partner_id.eq.${sam.id}`));
  assert.equal((await must(service.from('date_rhythms').select('id').or(`user_a.eq.${sam.id},user_b.eq.${sam.id}`))).length, 0); assert.equal((await nights(sam))[0].status, 'off'); assert.equal((await must(service.from('plans').select('status').eq('created_by', sam.id)))[0].status, 'cancelled');
});
