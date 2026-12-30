// Belluh's own map (supabase/functions/_shared/ownmap.ts, places.ts): the writer and the reader spell a name the same way;
// a small world is read a block at a time; "Berlin, Kreuzberg" and "the mission sf" are the places people mean; nothing
// that's closed when they'd go is offered; and "nobody could look" is never told as "there is nothing there".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fold, shorter, shard, zcode, blocksAround, called, countryNamed, findPlace, placeCalled, fromWiki, wikisFor, spotsAround, areaPlaces, whereIs, inTheMiddle, forget, readIndex, asTags } from '../supabase/functions/_shared/ownmap.ts';
import { wanted, spotsFor, spotsForBella, clockAt, choose, minutesBetween, wontHold, type Spot } from '../supabase/functions/_shared/places.ts';
import { holidayOn, hoursOn, opensNext } from '../supabase/functions/_shared/hours.ts';
import { allKnown } from '../supabase/functions/_shared/known.ts';
import { sameClock, zoneAt } from '../supabase/functions/_shared/zones.ts';
import { openLine } from '../src/lib/openHours.ts';
import { ownCell, ownKind } from '../supabase/functions/_shared/memoryplaces.ts';
import { findPlace as findPhone } from '../supabase/functions/_shared/vapi.ts';
import { metres } from '../supabase/functions/_shared/dates.ts';
// @ts-ignore plain JavaScript, shared with the server's tests
import { packMap, mapFetch } from './e2e/fake-map.mjs';

type Got = typeof fetch;
const SF = { cc: 'US', region: 'CA', parent: 'San Francisco' }, dinner = 'Mo-Su 17:00-22:00';
const files = packMap({
  regions: { 'US.CA': 'California', 'US.TX': 'Texas', 'US.NY': 'New York', 'US.FL': 'Florida', 'FR.11': 'Île-de-France', 'DE.16': 'Berlin', 'JP.40': 'Tokyo', 'TW.03': 'Taipei', 'ID.02': 'Bali' },
  towns: [
    { name: 'San Francisco', also: ['SF'], lat: 37.78, lng: -122.42, kind: 'c', weight: 7, cc: 'US', region: 'CA' }, { name: 'Mission District', lat: 37.76, lng: -122.42, kind: 's', weight: 4.7, ...SF }, { name: 'Mission', lat: 26.2, lng: -98.3, kind: 't', weight: 4.9, cc: 'US', region: 'TX' }, { name: 'Oakland', lat: 37.8, lng: -122.27, kind: 'c', weight: 5.8, cc: 'US', region: 'CA' }, { name: 'San Jose', lat: 37.34, lng: -121.89, kind: 'c', weight: 6.2, cc: 'US', region: 'CA' }, { name: 'Fremont', lat: 37.55, lng: -121.99, kind: 'c', weight: 5.4, cc: 'US', region: 'CA' }, { name: 'Sunol', lat: 37.59, lng: -122.05, kind: 'v', weight: 2.9, cc: 'US', region: 'CA' },
    { name: 'Paris', also: ['巴黎'], lat: 48.85, lng: 2.35, kind: 'c', weight: 7.4, cc: 'FR', region: '11' }, { name: 'Paris', lat: 33.66, lng: -95.56, kind: 't', weight: 4.6, cc: 'US', region: 'TX' }, { name: 'Le Marais', lat: 48.86, lng: 2.36, kind: 's', weight: 4.2, cc: 'FR', region: '11', parent: 'Paris' },
    { name: 'Berlin', lat: 52.52, lng: 13.4, kind: 'c', weight: 7.4, cc: 'DE', region: '16' }, { name: 'Kreuzberg', lat: 52.5, lng: 13.41, kind: 's', weight: 5.4, cc: 'DE', region: '16', parent: 'Berlin' }, { name: 'Berlin Brandenburg Airport', also: ['Berlin'], lat: 52.36, lng: 13.5, kind: 'n', weight: 3.2, cc: 'DE', region: '16', parent: 'Berlin' },
    { name: 'Taipei', also: ['台北'], lat: 25.05, lng: 121.53, kind: 'c', weight: 6.9, cc: 'TW', region: '03' }, { name: 'Xinyi', also: ['信義區'], lat: 25.03, lng: 121.57, kind: 's', weight: 5.6, cc: 'TW', region: '03', parent: 'Taipei' }, { name: 'Tokyo', also: ['東京'], lat: 35.69, lng: 139.69, kind: 'c', weight: 7.6, cc: 'JP', region: '40' }, { name: 'Shibuya', also: ['渋谷区'], lat: 35.66, lng: 139.7, kind: 'c', weight: 5.6, cc: 'JP', region: '40' },
    { name: 'Venice', lat: 27.1, lng: -82.45, kind: 'c', weight: 4.9, cc: 'US', region: 'FL' }, { name: 'Venezia', also: ['Venice'], lat: 45.44, lng: 12.33, kind: 'c', weight: 6.4, cc: 'IT' }, { name: 'Venice', lat: 33.99, lng: -118.47, kind: 's', weight: 4.6, cc: 'US', region: 'CA', parent: 'Los Angeles' }, { name: 'Los Angeles', lat: 34.05, lng: -118.24, kind: 'c', weight: 7.4, cc: 'US', region: 'CA' },
    { name: 'Bali', lat: -8.4, lng: 115.1, kind: 'i', weight: 4.9, cc: 'ID', region: '02' }, { name: 'Bāli', lat: 22.65, lng: 88.34, kind: 'c', weight: 5.6, cc: 'IN' }, { name: 'Gionmachi', also: ['祇園町'], lat: 33.59, lng: 130.41, kind: 'q', weight: 3.8, cc: 'JP', region: '07' }, { name: 'Bolinas', lat: 37.91, lng: -122.69, kind: 'v', weight: 3.2, cc: 'US', region: 'CA' },
  ],
  places: [
    { name: 'Taishoken', kind: 'restaurant', lat: 37.7601, lng: -122.4201, worth: 6, cuisine: 'ramen,japanese', hours: dinner, address: 'Valencia Street|665', site: 'taishoken.example', phone: '4155550134', tags: ['vegetarian'] },
    { name: 'Lunch Ramen', kind: 'restaurant', lat: 37.7605, lng: -122.4205, worth: 8, cuisine: 'ramen', hours: 'Mo-Su 11:00-15:00' }, { name: 'Ramen Somewhere', kind: 'restaurant', lat: 37.7611, lng: -122.4211, worth: 1, cuisine: 'ramen' },
    { name: 'Etcetera Wine Bar', kind: 'bar', lat: 37.762, lng: -122.421, worth: 5, hours: 'Mo-Su 17:00-24:00' }, { name: 'The Dive', kind: 'bar', lat: 37.7622, lng: -122.4212, worth: 9, hours: 'Mo-Su 12:00-02:00' }, { name: 'Zuni Café', kind: 'restaurant', lat: 37.7735, lng: -122.4217, worth: 7, hours: 'We-Su 17:00-22:00', phone: '+14155522522', address: 'Market Street|1658' },
    { name: 'Dolores Park', kind: 'park', lat: 37.7596, lng: -122.4269, worth: 4 }, { name: 'ACME Floral', kind: 'shop:florist', lat: 37.7615, lng: -122.422, worth: 3, hours: 'Mo-Sa 09:00-18:00' }, { name: 'Dog Eared Books', kind: 'shop:books', lat: 37.7585, lng: -122.4213, worth: 5, hours: 'Mo-Su 10:00-22:00' }, { name: 'Nameless Alley', kind: 'viewpoint', lat: 37.7582, lng: -122.4215 },
    { name: 'Halfway Noodles', kind: 'restaurant', lat: 37.551, lng: -121.988, worth: 5, cuisine: 'noodle', hours: 'Mo-Su 11:00-22:00' }, { name: 'Coast Cafe', kind: 'cafe', lat: 37.9095, lng: -122.6865, worth: 4 }, { name: 'Parkside', kind: 'restaurant', lat: 37.8985, lng: -122.6405, worth: 6, hours: dinner }, { name: 'Musée Picasso', kind: 'museum', lat: 48.8598, lng: 2.3624, worth: 8, hours: 'Tu-Su 09:30-18:00', address: 'Rue de Thorigny|5' }, { name: 'Markthalle', kind: 'marketplace', lat: 52.502, lng: 13.4319, worth: 6, address: 'Eisenbahnstraße|42' },
  ],
});
const on = (asked: string[] = [], ranges = true) => { forget(); return mapFetch(files, asked, ranges) as unknown as Got; };
const US = { country: 'US', tz: 'America/Los_Angeles' };

test('A name and a point are written the same way by the one who makes the map and the one who reads it', () => {
  const same = JSON.parse(fs.readFileSync(new URL('./map-keys.json', import.meta.url), 'utf8')) as { names: [string, string, string, number][]; points: [number, number, number][] };
  assert.ok(same.names.length > 40);
  for (const [name, folded, part, block] of same.names) assert.deepEqual([fold(name), shorter(fold(name)), shard(fold(name))], [folded, part, block], name);
  for (const [lat, lng, z] of same.points) assert.equal(zcode(lat, lng), z, `${lat},${lng}`);
});

test('A circle finds every block that could hold something in it, anywhere on earth', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [clat, clng] of [[37.76, -122.42], [0.001, 0.001], [-33.87, 151.2], [64.1, -21.9], [1.29, 103.85]]) {
    const pts = Array.from({ length: 900 }, () => ({ lat: clat + (rnd() - 0.5) * 0.4, lng: clng + (rnd() - 0.5) * 0.6 })).map(p => ({ ...p, z: zcode(p.lat, p.lng) })).sort((a, b) => a.z - b.z);
    const starts: number[] = [], of: number[] = []; let n = 0;
    pts.forEach((p, i) => { if (!i || (n >= 20 && p.z !== pts[i - 1].z)) { starts.push(p.z); n = 0; } n++; of.push(starts.length - 1); });
    for (const r of [400, 1500, 6000]) {
      const got = new Set(blocksAround(starts, clat, clng, r));
      pts.forEach((p, i) => { if (metres(p, { lat: clat, lng: clng }) <= r) assert.ok(got.has(of[i]), `${clat},${clng} within ${r}`); });
      assert.ok(got.size <= starts.length);
    }
  }
});

test('Only the part of a file that is needed is asked for, once, and a host that sends the whole file is understood too', async () => {
  const asked: string[] = [], f = on(asked);
  assert.equal((await spotsAround({ lat: 37.76, lng: -122.42, country: 'US' }, 1500, f))[0].name, 'Taishoken');
  assert.equal(asked[0], 'index.json'); assert.ok(asked.length >= 2 && asked.slice(1).every(a => /^places-20260101-\d\.bin \d+-\d+$/.test(a)), asked.join('; '));
  const before = asked.length; await spotsAround({ lat: 37.76, lng: -122.42, country: 'US' }, 1500, f);
  assert.equal(asked.length, before, 'what was read is kept');
  const whole = on([], false);
  assert.deepEqual((await spotsAround({ lat: 37.76, lng: -122.42, country: 'US' }, 1500, whole)).map(s => s.name).slice(0, 3), ['Taishoken', 'Lunch Ramen', 'Ramen Somewhere']);
});

test('A place comes back with what is needed to choose it and go there, written the way it is written there', async () => {
  const f = on(), [t] = await spotsAround({ lat: 37.7601, lng: -122.4201, country: 'US' }, 300, f);
  assert.deepEqual([t.address, t.phone, t.site, t.cuisine, t.tags, t.hours], ['665 Valencia Street', '+14155550134', 'https://taishoken.example', ['ramen', 'japanese'], ['vegetarian'], dinner]);
  assert.equal((await spotsAround({ lat: 52.502, lng: 13.4319, country: 'DE' }, 300, f))[0].address, 'Eisenbahnstraße 42');
  assert.equal((await spotsAround({ lat: 37.7582, lng: -122.4215, country: 'US' }, 60, f)).find(s => s.name === 'Nameless Alley')?.worth, 0, 'nothing known about it is a zero, not a hole');
  assert.deepEqual(asTags(t), { name: 'Taishoken', amenity: 'restaurant', cuisine: 'ramen;japanese', opening_hours: dinner, 'addr:street': '665 Valencia Street', website: 'https://taishoken.example', phone: '+14155550134', 'diet:vegetarian': 'yes' });
});

test('The place people mean, however they say it', async () => {
  const f = on(), T: [string, object, string | null][] = [
    ['Mission District, San Francisco', US, 'Mission District, San Francisco, California, US'], ['the mission, san francisco', US, 'Mission District, San Francisco, California, US'], ['the mission sf', US, 'Mission District, San Francisco, California, US'], ['SF', US, 'San Francisco, California, US'],
    ['Paris', US, 'Paris, Île-de-France, FR'], ['Paris, Texas', US, 'Paris, Texas, US'], ['Paris, France', US, 'Paris, Île-de-France, FR'], ['巴黎', { country: 'CN' }, 'Paris, Île-de-France, FR'], ['Le Marais, Paris', US, 'Le Marais, Paris, Île-de-France, FR'],
    ['Kreuzberg, Berlin', US, 'Kreuzberg, Berlin, DE'], ['Berlin, Kreuzberg', US, 'Kreuzberg, Berlin, DE'], ['Berlin Kreuzberg', US, 'Kreuzberg, Berlin, DE'], ['Berlin, Germany', US, 'Berlin, DE'], ['Berlin, Deutschland', { country: 'DE' }, 'Berlin, DE'],
    ['台北信義區', { country: 'TW' }, 'Xinyi, Taipei, TW'], ['渋谷', { country: 'JP' }, '渋谷, Tokyo, JP'], ['東京 渋谷区', { country: 'JP' }, 'Shibuya, Tokyo, JP'], ['Bali', US, 'Bali, ID'], ['Atlantis Heights', US, null], ['', US, null],
  ];
  for (const [say, who, label] of T) assert.equal((await findPlace(say, who, f))?.label ?? null, label, say);
});

test('Where they live is near them; where they would like to go is where everybody means', async () => {
  const f = on();
  assert.equal((await findPlace('Venice', { country: 'US', tz: 'America/New_York' }, f))!.country, 'IT');
  assert.equal((await findPlace('Venice', { ...US, home: true }, f))!.label, 'Venice, Los Angeles, California, US');
  assert.equal((await findPlace('Venice', { country: 'US', tz: 'America/New_York', home: true }, f))!.region, 'FL');
  assert.equal((await findPlace('Bali', { country: 'IN', tz: 'Asia/Kolkata' }, f))!.country, 'ID'); assert.equal((await findPlace('Bali', { country: 'IN', tz: 'Asia/Kolkata', home: true }, f))!.country, 'IN');
  assert.equal((await findPlace('Mission', { country: 'US', near: { lat: 37.77, lng: -122.42 } }, f))!.region, 'CA', 'the one round the corner');
});

test('A part of town everybody knows is that one, also when the map has ten others by that name, or none', async () => {
  const f = on(), is = async (say: string, w: object) => (await findPlace(say, w, f))?.label ?? null, LA = { country: 'US', tz: 'America/Los_Angeles' }, JP = { country: 'JP', tz: 'Asia/Tokyo' };
  assert.equal(await is('祇園', JP), '祇園, Kyoto, JP'); assert.equal(await is('Gion', US), 'Gion, Kyoto, JP', 'from far away too, when nothing there is called that'); assert.equal(await is('東京の代官山', JP), '代官山, Tokyo, JP');
  assert.equal(await is('Wynwood', { country: 'US', tz: 'America/New_York' }), 'Wynwood, Miami, US'); assert.equal(await is('강남역 근처', { country: 'KR', tz: 'Asia/Seoul' }), '강남역, Seoul, KR'); assert.equal(await is('near Schanzenviertel', { country: 'DE', tz: 'Europe/Berlin' }), 'Schanzenviertel, Hamburg, DE');
  // Several by one name: the one where they live, and their phone may call its clock something else
  assert.equal(await is('Japantown', { ...LA, near: { lat: 37.33, lng: -121.89 } }), 'Japantown, San Jose, US'); assert.equal(await is('Japantown', { ...LA, near: { lat: 37.77, lng: -122.42 } }), 'Japantown, San Francisco, US');
  assert.equal(await is('Bandra', { country: 'IN', tz: 'Asia/Calcutta' }), 'Bandra, Mumbai, IN'); assert.equal(await is('Fitzroy', { country: 'AU', tz: 'Australia/Melbourne' }), 'Fitzroy, Melbourne, AU'); assert.ok(sameClock('Asia/Saigon', 'Asia/Ho_Chi_Minh') && sameClock('Australia/Melbourne', 'Australia/Sydney') && !sameClock('America/Phoenix', 'America/Denver') && !sameClock(null, 'Asia/Tokyo'));
  const all = allKnown(); assert.ok(all.length > 1900); for (const x of all) assert.ok(Math.abs(x.lat) < 72 && Math.abs(x.lng) <= 180 && /^[A-Z]{2}$/.test(x.country) && !/[•·—]/.test(x.name) && zoneAt(x.lat, x.lng, x.country), `${x.name}, ${x.city}`);
});

test('A street that is not on the map is its city, and says so; a park is where the park is', async () => {
  const f = on(), street = (await placeCalled('1200 Nowhere St, San Francisco', US, f))!;
  assert.deepEqual([street.name, street.rough], ['San Francisco', true]);
  // Half a name on another island isn't the one in the city that was named
  const half = (await findPlace('祇園, 東京', { country: 'JP' }, f))!; assert.deepEqual([half.name, half.rough], ['Tokyo', true]);
  const park = (await placeCalled('Dolores Park, San Francisco', US, f))!;
  assert.deepEqual([park.rough, park.lat, park.kind, park.label], [false, 37.7596, 'n', 'Dolores Park, San Francisco, California, US']);
});

test('An encyclopedia is only asked what the map does not know, and only believed when it is about that', async () => {
  const wiki = (pages: object[], asked: string[] = []) => { const own = on(); return (async (u: string, o?: RequestInit) => { if (!/wikipedia/.test(String(u))) return own(u, o); asked.push(new URL(String(u)).hostname); return new Response(JSON.stringify({ query: { pages } })); }) as unknown as Got; };
  const at = (title: string, lat: number, lon: number, more = {}) => ({ index: 1, title, coordinates: [{ lat, lon, ...more }] });
  const asked: string[] = [];
  assert.equal((await placeCalled('Mission District, San Francisco', US, wiki([], asked)))!.kind, 's'); assert.deepEqual(asked, []);
  const got = (await placeCalled('下高井戸', { country: 'JP' }, wiki([at('下高井戸', 35.666, 139.641)], asked)))!;
  assert.deepEqual([got.name, got.country, got.rough], ['下高井戸', 'JP', false]); assert.deepEqual(asked, ['ja.wikipedia.org']);
  assert.equal(await fromWiki('Hayes Valley', US, null, wiki([at('Noe Valley, San Francisco', 37.75, -122.43)])), null, 'another valley');
  assert.equal(await fromWiki('The Gulch, San Francisco', US, (await findPlace('San Francisco', US, on()))!, wiki([at('The Gulch', 36.15, -86.78)])), null, 'in another city');
  assert.equal(await fromWiki('Rhine', US, null, wiki([at('Rhine', 52.5, 13.4, { type: 'river' })])), null, 'a river is not where two people meet');
  assert.deepEqual([wikisFor('홍대', 'KR'), wikisFor('三里屯', 'CN'), wikisFor('三軒茶屋', 'JP'), wikisFor('Wynwood', 'US'), wikisFor('Malasaña', 'ES')], [['ko'], ['zh'], ['ja'], ['en'], ['es', 'en']]);
});

test('Countries are known by what people call them, in their own words', () => {
  assert.deepEqual(['usa', 'uk', 'france', 'japan', 'deutschland', 'italia', '日本', '대한민국', 'méxico'].map(x => countryNamed(fold(x))), ['US', 'GB', 'FR', 'JP', 'DE', 'IT', 'JP', 'KR', 'MX']);
  assert.equal(countryNamed('california'), null);
});

test('What somebody asks for becomes kinds, cuisines and names', () => {
  const w = (s: string) => { const x = wanted(s); return [x.kinds[0] ?? null, x.cuisines[0] ?? null, x.words.join(' '), x.wine]; };
  assert.deepEqual(w('good ramen place'), [null, 'ramen', '', false]); assert.deepEqual(w('a quiet wine bar'), ['bar', null, '', true]); assert.deepEqual(w('florist'), ['shop:florist', null, '', false]);
  assert.deepEqual(w('movie theater'), ['cinema', null, '', false]); assert.deepEqual(w('Zuni Cafe'), ['cafe', null, 'zuni', false]); assert.deepEqual(w('somewhere romantic for dinner'), ['restaurant', null, '', false]);
  assert.deepEqual(w('italian restaurant'), ['restaurant', 'italian', '', false]); assert.deepEqual(w('viewpoint for the sunset'), ['viewpoint', null, '', false]); assert.deepEqual(w('ice skating'), ['ice_rink', null, '', false]); assert.deepEqual(w('mongolian'), [null, null, 'mongolian', false]);
  assert.deepEqual(wanted('vegan dinner').diets, ['vegan']); assert.deepEqual(wanted('korean bbq').cuisines[0], 'korean_bbq');
});

test('Asked at half past midnight, when every kitchen is closed: the place, and when it opens, not that there is none', async () => {
  const f = on(), night = await spotsFor('ramen', 'Mission District, San Francisco', { ...US, now: new Date('2026-12-30T08:30:00Z') }, f); assert.equal(night.later, true); assert.ok(night.spots.some(x => x.name === 'Lunch Ramen')); assert.match(night.notes[night.spots.findIndex(x => x.name === 'Lunch Ramen')], /^closed now, opens today at 11:00/); assert.match(night.notes[night.spots.findIndex(x => x.name === 'Ramen Somewhere')], /^hours not on the map/);
  const evening = await spotsFor('ramen', 'Mission District, San Francisco', { ...US, now: new Date('2026-12-30T03:00:00Z') }, f); assert.equal(evening.later, undefined); assert.deepEqual(evening.spots.map(x => x.name), ['Taishoken', 'Ramen Somewhere']);
  assert.equal((await spotsFor('ramen', 'Mission District, San Francisco', { ...US, when: '2026-12-30T00:30' }, f)).later, undefined, 'whoever says half past midnight means it');
  const at = (weekday: number, minutes: number) => ({ weekday, minutes, month: 12, day: 30 }); assert.deepEqual(opensNext('Mo-Su 11:00-15:00', at(3, 30)), { days: 0, at: 660 }); assert.deepEqual(opensNext('Mo-Su 11:00-15:00', at(3, 960)), { days: 1, at: 660 }); assert.deepEqual(opensNext('Tu-Su 09:30-18:00', at(0, 1200)), { days: 2, at: 570 }); assert.equal(opensNext('whenever', at(3, 30)), null); assert.equal(opensNext('off', at(3, 30)), null);
});

test('Real places, open when they would go; closed ones are left out unless they were asked for by name', async () => {
  const f = on(), names = async (what: string, when: string, where = 'Mission District, San Francisco') => (await spotsFor(what, where, { ...US, when }, f)).spots.map(s => s.name);
  assert.deepEqual(await names('good ramen place', '2026-12-29T19:00'), ['Taishoken', 'Ramen Somewhere']);
  assert.deepEqual(await names('ramen', '2026-12-29T12:00'), ['Lunch Ramen', 'Ramen Somewhere']);
  assert.deepEqual(await names('wine bar', '2026-12-29T20:00'), ['Etcetera Wine Bar'], 'a bar that says nothing of wine is not one');
  assert.deepEqual(await names('florist', '2026-12-29T12:00'), ['ACME Floral']);
  assert.deepEqual(await names('Zuni Cafe', '2026-12-29T19:00', 'San Francisco'), ['Zuni Café'], 'closed on a Tuesday, and still the place they asked about');
  const { spots, notes, near } = await spotsFor('ramen', 'the mission sf', { ...US, when: '2026-12-29T19:00' }, f);
  assert.equal(near, 'Mission District, San Francisco, California, US'); assert.match(notes[0], /^open until 22:00, around the corner, vegetarian$/); assert.match((await spotsFor('ramen', 'the mission sf', { country: 'JP', tz: 'Asia/Tokyo', when: '2026-12-29T19:00' }, f)).notes[0], /50 m away/, 'in the units of whoever asks'); assert.match(notes[1], /^hours not on the map/);
  assert.deepEqual([spots[0].kind, spots[0].address, spots[0].phone, spots[0].bookable], ['Ramen', '665 Valencia Street, San Francisco', '+14155550134', true]); assert.match(spots[0].map, /google\.com\/maps/);
});

test('Where few people live, the circle grows, and a place further off is in the town it is really in', async () => {
  const r = await spotsFor('dinner', 'Bolinas, CA', { ...US, when: '2026-12-29T18:00' }, on());
  assert.deepEqual(r.spots.map(s => s.name).sort(), ['Coast Cafe', 'Parkside']); assert.equal(r.spots.find(s => s.name === 'Coast Cafe')!.address, 'Bolinas');
});

test('Bella is told apart: found, not there, no such place, and nobody could look', async () => {
  const real = globalThis.fetch;
  try {
    globalThis.fetch = on();
    const ok = await spotsForBella('ramen', 'the mission sf', { ...US, when: '2026-12-29T19:00' }); assert.ok('list' in ok && /Taishoken \(Ramen, 665 Valencia Street, San Francisco; open until 22:00/.test(ok.list));
    const none = await spotsForBella('planetarium', 'the mission sf', US); assert.ok('why' in none && /didn't find one, not that there is none/.test(none.why));
    const where = await spotsForBella('ramen', 'Atlantis Heights', US); assert.ok('why' in where && /isn't on the map/.test(where.why));
    const name = await spotsForBella('Tartine Bakery', 'Le Marais, Paris', { country: 'FR', when: '2026-12-29T12:00' }); assert.ok('why' in name || /Nothing there is called "tartine"/.test(name.list));
    forget(); globalThis.fetch = (async () => new Response('', { status: 503 })) as Got;
    const down = await spotsForBella('ramen', 'the mission sf', US); assert.ok('why' in down && /could not be reached/.test(down.why) && /from memory/.test(down.why) && /Don't try again/.test(down.why));
  } finally { globalThis.fetch = real; forget(); }
});

test('An evening is planned from what is on our map: the kinds that make one, the best first', async () => {
  const list = await areaPlaces({ lat: 37.76, lng: -122.42, country: 'US' }, 2000, on());
  assert.deepEqual(list.map(p => p.n).slice(0, 3), ['The Dive', 'Lunch Ramen', 'Zuni Café']); assert.ok(!list.some(p => p.n === 'ACME Floral'), 'a florist is no evening');
  const t = list.find(p => p.n === 'Taishoken')!; assert.deepEqual([t.s, t.k, t.at, t.h, t.p, t.t, t.r], ['eat', 'ramen, japanese', '665 Valencia Street', dinner, '+14155550134', ['vegetarian'], 6]);
  assert.deepEqual([list.find(p => p.n === 'Dolores Park')!.s, list.find(p => p.n === 'Dog Eared Books')!.k], ['out', 'bookshop']);
});

test('What a point is called, for a square a photo was taken in', async () => {
  const f = on();
  assert.deepEqual(await whereIs(37.7605, -122.4195, f), { neighborhood: 'Mission District', city: 'San Francisco', metro: 'California', region: 'California', country: 'US' });
  const here = await whereIs(48.8602, 2.3621, f); assert.deepEqual([here.neighborhood, here.city, here.country], ['Le Marais', 'Paris', 'FR']);
  assert.equal((await whereIs(-40, -140, f)).country, null, 'the middle of the sea');
  const cell = ownCell('37.76,-122.43', await spotsAround({ lat: 37.765, lng: -122.425, country: 'US' }, 820, f), await whereIs(37.765, -122.425, f));
  assert.equal(cell.countryCode, 'US'); assert.equal(cell.country, 'United States'); assert.deepEqual(cell.venues.map(v => v.name), ['The Dive', 'Lunch Ramen', 'Taishoken', 'Etcetera Wine Bar', 'Ramen Somewhere']);
  assert.deepEqual([ownKind('shop:books'), ownKind('shop:wine'), ownKind('beach_resort'), ownKind('craft:brewery'), ownKind('shop:florist'), ownKind('sport:climbing')], ['books', 'wine_bar', 'beach', 'brewery', null, 'sports_centre']);
});

test('The number to call for a table comes from our map when nobody has given us a key', async () => {
  assert.deepEqual(await findPhone('Zuni Cafe', 'San Francisco', 'US', on()), { name: 'Zuni Café', phone: '+14155522522', address: '1658 Market Street, San Francisco' });
  assert.equal(await findPhone('Ramen Somewhere', 'Mission District, San Francisco', 'US', on()), null, 'no number on the map');
});

test('When: the moment they named, on the clock there, or now', () => {
  assert.deepEqual(clockAt('2026-12-29T19:30', 'Asia/Tokyo'), { weekday: 2, minutes: 1170, month: 12, day: 29 });
  assert.deepEqual(clockAt(null, 'Asia/Tokyo', new Date('2026-12-27T15:30:00Z')), { weekday: 1, minutes: 30, month: 12, day: 28 });
  assert.equal(clockAt('tomorrow', null), null);
  assert.deepEqual(choose([], wanted('ramen'), { at: null, radius: 1000, limit: 3 }), []);
});

test('Everything called something is found, and half a name says that it is one', async () => {
  const f = on(); await readIndex(f);
  assert.deepEqual((await called('mission', f)).map(s => [s.name, s.partly ?? false]).sort(), [['Mission District', true], ['Mission', false]]);
  assert.ok((await called('mission', f)).find(s => s.partly)!.weight < 4.7);
  assert.deepEqual((await called('downtown san francisco', f)).map(s => s.name), ['San Francisco']);
});

test('Two front doors: somewhere about as far for both, that has something to go to, and nobody claims to know the trains', async () => {
  const f = on(), oak = (await findPlace('Oakland', US, f))!, sj = (await findPlace('San Jose', US, f))!, mid = await inTheMiddle(oak, sj, f);
  assert.equal(mid.name, 'Fremont', 'the town a little off the middle, not the hamlet on it'); assert.ok(Math.abs(metres(mid, oak) - metres(mid, sj)) < 15_000);
  const near = await inTheMiddle((await findPlace('Mission District, San Francisco', US, f))!, (await findPlace('San Francisco', US, f))!, f); assert.equal(near.name, 'Mission District', 'the same part of town is no journey');
  const r = await spotsFor('noodles', 'Oakland', { ...US, between: 'San Jose', when: '2026-12-29T19:00' }, f); assert.equal(r.spots[0].name, 'Halfway Noodles'); assert.equal(r.near, 'Fremont, California, US'); assert.ok(r.each!.every(m => m > 20_000 && m < 45_000));
  const lost = await spotsFor('noodles', 'Oakland', { ...US, between: 'Atlantis Heights' }, f); assert.deepEqual([lost.near, lost.missed], [null, 'Atlantis Heights']);
  const trip = await spotsFor('dinner', 'Oakland', { ...US, between: 'Paris, France' }, f); assert.deepEqual(trip.spots, []);
  // Across the date line the middle isn't on the other side of the world
  const far = await inTheMiddle({ ...oak, name: 'Fiji', lat: -17.7, lng: 178, country: 'FJ' }, { ...oak, name: 'Samoa', lat: -13.8, lng: -172, country: 'WS' }, f); assert.ok(Math.abs(far.lng) > 170, String(far.lng));
  const real = globalThis.fetch;
  try { globalThis.fetch = f; const said = await spotsForBella('noodles', 'Oakland', { ...US, between: 'San Jose', when: '2026-12-29T19:00' }); assert.ok('list' in said && /about halfway: for whoever starts in Oakland it's \d+ miles, for whoever starts in San Jose \d+ miles, as the crow flies/.test(said.list) && /don't know how the trains/.test(said.list)); const apart = await spotsForBella('dinner', 'Oakland', { ...US, between: 'Paris, France' }); assert.ok('why' in apart && /miles apart\. That's a trip, not a dinner halfway/.test(apart.why)); } finally { globalThis.fetch = real; forget(); }
});

test('A day has to hold: no locked doors, and time enough to get from one to the next', () => {
  const spot = (name: string, hours: string | null, lat: number, lng: number): Spot => ({ name, kind: 'x', address: null, phone: null, website: null, hours, map: 'https://m', bookable: false, lat, lng });
  const all = [spot('Tartine', 'Mo-Su 08:00-16:00', 37.7614, -122.4241), spot('Taishoken', 'Mo-Fr 11:30-14:00,17:00-22:00', 37.76, -122.42), spot('Ocean Beach', null, 37.76, -122.51)];
  const part = (at: string, place: string | null, day = '2026-12-29') => ({ at, day, what: 'x', place });
  assert.deepEqual(wontHold([part('09:00', 'Tartine'), part('12:00', 'taishoken'), part('14:30', 'Ocean Beach'), part('20:00', null)], all), []);
  const [shut] = wontHold([part('17:30', 'Tartine')], all); assert.match(shut, /Tartine is closed at 17:30 that day \(open 08:00 to 16:00\)/);
  assert.match(wontHold([part('15:00', 'Taishoken')], all)[0], /open 11:30 to 14:00 and 17:00 to 22:00/); assert.match(wontHold([part('19:00', 'Taishoken', '2027-01-02')], all)[0], /closed all day/);
  assert.match(wontHold([part('13:00', 'Taishoken'), part('13:30', 'Ocean Beach')], all)[0], /Taishoken to Ocean Beach takes about 3\d minutes, and there are 30 between 13:00 and 13:30/);
  assert.deepEqual(minutesBetween({ lat: 37.76, lng: -122.42 }, { lat: 37.7614, lng: -122.4241 }), { walk: 7, takes: 7 }); assert.equal(minutesBetween({ lat: 37.76, lng: -122.42 }, { lat: 37.76, lng: -122.51 }).walk, null);
});

test('Days when the hours on the door are not the hours behind it', async () => {
  const T: [string, string, string | null][] = [['US', '2026-12-31', "New Year's Eve"], ['US', '2027-11-25', 'Thanksgiving'], ['US', '2027-11-18', null], ['JP', '2027-01-02', 'part of the New Year holidays'], ['JP', '2026-12-25', null], ['DE', '2026-12-26', 'the day after Christmas'], ['US', '2026-12-26', null], ['TR', '2026-12-25', null],
    ['CN', '2027-02-06', 'part of Lunar New Year'], ['CN', '2027-03-06', null], ['KR', '2027-02-07', 'part of Lunar New Year'], ['KR', '2027-09-15', 'part of Chuseok'], ['VN', '2027-09-15', null], ['FR', '2027-03-28', 'Easter Sunday'], ['GB', '2027-03-29', 'Easter Monday'], ['US', '2027-03-29', null], ['US', 'soon', null]];
  for (const [c, d, name] of T) assert.equal(holidayOn(c, d), name, `${c} ${d}`);
  const { spots, holiday } = await spotsFor('ramen', 'the mission sf', { ...US, when: '2026-12-31T19:00' }, on()); assert.equal(holiday, "New Year's Eve"); assert.equal(spots[0].on, null, 'the card says nothing it cannot stand for');
});

test('When it is open, written the way it is written where they live', async () => {
  assert.deepEqual(hoursOn('Mo-Fr 11:30-14:00,17:00-22:00; Sa 17:00-23:00', { weekday: 2, minutes: 0, month: 12, day: 29 }), [[690, 840], [1020, 1320]]); assert.deepEqual(hoursOn('Mo-Fr 11:30-14:00', { weekday: 0, minutes: 0, month: 12, day: 27 }), []); assert.equal(hoursOn('by appointment', { weekday: 0, minutes: 0, month: 12, day: 27 }), null);
  const { spots } = await spotsFor('ramen', 'the mission sf', { ...US, when: '2026-12-29T19:00' }, on()); assert.deepEqual(spots[0].on, { day: '2026-12-29', spans: [[1020, 1320]] });
  const plain = (s: string | null) => s?.replace(/[\u2000-\u200a\u202f\u00a0]/g, ' ') ?? null, line = (tag: string, spans: [number, number][] = [[1020, 1320]]) => plain(openLine({ day: '2026-12-29', spans }, tag));
  assert.equal(line('en-US'), 'Tue 5:00 – 10:00 PM'); assert.equal(line('ja-JP'), '火 17:00～22:00'); assert.equal(line('fr-FR'), 'mar. 17:00 – 22:00'); assert.equal(line('en-US', [[1080, 1560]]), 'Tue 6:00 PM – 2:00 AM'); assert.equal(line('de-DE', [[0, 1440]]), 'Di 24 Std.');
  for (const tag of ['en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'fr-FR', 'it-IT', 'de-DE', 'es-ES', 'es-MX', 'pt-BR', 'pt-PT']) { const l = line(tag, [[690, 840], [1020, 1320]])!; assert.ok(l.length < 48 && !/Mo-|Tu-|undefined|時分|2026/.test(l), `${tag}: ${l}`); }
  for (const none of [null, undefined, { day: 'x', spans: [[1, 2]] }, { day: '2026-12-29', spans: [] }]) assert.equal(openLine(none as never, 'en-US'), null);
});
