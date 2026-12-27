import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readAsk, searchStory, forBella, plain, ago, writtenIn, type Page } from '../supabase/functions/_shared/story.ts';

const TZ = 'America/Los_Angeles', ME = 'm', DAN = 'd';
const page = (at: string, who: string, text: string, shared = true): Page => ({ kind: 'page', at: `${at}T20:00:00Z`, who, text, shared, id: at + who });
const PAGES: Page[] = [
  page('2025-10-12', ME, 'Rome. Dinner at Trattoria Lilla, the little place with the orange tree in the yard.'),
  page('2025-10-13', DAN, 'Rome again, gelato twice.'),
  page('2024-12-08', ME, 'He said I love you on the fire escape.'),
  ...['2026-02-01', '2026-04-10', '2026-06-08', '2026-07-30', '2026-08-18'].map(d => page(d, d.endsWith('8') ? DAN : ME, 'Beach day. Sand in everything.')),
  page('2026-08-18', ME, 'Still finding sand from the beach.'),
  page('2026-03-15', DAN, 'I want to learn to bake bread the way my grandmother did.'),
  page('2026-11-01', ME, 'El niño y la piñata. Qué mañana.'),
  page('2026-11-02', ME, '浅草で天ぷらを食べた。雨だったけど楽しかった。'),
  page('2026-11-03', DAN, '한강에서 치킨 먹었다. 바람이 많이 불었다.'),
  ...Array.from({ length: 60 }, (_, i) => page(`2026-0${1 + (i % 9)}-2${i % 8}`, i % 2 ? ME : DAN, 'Coffee, work, home. Dinner at the little table.')),
];
const look = (raw: Record<string, unknown>) => { const q = readAsk(raw, '2026-12-26'); return { q, f: searchStory(PAGES, q, ME, TZ) }; };

test('a place from fourteen months ago is found by the words people use for it', () => {
  const { f } = look({ words: ['orange tree', 'Rome', 'restaurant'] });
  assert.match(f.hits[0].text, /Lilla/);
  assert.equal(f.hits[0].day, '2025-10-12');
});

test('a word on few pages counts for more than one on many', () => {
  const { f } = look({ words: ['dinner', 'little', 'yard'] });
  assert.match(f.hits[0].text, /Lilla/);
});

test('"how many times" is counted in days, not in pages', () => {
  const { f, q } = look({ words: ['beach'], from: '2026' });
  assert.equal(f.pages, 6); assert.equal(f.days, 5);
  const out = forBella(f, { [ME]: 'Maya', [DAN]: 'Dan' }, ME, q, '2026-12-26') as any;
  assert.equal(out.counted.different_days, 5);
  assert.equal(out.counted.pages_with_word.beach, 6);
});

test('beaches finds beach, and accents never get in the way', () => {
  assert.equal(look({ words: ['beaches'] }).f.days, 5);
  assert.match(look({ words: ['nino'] }).f.hits[0].text, /niño/);
  assert.equal(plain('Ｃａｆé Señor'), 'cafe senor');
  assert.equal(plain('한강'), '한강', 'Hangul stays whole');
});

test('Japanese and Korean, where nothing stands between two words', () => {
  assert.match(look({ words: ['天ぷら'] }).f.hits[0].text, /浅草/);
  assert.match(look({ words: ['한강', '치킨'] }).f.hits[0].text, /한강/);
});

test('a stretch of time, whole years and months, in order', () => {
  const { q, f } = look({ from: '2025-10', to: '2025-10' });
  assert.deepEqual([q.from, q.to], ['2025-10-01', '2025-10-31']);
  assert.deepEqual(f.hits.map(h => h.day), ['2025-10-12', '2025-10-13']);
  assert.equal(readAsk({ from: '2024-02', to: '2024-02' }, '2026-12-26').to, '2024-02-29');
  assert.deepEqual([readAsk({ from: '2026-05', to: '2026-01' }, '2026-12-26').from], ['2026-01-31'], 'the wrong way round is turned');
});

test('whose words they were', () => {
  assert.ok(look({ words: ['learn', 'bread'], who: 'them' }).f.hits.every(h => h.who === DAN));
  assert.equal(look({ words: ['bread'], who: 'me' }).f.hits.length, 0);
});

test('nothing found is said, and she is told not to guess', () => {
  const { f, q } = look({ words: ['Paris', 'Eiffel'] });
  assert.equal(f.hits.length, 0);
  assert.match(String(forBella(f, {}, ME, q, '2026-12-26').note), /Never guess/);
});

test('a private page says so, only when it is theirs', () => {
  const q = readAsk({ words: ['secret'] }, '2026-12-26');
  const f = searchStory([page('2026-12-01', ME, 'A secret of mine', false), page('2026-12-02', DAN, 'A secret of ours')], q, ME, TZ);
  const out = forBella(f, { [ME]: 'Maya', [DAN]: 'Dan' }, ME, q, '2026-12-26') as any;
  assert.equal(out.found.find((x: any) => x.who === 'Maya').private, 'only they can see this');
  assert.equal(out.found.find((x: any) => x.who === 'Dan').private, undefined);
});

test('a short word inside a longer one is no find', () => {
  const f = searchStory([page('2026-12-01', ME, 'We talked about the category')], readAsk({ words: ['cat'] }, '2026-12-26'), ME, TZ);
  assert.equal(f.hits.length, 0);
});

test('how long ago, the way people say it', () => {
  assert.equal(ago('2026-12-25', '2026-12-26'), 'yesterday');
  assert.equal(ago('2026-12-01', '2026-12-26'), '25 days ago');
  assert.equal(ago('2025-10-12', '2026-12-26'), '14 months ago');
  assert.equal(ago('2022-12-26', '2026-12-26'), '4 years ago');
});

test('four thousand pages are looked through in a blink', () => {
  const many = Array.from({ length: 4000 }, (_, i) => page(`2026-0${1 + (i % 9)}-1${i % 9}`, ME, `Coffee and a walk, number ${i}. The sun came out after lunch and we stayed until the lights went on along the water.`));
  const t = performance.now(); searchStory(many, readAsk({ words: ['number 3999', 'lights', 'water', 'walk'] }, '2026-12-26'), ME, TZ);
  assert.ok(performance.now() - t < 900, `${performance.now() - t} ms`);
});

test('the language they write in, so a question in another one still finds it', () => {
  assert.equal(writtenIn(PAGES.slice(0, 12).map(p => p.text)), 'English');
  assert.equal(writtenIn(['浅草で天ぷらを食べた。雨だったけど楽しかった。今日は一日中歩いて、夜はふたりで銭湯に行った。最高だった。']), 'Japanese');
  assert.equal(writtenIn(['오늘은 한강에서 치킨 먹었다. 바람이 많이 불었다. 그래도 좋았다. 내일은 집에서 쉬자고 했다. 영화도 한 편 봤다.']), 'Korean');
  assert.equal(writtenIn(['Hoy fuimos a la playa con los perros. El agua estaba fría pero nos metimos y luego comimos una paella que hizo su madre para todos.']), 'Spanish');
  assert.equal(writtenIn(['Wir waren mit dem Rad am See und das Wasser war kalt, aber die Sonne schien und ich wollte nicht nach Hause.']), 'German');
  assert.equal(writtenIn(['ok']), null);
});
