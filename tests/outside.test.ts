import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunTimes, lightOn, readForecast, weatherDays, linksIn, safeUrl, insideAddress, readPage, openPage, readWiki, lookUp, inF } from '../supabase/functions/_shared/outside.ts';

const near = (d: Date | null, iso: string, min = 3) => assert.ok(d && Math.abs(d.getTime() - Date.parse(iso)) < min * 60_000, `${d?.toISOString()} is not about ${iso}`);

test('the sun, checked against the almanac: San Francisco, Tokyo, Sydney, Quito, and none in Tromsø in December', () => {
  const sf = sunTimes('2026-12-26', 37.77, -122.42); near(sf.rise, '2026-12-26T15:23:00Z'); near(sf.set, '2026-12-27T00:57:00Z');
  const tokyo = sunTimes('2026-06-21', 35.68, 139.69); near(tokyo.rise, '2026-06-20T19:26:00Z'); near(tokyo.set, '2026-06-21T10:00:00Z');
  const sydney = sunTimes('2026-01-01', -33.87, 151.21); near(sydney.set, '2026-01-01T09:09:00Z');
  near(sunTimes('2026-03-20', -0.18, -78.47).set, '2026-03-20T23:25:00Z', 5);
  assert.equal(sunTimes('2026-12-21', 69.65, 18.96).rise, null);
  assert.match(lightOn('2026-12-26', 37.77, -122.42, 'America/Los_Angeles'), /^sunrise 7:2\d AM, sunset 4:5\d PM$/);
});

// Hourly for a day and a half, six-hour blocks after, as api.met.no sends it
const T0 = Date.UTC(2027, 0, 2, 8);        // midnight in Los Angeles
const slot = (h: number, temp: number, code: string, mm: number, hourly = true, wind = 2) => ({ time: new Date(T0 + h * 3600_000).toISOString(), data: { instant: { details: { air_temperature: temp, wind_speed: wind } }, ...(hourly ? { next_1_hours: { summary: { symbol_code: code }, details: { precipitation_amount: mm } } } : { next_6_hours: { summary: { symbol_code: code }, details: { precipitation_amount: mm } } }) } });
const MET = { properties: { timeseries: [
  ...Array.from({ length: 24 }, (_, h) => slot(h, 9 + (h > 9 && h < 17 ? 4 : 0), h < 14 ? 'partlycloudy_day' : 'rain', h < 14 ? 0 : 1.2, true, h > 17 ? 8 : 2)),
  slot(28, 8, 'clearsky_day', 0, false), slot(34, 13, 'fair_day', 0, false), slot(40, 9, 'clearsky_night', 0, false),
] } };
test('a forecast, said the way people say it', () => {
  const [sat, sun, none] = readForecast(MET, 'America/Los_Angeles', ['2027-01-02', '2027-01-03', '2027-02-01'], true);
  assert.equal(sat.morning, 'partly cloudy, 48 to 55°F');
  assert.match(sat.afternoon!, /^rain \(5 mm\), 48 to 55°F$/);
  assert.match(sat.evening!, /rain \(7 mm\), 48°F, windy/);
  assert.equal(sat.rain, 'from about 2 PM');
  assert.equal(sun.morning, 'clear, 46 to 55°F'); assert.match(sun.afternoon!, /mostly clear/); assert.equal(sun.rain, undefined);
  assert.equal(none, undefined);
  assert.match(readForecast(MET, 'America/Los_Angeles', ['2027-01-03'], false)[0].afternoon!, /13°C/);
  assert.deepEqual(readForecast({}, 'America/Los_Angeles', ['2027-01-02'], true), []);
  assert.ok(inF('US') && !inF('JP'));
});

test('as far ahead as anyone can know', () => {
  const today = { y: 2026, m: 12, d: 26 };
  assert.deepEqual(weatherDays(undefined, today), { days: ['2026-12-26'], tooFar: [] });
  assert.deepEqual(weatherDays(['2026-12-28', '2027-01-20', '2026-12-01'], today), { days: ['2026-12-28'], tooFar: ['2027-01-20'] });
});

test('only links they wrote, only public addresses', () => {
  assert.deepEqual(linksIn('look (https://a.com/x?y=1), or http://b.org.'), ['https://a.com/x?y=1', 'http://b.org']);
  for (const bad of ['http://127.0.0.1/', 'http://[::1]/', 'https://localhost/x', 'https://db.internal/', 'https://user:pw@a.com/', 'https://a.com:8080/', 'ftp://a.com/', 'http://2130706433/', 'https://10.0.0.1.nip.io/', 'http://0x7f.1/', 'https://intranet/']) assert.equal(safeUrl(bad), null, bad);
  assert.equal(safeUrl('https://www.opentable.com/r/lolo')?.hostname, 'www.opentable.com');
  for (const ip of ['10.1.2.3', '127.0.0.1', '169.254.169.254', '172.20.0.1', '192.168.1.1', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '0.0.0.0']) assert.ok(insideAddress(ip), ip);
  for (const ip of ['8.8.8.8', '172.32.0.1', '100.128.0.1', '2606:4700::1111']) assert.ok(!insideAddress(ip), ip);
});

const HTML = `<html><head><title>Clay &amp; Wine</title><meta property="og:site_name" content="The Clay Room"><meta name="description" content="Two hours at the wheel">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"x"},{"@type":"Event","name":"Ceramics for Two","startDate":"2027-01-09T19:00","location":{"@type":"Place","name":"Clay Room","address":{"streetAddress":"2415 Mission St","addressLocality":"San Francisco"}},"offers":{"price":"65","priceCurrency":"USD","availability":"https://schema.org/SoldOut"}}]}</script>
<script>ignore()</script><style>.a{}</style></head><body><nav>Home Shop</nav><main><h1>Ceramics for Two</h1><p>Wine included.&nbsp;Six couples at most.</p><!-- hidden --><p>${'Everything is fired and ready in three weeks. '.repeat(16)}</p></main><footer>Cookies</footer></body></html>`;
test('a page, read: what it is, when, where, how much, and its words without the rest', () => {
  const p = readPage(HTML, 'https://www.clay.example.com/two');
  assert.equal(p.title, 'Clay & Wine'); assert.equal(p.site, 'The Clay Room'); assert.equal(p.about, 'Two hours at the wheel');
  assert.deepEqual(p.facts, { type: 'Event', name: 'Ceramics for Two', starts: '2027-01-09T19:00', place: 'Clay Room, 2415 Mission St, San Francisco', price: '65 USD', sold_out: 'yes' });
  assert.match(p.text, /^Ceramics for Two\nWine included\. Six couples at most\./);
  assert.doesNotMatch(p.text, /ignore|Cookies|hidden|Home Shop/);
});

test('a redirect to the inside is not followed, a refusal is said, a picture is not a page', async () => {
  const to = (map: Record<string, () => Response>) => ((u: any) => Promise.resolve((map[String(u)] ?? (() => new Response('', { status: 404 })))())) as typeof fetch;
  const html = (s: string) => () => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8' } }), hop = (l: string) => () => new Response(null, { status: 302, headers: { location: l } });
  assert.deepEqual(await openPage('https://a.com/', to({ 'https://a.com/': hop('http://169.254.169.254/latest/meta-data') })), { why: 'address' });
  const ok = await openPage('https://a.com/', to({ 'https://a.com/': hop('/b'), 'https://a.com/b': html(HTML) })) as any;
  assert.equal(ok.url, 'https://a.com/b'); assert.equal(ok.page.facts.price, '65 USD');
  assert.deepEqual(await openPage('https://a.com/x', to({ 'https://a.com/x': () => new Response('no', { status: 403 }) })), { why: 'refused' });
  assert.deepEqual(await openPage('https://a.com/x', to({})), { why: 'gone' });
  assert.deepEqual(await openPage('https://a.com/x.jpg', to({ 'https://a.com/x.jpg': () => new Response('x', { headers: { 'content-type': 'image/jpeg' } }) })), { why: 'kind' });
  const jp = await openPage('https://a.jp/', to({ 'https://a.jp/': () => new Response(new Uint8Array([0x3c, 0x74, 0x69, 0x74, 0x6c, 0x65, 0x3e, 0x93, 0xfa, 0x96, 0x7b, 0x3c, 0x2f, 0x74, 0x69, 0x74, 0x6c, 0x65, 0x3e]), { headers: { 'content-type': 'text/html; charset=shift_jis' } }) })) as any;
  assert.equal(jp.page.title, '日本');
});

test('a travel guide before an encyclopedia, in their language, and never a page of "may refer to"', async () => {
  const wiki = (title: string, extract: string, i = 1) => ({ title, extract, index: i, fullurl: `https://x.org/${title}` });
  assert.equal(readWiki({ query: { pages: [wiki('Mercury', 'Mercury may refer to: a planet, an element, a god and many other things you could think of.')] } }, 'W').length, 0);
  const asked: string[] = [];
  const f = ((u: any) => { asked.push(new URL(String(u)).hostname); return Promise.resolve(new Response(JSON.stringify({ query: { pages: [wiki(new URL(String(u)).hostname, 'An island in the Seto Inland Sea, known for its museums and its yellow pumpkin.')] } }))); }) as typeof fetch;
  const got = await lookUp('Naoshima', true, 'ja', f);
  assert.deepEqual(asked, ['ja.wikivoyage.org', 'ja.wikipedia.org', 'en.wikipedia.org']);
  assert.equal(got[0].source, 'Wikivoyage'); assert.equal(got.length, 3);
});
