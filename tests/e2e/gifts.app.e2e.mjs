// A year of Belluh given, sent and opened, for real (README.md, people.mjs): bought by someone with no account, from a page
// that keeps what they wrote when they turn back at Stripe; a link they send themselves; an envelope that opens for whoever
// it's for; and the year, on for both of them, wherever they signed up.
//   node gifts.app.e2e.mjs [folder for pictures]
import { API, APP, btn, check, couple, finish, must, open, people, pic as shot, says, service, sql } from './people.mjs';
const OUT = process.argv[2], pic = (p, name) => shot(OUT, `gift-${name}`)(p), stripe = path => fetch(`http://127.0.0.1:3002/stripe/${path}`, { method: 'POST' }).then(r => r.json());
const at = p => p.evaluate(() => location.pathname + location.search), h1 = async (p, text, ms) => { const ok = await says(p.locator('h1'), text, ms); return ok; };
const atStripe = async p => { await p.waitForURL('**/stripe/pay/**', { timeout: 12000 }).catch(() => {}); return p.url().match(/cs_\w+/)?.[0]; };
const last = () => must(service.from('gift_orders').select('*').order('created_at', { ascending: false }).limit(1).single());

/** Fills in the gift, up to the button that pays */
async function fill(p, [one, two, from]) {
  const g = p.locator('#gift'), ins = g.locator('form input:visible'); await g.locator('form').waitFor();
  await ins.nth(0).fill(one); await ins.nth(1).fill(two); await g.getByRole('button', { name: 'Next' }).click();
  await g.getByRole('button', { name: 'Wedding' }).click(); await g.getByRole('button', { name: 'A link, right away' }).click();
  await ins.nth(0).fill(from); await ins.nth(1).fill(`${from.toLowerCase()}@example.com`);
  return g.getByRole('button', { name: /^Give it/ });
}
/** Given and paid for, without going through the page: { code, cs } */
async function given(names = ['Priya', 'Alex', 'Sam']) {
  const ask = body => fetch(`${API}/functions/v1/belluh-gift`, { method: 'POST', headers: { 'content-type': 'application/json', origin: APP, 'x-forwarded-for': crypto.randomUUID() }, body: JSON.stringify(body) }).then(x => x.json());
  const r = await ask({ partnerOne: names[0], partnerTwo: names[1], giverName: names[2], giverEmail: 'sam@example.com', occasion: 'Wedding', look: 2, note: 'With love.', delivery: 'link', timezone: 'America/New_York', lang: 'en-US' });
  const cs = r.url.split('/').at(-1), { code } = await must(service.from('gift_orders').select('code').eq('id', r.id).single()); await stripe(`__pay/${cs}`); return { code, cs, id: r.id };
}

// ---------- Someone with no account gives one ----------
let code, cs;
{
  const p = await open(null, { path: '/give' }), give = await fill(p, ['Priya', 'Alexander', 'Sam']);
  check('It says it’s paid once, and what happens if they change their mind', await says(p.locator('#gift'), 'Paid once. It never renews, and we refund it any time before it’s opened.')); await pic(p, '1-give');
  await give.click(); check('Giving goes to Stripe', !!(await atStripe(p)), p.url());
  await p.goBack(); await p.locator('#gift').waitFor(); const g = p.locator('#gift');
  check('Turning back finds it as they left it', await says(g, 'Priya & Alexander', 6000) && await g.locator('form input:visible').nth(0).inputValue() === 'Sam' && await g.getByRole('button', { name: /^Give it/ }).isEnabled(), await g.innerText());
  await p.goto(`${APP}/give`); check('So does Stripe’s own way back', await says(p.locator('#gift'), 'Who’s it from?', 6000) && await p.locator('#gift form input:visible').nth(1).inputValue() === 'sam@example.com');
  await p.locator('#gift').getByRole('button', { name: /^Give it/ }).click(); cs = await atStripe(p); code = (await last()).code;
  await p.goto(`${APP}/gift?g=${code}&s=${cs}`); check('Come back before the money is there, and it waits', await h1(p, 'Almost there.'));
  await stripe(`__pay/${cs}`); check('And changes by itself when it is', await h1(p, 'It’s theirs to open.', 9000)); await pic(p, '2-theirs');
  check('What they typed is no longer kept', await p.evaluate(() => sessionStorage.getItem('belluh_gift_draft')) === null);
  await btn(p, 'Copy the link').click(); const link = await p.evaluate(() => navigator.clipboard.readText()); check('The link to send is the gift’s alone', link === `${APP}/gift?g=${code}`, link);
  await btn(p, 'See what they’ll see').click(); check('They can see what the couple will', await h1(p, 'Sam sent you two something.') && await at(p) === `/gift?g=${code}`);
  check('Nothing of it is kept on the giver’s device', await p.evaluate(() => localStorage.getItem('pending_gift')) === null); await p.context().close();
}

// ---------- The two of them, one already on Belluh with the other ----------
const [priya, alex] = await couple(['Priya', 'Alex']);
{
  const p = await open(null, { path: `/gift?g=${code}` });
  check('It arrives closed, and says who from', await h1(p, 'Sam sent you two something.') && await p.getByText('A date every week').count() === 0); await pic(p, '3-closed');
  await p.locator('[data-envelope]').click(); check('The envelope opens when it’s touched', await h1(p, 'A date every week, for a year.')); await p.waitForTimeout(1700); await pic(p, '4-open');
  await btn(p, 'Start our year').click(); await p.locator('#auth-email').waitFor();
  check('Starting the year is signing up, with it in hand', await h1(p, 'Your year is waiting.') && await p.evaluate(() => localStorage.getItem('pending_gift')) === code); await pic(p, '5-join'); await p.context().close();
}
{
  const p = await open(priya, { paid: true, storage: { pending_gift: code } });
  check('Once she’s in, it’s open, and says who it’s from', await says(p, 'A year for both of you, from Sam.')); await pic(p, '6-in');
  check('And isn’t kept any longer', await p.evaluate(() => localStorage.getItem('pending_gift')) === null);
  await p.goto(`${APP}/?tab=me`); const duo = p.locator('section[aria-label=Duo]'); await duo.waitFor({ timeout: 25000 }); const text = await duo.innerText();
  check('On her page: from whom, until when, and nothing to cancel', /A year for both of you, from Sam\. It’s yours until \w+ \d+, \d{4}, and it doesn’t renew\./.test(text) && !/Cancel|receipts|\$/.test(text), text); await duo.scrollIntoViewIfNeeded(); await pic(p, '7-me');
  await duo.getByRole('link', { name: 'Give a year to another couple' }).click(); await p.locator('#gift form').waitFor({ timeout: 9000 }).catch(() => {}); check('And a way to give one to somebody else', await at(p) === '/give' && await p.locator('#gift form').count() === 1, await at(p)); await p.context().close();
  const q = await open(alex, { paid: true, path: '/?tab=me' }), his = q.locator('section[aria-label=Duo]'); await his.waitFor({ timeout: 25000 }); check('It’s on for him too', /A year for both of you, from Sam\./.test(await his.innerText()), await his.innerText()); await q.context().close();
}
{
  const p = await open(null, { path: `/gift?g=${code}&s=${cs}` }); check('Whoever gave it sees it was opened', await h1(p, 'They opened it.') && await says(p, 'A year has started for Priya & Alexander, thanks to you.')); await p.context().close();
  const q = await open(null, { path: `/gift?g=${code}` }); check('Anyone else with the link is told it’s used', await h1(q, 'This one’s already open.')); await q.context().close();
}

// ---------- Made an account on one device, confirmed it on another ----------
{
  const g = await given(), [lu] = await people(['Lu']), p = await open(lu, { paid: true, meta: { pending_gift: g.code } });
  check('It comes with the account, not only the browser', await says(p, 'A year for both of you, from Sam.')); await p.context().close();
  const [mo] = await people(['Mo']), q = await open(mo, { paid: true, storage: { pending_gift: g.code } }); check('A second pair can’t have the same one', await says(q, 'That gift has already been opened.')); await q.context().close();
}
// ---------- One of them already pays ----------
{
  const g = await given(), [kai] = await couple(['Kai', 'Noa']); sql(`insert into subscriptions (id, payer, customer, status, every, currency, amount, paid_until) values ('sub_kai${kai.id.slice(0, 8)}', '${kai.id}', 'cus_kai', 'active', 'month', 'USD', 2999, now() + interval '20 days')`);
  const p = await open(kai, { paid: true, storage: { pending_gift: g.code } }); check('It waits until what they pay for ends', await says(p, 'You already have Duo, so the gift waits.')); await p.context().close();
  const q = await open(null, { path: `/gift?g=${g.code}` }); check('And is still closed', await h1(q, 'Sam sent you two something.')); await q.context().close();
}
// ---------- Signed in already ----------
{
  const g = await given(), [ana] = await couple(['Ana', 'Ben']), p = await open(ana, { paid: true, path: `/gift?g=${g.code}` });
  await h1(p, 'Sam sent you two something.'); await btn(p, 'Open it').click(); await h1(p, 'A date every week, for a year.'); check('Someone signed in isn’t asked for an account', await p.getByText('I have an account').count() === 0);
  await btn(p, 'Start our year').click(); check('Starting goes home, with the year on', await says(p, 'A year for both of you, from Sam.') && await at(p) === '/', await at(p)); await p.context().close();
}
// ---------- Refunded, mistyped ----------
{
  const g = await given(), p = await open(null, { path: `/gift?g=${g.code}&s=${g.cs}` }); await h1(p, 'It’s theirs to open.'); sql(`update gift_orders set refunded_at = now() where id = '${g.id}'`);
  await p.reload(); check('A refunded gift says so', await h1(p, 'This gift was taken back.')); await p.goto(`${APP}/gift?g=${'x'.repeat(20)}`); check('A link that leads nowhere says so', await h1(p, 'We can’t find that gift.')); await p.context().close();
}
await finish();
