// In with one tap, for real (README.md, docs/one-tap.md): two names on the front page and the button under them open their Belluh, with
// no form anywhere; the other one is in from the link with one tap, called what they're called; and what they have can be kept with
// Google or an email, or lost only by someone who was told. When the server can't do it, the form is still there.
//   node onetap.app.e2e.mjs [folder for pictures]
import { APP, btn, card, check, finish, jwt, must, open, says, service, sql, swipe } from './people.mjs';
const OUT = process.argv[2], pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/tap-${name}.png` }); };
const seen = async (box, ms = 12000) => { try { await box.waitFor({ timeout: ms }); return true; } catch { return false; } }, start = p => p.getByTestId('onboarding');
const who = p => p.evaluate(() => { const k = Object.keys(localStorage).find(x => /^sb-.*-auth-token$/.test(x)); return k ? JSON.parse(localStorage.getItem(k)).user : null; });
const formIn = p => p.locator('#auth-email, #auth-password').count(), next = async p => { await start(p).locator('.deck-btn').last().click(); await p.waitForTimeout(700); };

// ---------- She starts ----------
const anna = await open(null);
await anna.locator('#two-me').fill('Anna'); await anna.locator('#two-them').fill('Tom'); const go = anna.getByTestId('two-open'); await go.waitFor(); await anna.waitForTimeout(1500); await pic(anna, '1-names');
let t = Date.now(); await go.click(); check('“Open our Belluh” deals the first card, and there’s no form', await seen(start(anna)) && await formIn(anna) === 0, await anna.url()); const first = Date.now() - t;
await anna.waitForTimeout(400); await pic(anna, '2-first'); check('Nobody has an account yet', await who(anna) === null);
check('What starting means is said there, with both of them to read', await says(start(anna), /By starting, you agree to our/) && await start(anna).getByRole('button', { name: 'Terms' }).count() === 1);
await anna.getByRole('radio').first().click(); await anna.waitForTimeout(1100); await start(anna).getByRole('button', { name: 'Skip' }).last().click(); await anna.waitForTimeout(700);
check('Their names were on the front page, so nobody asks again', await anna.locator('#start-line').isVisible() && await anna.locator('#start-name').count() === 0); await pic(anna, '3-line');
// The server takes its time over what's planned; the first card doesn't wait for it, and a tap on it isn't lost
const slow = u => /functions\/v1\/belluh-agent/.test(u.pathname); await anna.route(slow, async r => { await new Promise(ok => setTimeout(ok, 2500)); await r.continue().catch(() => {}); });
await anna.locator('#start-line').fill('He saved me the last dumpling.'); t = Date.now(); await next(anna);
check('Her first card is there before the server has said a word', await says(anna.getByTestId('invite-first'), 'Is Tom right here?', 900) && Date.now() - t < 2400, `${Date.now() - t} ms`); await pic(anna, '3b-first'); await anna.unroute(slow);
check('It stays the first one once the server has', await anna.waitForTimeout(1500).then(() => says(anna.getByTestId('invite-first'), 'Is Tom right here?', 500))); await btn(anna, 'Not right now').click(); check('Then she’s in, and the one thing left is asking him out', await seen(anna.getByTestId('invite-first')) && await says(anna, 'Ask Tom out.')); const inside = Date.now() - t; await anna.waitForTimeout(900); await pic(anna, '4-in');
const a = await who(anna); check('It’s an account like any other, that only this browser holds', a?.is_anonymous === true && sql(`select is_anonymous from auth.users where id='${a.id}'`) === 't');
const [pa] = await must(service.from('profiles').select('full_name, partner_name, email').eq('id', a.id)); check('With her name, and his', pa.full_name === 'Anna' && pa.partner_name === 'Tom' && !pa.email, JSON.stringify(pa));
const [line] = await must(service.from('journal_entries').select('content, is_shared').eq('user_id', a.id).like('content', '%dumpling%')); check('Her line is kept, for her alone', line?.is_shared === false);
await btn(anna, 'Send Tom your link').click(); let link = ''; for (let i = 0; i < 30 && !/invite=/.test(link); i++) { await anna.waitForTimeout(300); link = await anna.evaluate(() => navigator.clipboard.readText()).catch(() => ''); }
check('Once he has the link she’s asked, one time, to keep it', await seen(anna.getByTestId('keep-it'), 6000)); await anna.waitForTimeout(500); await pic(anna, '5-keep');
await anna.keyboard.press('Escape'); await anna.reload(); check('She’s still in when she comes back', await seen(anna.getByTestId('invite-first')) && await start(anna).count() === 0); await anna.waitForTimeout(2600); check('And isn’t asked again', await anna.getByTestId('keep-it').count() === 0);

// ---------- He says yes ----------
const tom = await open(null, { path: new URL(link).pathname + new URL(link).search, tz: 'Europe/London', locale: 'en-GB' });
check('The link says who it’s from, and that there’s nothing to fill in', await says(tom, 'Anna invited you.') && await says(tom, 'Free. No account, no form.')); await pic(tom, '6-invited');
t = Date.now(); await tom.locator('.deck-btn').filter({ visible: true }).first().click(); await tom.waitForTimeout(250); await pic(tom, '7-joining');
check('One tap, and he’s at home with her', await seen(tom.getByTestId('today'), 15000) && await says(tom.getByTestId('today'), 'Anna') || await says(tom, 'Tom & Anna', 3000)); const joined = Date.now() - t; await tom.waitForTimeout(1500); await pic(tom, '8-home');
const b = await who(tom), [pb] = await must(service.from('profiles').select('full_name').eq('id', b.id)); check('He’s called what she calls him, having typed nothing', b.is_anonymous === true && pb.full_name === 'Tom' && await formIn(tom) === 0, JSON.stringify(pb));
check('They’re connected, once', sql(`select count(*) from partner_connections where status='connected' and '${a.id}' in (user_id::text, partner_id::text) and '${b.id}' in (user_id::text, partner_id::text)`) === '1');
await anna.reload(); check('Her page opened too', await seen(anna.getByTestId('today'), 15000)); await anna.waitForTimeout(1200); await pic(anna, '9-together');
const eve = await open(null, { path: new URL(link).pathname + new URL(link).search }); await eve.locator('.deck-btn').filter({ visible: true }).first().click();
const told = await says(eve, /expired|already been used|no longer/i, 9000); await eve.waitForTimeout(500); await pic(eve, '9b-used'); check('The same link lets nobody else in: they start one of their own', told && await seen(start(eve)) && sql(`select count(*) from partner_connections where '${a.id}' in (user_id::text, partner_id::text)`) === '1'); await eve.context().close();

// ---------- Keeping it ----------
const keep = tom.getByTestId('keep-it'); await tom.evaluate(() => window.dispatchEvent(new Event('belluh:keep'))); await keep.waitFor(); await tom.locator('#keep-email').fill('taken@test.com'); await keep.getByRole('button', { name: 'Send me the link' }).click();
check('An address that has a Belluh already is said so', await says(keep, 'That email already has a Belluh.')); await tom.locator('#keep-email').fill('tom@test.com'); await keep.getByRole('button', { name: 'Send me the link' }).click();
check('Otherwise a link is on its way', await says(keep, 'Open the link we sent to tom@test.com')); await pic(tom, '10-sent');
await must(service.rpc('test_keep', { p_id: b.id, p_email: 'tom@test.com' })); const back = `${APP}/?kept=email#access_token=${jwt('authenticated', b.id, 'tom@test.com')}&expires_in=7200&expires_at=${Math.floor(Date.now() / 1000) + 7200}&refresh_token=local&token_type=bearer&type=email_change`;
await tom.goto(`${APP}/careers`); await tom.goto(back); check('The link in the email keeps it, and asks for a password for other phones', await says(tom, 'Kept. It opens anywhere you log in.') && await says(tom, /password/i)); await tom.waitForTimeout(400); await pic(tom, '11-kept');
check('It’s the same Belluh, and the address is tidy again', (await who(tom)).id === b.id && !/kept|access_token/.test(tom.url()), tom.url());
await anna.evaluate(() => window.dispatchEvent(new Event('belluh:keep'))); const [asked] = await Promise.all([anna.waitForURL(/__google/, { timeout: 9000 }).then(() => anna.url()).catch(() => ''), anna.getByTestId('keep-it').getByRole('button', { name: 'Continue with Google' }).click()]);
check('Google is asked to join her account, and to bring her back', /provider=google/.test(asked) && /redirect_to=[^&]*kept%3Dgoogle/.test(asked), asked);
await anna.goto(`${APP}/?kept=google&error=server_error&error_code=identity_already_exists&error_description=x`); check('A Google account that’s taken is said so, and she’s still in', await says(anna, 'That Google account already has a Belluh.') && (await who(anna))?.id === a.id);

// ---------- Leaving ----------
await anna.keyboard.press('Escape'); await anna.goto(`${APP}/?tab=me`); check('Her own page says it too', await seen(anna.getByTestId('me-keep'))); await pic(anna, '12-me');
await btn(anna, 'Settings').click(); await btn(anna, 'Log out').click(); check('Logging out says what it would mean first', await says(anna.getByTestId('keep-it'), /nobody can open this Belluh again/i) && !!(await who(anna))); await anna.waitForTimeout(400); await pic(anna, '13-leaving');
await anna.getByTestId('keep-it').getByRole('button', { name: 'Log out anyway' }).click(); await anna.waitForTimeout(2500); check('And then lets her go', await who(anna) === null);

// ---------- Without the front page, and when one tap can't be done ----------
{
  const q = await open(null, { path: '/signup' }); await seen(start(q)); await swipe(q, 'left'); await swipe(q, 'left'); await q.waitForTimeout(300); await pic(q, '14-both');
  check('With no names yet, one card asks for both', await q.locator('#start-name').isVisible() && await q.locator('#start-me').isVisible()); await q.locator('#start-name').fill('Leo'); check('And needs both', await start(q).locator('.deck-btn').last().isDisabled());
  await q.locator('#start-me').fill('Inès'); await q.locator('#start-me').press('Enter'); await q.waitForTimeout(700);
  await q.route('**/auth/v1/signup**', r => r.fulfill({ status: 422, contentType: 'application/json', body: '{"code":"anonymous_provider_disabled","error_code":"anonymous_provider_disabled","msg":"Anonymous sign-ins are disabled"}' }));
  await start(q).getByRole('button', { name: 'Skip' }).last().click(); check('If the server can’t do it, the form is there', await seen(q.locator('#auth-email'), 9000)); await pic(q, '15-form');
  check('With what they said still in hand', await q.evaluate(() => localStorage.getItem('belluh_two')) === JSON.stringify({ me: 'Inès', them: 'Leo' })); await q.context().close();
  const r = await open(null, { path: '/signup' }); await seen(start(r)); await btn(r, 'Log in').click(); check('Whoever has an account logs in from the first card', await seen(r.locator('#auth-email')) && await says(r, 'Welcome back.')); await r.context().close();
  check('No JavaScript errors', [anna, tom, q, r].every(x => !x.errs.length), [anna, tom, q, r].flatMap(x => x.errs).join(' / '));
}
// ---------- The page is closed before the server has it ----------
{
  const q = await open(null, { path: '/signup' }), write = u => /\/rest\/v1\/(journal_entries|occasions)/.test(u.pathname); await seen(start(q)); await q.getByRole('radio').first().click(); await q.waitForTimeout(1100);
  await q.locator('#start-one').fill('2024-03-09'); await next(q); await q.locator('#start-name').fill('Kai'); await q.locator('#start-me').fill('Mo'); await next(q); await q.locator('#start-line').fill('We missed the last train.');
  await q.route(write, r => (r.request().method() === 'POST' ? r.abort() : r.continue())); await next(q);
  check('Home opens on what they said while nothing can be saved', await seen(q.getByTestId('invite-first')) && await says(q, 'Is Kai right here?')); await q.waitForTimeout(600);
  const m = await who(q), held = () => q.evaluate(id => localStorage.getItem(`belluh_begun:${id}`), m.id), kept = () => sql(`select (select count(*) from journal_entries where user_id='${m.id}' and content like '%last train%') || ' line, ' || (select count(*) from occasions where user_id='${m.id}' and source_message='day one') || ' day one'`);
  check('It waits on their phone', kept() === '0 line, 0 day one' && /last train/.test(await held() ?? ''), `${kept()} ${await held()}`);
  await q.unroute(write); await q.reload(); await seen(q.getByTestId('invite-first')); await q.waitForTimeout(1800); check('And is saved when they come back', kept() === '1 line, 1 day one' && await held() === null, `${kept()} ${await held()}`);
  await q.reload(); await seen(q.getByTestId('invite-first')); await q.waitForTimeout(1500); check('Once', kept() === '1 line, 1 day one', kept()); check('No JavaScript errors here either', !q.errs.length, q.errs.join(' / ')); await q.context().close();
}
console.log(`First card ${first} ms after the tap, home ${inside} ms after the last card, the other one in ${joined} ms`);
await finish();
