// Home as one deck a day, for real (README.md, people.mjs): a line loved, a question answered and opened, day 1 said once
// and counted for both of them, a memory sent, and the end of it. What was swiped stays swiped, and Our story counts the
// same days.
//   node deck.app.e2e.mjs [folder for pictures]
import { DAY, btn, card, check, couple, dateKey, dealTo, done, finish, gone, kind, morning, must, open, says, service, swipe, wrote } from './people.mjs';
const OUT = process.argv[2], pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/deck-${name}.png` }); };
const today = p => p.getByTestId('today'), until = async (f, ms = 9000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 150))) if (await f()) return true; return false; };
const [sam, maya] = await couple(['Sam', 'Maya'], [], false);
await must(service.from('journal_entries').insert([wrote(maya, 0.3, 'He warmed my side of the bed and pretended it was an accident.'), wrote(maya, 2, 'Only for me.', { is_shared: false }), wrote(sam, 0.6, 'She laughed so hard that the owner came over.', { is_favorite: true }), wrote(sam, 3, 'New rule: whoever picks the film makes the popcorn.'), wrote(maya, 365, 'A year ago tonight we burned the rice.')]));
const p = await open(sam); await card(p).waitFor({ timeout: 20000 });
await dealTo(p, 'line'); check('Something they wrote is a card of its own', await says(card(p), 'He warmed my side of the bed and pretended it was an accident.') && await says(card(p), 'Love it, and Maya will know.')); await pic(p, '1-line');
const lineId = (await kind(p)).slice(5);
await swipe(p); check('Swiped right, she’ll know he loved it', await until(async () => (await must(service.from('journal_entries').select('is_favorite').eq('id', lineId)))[0].is_favorite));
check('Nothing private is on it', !/Only for me/.test(await p.evaluate(() => document.documentElement.innerHTML)));

// One of three rounds is dealt today, the other two are under the last card (roundOf)
const dealt = await dealTo(p, 'question'); check(dealt ? 'A question for the two of them' : 'A question for the two of them, under the last card today', dealt ? await says(card(p), 'You both answer. Then you see each other’s.') : await p.getByTestId('more-question').isVisible()); await pic(p, '2-question');
const q1 = dealt ? (await card(p).innerText()).split('\n').filter(x => x.trim() && !/Today’s question|You both answer/.test(x)).join(' ') : '';
if (dealt) await swipe(p); else await p.getByTestId('more-question').click(); await p.locator('textarea').waitFor(); check('It opens to write in', await p.getByText('Today’s question').filter({ visible: true }).count() > 0 && (await p.locator('h2').allInnerTexts()).join(' ').replace(/\s+/g, ' ').includes(q1.replace(/\s+/g, ' ').slice(0, 24)), q1);
await p.locator('textarea').fill('That I was nervous the whole first year.'); await p.getByRole('button', { name: /^Hang it$/ }).click(); await until(async () => { const k = await kind(p); return !!k && !k.startsWith('question'); }, 15000);
await p.waitForTimeout(1500); // it goes under the card he's on by then, never over it
check('What Bella says to what he wrote is a card too, not something over the buttons', await dealTo(p, 'reply') && await btn(p, 'Talk to Bella').isVisible(), await kind(p)); await pic(p, '3-reply'); await btn(p, 'Got it').click(); await p.waitForTimeout(500);
const one = new Date(Date.now() - 411 * DAY), key = dateKey(one); await morning(p);
check('Day 1 is asked for once', await dealTo(p, 'dayone'), await kind(p)); await card(p).locator('#day-one').fill(key); await btn(p, 'That’s the day').click();
check('And then it’s what day it is, at the top', await says(today(p).locator('h1'), 'Day 412')); await pic(p, '4-day');
const m = await open(maya); await card(m).waitFor({ timeout: 20000 });
check('Hers says he has answered, and keeps his answer shut', (await dealTo(m, 'question') ? await says(card(m), /Sam answered/) : false) && !/nervous the whole first year/.test(await m.evaluate(() => document.documentElement.innerHTML))); await pic(m, '5-locked');
await swipe(m); await m.locator('textarea').fill('That I kept the ticket from our first film.'); await m.getByRole('button', { name: /^Hang it$/ }).click(); await card(m).waitFor({ timeout: 15000 });
check('Once she has, both answers are side by side', (await until(async () => (await kind(m))?.startsWith('both')) || await dealTo(m, 'both')) && await says(card(m), /nervous the whole first year/) && await says(card(m), /ticket from our first film/)); await pic(m, '6-both');

await m.reload(); check('The same day for her', await says(today(m).locator('h1'), 'Day 412'));
await morning(p); check('And he finds her answer when he comes back', await dealTo(p, 'both') && await says(card(p), /ticket from our first film/));
check('The memory of the day comes back to both', await dealTo(p, 'memory') && await says(card(p), 'A year ago tonight we burned the rice.') && await says(card(p), 'Day 47')); await pic(p, '7-memory');
await swipe(p); check('Swiped right, it’s sent to her', await says(p, 'Sent to Maya.', 9000) && await until(async () => (await must(service.from('agent_messages').select('body').eq('user_id', sam.id))).some(x => /burned the rice/.test(x.body)) || (await must(service.from('us_messages').select('body')).catch(() => [])).some(x => /burned the rice/.test(x.body))));
for (let i = 0; i < 12 && !(await done(p).count()); i++) { await swipe(p, 'left'); await p.waitForTimeout(260); }
check('It ends, and what’s left of the day is a kiss', await p.getByTestId('kiss-last').isVisible() && await says(done(p), 'Kiss Maya')); check('With whatever wasn’t today’s round under it', await p.getByTestId('more-today').locator('button').count() >= 3); await pic(p, '8-done');
await p.reload(); await p.waitForTimeout(3500); check('Still done after a reload', await p.getByTestId('deck-done').count() === 1, await kind(p));
await btn(p, 'Look again').click(); check('Unless you look again', await card(p).waitFor({ timeout: 6000 }).then(() => true, () => false));
await p.locator('nav button[aria-label=Museum]').click(); const story = p.getByTestId('story');
check('Our story counts the same days', await says(story, 'Day 412') && await says(story, 'Day 47')); await pic(p, '9-story');
await p.locator('nav button[aria-label=Today]').click(); await p.waitForTimeout(1200); const d = p.locator('[role=group][data-deck]').first(), was = await kind(p), said = await d.getAttribute('aria-label'); await d.focus(); await p.keyboard.press('ArrowLeft');
check('With the arrow keys too, and read out by its words', !!said && await until(async () => { const k = await kind(p); return k !== was; }, 4000), `${was} ${said}`);
check('Nothing broke on the way', !p.errs.length && !m.errs.length, [...p.errs, ...m.errs].join(' | '));
await finish();
