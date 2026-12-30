// Belluh at home (docs/growth/global-decisions.md, "Home"): where somebody is, from their clock, and that everything that belongs to a place is there for each of
// them: what they text and book with, what it costs, whose names are on it, the evening they forgot, the days people there keep, and what's never shown there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRITISH, HOMES, NAMES, placeIn, priceCountry, TEXTING } from '../src/i18n/place.ts';
import { detect, OWNS, ownOf, OWN_LOCALES, OWN_PAGES, pathIn, splitPath } from '../src/i18n/locale.ts';
import { CITIES } from '../src/i18n/cities.ts';
import { appsOf } from '../src/lib/localApps.ts';
import { firstChoice } from '../src/lib/ask/quiz.ts';
import { DISCREET_DEFAULT } from '../src/lib/discreet.ts';
import { waysFor } from '../src/lib/sendWays.ts';
import { countryOf, countryOfTimeZone, KITS } from '../supabase/functions/_shared/region.ts';
import { loveDaysSoon } from '../supabase/functions/_shared/jarvis.ts';
import { duoIn } from '../supabase/functions/_shared/prices.ts';
import { crisisLine } from '../supabase/functions/_shared/safety.ts';

const ZONE: Record<string, string> = { US: 'America/New_York', CN: 'Asia/Shanghai', DE: 'Europe/Berlin', JP: 'Asia/Tokyo', GB: 'Europe/London', IN: 'Asia/Kolkata', FR: 'Europe/Paris', IT: 'Europe/Rome', BR: 'America/Sao_Paulo', CA: 'America/Toronto', AU: 'Australia/Perth', MX: 'America/Mexico_City', ES: 'Europe/Madrid', KR: 'Asia/Seoul', TR: 'Europe/Istanbul', ID: 'Asia/Jakarta', NL: 'Europe/Amsterdam', SA: 'Asia/Riyadh', CH: 'Europe/Zurich', PL: 'Europe/Warsaw', TW: 'Asia/Taipei', IE: 'Europe/Dublin', BE: 'Europe/Brussels', SE: 'Europe/Stockholm', IL: 'Asia/Jerusalem', AR: 'America/Argentina/Buenos_Aires', SG: 'Asia/Singapore', AT: 'Europe/Vienna', AE: 'Asia/Dubai', NO: 'Europe/Oslo', TH: 'Asia/Bangkok', CO: 'America/Bogota', VN: 'Asia/Ho_Chi_Minh', MY: 'Asia/Kuala_Lumpur', PH: 'Asia/Manila', BD: 'Asia/Dhaka', DK: 'Europe/Copenhagen', RO: 'Europe/Bucharest', ZA: 'Africa/Johannesburg', HK: 'Asia/Hong_Kong', CZ: 'Europe/Prague', EG: 'Africa/Cairo', CL: 'America/Santiago', PE: 'America/Lima', PT: 'Europe/Lisbon', NG: 'Africa/Lagos', FI: 'Europe/Helsinki', GR: 'Europe/Athens', HU: 'Europe/Budapest', NZ: 'Pacific/Auckland', KE: 'Africa/Nairobi' };
const LAST = { phone: true, apple: false };

test('a clock says which country it’s in, and the browser and the server agree', () => {
  assert.equal(HOMES.length, 51); assert.equal(new Set(HOMES).size, HOMES.length); assert.deepEqual(Object.keys(ZONE).sort(), [...HOMES].sort());
  for (const [cc, tz] of Object.entries(ZONE)) { assert.equal(placeIn(tz), cc, tz); assert.equal(countryOfTimeZone(tz), cc, `${tz} on the server`); }
  assert.equal(placeIn('America/Indiana/Indianapolis'), 'US'); assert.equal(placeIn('America/Argentina/Ushuaia'), 'AR'); assert.equal(placeIn('Asia/Calcutta'), 'IN'); assert.equal(placeIn('Asia/Saigon'), 'VN'); assert.equal(placeIn('Pacific/Honolulu'), 'US');
  // Where the clock doesn't say, the browser's own language does
  assert.equal(placeIn('UTC', ['en-GB', 'en']), 'GB'); assert.equal(placeIn('UTC', ['zh-Hant-TW']), 'TW'); assert.equal(placeIn('UTC', ['nl']), null); assert.equal(placeIn('Mars/Base'), null);
  // Every zone this machine knows that belongs to one of them is one of ours, or nobody's
  for (const tz of Intl.supportedValuesOf('timeZone')) { const a = placeIn(tz), b = countryOfTimeZone(tz); if (a && b) assert.equal(a, b, tz); }
});

test('everywhere Belluh is at home, everything that belongs to a place is there', () => {
  for (const cc of HOMES) {
    const kit = KITS[cc]; assert.ok(kit, `${cc}: Bella has no kit`); assert.ok(TEXTING[cc] || cc === 'US', `${cc}: what they text on`);
    const apps = appsOf(cc, 'OTHER'); for (const k of ['table', 'gifts', 'food', 'rides', 'tickets'] as const) assert.ok(apps[k]?.length >= 1 && new Set(apps[k]).size === apps[k].length, `${cc}: ${k}`);
    const duo = duoIn(cc); assert.equal(duo.country, ['CN', 'AR'].includes(cc) ? 'US' : cc, `${cc}: pays ${duo.country}'s price`); // nothing is sold in China, and Argentina pays in dollars (docs/payments.md)
    assert.ok(duo.month > 0 && duo.year > duo.month * 2 && duo.year < duo.month * 12, `${cc}: ${duo.month} a month, ${duo.year} a year`);
    assert.ok(loveDaysSoon(cc, { y: 2027, m: 1, d: 1 }, 364).length >= 2, `${cc}: no days to keep`); assert.ok(crisisLine(cc).length > 20, cc);
    const c = firstChoice(cc); assert.ok(c.eat[0] !== c.eat[1] && c.after[0] !== c.after[1], cc); assert.equal(priceCountry('en', 'GB', ZONE[cc]), cc, `${cc}: English spelled the British way is still paid for there`);
  }
  // Nobody's offered wine on a first date where most people don't drink
  for (const cc of ['SA', 'AE', 'KW', 'QA', 'PK', 'BD', 'EG', 'ID', 'MY', 'TR']) assert.ok(!firstChoice(cc).eat.includes('wine'), cc);
  // Where the law is harsh on some couples, Bella never suggests what could expose them, and the site keeps to itself
  for (const cc of ['SA', 'AE', 'EG', 'MY', 'ID', 'BD', 'NG', 'KE']) { assert.ok(DISCREET_DEFAULT.has(cc), cc); assert.match(KITS[cc].culture, /expose them/, cc); }
});

test('the page never says one price and the checkout another, wherever somebody is', () => {
  for (const tz of [...Intl.supportedValuesOf('timeZone'), 'UTC', 'Mars/Base']) for (const [lang, country] of [['en', 'US'], ['en', 'GB'], ['en', 'OTHER']] as const) {
    const page = duoIn(priceCountry(lang, country, tz)), till = duoIn(countryOf(null, tz)); if (!placeIn(tz) && country !== 'US') continue; // nothing says where they are: the page keeps its own country until the server knows better
    assert.deepEqual([page.currency, page.month, page.year], [till.currency, till.month, till.year], `${tz}: ${priceCountry(lang, country, tz)} on the page, ${countryOf(null, tz)} at the till`);
  }
});

test('no app that has closed, or left', () => {
  const all = (cc: string) => JSON.stringify([appsOf(cc, 'OTHER'), KITS[cc].links]) + KITS[cc].apps.replace(/\([^)]*(?:closed|left|took over)[^)]*\)/g, '');
  for (const [cc, gone] of [['AU', /Menulog/], ['HK', /Deliveroo/i], ['DE', /Quandoo/i], ['AT', /Quandoo/i], ['RO', /Tazz|Uber Eats/i], ['FI', /Foodora/i], ['FR', /LaFourchette.*LaFourchette/]] as const) assert.doesNotMatch(all(cc), gone, cc);
  for (const cc of HOMES) assert.doesNotMatch(JSON.stringify(appsOf(cc, 'OTHER')), /Quandoo|Menulog|Eatigo/i, cc);
});

test('two people who could live there, and the evening they forgot', () => {
  for (const [cc, [a, b]] of Object.entries(NAMES)) assert.ok(a && b && a !== b && a.length < 12 && b.length < 12, cc);
  const seen = new Set<string>();
  for (const [lang, at] of Object.entries(CITIES)) for (const [cc, s] of Object.entries(at!)) {
    const x: any = s, say = `${lang} ${cc}`; assert.ok(KITS[cc], say); assert.ok(x.city && x.via && x.reply && x.ask && x.couple?.length === 2, say); assert.equal(x.steps.length, 4, say); assert.ok(x.steps.filter((t: any) => t.yours).length <= 1, `${say}: one message, not two`);
    for (const t of x.steps) assert.ok(t.title && t.detail && t.status, say); assert.doesNotMatch(JSON.stringify(x), /[—•·]/, say); assert.ok(!seen.has(`${lang}${x.city}`), say); seen.add(`${lang}${x.city}`);
  }
  assert.ok(Object.keys(CITIES.en!).length >= 30);
});

test('a language only the games speak has five pages, and everything else opens in English', () => {
  assert.equal(OWNS.length, 17); assert.equal(OWN_LOCALES.length, 17); assert.deepEqual(OWN_PAGES, ['/word', '/dare', '/kiss', '/day', '/wedding']);
  for (const l of OWN_LOCALES) { assert.equal(splitPath(`${l.prefix}/word`).locale.own, l.own); assert.equal(splitPath(`${l.prefix}/dare`).page, '/dare'); assert.equal(pathIn('/word', l), `${l.prefix}/word`); assert.equal(pathIn('/privacy', l), '/privacy'); assert.notEqual(splitPath(`${l.prefix}/about`).locale.own, l.own); }
  assert.equal(ownOf(['nl-NL', 'en']), 'nl'); assert.equal(ownOf(['en-NL', 'nl']), null, 'somebody who reads English first is asked in English'); assert.equal(ownOf(['no']), 'nb'); assert.equal(ownOf(['nn-NO']), 'nb'); assert.equal(ownOf(['iw']), 'he'); assert.equal(ownOf(['zh-CN']), null); assert.equal(ownOf(['zh-Hant']), 'zh-TW'); assert.equal(ownOf(['zh-HK']), 'zh-HK'); assert.equal(ownOf(['zh-Hant-MO']), 'zh-HK'); assert.equal(ownOf(['fi']), null);
  assert.equal(detect(['en-NL', 'nl'], 'Europe/Amsterdam').lang, 'en');
  for (const cc of BRITISH) assert.ok(cc.length === 2 && cc !== 'US' && cc !== 'CA' && cc !== 'PH', cc);
});

test('a copied link goes out through what people there text on', () => {
  const names = (cc: string | null, on = LAST) => waysFor(cc, 'Hi', 'https://belluh.com/dare#a.b', on).map(w => w[0]);
  assert.equal(names('JP')[0], 'LINE'); assert.equal(names('TW')[0], 'LINE'); assert.equal(names('TH')[0], 'LINE'); assert.equal(names('PH')[0], 'Messenger'); assert.equal(names('GR')[0], 'Viber'); assert.equal(names('US', { phone: true, apple: true })[0], 'iMessage'); assert.equal(names('BR')[0], 'WhatsApp'); assert.deepEqual(names('CN'), []); assert.equal(names(null)[0], 'WhatsApp');
  for (const cc of [...HOMES, 'PK', 'UZ', 'IS', 'XX']) for (const on of [LAST, { phone: false, apple: false }, { phone: false, apple: true }]) {
    const ways = waysFor(cc, 'I bet you can’t & won’t', 'https://belluh.com/dare#a.b', on); assert.ok(ways.length <= 3, cc); assert.equal(new Set(ways.map(w => w[0])).size, ways.length, cc);
    for (const [name, href] of ways) { assert.match(href, /^(https:\/\/(wa\.me|line\.me|t\.me)\/|sms:|viber:|fb-messenger:)/, `${cc} ${name}`); assert.ok(href.includes(encodeURIComponent('https://belluh.com/dare#a.b')), `${cc} ${name}: the whole link, with the key at its end`); assert.ok(!/[ &]won/.test(href), 'nothing breaks out of its own field'); }
    if (!on.phone) assert.ok(!ways.some(w => /Messenger|Viber/.test(w[0])), `${cc}: those open from outside only on a phone`);
  }
  // Words that end with their link, and words without one
  assert.ok(waysFor('SG', 'Dinner? https://belluh.com/i/abc', '', LAST)[1][1].includes(`url=${encodeURIComponent('https://belluh.com/i/abc')}&text=Dinner%3F`)); assert.deepEqual(waysFor('SG', 'No link here', '', LAST), []);
});
