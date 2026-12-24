// The standing date the way two people meet it: the real app in a browser, on the local stand-in (see README.md). Set up,
// another idea, both in, booked, how it was, the days between, asking someone out before they've joined, two cities, and
// Duo. It makes its own couples. Needs psql, and the app served on 4175 against http://127.0.0.1:3000.
//   node dates.app.e2e.mjs [folder for pictures]     (PLAYWRIGHT=/path/to/playwright/index.mjs, APP=http://127.0.0.1:4175)
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

const OUT = process.argv[2], APP = process.env.APP ?? 'http://127.0.0.1:4175', URL_ = 'http://127.0.0.1:3000', SECRET = 'belluh-local-test-secret-0123456789abcdef', DAY = 86_400_000, HOUR = 3_600_000;
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  (${String(detail).replace(/\s+/g, ' ').slice(0, 220)})`}`); };
const jwt = (role, sub = '', email = '') => {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), h = b({ alg: 'HS256', typ: 'JWT' }), p = b({ role, ...(sub ? { sub, email } : {}), aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 7200 });
  return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`;
};
const client = token => createClient(URL_, jwt('anon'), { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
const service = client(jwt('service_role')), must = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };
const sql = q => execFileSync('psql', ['-q', '-t', '-A', '-d', process.env.PGDATABASE ?? 'belluh', '-c', q]).toString().trim();
async function people(names, settings = []) {
  const ids = names.map(() => crypto.randomUUID());
  sql(`insert into auth.users (id, email) values ${ids.map((id, i) => `('${id}', '${names[i].toLowerCase()}-${id.slice(0, 6)}@test.com')`).join(', ')}`);
  await must(service.from('profiles').upsert(ids.map((id, i) => ({ id, email: `${id.slice(0, 6)}@test.com`, full_name: `${names[i]} Test`, partner_name: names[1 - i] ?? (names.length === 1 && names[0] === 'Sam' ? 'Maya' : null) }))));
  await must(service.from('agent_settings').upsert(ids.map((id, i) => ({ user_id: id, timezone: 'America/Los_Angeles', country: 'US', lang: 'en-US', reminders_enabled: true, proactivity: 'normal', ...settings[i] }))));
  return ids.map((id, i) => { const email = `${id.slice(0, 6)}@test.com`, c = client(jwt('authenticated', id, email)); return { id, email, name: names[i], call: async (action, more = {}, fn = 'belluh-agent') => (await c.functions.invoke(fn, { body: { action, timezone: settings[i]?.timezone ?? 'America/Los_Angeles', ...more } })).data }; });
}
async function couple(names = ['Sam', 'Maya'], settings = []) {
  const [a, b] = await people(names, settings);
  await must(service.from('partner_connections').insert({ user_id: a.id, partner_id: b.id, status: 'connected' }));
  await must(service.from('journal_entries').insert([[a, 'We walked home the long way and it was perfect'], [b, 'Dreaming of noodles again']].map(([p, content], i) => ({ user_id: p.id, content, title: null, type: 'text', is_shared: true, date: new Date(Date.now() - (i + 1) * DAY).toISOString() }))));
  return [a, b];
}
const shift = (id, hours) => must(service.from('date_nights').update({ starts_at: new Date(Date.now() + hours * HOUR).toISOString(), on_day: new Date(Date.now() + hours * HOUR).toISOString().slice(0, 10) }).eq('id', id));
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6], SF = 'Mission District, San Francisco';

const b = await chromium.launch();
async function open(who, { path = '/', locale = 'en-US', tz = 'America/Los_Angeles', paid = false, storage = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale, timezoneId: tz, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const session = who && JSON.stringify({ access_token: jwt('authenticated', who.id, who.email), token_type: 'bearer', expires_in: 7200, expires_at: Math.floor(Date.now() / 1000) + 7200, refresh_token: 'local', user: { id: who.id, email: who.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: { full_name: `${who.name} Test` }, created_at: '2026-01-01T00:00:00Z' } });
  await ctx.addInitScript(([s, id, more]) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); if (s) { localStorage.setItem('sb-127-auth-token', s); localStorage.setItem(`belluh_onboarded:${id}`, '1'); } for (const [k, v] of Object.entries(more)) localStorage.setItem(k, v); }, [session, who?.id, storage]);
  // The same functions with a payment key, for the part about Duo
  if (paid) await ctx.route('**/functions/v1/belluh-agent', r => r.continue({ url: r.request().url().replace('belluh-agent', 'paid-agent') }));
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(APP + path, { waitUntil: 'load' });
  return p;
}
const card = p => p.locator('[data-testid=date-night]'), btn = (p, name) => p.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
const says = async (p, text, ms = 25000) => { try { await card(p).getByText(text).filter({ visible: true }).first().waitFor({ timeout: ms }); return true; } catch { return false; } };
/** The words leave the card */
const gone = async (p, text, ms = 15000) => { try { await card(p).getByText(text).filter({ visible: true }).first().waitFor({ state: 'hidden', timeout: ms }); return true; } catch { return false; } };
const all = p => card(p).innerText();
const pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/dates-${name}.png` }); };

// ---------- One city ----------
{
  const [sam, maya] = await couple();
  const p = await open(sam);
  check('Home opens with the offer', await says(p, 'A date every week that neither of you had to plan.')); await pic(p, '1-offer');
  await btn(p, 'Plan our first date').click();
  const sheet = p.getByRole('dialog');
  await sheet.getByLabel('Where you go out').fill('Nowhere At All');
  await sheet.getByRole('button', { name: 'Plan our first date' }).click();
  check('A place that isn’t on the map is said so, beside the field', await sheet.getByText('That isn’t on the map').waitFor({ timeout: 15000 }).then(() => true, () => false));
  await sheet.getByLabel('Where you go out').fill(SF); await sheet.getByLabel('Anything to avoid?').fill('shellfish');
  for (const d of ['Sunday', 'Monday', 'Tuesday', 'Wednesday']) await sheet.getByRole('button', { name: d }).click();
  await sheet.getByRole('button', { name: 'Plan our first date' }).click();
  check('One evening, with a real place, on Home', await says(p, 'Ramen, then the long way home') && /Taishoken/.test(await all(p)), await all(p).catch(() => '')); await pic(p, '2-evening');
  await btn(p, 'Another idea').click(); await btn(p, 'Something new').click();
  check('Another idea is another place', await gone(p, 'Taishoken') && await says(p, 'It’s on when you’re both in.') && !/Taishoken/.test(await all(p)), await all(p));
  await btn(p, 'I’m in').click();
  check('Waiting for the other one', await says(p, 'Waiting for Maya'));

  const q = await open(maya);
  check('She sees he is in, and is asked', await says(q, 'Sam is in. Are you?')); await pic(q, '3-hers');
  check('What he avoids is nowhere on her screen', !/shellfish/i.test(await q.evaluate(() => document.documentElement.innerHTML)));
  await btn(q, 'I’m in').click();
  check('Two yeses, and it’s on', await says(q, 'It’s on') && await says(q, 'Something to ask each other')); await pic(q, '4-on');
  await q.waitForTimeout(900);
  check('The same evening isn’t on Home twice', await q.getByText('Ramen, then the long way home').count() === 1, await q.getByText('Ramen, then the long way home').count());
  await btn(q, 'We’ve booked it').click(); check('She booked it', await says(q, 'You booked the table'));
  const asked = await says(q, 'Which evenings suit you?'); await q.getByRole('button', { name: 'Save', exact: true }).click();
  check('Her evenings are asked for once', asked && await gone(q, 'Which evenings suit you?'), await all(q));
  await p.reload(); check('He sees who booked it', await says(p, 'Maya booked the table'));

  const n = (await sam.call('dates')).dates.night;
  await shift(n.id, -20); await must(service.from('plans').update({ status: 'cancelled' }).eq('id', n.plan));
  await q.reload(); check('The morning after, she’s asked how it was', await says(q, 'How was it?')); await pic(q, '5-after');
  await btn(q, 'Loved it').click(); check('Only Bella sees the answer', await says(q, 'Only Bella sees this'));
  await btn(q, 'Write a line about it').click();
  check('Writing about it starts from the evening', await q.getByText('Ramen, then the long way home').first().waitFor({ timeout: 6000 }).then(() => true, () => false));
  await p.reload(); await says(p, 'How was it?');
  check('He isn’t told what she said', !/loved/i.test((await all(p)).replace('Loved it', '')));
  await btn(p, 'It was fine').click(); await btn(p, 'Close').click();
  check('Then the quiet in between', await says(p, 'One date so far'));
  await btn(p, 'Change').click(); await p.getByRole('dialog').getByRole('button', { name: 'Pause our dates' }).click();
  check('Paused in one tap', await says(p, 'Your dates are paused.'));
  await btn(p, 'Start again').click(); check('And started again', await gone(p, 'Your dates are paused.'));
  check('Nothing broke on the way', !p.errs.length && !q.errs.length, [...p.errs, ...q.errs].join(' | '));
  await p.context().close(); await q.context().close();
}

// ---------- Before a partner has joined ----------
{
  const [sam] = await people(['Sam']);
  const p = await open(sam);
  check('Alone, the date is how you ask them', await says(p, 'Ask Maya out.'));
  await btn(p, 'Plan our first date').click(); await p.getByRole('dialog').getByLabel('Where you go out').fill(SF);
  await p.getByRole('dialog').getByRole('button', { name: 'Plan our first date' }).click();
  await says(p, 'Ramen, then the long way home'); await btn(p, 'Ask Maya').click(); await says(p, 'Copied.');
  const text = await p.evaluate(() => navigator.clipboard.readText()), url = new URL(text.match(/https?:\S+/)?.[0] ?? APP);
  check('The message says the day and what it is, with the link', /evening, around .*Ramen, then the long way home\. Are you in\?/.test(text) && url.searchParams.get('date') === '1', text);
  const q = await open(null, { path: `${url.pathname}${url.search}` });
  await q.getByText('Sam asked').first().waitFor({ timeout: 8000 }).catch(() => {});
  const seen = await q.locator('main').innerText(); await pic(q, '6-invited');
  check('They see who asked, the day and the title, and not where', /Sam asked\s+you out\./.test(seen.replace(/\n/g, ' ')) && /around/.test(seen) && /Ramen, then/.test(seen.replace(/\n/g, ' ')) && !/Taishoken|Dolores/.test(await q.content()), seen);
  await btn(q, 'I’m in').click(); await q.locator('#auth-email').waitFor({ timeout: 8000 });
  const kept = await q.evaluate(() => ({ ...localStorage })); await q.context().close();
  const [maya] = await people(['Maya']);
  const m = await open(maya, { path: `/?invite=${url.searchParams.get('invite')}&from=Sam`, storage: { belluh_im_in: kept.belluh_im_in ?? '', pending_invite_id: kept.pending_invite_id ?? '' } });
  await m.getByRole('button', { name: 'Connect', exact: true }).click({ timeout: 12000 });
  check('Signed up and connected, their "I’m in" already counted', await says(m, 'It’s on')); await pic(m, '7-joined');
  await m.waitForTimeout(1500);
  check('They aren’t asked to connect a second time', await m.getByRole('button', { name: 'Connect', exact: true }).count() === 0);
  await p.reload(); check('And he sees it’s on', await says(p, 'It’s on'));
  check('Nothing broke here either', !p.errs.length && !m.errs.length, [...p.errs, ...m.errs].join(' | '));
  await p.context().close(); await m.context().close();
}

// ---------- Two cities ----------
{
  const [sam, ren] = await couple(['Sam', 'Ren'], [{}, { timezone: 'Asia/Tokyo', country: 'JP', lang: 'ja-JP' }]);
  const p = await open(sam);
  await says(p, 'A date every week'); await btn(p, 'Plan our first date').click();
  const s = p.getByRole('dialog'); await s.getByLabel('Where you go out').fill(SF); await s.getByText('We live in different places').click(); await s.getByLabel('Where Ren lives').fill('Nakameguro, Tokyo');
  await s.getByRole('button', { name: 'Plan our first date' }).click(); await says(p, 'Same noodles, two cities');
  const his = await all(p); check('Each has their own clock and their own place', /for Ren/.test(his) && /You\s+Taishoken/.test(his) && /Ren\s+麺処ほん田/.test(his), his); await pic(p, '8-two-cities');
  await btn(p, 'I’m in').click(); await says(p, 'Waiting for Ren');
  const q = await open(ren, { locale: 'ja-JP', tz: 'Asia/Tokyo' });
  await says(q, 'Samさんは行くそうです。あなたは？'); const hers = await all(q);
  check('In Tokyo it’s in Japanese, with the Tokyo place first', /ごろ/.test(hers) && hers.indexOf('麺処ほん田') < hers.indexOf('Taishoken'), hers); await pic(q, '9-tokyo');
  await p.context().close(); await q.context().close();
}

// ---------- Duo ----------
{
  const [sam, maya] = await couple();
  for (let i = 0; i < 2; i++) {
    let n = (await sam.call(i ? 'dates_pause' : 'dates_start', i ? { paused: false } : { every: 'week', evenings: EVERY_DAY, budget: 80, place: SF }, 'paid-agent')).dates.night;
    if (!n) { sql(`update date_rhythms set not_before = null where user_a in ('${sam.id}', '${maya.id}')`); await fetch(`${URL_}/functions/v1/paid-nudges?force=dates&user=${sam.id}`, { headers: { 'x-cron-secret': 'cron-test' } }); n = (await sam.call('dates', {}, 'paid-agent')).dates.night; }
    for (const x of [sam, maya]) await x.call('dates_answer', { night_id: n.id, answer: 'in' }, 'paid-agent');
    await shift(n.id, -24 * (14 - i * 7));
    for (const x of [sam, maya]) await x.call('dates_felt', { night_id: n.id, felt: 'loved' }, 'paid-agent');
  }
  let p = await open(sam, { paid: true });
  check('After two free dates, the price for both of them', await says(p, 'Keep them coming?') && /\$29\.99\s+a month for both of you/.test(await all(p)) && /renews until you stop it/.test(await all(p)), await all(p)); await pic(p, '10-keep');
  await btn(p, 'Keep them coming').click(); await p.waitForURL('**/stripe/pay/**', { timeout: 9000 }).catch(() => {});
  const cs = p.url().match(/cs_\w+/)?.[0]; check('The card is typed at Stripe', !!cs, p.url());
  await fetch(`http://127.0.0.1:3002/stripe/__pay/${cs}`, { method: 'POST' }); await p.context().close();
  p = await open(sam, { paid: true, path: `/?duo=${cs}` });
  check('Back, it’s on for both and the next date is there', await p.getByText('You’re both on Duo.').waitFor({ timeout: 25000 }).then(() => true, () => false) && await says(p, 'It’s on when you’re both in.')); await pic(p, '11-back');
  check('The address is tidied', !p.url().includes('duo='), p.url());
  await p.goto(`${APP}/?tab=me`); const duo = p.locator('section[aria-label=Duo]');
  await duo.waitFor({ timeout: 25000 }); check('Your page says what it costs and when it renews', /\$29\.99 a month\. Renews /.test(await duo.innerText()), await duo.innerText());
  await duo.getByRole('button', { name: 'Cancel Duo' }).click(); await duo.getByRole('button', { name: 'Yes, cancel' }).click();
  check('Cancelled in two taps, on until what’s paid ends', await duo.getByText(/Ends /).waitFor({ timeout: 8000 }).then(() => true, () => false), await duo.innerText());
  await duo.getByRole('button', { name: 'Keep Duo' }).click(); check('Or kept', await duo.getByText(/Renews /).waitFor({ timeout: 8000 }).then(() => true, () => false));
  const q = await open(maya, { paid: true, path: '/?tab=me' }), hers = q.locator('section[aria-label=Duo]');
  await hers.waitFor({ timeout: 25000 }).catch(() => {}); check('She’s covered, and isn’t asked for a card', /Sam has you both covered\./.test(await hers.innerText()) && await hers.getByRole('button').count() === 0, await hers.innerText());
  await p.context().close(); await q.context().close();
}
await b.close();
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);
