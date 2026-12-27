import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inEnglish } from '../supabase/functions/_shared/said.ts';
import { byDay, fits, there, wanted } from '../supabase/functions/_shared/places.ts';
import { onTheirClock, sameHalf, whenToGo } from '../supabase/functions/_shared/whentogo.ts';
import type { Spotted } from '../supabase/functions/_shared/ownmap.ts';

const spot = (name: string, kind: string, cuisine: string[] = [], more: Partial<Spotted> = {}): Spotted => ({ name, en: null, kind, lat: 0, lng: 0, worth: 3, cuisine, hours: null, address: null, site: null, phone: null, tags: [], away: 100, ...more });

test('What they call a place, in the languages she’s spoken to in, is a kind of place', () => {
  const T: [string, string][] = [
    ['静かな焼き鳥のお店', 'yakitori'], ['居酒屋', 'izakaya'], ['ハンバーガー', 'burger'], ['夜景の見えるレストラン', 'with view restaurant'], ['喫茶店', 'kissaten'], ['二人で行ける温泉', 'hot springs'], ['고기집', 'korean bbq'], ['분위기 좋은 와인바', 'wine bar'], ['삼겹살 맛집', 'korean bbq restaurant'], ['방탈출 카페', 'escape room'],
    ['火锅', 'hot pot'], ['附近的咖啡馆', 'cafe'], ['適合約會的餐廳', 'restaurant'], ['看夜景', 'viewpoint'], ['un petit bar à vin sympa', 'wine bar'], ['un dîner italien', 'dinner italian'], ['salon de thé', 'tea house'], ['librairie', 'bookstore'], ['ristorante di pesce', 'restaurant seafood'], ['gelateria', 'ice cream'], ['una mostra', 'exhibition'],
    ['gutbürgerliches Wirtshaus', 'german'], ['Eisdiele', 'ice cream'], ['ein gemütliches Café', 'cafe'], ['am Strand', 'beach'], ['bar de vinos tranquilo', 'wine bar'], ['un mirador para ver el atardecer', 'viewpoint'], ['고기 먹을 만한 데', 'korean bbq'], ['ご飯食べるところ', 'restaurant'], ['술 한잔 할 곳', 'bar'], ['吃烤鸭的地方', 'chinese'], ['un sitio para tomar una copa', 'bar'], ['churrería', 'churros'], ['mezcalería', 'cocktail bar'], ['boteco', 'bar'], ['um miradouro', 'viewpoint'], ['casa de fados', 'live music'], ['sorveteria', 'ice cream'],
  ];
  for (const [said, en] of T) assert.equal(inEnglish(said).replace(/ (?:の見える)/, ''), en, said);
  for (const same of ['ramen', 'wine bar', 'bakery or cafe', 'zuni cafe', 'botanic garden', 'the strand book store', 'live music', 'korean bbq']) assert.equal(inEnglish(same), same);
  assert.equal(inEnglish('鳥の巣'), '鳥の巣', 'a の in the middle of a name is part of it');
});

test('A restaurant with a view is a restaurant; a park or a cafe is either; and the country says what is cooked at home', () => {
  const w = wanted('restaurant with a view'); assert.deepEqual([w.kinds[0], w.near], ['restaurant', 'a view']); assert.deepEqual([wanted('park or viewpoint').kinds.includes('viewpoint'), wanted('park or viewpoint').near], [true, null]); assert.equal(wanted('Restaurant mit Aussicht').near, 'a view'); assert.equal(wanted('beach bar').near, 'the water');
  assert.ok(fits(spot('Sky Terrace', 'restaurant'), w) > fits(spot('Corner Grill', 'restaurant'), w)); assert.ok(fits(spot('一蘭', 'restaurant', ['ramen']), w) < fits(spot('Corner Grill', 'restaurant'), w), 'nobody means a noodle counter');
  // "Italian" in Rome is "regional" on the map as often as not, and not in Berlin
  const italian = wanted('trattoria'), regional = spot('Da Cencia', 'restaurant', ['regional']); assert.ok(fits(regional, there(italian, 'IT')) > 0); assert.equal(fits(regional, there(italian, 'DE')), 0); assert.ok(there(wanted('cucina tipica'), 'PT').cuisines.includes('portuguese')); assert.deepEqual([byDay('museum'), byDay('ein Café'), byDay('ramen'), byDay('wine bar')], [true, true, false, false]);
});

test('What’s written over the door counts when the map doesn’t say what they cook, and their own word for it counts most', () => {
  const f = (name: string, kind: string, what: string, cuisine: string[] = []) => fits(spot(name, kind, cuisine), wanted(what));
  assert.ok(f('炭火焼鳥 どげん', 'restaurant', 'yakitori') > 0); assert.equal(f('Taishoken', 'restaurant', 'yakitori'), 0); assert.ok(f('Griechenbeisl', 'restaurant', 'Beisl') > f('Café Ritter', 'restaurant', 'Beisl', ['austrian'])); assert.ok(f('Boteco São Bento', 'bar', 'boteco') > f('Republic Pub', 'bar', 'boteco'));
  assert.ok(f('Clube de Fado', 'restaurant', 'casa de fados') > f('Teatro Politeama', 'theatre', 'casa de fados')); assert.equal(f('Roda Viva', 'restaurant', 'casa de fados'), 0, 'a restaurant that says nothing of music has none'); assert.ok(f('Restaurant Fischer', 'restaurant', 'Fischrestaurant', []) === 0, 'Fischer is a name');
  assert.ok(f('Men Bei', 'restaurant', 'ramen', ['ラーメン']) > 0, 'the map writes it in their letters now and then'); assert.ok(f('Sinabro', 'restaurant', 'korean', ['korean_food']) > 0);
  assert.ok(f('La Taqueria', 'restaurant', 'La Taqueria', ['mexican']) > f('El Farolito', 'restaurant', 'La Taqueria', ['mexican'])); assert.ok(f('寿司大', 'restaurant', '寿司大') >= 14);
});

test('When they’d go, in their own words', () => {
  // Sunday, December 27, 2026, half past nine in the morning in California
  const now = new Date('2026-12-27T17:30:00Z'), T: [string, string | null][] = [
    ['ramen on Friday at 7', '2027-01-01T19:00'], ['dinner tonight', '2026-12-27T19:00'], ['dinner tomorrow night near us', '2026-12-28T19:00'], ['brunch on Saturday', '2027-01-02T11:00'], ['breakfast at 9 tomorrow', '2026-12-28T09:00'], ['somewhere for 7:30 PM', '2026-12-27T19:30'], ['Sunday at 6pm', '2026-12-27T18:00'], ['Sunday at 8am', '2027-01-03T08:00'], ['a table for 2 at 8', '2026-12-27T20:00'], ['this weekend', '2026-12-27T19:00'],
    ['ramen', null], ['what about friday or saturday?', null], ['a bar that is open now', null], ['a gift under $20', null],
    ['金曜の夜、私は新宿から、彼は千葉から行くんだけど', '2027-01-01T19:00'], ['明日の夜7時、中目黒で焼き鳥', '2026-12-28T19:00'], ['土曜日のランチ', '2027-01-02T12:30'], ['今夜8時半', '2026-12-27T20:30'], ['내일 저녁 7시에 고기집', '2026-12-28T19:00'], ['토요일 점심', '2027-01-02T12:30'], ['周五晚上七点半吃火锅', '2027-01-01T19:30'], ['明天中午', '2026-12-28T12:30'],
    ['On dîne où vendredi soir dans la Mission ?', '2027-01-01T19:00'], ['samedi à 20h30', '2027-01-02T20:30'], ['un café demain matin', '2026-12-28T10:00'], ['Wo können wir am Freitagabend essen gehen?', '2027-01-01T19:00'], ['morgen Abend um 8', '2026-12-28T20:00'], ['Samstag um halb 8 abends', '2027-01-02T19:30'], ['venerdì sera alle 9', '2027-01-01T21:00'], ['domani a pranzo', '2026-12-28T12:30'],
    ['el viernes por la noche', '2027-01-01T19:00'], ['mañana por la mañana', '2026-12-28T10:00'], ['cenar mañana a las 9', '2026-12-28T21:00'], ['sábado à noite', '2027-01-02T19:00'], ['sexta às 20h', '2027-01-01T20:00'], ['jantar amanhã', '2026-12-28T19:00'], ['na quinta à tarde', '2026-12-31T15:00']];
  for (const [said, at] of T) assert.equal(whenToGo(said, 'America/Los_Angeles', now), at, said);
  assert.equal(whenToGo('Saturday', 'America/Los_Angeles', now, true), '2027-01-02T14:00', 'a museum is for the afternoon');
});

test('“Push it to 8” stays in the half of the day it was in', () => {
  const f = (text: string, at: string, was = '2026-12-28T18:00') => sameHalf(at, was, text);
  assert.equal(f('Push the flowers reminder to 8', '2026-12-28T08:00'), '2026-12-28T20:00'); assert.equal(f('verschieb es auf 8', '2026-12-28T08:00'), '2026-12-28T20:00'); assert.equal(f('8時にして', '2026-12-28T08:00'), '2026-12-28T20:00');
  assert.equal(f('push it to 8am', '2026-12-28T08:00'), '2026-12-28T08:00'); assert.equal(f('to 8 in the morning', '2026-12-28T08:00'), '2026-12-28T08:00'); assert.equal(f('to 20:00', '2026-12-28T20:00'), '2026-12-28T20:00'); assert.equal(f('push it to 8', '2026-12-28T08:00', '2026-12-28T07:00'), '2026-12-28T08:00', 'it was in the morning');
  assert.equal(f('an hour later', '2026-12-28T19:00'), '2026-12-28T19:00'); assert.equal(onTheirClock('2026-12-29T02:00:00Z', 'America/Los_Angeles'), '2026-12-28T18:00');
});
