// The first minutes, for real (README.md, people.mjs): the day counted on the front page is still there after signing up,
// four cards, and then asking them out. Only a brand-new account sees it, nothing has to be answered but a name, what was
// said is kept where both of them will find it, and it never comes back: not after a reload, not on another device.
//   node onboarding.e2e.mjs [folder for pictures]
import { DAY, btn, card, check, dateKey, finish, must, open, people, says, service, swipe } from './people.mjs';
const OUT = process.argv[2], pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/start-${name}.png` }); };
const start = p => p.getByTestId('onboarding'), first = p => p.getByTestId('invite-first'), next = async p => { await start(p).locator('.deck-btn').last().click(); await p.waitForTimeout(700); };
const seen = async (box, ms = 12000) => { try { await box.waitFor({ timeout: ms }); return true; } catch { return false; } };

// ---------- The front page asks which day it is, and signing up starts from it ----------
const one = new Date(Date.now() - 411 * DAY), key = dateKey(one);
{
  const v = await open(null), deck = v.locator('[data-deck]').first();
  await deck.focus(); for (let i = 0; i < 7; i++) { await v.keyboard.press('ArrowRight'); await v.waitForTimeout(620); }
  await v.locator('#which-day').fill(key);
  check('The last card on the front page says what day it is', await says(v.getByTestId('days'), 'Day 412', 5000)); await pic(v, '1-front');
  await btn(v, 'Keep it going').click(); check('And the first cards start there, with no form', await seen(start(v)) && await v.locator('#auth-email').count() === 0); await pic(v, '2-join');
  await v.getByRole('radio').first().click(); await v.waitForTimeout(1100); check('With that day on the second one', await says(card(v), 'Day 412'));
  await v.context().close();
}

// ---------- A brand-new account ----------
const [dan] = await people(['Dan']);
await must(service.from('profiles').update({ partner_name: null }).eq('id', dan.id));
const p = await open(dan, { fresh: true, storage: { belluh_day_one: key } });
check('A new account starts with how you met', await seen(start(p)) && await card(p).getByRole('radio').count() === 5); await pic(p, '3-met');
await p.getByRole('radio').first().click(); await p.waitForTimeout(1100);
check('Day 1 is already filled in, and counted', await says(card(p), 'Day 412')); await pic(p, '4-day-one');
await next(p); await p.locator('#start-name').fill('Maya'); await next(p); await pic(p, '5-line');
await p.locator('#start-line').fill('She left a note in my coat pocket.'); await next(p);
check('Then the two of them: is she right here?', await seen(first(p)) && await says(first(p), 'Is Maya right here?') && await says(first(p), 'Day 412')); await btn(p, 'Not right now').click(); check('If not, the one thing left: ask them out', await says(first(p), 'Ask Maya out.')); await pic(p, '6-ask');
const rows = await must(service.from('journal_entries').select('content, is_shared, tags').eq('user_id', dan.id)), facts = rows.filter(r => r.tags?.includes('system_facts')), line = rows.find(r => r.content.includes('coat pocket'));
check('The line is kept, for them alone until they share it', !!line && line.is_shared === false, JSON.stringify(rows));
check('Day 1 and how they met are saved once', facts.length === 1 && JSON.parse(facts[0].content).firstMet === key && JSON.parse(facts[0].content).met === 'app', JSON.stringify(facts));
const met = await must(service.from('occasions').select('kind, month, day, year').eq('user_id', dan.id)).catch(() => []); check('And Bella will remember the anniversary of it', met.length === 1 && met[0].kind === 'first_met' && met[0].month === one.getMonth() + 1 && met[0].day === one.getDate(), JSON.stringify(met));
await btn(p, 'Send Maya your link').click(); await p.waitForTimeout(1600);
const link = await p.evaluate(() => navigator.clipboard.readText()).catch(() => ''); check('A plain invitation works too', /\/invite\?invite=[\w-]{16,}/.test(link), link);
await p.reload(); check('It doesn’t come back after a reload', await seen(first(p)) && await start(p).count() === 0);
const other = await open(dan, { fresh: true }); check('Or on another device', await seen(first(other)) && await start(other).count() === 0);

// ---------- Nothing has to be answered but a name ----------
{
  const [eve] = await people(['Eve']); await must(service.from('profiles').update({ partner_name: null }).eq('id', eve.id));
  const q = await open(eve, { fresh: true }); await seen(start(q));
  await swipe(q, 'left'); await swipe(q, 'left'); check('How you met and day 1 can wait: a swipe left each', await q.locator('#start-name').isVisible());
  await swipe(q, 'left'); check('A name can’t be skipped', await q.locator('#start-name').isVisible() && await start(q).locator('.deck-btn').last().isDisabled());
  await q.locator('#start-name').fill('Alex'); await q.keyboard.press('Enter'); await q.waitForTimeout(800); await start(q).getByRole('button', { name: 'Skip' }).last().click().catch(() => {});
  check('Skipping the line opens it all the same', await seen(first(q)) && await says(first(q), 'Is Alex right here?'));
  check('No JavaScript errors', !p.errs.length && !q.errs.length && !other.errs.length, [...p.errs, ...q.errs, ...other.errs].join(' / ')); await q.context().close();
}

// ---------- The two names from the front page come along ----------
{
  const [zoe] = await people(['Zoe']), { data: { user: account } } = await service.auth.admin.getUserById(zoe.id).catch(() => ({ data: { user: null } })), mail = (account?.email ?? zoe.email ?? '').split('@')[0];
  await must(service.from('profiles').update({ partner_name: null, full_name: mail }).eq('id', zoe.id));
  const q = await open(zoe, { fresh: true, storage: { belluh_two: JSON.stringify({ me: 'Inès', them: 'Théo' }) } }); await seen(start(q)); await swipe(q, 'left'); await swipe(q, 'left');
  check('The names they put on the front page aren’t asked for again', await q.locator('#start-line').isVisible() && await q.locator('#start-name').count() === 0 && await says(card(q), 'One small thing Théo did lately.')); await start(q).getByRole('button', { name: 'Skip' }).last().click().catch(() => {});
  await seen(first(q)); const [mine] = await must(service.from('profiles').select('full_name, partner_name').eq('id', zoe.id));
  check('And their own name takes the place of half an email address', mine.full_name === 'Inès' && mine.partner_name === 'Théo', JSON.stringify([mail, mine])); await q.context().close();
}

// ---------- Someone who's been here for a while ----------
{ const [old] = await people(['Olga']), q = await open(old); await q.waitForTimeout(4500); check('An existing account never sees it', await start(q).count() === 0); await q.context().close(); }
await finish();
