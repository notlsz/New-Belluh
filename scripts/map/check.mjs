// Is this a map? Asked of a new one before it replaces the last (.github/workflows/map.yml), with MAP_BASE where its files are.
// Names people use in every part of the world, the places around them, and that nothing has shrunk against the map that's out now.
//   MAP_BASE=http://127.0.0.1:4300 node --experimental-strip-types scripts/map/check.mjs
import { areaPlaces, findPlace, fold, readIndex, whereIs } from '../../supabase/functions/_shared/ownmap.ts';
import { allKnown, knownAs } from '../../supabase/functions/_shared/known.ts';
import { HELD_OUT } from './heldout.mjs';
import { spotsFor } from '../../supabase/functions/_shared/places.ts';

const HOME = { US: 'America/Los_Angeles', JP: 'Asia/Tokyo', FR: 'Europe/Paris' };
// what they say, their country, about where that is, and how many places an evening there has to choose from at least
const NAMES = [
  ['Mission District, San Francisco', 'US', 37.76, -122.42, 300], ['the mission sf', 'US', 37.76, -122.42, 300], ['Hayes Valley', 'US', 37.78, -122.43, 300], ['SoHo', 'US', 40.72, -74, 400], ['Williamsburg, Brooklyn', 'US', 40.71, -73.95, 300], ['Venice', 'US', 33.99, -118.47, 60], ['94110', 'US', 37.75, -122.42, 200], ['Portland, Maine', 'US', 43.66, -70.26, 60],
  ['Soho', 'GB', 51.51, -0.13, 400], ['Shoreditch', 'GB', 51.53, -0.08, 300], ['Le Marais, Paris', 'FR', 48.86, 2.36, 400], ['Montmartre', 'FR', 48.89, 2.34, 400], ['Kreuzberg, Berlin', 'DE', 52.5, 13.41, 400], ['Glockenbachviertel', 'DE', 48.13, 11.57, 300], ['Trastevere, Roma', 'IT', 41.89, 12.47, 300], ['Navigli, Milano', 'IT', 45.45, 9.17, 200],
  ['Malasaña', 'ES', 40.43, -3.7, 300], ['Gràcia, Barcelona', 'ES', 41.4, 2.16, 300], ['Bairro Alto, Lisboa', 'PT', 38.71, -9.14, 200], ['Jordaan, Amsterdam', 'NL', 52.37, 4.88, 300], ['Nørrebro', 'DK', 55.7, 12.54, 200], ['Kadıköy', 'TR', 40.99, 29.03, 100], ['Kazimierz, Kraków', 'PL', 50.05, 19.94, 200], ['Поділ, Київ', 'UA', 50.47, 30.52, 80],
  ['渋谷', 'JP', 35.66, 139.7, 300], ['中目黒', 'JP', 35.64, 139.7, 150], ['吉祥寺', 'JP', 35.71, 139.58, 80], ['京都', 'JP', 35.01, 135.77, 100], ['홍대', 'KR', 37.55, 126.92, 60], ['강남역', 'KR', 37.5, 127.03, 40], ['台北信義區', 'TW', 25.03, 121.57, 60], ['中環', 'HK', 22.28, 114.16, 80], ['Tiong Bahru', 'SG', 1.28, 103.83, 60], ['Bandra West', 'IN', 19.06, 72.83, 20],
  ['Condesa', 'MX', 19.41, -99.17, 150], ['Vila Madalena', 'BR', -23.56, -46.69, 60], ['Palermo, Buenos Aires', 'AR', -34.58, -58.42, 200], ['Fitzroy, Melbourne', 'AU', -37.8, 144.98, 200], ['Queen West, Toronto', 'CA', 43.65, -79.4, 200], ['Camps Bay, Cape Town', 'ZA', -33.95, 18.38, 15], ['الزمالك', 'EG', 30.06, 31.22, 20], ['Hoàn Kiếm, Hà Nội', 'VN', 21.03, 105.85, 60], ['Kemang, Jakarta', 'ID', -6.26, 106.82, 10],
];
const wrong = [];
for (const [say, country, lat, lng, least] of NAMES) {
  const at = await findPlace(say, { country, tz: HOME[country] ?? null, home: true });
  if (!at || at.rough || Math.abs(at.lat - lat) > 0.04 || Math.abs(at.lng - lng) > 0.06) { wrong.push(`${say} is ${at ? `${at.label} ${at.lat},${at.lng}` : 'nowhere'}`); continue; }
  const n = (await areaPlaces(at, 3000)).length; if (n < least) wrong.push(`${say} has ${n} places, not ${least}`);
}
// Two thousand names people use for parts of town, each asked by somebody in that country; and some that are written down nowhere, for how well the rest is understood
const off = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(b.lat * Math.PI / 180)) * 111.2, missed = [], strayed = [], all = allKnown();
for (const x of all) { const at = await findPlace(x.name, { country: x.country, tz: x.tz }); if (!at || !knownAs(fold(x.name)).some(k => k.country === x.country && off(at, k) < 4)) missed.push(`${x.name} (${x.city}) is ${at ? at.label : 'nowhere'}`); }
for (const [say, country, lat, lng, tz] of HELD_OUT) { if (knownAs(fold(say.split(',')[0])).some(k => k.country === country)) { wrong.push(`${say} is in known.ts: it can't be held out`); continue; } const at = await findPlace(say, { country, tz }); if (!at || at.rough || off(at, { lat, lng }) > 5) strayed.push(`${say} (${country}) is ${at ? at.label : 'nowhere'}`); }
console.log(`${all.length} known names, ${missed.length} missed; ${HELD_OUT.length} held out, ${strayed.length} missed`); for (const m of [...missed, ...strayed]) console.log('  ', m);
if (missed.length > all.length * .01) wrong.push(`${missed.length} of the known names`); if (strayed.length > HELD_OUT.length * .06) wrong.push(`${strayed.length} of the names held out`);
const zuni = (await spotsFor('Zuni Cafe', 'San Francisco', { country: 'US' })).spots[0]; if (zuni?.name !== 'Zuni Café' || !zuni.phone || !zuni.address) wrong.push(`Zuni Café is ${JSON.stringify(zuni)}`);
const here = await whereIs(37.7599, -122.4148); if (here.city !== 'San Francisco' || here.country !== 'US' || !here.neighborhood) wrong.push(`the Mission is called ${JSON.stringify(here)}`);

const ix = await readIndex(), bytes = t => ix[t].sizes.reduce((a, b) => a + b, 0), out = await fetch('https://github.com/notlsz/New-Belluh/releases/download/map/index.json').then(r => (r.ok ? r.json() : null), () => null);
for (const t of ['places', 'names', 'around']) { const was = out?.[t]?.sizes?.reduce((a, b) => a + b, 0) ?? { places: 120e6, names: 150e6, around: 25e6 }[t]; console.log(t, Math.round(bytes(t) / 1e6), 'MB, was', Math.round(was / 1e6)); if (bytes(t) < was * 0.85) wrong.push(`${t} has shrunk`); }
console.log(`${NAMES.length} names, ${wrong.length} wrong`); for (const w of wrong) console.log('  ', w);
process.exit(wrong.length ? 1 : 0);
