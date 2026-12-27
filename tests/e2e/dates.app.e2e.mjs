// The standing date the way two people meet it: the real app in a browser, on the local stand-in (see README.md and
// people.mjs). Set up from the first card, another idea, a swipe each and it's on, the ticket, booked, how it was, the days
// between, asking someone out before they've joined, two cities, and Duo. It makes its own couples.
//   node dates.app.e2e.mjs [folder for pictures]
import { API, APP, SF, EVERY_DAY, btn, card, check, couple, finish, gone, must, open, people, says, service, shift, sql, swipe } from './people.mjs';
const OUT = process.argv[2], pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/dates-${name}.png` }); };
const evening = p => p.getByTestId('evening'), tickets = p => p.getByTestId('tickets'), its = p => p.getByTestId('its-on'), close = async p => { await p.keyboard.press('Escape'); await p.waitForTimeout(500); };
const seeEvening = async p => { await btn(p, 'Your tickets').click(); await tickets(p).getByRole('button').filter({ hasText: /Ramen|noodles|evening/i }).first().click(); await evening(p).waitFor(); return evening(p); };

// ---------- One city ----------
{
  const [sam, maya] = await couple();
  const p = await open(sam);
  check('The first card is the offer', await says(card(p), 'A date every week that neither of you had to plan.')); await pic(p, '1-offer');
  await btn(p, 'Plan our first date').click();
  const sheet = p.getByRole('dialog');
  await sheet.getByLabel('Where you go out').fill('Nowhere At All');
  await sheet.getByRole('button', { name: 'Plan our first date' }).click();
  check('A place that isn’t on the map is said so, beside the field', await says(sheet, 'That isn’t on the map'));
  await sheet.locator('#date-place').fill('the mission sf'); await sheet.locator('#date-place').blur(); check('What she understood is read back under what was typed', await says(sheet, 'Mission District, San Francisco') && await gone(sheet, 'That isn’t on the map')); await pic(p, '1-read-back');
  await sheet.getByLabel('Where you go out').fill(SF); await sheet.getByLabel('Anything to avoid?').fill('shellfish');
  for (const d of ['Sunday', 'Monday', 'Tuesday', 'Wednesday']) await sheet.getByRole('button', { name: d }).click();
  await sheet.getByRole('button', { name: 'Plan our first date' }).click();
  check('One evening, on the top card', await says(card(p), 'Ramen, then the long way home') && await says(card(p), 'It’s on when you’re both in.')); await pic(p, '2-evening');
  await card(p).click({ position: { x: 160, y: 120 } });
  check('A tap opens all of it, with a real place', await says(evening(p), /Taishoken/), await evening(p).innerText().catch(() => '')); await pic(p, '3-all-of-it'); await close(p);
  await btn(p, 'Another idea').click(); await btn(p, 'Something new').click(); await says(card(p), 'It’s on when you’re both in.');
  await card(p).click({ position: { x: 160, y: 120 } }); await evening(p).waitFor();
  check('Another idea is another place', !/Taishoken/.test(await evening(p).innerText()), await evening(p).innerText()); await close(p);
  await swipe(p); check('A swipe right is a yes, and the card is gone', await gone(card(p), 'It’s on when you’re both in.', 4000));
  await btn(p, 'Your tickets').click(); check('Half a ticket, waiting for the other one', await says(tickets(p), 'Waiting for Maya')); await close(p);

  const q = await open(maya);
  check('She sees he is in, and is asked', await says(card(q), 'Sam is in. Are you?')); await pic(q, '4-hers');
  check('What he avoids is nowhere on her screen', !/shellfish/i.test(await q.evaluate(() => document.documentElement.innerHTML)));
  await swipe(q);
  check('Two yeses, and it’s on, with a ticket for two', await says(its(q), 'It’s on.') && /Admit\s+two/.test(await its(q).innerText()) && await says(its(q), 'Ramen, then the long way home')); await q.waitForTimeout(1200); await pic(q, '5-on');
  await close(q); check('Said once, not again', await its(q).count() === 0);
  const hers = await seeEvening(q); check('The evening in full', await says(hers, 'It’s on') && await says(hers, 'Something to ask each other')); await pic(q, '6-in-full');
  await btn(q, 'We’ve booked it').click(); check('She booked it', await says(hers, 'You booked the table'));
  const asked = await says(hers, 'Which evenings suit you?'); await hers.getByRole('button', { name: 'Save', exact: true }).click();
  check('Her evenings are asked for once', asked && await gone(hers, 'Which evenings suit you?')); await close(q); await close(q);
  await p.reload(); check('He’s shown the moment too', await says(its(p), 'It’s on.')); await close(p);
  const his = await seeEvening(p); check('And who booked it', await says(his, 'Maya booked the table')); await close(p); await close(p);

  const n = (await sam.call('dates')).dates.night;
  await shift(n.id, -20); await must(service.from('plans').update({ status: 'cancelled' }).eq('id', n.plan));
  await q.reload(); check('The morning after, the first card asks how it was', await says(card(q), 'How was it?') && await says(card(q), 'Only Bella sees this')); await pic(q, '7-after');
  await btn(q, 'Loved it').click(); check('Then offers to write it down', await says(card(q), 'Write a line about it'));
  await btn(q, 'Write it down').click(); check('Starting from the evening', await says(q, 'Ramen, then the long way home', 6000)); await pic(q, '8-write');
  await p.reload(); await says(card(p), 'How was it?');
  check('He isn’t told what she said', !/loved/i.test((await p.getByTestId('today').innerText()).replace(/Loved it/g, '')));
  await btn(p, 'It was fine').click(); await btn(p, 'Your tickets').click();
  check('The ticket is kept', await says(tickets(p), 'One date so far') && await says(tickets(p), 'Ramen, then the long way home')); await p.waitForTimeout(500); await pic(p, '9-kept');
  await btn(p, 'Your dates').click(); const dlg = p.getByRole('dialog').last(); await dlg.getByRole('button', { name: 'Pause our dates' }).click(); await p.waitForTimeout(1200);
  check('Paused in one tap', (await sam.call('dates')).dates.setup.paused === true);
  await btn(p, 'Your tickets').click(); await btn(p, 'Your dates').click(); await p.getByRole('dialog').last().getByRole('button', { name: 'Start again' }).click(); await p.waitForTimeout(1200);
  check('And started again', (await sam.call('dates')).dates.setup.paused === false);
  check('Nothing broke on the way', !p.errs.length && !q.errs.length, [...p.errs, ...q.errs].join(' | '));
  await p.context().close(); await q.context().close();
}

// ---------- Before a partner has joined ----------
{
  const [sam] = await people(['Sam']);
  const p = await open(sam), first = p.getByTestId('invite-first');
  await btn(p, 'Not right now').click(); check('Alone, the date is how you ask them', await says(first, 'Ask Maya out.'));
  await btn(p, 'Plan our first date').click(); await p.getByRole('dialog').getByLabel('Where you go out').fill(SF);
  await p.getByRole('dialog').getByRole('button', { name: 'Plan our first date' }).click();
  await says(card(p), 'Ramen, then the long way home'); await btn(p, 'Ask Maya').click();
  check('Asked, and half a ticket waits', await says(first, 'Copied.') && await says(first, 'Waiting for Maya')); await pic(p, '10-asked');
  const text = await p.evaluate(() => navigator.clipboard.readText()), url = new URL(text.match(/https?:\S+/)?.[0] ?? APP);
  check('The message says the day and what it is, with the link', /evening, around .*Ramen, then the long way home\. Are you in\?/.test(text) && url.searchParams.get('date') === '1', text);
  const q = await open(null, { path: `${url.pathname}${url.search}` });
  await q.getByText('Sam asked').first().waitFor({ timeout: 8000 }).catch(() => {});
  const seen = (await q.locator('main').innerText()).replace(/\n/g, ' '); await pic(q, '11-invited');
  check('They see who asked, the day and the title, and not where', /Sam asked\s+you out\./.test(seen) && /around/.test(seen) && /Ramen, then/.test(seen) && !/Taishoken|Dolores/.test(await q.content()), seen);
  await swipe(q); check('A swipe right is the yes: they’re in, with nothing to fill in, and it’s on', await says(its(q), 'It’s on.') && await q.locator('#auth-email').count() === 0); await pic(q, '12-its-on');
  await q.waitForTimeout(1500);
  check('They aren’t asked to connect a second time', await q.getByRole('button', { name: 'Connect', exact: true }).count() === 0);
  check('And he sees it’s on, without touching anything', await says(its(p), 'It’s on.', 60_000)); await pic(p, '13-he-sees');
  // Someone who has an account already, and is signed in, is asked before anything is connected
  const [ben, maya] = [(await people(['Ben']))[0], (await people(['Maya']))[0]], token = await must(ben.db.rpc('create_partner_invite')), m = await open(maya, { path: `/?invite=${token}&from=Ben` });
  await m.getByRole('button', { name: 'Connect', exact: true }).click({ timeout: 12000 }); check('With an account, one tap connects them', await says(m, 'You\'re connected with Ben.') || await says(m, 'Maya & Ben')); await pic(m, '13-joined');
  check('Nothing broke here either', !p.errs.length && !q.errs.length && !m.errs.length, [...p.errs, ...q.errs, ...m.errs].join(' | '));
  await p.context().close(); await q.context().close(); await m.context().close();
}

// ---------- Two cities ----------
{
  const [sam, ren] = await couple(['Sam', 'Ren'], [{}, { timezone: 'Asia/Tokyo', country: 'JP', lang: 'ja-JP' }]);
  const p = await open(sam);
  await says(card(p), 'A date every week'); await btn(p, 'Plan our first date').click();
  const s = p.getByRole('dialog'); await s.getByLabel('Where you go out').fill(SF); await s.getByText('We live in different places').click(); await s.getByLabel('Where Ren lives').fill('Nakameguro, Tokyo');
  await s.getByRole('button', { name: 'Plan our first date' }).click(); await says(card(p), 'Same noodles, two cities');
  check('Their time is on the card too', await says(card(p), /for Ren/)); await card(p).click({ position: { x: 160, y: 120 } }); await evening(p).waitFor();
  const his = await evening(p).innerText(); check('Each has their own place', /You\s+Taishoken/.test(his) && /Ren\s+麺処ほん田/.test(his), his); await pic(p, '14-two-cities'); await close(p);
  await swipe(p);
  const q = await open(ren, { locale: 'ja-JP', tz: 'Asia/Tokyo' });
  check('In Tokyo it’s in Japanese, on Tokyo’s clock', await says(card(q), 'Samさんは行くそうです。あなたは？') && /ごろ/.test(await card(q).innerText()), await card(q).innerText()); await pic(q, '15-tokyo');
  await card(q).click({ position: { x: 160, y: 120 } }); await evening(q).waitFor(); const hers = await evening(q).innerText();
  check('With the Tokyo place first', hers.indexOf('麺処ほん田') >= 0 && hers.indexOf('麺処ほん田') < hers.indexOf('Taishoken'), hers);
  await p.context().close(); await q.context().close();
}

// ---------- The season ticket ----------
{
  const [kai, noa] = await couple(['Kai', 'Noa']);
  // Two yeses greet whoever opens the app next; the wall is behind that
  const wall = async p => { await its(p).waitFor({ timeout: 9000 }).then(() => close(p)).catch(() => {}); await btn(p, 'Your tickets').click(); await tickets(p).waitFor(); };
  const n = (await kai.call('dates_start', { every: 'week', evenings: EVERY_DAY, budget: 80, place: SF }, 'paid-agent')).dates.night;
  for (const x of [kai, noa]) await x.call('dates_answer', { night_id: n.id, answer: 'in' }, 'paid-agent');
  let p = await open(kai, { paid: true }); await wall(p);
  check('The season ticket is on the wall from the first date on, with what each evening comes to', await says(tickets(p), 'Want the whole season?') && await says(tickets(p), '$179.99') && await says(tickets(p), 'That’s $3.47 a date.') && await says(tickets(p), /renews until you stop it/), await tickets(p).innerText()); await p.waitForTimeout(700); await pic(p, '19-season-wall');
  await p.context().close();
  p = await open(kai); await wall(p); await p.waitForTimeout(600);
  check('Nobody is asked where payments are off', await p.getByTestId('season').count() === 0); await p.context().close();
  await shift(n.id, -30); for (const x of [kai, noa]) await x.call('dates_felt', { night_id: n.id, felt: 'loved' }, 'paid-agent');
  p = await open(noa, { paid: true }); await p.locator('[data-card]').first().waitFor();
  for (let i = 0; i < 6 && !(await p.locator('[data-card^="season:"]').first().isVisible().catch(() => false)) && await p.locator('.deck-btn').count(); i++) { const top = await p.evaluate(() => document.querySelector('[data-card]')?.dataset.card); if (top?.startsWith('season:')) break; await swipe(p, 'left'); await p.waitForTimeout(500); }
  check('Once they’ve both loved one, the season is a card', await says(card(p), 'Want the whole season?') && await says(card(p), '52 evenings neither of you has to plan.') && await says(card(p), 'That’s $3.47 a date.'), await card(p).innerText().catch(() => 'no card')); await pic(p, '20-season-card');
  await btn(p, 'Get the season ticket').click(); await p.waitForURL('**/stripe/pay/**', { timeout: 9000 }).catch(() => {});
  const cs = p.url().match(/cs_\w+/)?.[0]; check('It opens Stripe', !!cs, p.url());
  await fetch(`http://127.0.0.1:3002/stripe/__pay/${cs}`, { method: 'POST' }); await p.context().close();
  p = await open(noa, { paid: true, path: `/?duo=${cs}` }); check('Back, it’s on for both', await says(p, 'You’re both on Duo.'));
  await wall(p); await p.waitForTimeout(600); check('Bought, it isn’t offered again', await p.getByTestId('season').count() === 0);
  await p.goto(`${APP}/?tab=me`); check('At the year’s price', await says(p.locator('section[aria-label=Duo]'), /\$179\.99 a year\. Renews /), await p.locator('section[aria-label=Duo]').innerText().catch(() => '')); await p.context().close();
  p = await open(kai, { paid: true, path: '/?tab=me' }); const duo = p.locator('section[aria-label=Duo]'); await duo.waitFor({ timeout: 25000 }).catch(() => {});
  check('And it’s the year, for both', /Noa has you both covered\./.test(await duo.innerText()), await duo.innerText()); await p.context().close();
}

// ---------- Duo ----------
{
  const [sam, maya] = await couple();
  for (let i = 0; i < 2; i++) {
    let n = (await sam.call(i ? 'dates_pause' : 'dates_start', i ? { paused: false } : { every: 'week', evenings: EVERY_DAY, budget: 80, place: SF }, 'paid-agent')).dates.night;
    if (!n) { sql(`update date_rhythms set not_before = null where user_a in ('${sam.id}', '${maya.id}')`); await fetch(`${API}/functions/v1/paid-nudges?force=dates&user=${sam.id}`, { headers: { 'x-cron-secret': 'cron-test' } }); n = (await sam.call('dates', {}, 'paid-agent')).dates.night; }
    for (const x of [sam, maya]) await x.call('dates_answer', { night_id: n.id, answer: 'in' }, 'paid-agent');
    await shift(n.id, -24 * (14 - i * 7));
    for (const x of [sam, maya]) await x.call('dates_felt', { night_id: n.id, felt: 'loved' }, 'paid-agent');
  }
  const [ann] = await couple(['Ann', 'Bo']), a = await open(ann, { paid: true });
  check('Where Duo is sold, the first card says what’s free', await says(card(a), 'We plan your first two for free.')); await a.context().close();
  let p = await open(sam, { paid: true });
  check('After two free dates, the price for both of them', await says(card(p), 'Keep them coming?') && /\$29\.99\s+a month for both of you/.test(await card(p).innerText()) && /renews until you stop it/.test(await card(p).innerText()), await card(p).innerText()); await pic(p, '16-keep');
  await btn(p, 'Keep them coming').click(); await p.waitForURL('**/stripe/pay/**', { timeout: 9000 }).catch(() => {});
  const cs = p.url().match(/cs_\w+/)?.[0]; check('The card is typed at Stripe', !!cs, p.url());
  await fetch(`http://127.0.0.1:3002/stripe/__pay/${cs}`, { method: 'POST' }); await p.context().close();
  p = await open(sam, { paid: true, path: `/?duo=${cs}` });
  check('Back, it’s on for both and the next date is there', await says(p, 'You’re both on Duo.') && await says(card(p), 'It’s on when you’re both in.')); await pic(p, '17-back');
  check('The address is tidied', !p.url().includes('duo='), p.url());
  await btn(p, 'Your tickets').click(); check('Both dates they had are kept, the ones they both loved marked', await says(tickets(p), '2 dates so far') && await tickets(p).getByRole('img', { name: 'You both loved it' }).count() === 2); await p.waitForTimeout(500); await pic(p, '18-tickets');
  await p.goto(`${APP}/?tab=me`); const duo = p.locator('section[aria-label=Duo]');
  await duo.waitFor({ timeout: 25000 }); check('Your page says what it costs and when it renews', /\$29\.99 a month\. Renews /.test(await duo.innerText()), await duo.innerText());
  await duo.getByRole('button', { name: 'Cancel Duo' }).click(); await duo.getByRole('button', { name: 'Yes, cancel' }).click();
  check('Cancelled in two taps, on until what’s paid ends', await says(duo, /Ends /, 8000), await duo.innerText());
  await duo.getByRole('button', { name: 'Keep Duo' }).click(); check('Or kept', await says(duo, /Renews /, 8000));
  const q = await open(maya, { paid: true, path: '/?tab=me' }), hers = q.locator('section[aria-label=Duo]');
  await hers.waitFor({ timeout: 25000 }).catch(() => {}); check('She’s covered, and isn’t asked for a card', /Sam has you both covered\./.test(await hers.innerText()) && await hers.getByRole('button').count() === 0, await hers.innerText());
  await p.context().close(); await q.context().close();
}
await finish();
