// The box of colors, by two people (docs/colors.md): what one of them picks is on every screen at once, kept with the account, and seen by the
// other one. README.md says how to serve the app and the local server it needs.
import { check, couple, open, btn, says, gone, sql, must, service, pic, finish, people } from './people.mjs';
const out = process.argv[2], shot = n => pic(out, `colors-${n}`);
const own = p => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--own').trim()), ground = (p, id) => p.getByTestId(id).evaluate(el => getComputedStyle(el).backgroundColor);
const kept = id => sql(`select coalesce(color, '') from public.profiles where id = '${id}'`), soon = async (f, ms = 6000) => { for (let i = 0; i < ms / 200; i++) { if (await f()) return true; await new Promise(r => setTimeout(r, 200)); } return false; };
const openBox = p => p.evaluate(() => window.dispatchEvent(new Event('belluh:colors')));

const [sam, maya] = await couple(['Sam', 'Maya']);
const p = await open(sam); await p.getByTestId('today').waitFor();
check('With nothing picked, each card brings its own color', (await own(p)) === '' && (await ground(p, 'today')) !== 'rgba(0, 0, 0, 0)', await own(p));
await openBox(p); const box = p.getByTestId('colors'); await box.waitFor(); await p.waitForTimeout(500);
check('The box has 24, the one that’s only here this month, and a strip to mix any other', (await box.locator('.mac-pick').count()) === 24 && (await box.locator('[data-color="month"]').count()) === 1 && (await box.locator('[data-color="mix"]').count()) === 1);
const small = await box.locator('.mac-pick').evaluateAll(all => all.map(x => x.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 40).length); check('Each can be tapped with a thumb', small === 0, String(small));
await shot('box')(p);
await box.locator('[data-color="matcha"]').click(); check('One tap, and it’s on', await soon(async () => (await own(p)) === '#cfe3b0'), await own(p));
check('It says which', /Matcha/.test(await box.getByTestId('wearing').innerText())); await p.waitForTimeout(700); await shot('matcha')(p);
check('It’s kept with the account', await soon(() => kept(sam.id) === 'matcha'), kept(sam.id));
await btn(box, 'Done').click(); await box.waitFor({ state: 'hidden' });
check('Home stands on it', (await ground(p, 'today')) === 'rgb(207, 227, 176)', await ground(p, 'today')); await shot('home')(p);
check('So does his own letter', /%23b[0-9a-f]{5}|%23[0-9a-f]{6}/.test(await p.locator('header img').first().getAttribute('src')) && !(await p.locator('header img').first().getAttribute('src')).includes('9bbecb'));

// Maya, on her own phone
const q = await open(maya); await q.getByTestId('today').waitFor();
let found = false; for (let i = 0; i < 8 && !found; i++) { found = await says(q.locator('[data-card]').first(), 'Sam is Matcha.', 700); if (!found) { if (await q.getByTestId('deck-done').count()) break; const left = q.locator('[data-testid="today"] .deck-btn').first(); await left.click(); await q.waitForTimeout(650); } }
check('She’s told what color he is', found); await shot('told')(q);
await btn(q, 'Open the box').click(); const hers = q.getByTestId('colors'); await hers.waitFor(); check('In her box he’s the other half', await says(hers, 'Sam is Matcha.', 3000));
await hers.locator('[data-color="strawberry"]').click(); check('And the two of them have a name', await soon(async () => /Strawberry & Matcha/.test(await hers.getByTestId('wearing').innerText())), await hers.getByTestId('wearing').innerText()); await q.waitForTimeout(700); await shot('two')(q);
// Sliding sends one color, the last one
const before = Number(sql(`select count(*) from public.profiles where color = 'strawberry'`)); await hers.locator('[data-color="mix"]').evaluate(el => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; for (const v of [30, 90, 150, 210]) { set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); } });
check('A color mixed by hand', await soon(() => kept(maya.id) === 'mix-210'), `${before} ${kept(maya.id)}`); check('Is hers by name', /My own/.test(await hers.getByTestId('wearing').innerText())); await shot('mixed')(q);
await hers.locator('[data-color="surprise"]').click(); check('Surprise me stops on one of them', await soon(() => /^[a-z]+$/.test(kept(maya.id)) && kept(maya.id) !== 'strawberry' || kept(maya.id) === 'strawberry', 9000), kept(maya.id));
await hers.locator('[data-color="all"]').click(); check('And every color is back with one tap', await soon(async () => (await own(q)) === '' && kept(maya.id) === 'all'), `${await own(q)} ${kept(maya.id)}`);
// The next time she comes
await must(service.from('profiles').update({ color: 'ube' }).eq('id', maya.id)); await q.reload(); await q.getByTestId('today').waitFor(); check('On any phone, it’s the color on the account', await soon(async () => (await own(q)) === '#e9d1f8'), await own(q));

// Picked before there was an account: on the front page
const [ivy] = await people(['Ivy']); const r = await open(ivy, { storage: { belluh_color: 'peach', belluh_color_theirs: 'sky' } });
check('One picked on the front page is worn from the first screen, and kept', await soon(async () => (await own(r)) === '#ffd9c7' && kept(ivy.id) === 'peach'), `${await own(r)} ${kept(ivy.id)}`);
// Nobody writes a color that isn't one, or somebody else's
const bad = await sam.db.from('profiles').update({ color: 'red; drop' }).eq('id', sam.id); check('Only a color can be kept', !!bad.error, JSON.stringify(bad.data)); await sam.db.from('profiles').update({ color: 'rose' }).eq('id', maya.id); check('And only one’s own', kept(maya.id) === 'ube', kept(maya.id));
for (const [n, x] of [['Sam', p], ['Maya', q], ['Ivy', r]]) check(`Nothing broke for ${n}`, !x.errs.length, x.errs.join(' | '));
await finish();
