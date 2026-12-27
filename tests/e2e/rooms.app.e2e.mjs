// The rooms besides Home, for real (README.md, people.mjs): the talk with Bella, the one for the three of you, her sheet
// of ideas and goals, your own page, Settings and what opens over it, and the keepsakes. Each is one solid color; what's
// said, ticked, chosen or forgotten in them is kept.
//   node rooms.app.e2e.mjs [folder for pictures]
import { DAY, btn, check, couple, finish, gone, must, open, says, service } from './people.mjs';
const OUT = process.argv[2], pic = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/rooms-${name}.png` }); };
const until = async (f, ms = 12000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 150))) if (await f().catch(() => false)) return true; return false; };
/** The color someone stands on at this point of the screen, whatever is laid over it */
const ground = (p, x, y) => p.evaluate(([x, y]) => { for (let e = document.elementFromPoint(x, y); e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/, 0\)$|transparent/.test(c)) return c; } return ''; }, [x, y]);
const tab = async (p, name) => { await p.locator('nav').getByRole('button', { name, exact: true }).click(); await p.waitForTimeout(500); };
const dialogs = p => p.getByRole('dialog').filter({ visible: true }).evaluateAll(x => x.map(d => d.getAttribute('aria-label') ?? d.querySelector('h2')?.textContent ?? ''));

const [sam, maya] = await couple(['Sam', 'Maya']);
const monday = n => { const d = new Date(Date.now() - n * 7 * DAY); return d.toISOString().slice(0, 10); };
const weeks = await must(service.from('weekly_actions').insert([1, 2, 3].map(n => ({ user_a: [sam.id, maya.id].sort()[0], user_b: [sam.id, maya.id].sort()[1], week_start: monday(n), action: ['One dinner with both phones in the kitchen', 'Walk home the long way', 'Swap playlists'][n - 1], why: 'You both wrote about it.' }))).select());
await must(service.from('weekly_checkins').insert(weeks.flatMap(w => [sam, maya].map(p => ({ action_id: w.id, user_id: p.id, status: 'done' })))));
await must(service.from('agent_memories').insert([{ user_id: sam.id, fact: 'Maya loves peonies' }, { user_id: sam.id, fact: 'No cilantro' }]));
const goal = (await must(service.from('couple_goals').insert({ created_by: sam.id, partner_id: maya.id, kind: 'habit', title: 'Dates every month', target: 4, progress: 1, period: 'month', period_key: new Date().toISOString().slice(0, 7), steps: [{ text: 'Pick a restaurant', done: false }] }).select()))[0];

// ---------- just you and Bella ----------
const p = await open(sam); await p.locator('nav').waitFor({ timeout: 25000 });
await tab(p, 'Us'); await p.getByRole('tab', { name: 'Just you' }).click();
const ways = p.getByRole('button', { name: /decide what to eat tonight|Plan our whole S|Help me say something to Maya|We had a fight/ }).filter({ visible: true });
check('A first talk with Bella opens on four ways in', await until(async () => await ways.count() === 4)); await pic(p, '1-bella');
const sizes = await ways.evaluateAll(x => x.map(b => { const r = b.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
check('All the same size', new Set(sizes).size === 1, sizes.join(' '));
const calm = await ground(p, 195, 74); await btn(p, 'We had a fight').click();
check('After a fight she asks what happened, and the room changes color', await says(p, 'What happened? Be honest') && await until(async () => await ground(p, 195, 74) !== calm)); await pic(p, '2-fight');
await btn(p, 'Mediating, tap to stop').click(); check('And back', await gone(p, 'What happened? Be honest') && await until(async () => await ground(p, 195, 74) === calm));
await p.getByRole('button', { name: /^Plan our whole S/ }).filter({ visible: true }).click();
const said = async (who, role) => (await must(service.from('agent_messages').select('body, role').eq('user_id', who.id))).filter(m => m.role === role);
check('A way in is one tap: it’s sent, and she answers', await until(async () => (await said(sam, 'user')).some(m => /Plan our whole S/.test(m.body)) && (await said(sam, 'belluh')).length > 0, 25000)); await p.waitForTimeout(1500); await pic(p, '3-answer');
await p.getByRole('button', { name: 'Memory', exact: true }).click(); check('What she remembers is there to read', await says(p.getByRole('dialog'), 'Maya loves peonies')); await pic(p, '4-memory');
await p.getByRole('dialog').getByRole('button', { name: /Forget/ }).first().click();
check('And to take back', await until(async () => (await must(service.from('agent_memories').select('fact').eq('user_id', sam.id))).length === 1)); await p.keyboard.press('Escape');

// ---------- the three of you ----------
await p.getByRole('tab', { name: 'You & Maya' }).click(); await btn(p, 'Plan a date night for us this week').click();
const box = p.getByLabel('Message Maya and Bella'); check('A way in goes in the box first, where both will see it', await box.inputValue() === 'Plan a date night for us this week'); await pic(p, '5-us');
await p.getByRole('button', { name: 'Send' }).filter({ visible: true }).click();
const us = async () => await must(service.from('us_messages').select('role, body, author').or(`author.eq.${sam.id},author.eq.${maya.id},author.is.null`).order('created_at'));
check('Bella answers the two of you', await until(async () => await p.locator('text=Plan a date night for us this week').count() > 0 && (await us()).some(m => m.role === 'belluh'), 25000));
await p.getByRole('button', { name: 'Bella', exact: true }).filter({ visible: true }).first().click(); check('Or she stays out of it', await until(async () => await p.getByPlaceholder('Message Maya…').isVisible()));
await box.fill('Meet you at seven?'); await box.press('Enter'); await until(async () => (await us()).some(m => m.body === 'Meet you at seven?'));
const q = await open(maya); await q.locator('nav').waitFor({ timeout: 25000 }); await tab(q, 'Us'); await q.getByRole('tab', { name: 'You & Sam' }).click();
check('Hers has his words under his name', await says(q, 'Meet you at seven?') && await q.locator('p', { hasText: /^Sam$/ }).count() > 0); await pic(q, '6-hers'); await q.context().close();

// ---------- her sheet ----------
await p.getByRole('button', { name: 'Ideas and goals' }).click(); const sheet = p.getByRole('dialog', { name: 'Ideas and goals' });
check('Her ideas come up over the talk', await says(sheet, 'What Bella can take off your plate')); await p.waitForTimeout(900); await pic(p, '7-ideas');
await sheet.getByRole('tab', { name: 'Goals' }).click(); check('What you two are working on', await says(sheet, 'Dates every month')); await pic(p, '8-goals');
await sheet.getByRole('button', { name: 'Pick a restaurant' }).click(); check('A step ticked is ticked for both', await until(async () => (await must(service.from('couple_goals').select('steps').eq('id', goal.id)))[0].steps[0].done === true));
await sheet.getByRole('tab', { name: 'Activity' }).click(); await sheet.getByRole('radio', { name: 'Quiet' }).click();
check('She reaches out as often as you say', await until(async () => (await must(service.from('agent_settings').select('proactivity').eq('user_id', sam.id)))[0].proactivity === 'quiet')); await pic(p, '9-activity');
await sheet.getByRole('tab', { name: 'Apps' }).click(); check('And the apps she works with where you live', await says(sheet, 'OpenTable', 6000) || await says(sheet, /Resy|Tock/, 3000)); await pic(p, '10-apps'); await sheet.getByRole('button', { name: 'Close' }).click(); check('It goes back down', await gone(p, 'Dates every month'));

// ---------- your page ----------
await tab(p, 'Me'); check('The two of you, by name', await says(p, 'Sam & Maya')); await pic(p, '11-me');
await btn(p, 'Add your dates').click(); const one = new Date(); one.setDate(one.getDate() - 99); const key = `${one.getFullYear()}-${String(one.getMonth() + 1).padStart(2, '0')}-${String(one.getDate()).padStart(2, '0')}`;
await p.getByLabel('First met').fill(key); await btn(p, 'Done').click();
check('The day you met is the count at the top', await says(p, 'Day 100') && await until(async () => (await must(service.from('journal_entries').select('content').eq('user_id', sam.id).contains('tags', ['system_facts'])))[0]?.content.includes(key)));
check('And the next one to look forward to', await says(p, 'Day 200 is in 100 days')); await pic(p, '12-dates');

// ---------- settings, and what opens over it ----------
const was = await ground(p, 20, 120); await btn(p, 'Settings').click(); const set = p.getByTestId('settings'); check('Settings come up as cards', await says(set, 'Your calendar') && await says(set, 'Pick your color.')); await pic(p, '13-settings');
await set.getByRole('button', { name: 'Open the box' }).click(); const colors = p.getByTestId('colors'); await colors.locator('[data-color=mint]').click(); await colors.getByRole('button', { name: 'Done' }).click(); await colors.waitFor({ state: 'detached' });
await set.getByRole('button', { name: 'Terms of Service' }).click();
check('The Terms open over them', await until(async () => (await dialogs(p)).includes('Terms of Service'))); await p.keyboard.press('Escape');
check('One Escape closes only what’s on top', await until(async () => { const d = await dialogs(p); return !d.includes('Terms of Service') && d.includes('Settings'); }), (await dialogs(p)).join(', '));
await set.getByRole('button', { name: 'Add to my calendar' }).click(); check('Your calendar has an address of its own', await until(async () => (await must(service.from('calendar_feeds').select('token').eq('user_id', sam.id))).length === 1));
await btn(p, 'Done').click(); check('The color you chose is the color you stand on', await until(async () => { const c = await ground(p, 20, 120); return !!c && c !== was; }), `${was} ${await ground(p, 20, 120)}`); await pic(p, '14-mint');

// ---------- what you keep ----------
await p.getByRole('button', { name: /^Future Letter/ }).click(); check('A letter from the two of you, five years on', await says(p.getByRole('dialog'), /A letter from Sam & Maya/) && await says(p.getByRole('dialog'), new RegExp(`Opens .*${new Date().getFullYear() + 5}`))); await pic(p, '15-letter');
await btn(p, 'Seal it').click(); await p.getByRole('button', { name: /^Chapter Reel/ }).click(); const reel = p.getByRole('dialog', { name: 'A moment of yours' });
check('Your own lines play, one a screen', await says(reel, /We walked home the long way|Dreaming of noodles/) || await says(reel, 'No highlights yet', 2000), await reel.innerText().catch(() => '')); await pic(p, '16-reel'); await reel.getByRole('button', { name: 'Close' }).click();
await tab(p, 'Museum'); await p.getByRole('button', { name: 'Our weeks' }).first().click(); const wk = p.getByRole('dialog', { name: 'Our weeks' });
check('And the weeks you both did the thing', await says(wk, 'Walk home the long way') && await says(wk, '3 weeks in a row', 4000)); await pic(p, '17-weeks');
check('Nothing broke on the way', p.errs.length === 0, p.errs.join(' | '));
await finish();
