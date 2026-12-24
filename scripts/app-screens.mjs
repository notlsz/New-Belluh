// The app's own screens on /inside, one set per language (public/screens/<language>/): the app itself, opened as a sample
// couple with that language's names, evening and words, in a phone's status bar. Run it when the app's look changes.
//   Start the stand-in backend and the app on 4175 (tests/e2e/README.md), then
//   PLAYWRIGHT=/path/to/playwright/index.mjs PGHOST=... PGPORT=... PGUSER=... node scripts/app-screens.mjs [ja,de]
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { APP, couple, dateKey, DAY, EVERY_DAY, finish, must, open, service, SF } from '../tests/e2e/people.mjs';
import { dictFor } from '../src/i18n/core.ts';
import { pickUi } from '../src/i18n/ui.ts';
import { LOCALES, localeTag, wordsId } from '../src/i18n/locale.ts';
import dates from '../src/i18n/ui/datesLanding.ts';
import hero from '../src/i18n/ui/hero.ts';
import card from '../src/i18n/ui/dateCard.ts';

const out = fileURLToPath(new URL('../public/screens/', import.meta.url)), only = process.argv[2]?.split(',');
const TZ = { US: 'America/Los_Angeles', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', CN: 'Asia/Shanghai', FR: 'Europe/Paris', IT: 'Europe/Rome', OTHER: 'Europe/Berlin', ES: 'Europe/Madrid', MX: 'America/Mexico_City', BR: 'America/Sao_Paulo', PT: 'Europe/Lisbon' };
const W = 390, TOP = 54, H = 898 - TOP; // the frame's picture is 390 by 898, status bar included

/** Seven in the evening on the next Saturday, on the clock of the place the evening is in (the stand-in knows one) */
function saturday(tz) {
  for (let d = 2; d < 9; d++) {
    const day = new Date(Date.now() + d * DAY).toLocaleDateString('en-CA', { timeZone: tz });
    if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 6) continue;
    const guess = new Date(`${day}T19:00:00Z`), there = new Date(guess.toLocaleString('en-US', { timeZone: tz, hourCycle: 'h23' }) + ' UTC');
    return { day, at: new Date(guess.getTime() - (there.getTime() - guess.getTime())).toISOString() };
  }
}

for (const l of LOCALES) {
  const id = wordsId(l.lang, l.country); if (only && !only.includes(id)) continue;
  const tag = localeTag(l.lang, l.country), tz = TZ[l.country], d = dictFor(l.lang, l.country), ui = t => pickUi(t, l.lang, l.country), E = ui(dates).evenings[0], T = ui(hero), C = ui(card);
  const set = { lang: tag, timezone: tz, country: l.country === 'OTHER' ? 'DE' : l.country };
  const [me, them] = await couple([d.common.me, d.common.partner], [set, set], false);
  for (const [p, photo] of [[me, 'her'], [them, 'him']]) await must(service.from('profiles').update({ full_name: p.name, avatar_url: `${APP}/milestones/${photo}.webp` }).eq('id', p.id));
  const ago = n => new Date(Date.now() - n * DAY).toISOString(), row = (p, n, content, more = {}) => ({ user_id: p.id, content, title: null, type: 'text', is_shared: true, mood: '😊', date: ago(n), created_at: ago(n), tags: [], ...more });
  await must(service.from('journal_entries').insert([row(me, 1.2, T.memory), row(them, 3, T.days[0]), row(them, 60, JSON.stringify({ firstMet: dateKey(new Date(Date.now() - 411 * DAY)) }), { type: 'Milestone', tags: ['system_facts', 'circle:c1'] })]));
  const night = (await me.call('dates_start', { every: 'week', evenings: EVERY_DAY, budget: 80, place: SF })).dates.night, sat = saturday('America/Los_Angeles'), { idea } = await must(service.from('date_nights').select('idea').eq('id', night.id).single());
  const words = { title: E.title, how: E.how, why: E.why, ask: E.ask, kinds: E.stops.map(s => s.k) };
  await must(service.from('date_nights').update({ starts_at: sat.at, on_day: sat.day, idea: { ...idea, lang: id, words: { [id]: words }, stops: E.stops.map(s => ({ ...idea.stops[0], name: s.n, icon: s.e, sure: true })) } }).eq('id', night.id));
  await them.call('dates_answer', { night_id: night.id, answer: 'in' });

  const p = await open(me, { locale: tag, tz, w: W, h: H }), shots = {};
  await p.locator('[data-card^=evening]').first().waitFor({ timeout: 30000 }); await p.waitForTimeout(2500);
  shots.deck = await p.screenshot();
  await p.getByRole('button', { name: C.imIn, exact: true }).last().click(); await p.waitForTimeout(3600);
  shots.on = await p.screenshot();
  await p.keyboard.press('Escape'); await p.waitForTimeout(900);
  await p.evaluate(() => [...document.querySelectorAll('nav button[title], nav button[aria-label]')][4].click()); await p.waitForTimeout(900);
  await p.locator('textarea').fill(T.line); await p.locator('[role=radiogroup] button').first().click(); await p.locator('[role=group] button').nth(1).click(); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(900);
  shots.write = await p.screenshot();

  // The phone's own top line over each, in the color the screen starts with
  mkdirSync(join(out, id), { recursive: true });
  for (const [name, png] of Object.entries(shots)) {
    const q = await p.context().newPage(); await q.setViewportSize({ width: W, height: H + TOP });
    await q.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H + TOP}px;overflow:hidden;font-family:Inter,system-ui,sans-serif}img{display:block;width:${W}px;height:${H}px}#top{height:${TOP}px;position:relative;color:#0f172a}#top b{position:absolute;left:44px;top:17px;font-size:17px;font-weight:600;letter-spacing:-.01em}#top i{position:absolute;left:50%;top:11px;width:120px;height:35px;margin-left:-60px;border-radius:99px;background:#05070d}#top svg{position:absolute;right:30px;top:21px}</style><div id="top"><b>9:41</b><i></i><svg width="70" height="14" viewBox="0 0 70 14" fill="currentColor"><rect x="0" y="8.5" width="3.2" height="5" rx="1"/><rect x="5" y="6" width="3.2" height="7.5" rx="1"/><rect x="10" y="3.2" width="3.2" height="10.3" rx="1"/><rect x="15" y=".5" width="3.2" height="13" rx="1"/><path d="M31.5 2.6c2.7 0 5.2 1 7.1 2.800l1.200-1.300A12 12 0 0 0 31.500.8 12 12 0 0 0 23.200 4.100l1.200 1.300a10.200 10.200 0 0 1 7.100-2.800Zm0 4c1.600 0 3.100.600 4.200 1.700l1.300-1.300a7.800 7.800 0 0 0-11 0l1.300 1.300a6 6 0 0 1 4.200-1.700Zm0 3.900c-.900 0-1.700.300-2.300.900l2.300 2.300 2.300-2.300c-.600-.600-1.400-.900-2.300-.900Z"/><rect x="45.600" y=".9" width="20.800" height="11.800" rx="3.400" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="1.100"/><rect x="47.400" y="2.700" width="17.200" height="8.200" rx="2"/><path d="M68 4.600v4.400c.900-.4 1.500-1.200 1.500-2.200S68.900 5 68 4.600Z" opacity=".5"/></svg></div><img src="data:image/png;base64,${png.toString('base64')}">`);
    await q.evaluate(async () => { const i = document.querySelector('img'); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 4, 4, 1, 1, 0, 0, 1, 1); document.body.style.background = `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; await document.fonts.ready; });
    const file = join(tmpdir(), `belluh-${id}-${name}.png`); writeFileSync(file, await q.screenshot());
    execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=82, method=6)', file, join(out, id, `${name}.webp`)]); rmSync(file); await q.close();
  }
  console.log(id, p.errs.slice(0, 2)); await p.context().close();
}
await finish();
