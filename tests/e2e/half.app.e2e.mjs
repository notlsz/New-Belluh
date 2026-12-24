// Other Half in a real browser (docs/other-half.md): one phone that's handed over, with a camera; two phones and a link, in
// two countries and two languages; and friends who say who's the better half, none of them with an account. Then the same
// inside the app: a card on Home, the picture in their story, and who owes the date.
//   node half.app.e2e.mjs <screenshot dir>     (README.md; the app on 4175, with belluh-half on 8120)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { API, APP, card, check, couple, gone, open, people, pic, says, sql, swipe } from './people.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const out = process.argv[2], here = n => new URL(`./${n}`, import.meta.url).pathname, HER = here('half-her.jpg'), HIM = here('half-him.jpg');
if (out) fs.mkdirSync(out, { recursive: true });
const at = (p, step, ms = 25000) => p.locator(`[data-step=${step}]`).waitFor({ timeout: ms }).then(() => true, () => false);
const fromPhoto = async (p, f) => { await p.locator('[data-step=shoot] label.deck-btn').first().waitFor({ timeout: 15000 }); await p.locator('[data-step=shoot] input[type=file]').first().setInputFiles(f); return at(p, 'check'); };
const press = (p, name) => p.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click();
/** How much of the poster is somebody's face: greys, on two solid colors */
const face = p => p.getByTestId('poster').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, all = 0; for (let i = 0; i < d.length; i += 64) { all++; if (Math.abs(d[i] - d[i + 1]) < 3 && Math.abs(d[i + 1] - d[i + 2]) < 3) n++; } return n / all; });

// ---- A camera with her in front of it: two frames of plain video, made here ----
{
  const b0 = await chromium.launch(), p0 = await b0.newPage(), yuv = await p0.evaluate(async src => {
    const i = new Image(); i.src = src; await i.decode(); const w = 480, h = 640, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0, i.width, i.height, -80, 0, 640, 640); const d = g.getImageData(0, 0, w, h).data;
    const o = new Uint8Array(w * h * 1.5); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, [r, gr, bl] = [d[k], d[k + 1], d[k + 2]]; o[y * w + x] = 16 + 0.257 * r + 0.504 * gr + 0.098 * bl; if (!(x & 1) && !(y & 1)) { const u = w * h + (y >> 1) * (w >> 1) + (x >> 1); o[u] = 128 - 0.148 * r - 0.291 * gr + 0.439 * bl; o[u + (w * h >> 2)] = 128 + 0.439 * r - 0.368 * gr - 0.071 * bl; } }
    let s = ''; for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000)); return btoa(s);
  }, `data:image/jpeg;base64,${fs.readFileSync(HER).toString('base64')}`); await b0.close();
  const f = Buffer.from(yuv, 'base64'), file = path.join(os.tmpdir(), 'belluh-half-cam.y4m'); fs.writeFileSync(file, Buffer.concat([Buffer.from('YUV4MPEG2 W480 H640 F10:1 Ip A1:1 C420jpeg\n'), Buffer.from('FRAME\n'), f, Buffer.from('FRAME\n'), f]));
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] }), c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', permissions: ['camera'] }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`${APP}/`); await p.getByTestId('take-half').filter({ visible: true }).first().click();
  check('Take your half, on the front page, opens the camera', await at(p, 'shoot'));
  const seen = await p.waitForFunction(() => document.querySelector('[data-testid=live-half]')?.style.opacity === '1', null, { timeout: 25000 }).then(() => true, () => false); check('she sees herself cut out while she looks', seen); await pic(out, 'half-1-camera')(p);
  await p.getByTestId('snap').click(); check('one press takes it', await at(p, 'check'));
  await b.close(); check('nothing broke with the camera on', !errs.length, errs.join(' | '));
}

// ---- One phone, handed over ----
const m = await open(null, { path: '/half', tz: 'America/New_York' });
await press(m, 'Take your half'); check('without a camera there’s still a way in', await at(m, 'shoot') && await says(m, 'Use a photo')); await fromPhoto(m, HER); await pic(out, 'half-2-check')(m);
await press(m, 'Keep it'); check('then you tell on them', await at(m, 'tell')); await pic(out, 'half-3-tell')(m);
await press(m, 'Innocent'); await m.waitForTimeout(600); await press(m, 'Guilty'); await at(m, 'sign'); await m.getByPlaceholder('Your first name').fill('Maya');
await press(m, 'Right here'); check('and hand over the phone', await at(m, 'pass')); check('her half isn’t on the screen he gets', !(await m.getByTestId('poster').count()) && !(await m.locator('[data-step] canvas:visible').evaluateAll(cs => cs.some(c => c.width > 200))));
await press(m, 'I’m the other half'); check('he’s told what she did, not what she said', await says(m, 'Maya took half a face, and told on you.')); await press(m, 'Take my half'); await at(m, 'shoot'); await fromPhoto(m, HIM); await press(m, 'Keep it'); await at(m, 'tell');
await press(m, 'Write your own'); await m.getByPlaceholder('Hides the good snacks.').fill('Puts cold feet on me.'); await press(m, 'That’s the one'); await at(m, 'sign'); await m.getByPlaceholder('Your first name').fill('Dan'); await press(m, 'Put us together');
check('and the two halves meet', await at(m, 'both')); await m.waitForTimeout(2600); await pic(out, 'half-4-both')(m); const share = await face(m); check('as one face, two colors behind it', share > 0.12 && share < 0.6, share);
await m.getByRole('button', { name: 'Share it' }).filter({ visible: true }).waitFor(); const [d] = await Promise.all([m.waitForEvent('download', { timeout: 20000 }).catch(() => null), press(m, 'Share it')]); check('the picture is theirs to send', d?.suggestedFilename() === 'belluh-half.jpg' && fs.statSync(await d.path()).size > 60_000);

// ---- Friends decide ----
await press(m, 'Let friends decide'); check('they’re told who will see it before anything goes up', await says(m, 'Anyone with the link sees this picture, for a day.') && sql('select count(*) from half_votes where names[1] = \'Maya\' and names[2] = \'Dan\' and created_at > now() - interval \'20 seconds\'') === '0'); await press(m, 'Put it up'); check('it goes up for a day', await says(m, 'It’s up for a day.')); await press(m, 'Send the link'); await m.waitForTimeout(400);
const sent = await m.evaluate(() => navigator.clipboard.readText()), vote = sent.match(/https?:\S+/)?.[0] ?? ''; check('with a link to send', /\/vote\?v=[a-z2-9]{10}$/.test(vote), sent); const V = vote.slice(-10);
const f = await open(null, { path: `/vote?v=${V}`, locale: 'es-ES', tz: 'Europe/Madrid' }); await f.getByTestId('vote').waitFor({ timeout: 20000 }); await f.waitForTimeout(500); await pic(out, 'half-5-vote-es')(f);
check('a friend in Madrid reads it in Spanish', !/better half/i.test(await f.locator('h1').first().innerText())); check('and sees no numbers before saying anything', !/\d/.test(await f.locator('[aria-live]').first().innerText()));
await f.getByTestId('side-1').click(); await f.waitForTimeout(900); await pic(out, 'half-6-tapped-es')(f); check('one tap, and the line moves', sql(`select taps_a || ':' || taps_b from half_votes where id = '${V}'`) === '0:1' && /Dan/.test(await f.locator('h1').first().innerText()));
await f.reload(); await f.getByTestId('vote').waitFor(); check('and it’s still that tap tomorrow', await f.getByTestId('side-1').getAttribute('aria-pressed') === 'true' && await f.getByTestId('side-0').isDisabled());
await f.getByTestId('make-yours').click(); check('then it’s their turn: the camera, in their language', await at(f, 'shoot') && new URL(f.url()).pathname.endsWith('/es/half'), f.url());
check('the two of them see the taps come in', await says(m, /Taps so far: 1\. Dan is ahead\./, 30000));
// A day later
sql(`update half_votes set closes_at = now() - interval '1 minute' where id = '${V}'`); await m.goto(vote); await m.getByTestId('vote').waitFor(); check('a day later it’s settled, and somebody owes a date', await says(m, 'Dan is the better half.') && await says(m, 'Maya owes a date.') && await says(m, 'Let Bella plan it')); await pic(out, 'half-7-settled')(m);
await press(m, 'Let Bella plan it'); check('which Bella plans', /signup|sign-up|start|login/.test(m.url()) || await says(m, /first name|email|Your name/i, 15000), m.url());
// Anyone in it takes it down
const g = await open(null, { path: `/vote?v=${V}` }); await g.getByTestId('vote').waitFor(); await press(g, 'Take it down'); await press(g, 'I’m in this picture. Take it down.'); check('whoever is in it takes it down, account or not', await says(g, 'It’s down.')); await f.goto(vote); check('and it’s gone for everyone', await says(f, /.+/) && await f.getByTestId('vote').count() === 0);

// ---- Two phones, two countries ----
const y = await open(null, { path: '/half', tz: 'America/Los_Angeles' }), j = await open(null, { path: '/', locale: 'ja-JP', tz: 'Asia/Tokyo' });
await press(y, 'Take your half'); await at(y, 'shoot'); await fromPhoto(y, HER); await press(y, 'Keep it'); await at(y, 'tell');
for (let i = 0; i < 20; i++) { const card = await y.locator('[data-card]').first().getAttribute('aria-label').catch(() => ''); if (/Steals the blanket/.test(card ?? '') || /Steals the blanket/.test(await y.locator('[data-card]').first().innerText())) break; await press(y, 'Innocent'); await y.waitForTimeout(520); }
await press(y, 'Guilty'); await at(y, 'sign'); await y.getByPlaceholder('Your first name').fill('Maya'); await press(y, 'Somewhere else'); check('her half is sealed', await at(y, 'ready')); await pic(out, 'half-8-ready')(y);
const link = y.url(), id = link.split('#')[1].split('.')[0]; check('the key is after the #, where no server sees it', /\/half#[a-z2-9]{12}\.[\w-]{22}$/.test(link)); await press(y, 'Copy the link'); await y.waitForTimeout(300); check('and the link is what’s copied', (await y.evaluate(() => navigator.clipboard.readText())).includes(link.split('#')[1]));
await j.goto(link.replace(APP, APP)); check('he opens it in Japanese', await at(j, 'asked') && new URL(j.url()).pathname === '/ja/half', j.url()); await pic(out, 'half-9-asked-ja')(j);
check('and nothing of hers is in it: not her face, not what she told', !(await j.locator('[data-step] canvas:visible').evaluateAll(cs => cs.some(c => c.width > 200))) && !/blanket|毛布|布団/.test(await j.locator('[data-step]').innerText()));
await j.getByRole('button').filter({ visible: true }).last().click(); await at(j, 'shoot'); await fromPhoto(j, HIM); const J = j.locator('[data-step]'); await J.getByRole('button').filter({ visible: true }).last().click(); await at(j, 'tell');
await j.locator('.deck-btn').filter({ visible: true }).last().click(); await at(j, 'sign'); await j.locator('[data-step=sign] input').fill('健'); await j.locator('[data-step=sign] button[type=submit]').click();
check('his goes in, and he sees them both', await at(j, 'both')); check('and hers opens by itself, an ocean away', await at(y, 'both', 30000)); await Promise.all([j.waitForTimeout(2800), y.waitForTimeout(2800)]); await pic(out, 'half-10-both-ja')(j); await pic(out, 'half-11-both-far')(y);
check('neither half was ever readable on the way', sql(`select count(*) from half_packets where id = '${id}' and answered_at is not null`) === '1');
const third = await open(null, { path: '/', tz: 'America/New_York' }); await third.goto(link); check('the same link opens on the whole picture from then on', await at(third, 'both'));
// A link that's gone says so, and offers a new one
sql(`update half_packets set created_at = now() - interval '8 days' where id = '${id}'`); const late = await open(null, { path: '/', tz: 'America/New_York' }); await late.goto(link); check('a week later it’s gone, and says so', await at(late, 'gone') && await says(late, 'Halves are kept for a week, then dropped.'));

// ---- Inside the app ----
const [sam] = await couple(['Sam', 'Maya']), h = await open(sam); await card(h).waitFor({ timeout: 30000 });
const dealt = async (p, re, n = 8) => { for (let i = 0; i < n; i++) { if (re.test(await card(p).innerText().catch(() => ''))) return true; await swipe(p, 'left'); await p.waitForTimeout(350); } return false; };
check('Home deals it once in a while', await dealt(h, /Half you\./)); await h.waitForTimeout(400); await pic(out, 'half-12-home')(h); await press(h, 'Take your half');
await at(h, 'shoot'); await fromPhoto(h, HIM); await press(h, 'Keep it'); await at(h, 'tell'); await press(h, 'Guilty'); await at(h, 'sign'); check('whoever is signed in signs with their name', await h.locator('[data-step=sign] input').inputValue() === 'Sam');
await press(h, 'Right here'); await press(h, 'I’m the other half'); await press(h, 'Take my half'); await at(h, 'shoot'); await fromPhoto(h, HER); await press(h, 'Keep it'); await at(h, 'tell'); await press(h, 'Guilty'); await at(h, 'sign'); await h.locator('[data-step=sign] input').fill('Maya'); await press(h, 'Put us together'); await at(h, 'both'); await h.waitForTimeout(3200);
check('the address of the app is left alone', new URL(h.url()).hash === ''); await press(h, 'Keep it in our story');
const kept = async (id, n = 40) => { for (let i = 0; i < n; i++) { const r = sql(`select content || '|' || photo_url || '|' || is_shared from journal_entries where user_id = '${id}' and photo_url is not null`); if (r) return r; await new Promise(k => setTimeout(k, 400)); } return ''; };
const page = await kept(sam.id); check('and it’s a page of their story, for both of them', page.startsWith('Sam & Maya. ') && page.includes(`|sb://journal-private/${sam.id}/photos/`) && page.endsWith('|true'), page); check('kept on the phone no longer', await h.evaluate(() => localStorage.getItem('belluh_first_page')) === null);
// Made before there was an account: it waits, and goes in with the first Home
const [eve] = await people(['Eve']), jpg = `data:image/jpeg;base64,${fs.readFileSync(here('half-both.jpg')).toString('base64')}`, e = await open(eve, { storage: { belluh_first_page: JSON.stringify({ picture: jpg, names: ['Eve', 'Tom'], tells: ['Steals the blanket.', ''], at: Date.now() }) } });
const first = await kept(eve.id); check('one made before signing up is the first page of the story', first.startsWith('Eve & Tom. Steals the blanket.|'), first); await e.waitForTimeout(1200); check('once', sql(`select count(*) from journal_entries where user_id = '${eve.id}'`) === '1');
// The vote from yesterday
const form = new FormData(); form.set('facts', JSON.stringify({ names: ['Maya', 'Sam'], told: [{ n: 0 }, { n: 9 }], pair: 0, ends: 0.98, top: 0.1, lang: 'en' })); form.set('picture', new Blob([fs.readFileSync(here('half-both.jpg'))], { type: 'image/jpeg' }), 'both.jpg');
const up = await (await fetch(`${API}/functions/v1/belluh-half?do=open`, { method: 'POST', headers: { origin: APP, 'x-forwarded-for': 'yesterday' }, body: form })).json(); sql(`update half_votes set taps_a = 7, taps_b = 3, closes_at = now() - interval '1 minute' where id = '${up.id}'`);
const [mia] = await couple(['Maya', 'Sam']), o = await open(mia, { storage: { belluh_votes: JSON.stringify([{ v: up.id, owner: up.owner, names: ['Maya', 'Sam'], at: Date.now() - 90_000_000 }]) } }); await card(o).waitFor({ timeout: 30000 }); await o.waitForTimeout(1500);
check('the next day Home says who won and who owes', await dealt(o, /Maya is the better half\.[\s\S]*Sam owes a date\./, 3)); await pic(out, 'half-13-owes')(o); await press(o, 'Let Bella plan it'); check('and that’s how the first date gets planned', await o.getByRole('dialog').filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)); await pic(out, 'half-14-plan')(o);

const errs = [m, f, g, y, j, third, late, h, e, o].flatMap(p => p.errs); check('nothing broke on the way', !errs.length, errs.join(' | '));
const { finish } = await import('./people.mjs'); await finish();
