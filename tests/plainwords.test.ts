// What Bella says when no model writes it for her: every line in every language, and the right language for whoever is reading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOUR, PLAN, hourIsUp, plainId, plainly, planLine } from '../supabase/functions/_shared/plainwords.ts';
import { tongue } from '../supabase/functions/_shared/honest.ts';

const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
test('Every line is there in every language, with the same blanks', () => {
  const first = new Set(Object.keys(PLAN.en));
  for (const [id, w] of Object.entries(FOUR)) { assert.equal(w.length, 4, id); for (const t of w) { assert.ok(t.length > 1, id); assert.doesNotMatch(t, /[—–•·]|\s{2}/, `${id}: ${t}`); } }
  for (const [id, w] of Object.entries(PLAN)) {
    assert.deepEqual(new Set(Object.keys(w)), first, id);
    for (const [k, t] of Object.entries(w)) { assert.doesNotMatch(t, /[—–•·]/, `${id}.${k}`); const a = new Set(holes(t).split(',')), b = new Set(holes(PLAN.en[k as keyof typeof PLAN.en]).split(',')); b.delete('{name}'); a.delete('{name}'); assert.deepEqual(a, b, `${id}.${k}`); }
  }
  // None of them is another language's, left behind
  const all = Object.entries(FOUR).filter(([id]) => !id.startsWith('zh') && !['es-MX', 'pt-PT'].includes(id)).map(([, w]) => w[2]); assert.equal(new Set(all).size, all.length);
});

test('Somebody who wrote in Korean is answered in Korean, also when nothing can be thought of', () => {
  assert.equal(plainly([], { wrote: ['금요일에 어디 갈까'] }), FOUR.ko[2]); assert.equal(plainly(['find_spots'], { wrote: ['명동에 고기집 있어?'], tag: 'en-US' }), FOUR.ko[0]);
  assert.equal(plainly(['find_spots', 'remind_me'], { wrote: ['On dîne où vendredi soir dans la Mission ?'] }), FOUR.fr[1]);
  // "ok" says nothing about it: the line before does, and after that the language of the app
  assert.equal(plainId(['ok', 'Wo können wir am Freitagabend essen gehen?'], 'en'), 'de'); assert.equal(plainId(['ok'], 'ja-JP'), 'ja'); assert.equal(plainId(['ok'], 'fi'), 'en'); assert.equal(plainId([], null), 'en');
  // In English she has a line for each thing she does
  assert.match(plainly(['find_spots'], { wrote: ['dinner where?'] }), /right below/); assert.equal(plainly([], { wrote: ['hi'] }), FOUR.en[2]);
  assert.equal(plainly([], { wrote: ['금요일에 어디 갈까'], quiet: true }), '', 'nobody is waiting for it'); assert.equal(plainly(['remind_me'], { wrote: ['hi'], quiet: true }), "Done, I'll remind you.");
  // Looking at the sky leaves nothing under her answer, so that isn't an answer
  assert.equal(plainly(['look_outside'], { wrote: ['will it rain on Saturday?'] }), FOUR.en[2]);
  assert.equal(hourIsUp({ wrote: ['Bu akşam nerede yemek yiyelim, bize yakın bir yer'] }), FOUR.tr[3]);
});

test('The Spanish, the Portuguese and the Chinese of where they live', () => {
  const es = ['¿Dónde cenamos el sábado?'], pt = ['Onde a gente janta na sexta? Algo perto de casa'];
  assert.equal(plainId(es, null, 'MX'), 'es-MX'); assert.equal(plainId(es, null, 'AR'), 'es-MX'); assert.equal(plainId(es, null, 'ES'), 'es'); assert.equal(plainId(pt, null, 'BR'), 'pt'); assert.equal(plainId(pt, null, 'PT'), 'pt-PT');
  assert.equal(plainId(['周五晚上去哪吃'], null, 'SG'), 'zh'); assert.equal(plainId(['週五晚上去哪裡吃'], null, null), 'zh-TW'); assert.equal(plainId(['周五去哪吃'], null, 'TW'), 'zh-TW'); assert.equal(plainId(['我哋星期五去邊度食飯好'], null, null), 'zh-HK'); assert.equal(plainId(['ok'], 'zh-Hant', null), 'zh-TW');
});

test('Danish, Norwegian, Romanian and Malay are told apart from their neighbors', () => {
  const T: [string, string | null][] = [['Hvor skal vi spise i aften?', 'Danish'], ['Hvor skal vi spise i kveld?', 'Norwegian'], ['Var ska vi äta i kväll?', 'Swedish'], ['Unde mâncăm diseară, ceva aproape?', 'Romanian'], ['Kita nak makan kat mana malam ni?', 'Malay'], ['Kita mau makan di mana malam ini?', 'Indonesian'],
    ['Can I get a table for two?', 'English'], ['Dove andiamo a cena venerdì sera?', 'Italian'], ['¿Dónde tomamos una copa el sábado por la noche cerca de la Mission?', 'Spanish'], ['Hvor skal vi spise?', null]];
  for (const [t, lang] of T) assert.equal(tongue(t), lang, t);
  for (const id of ['da', 'nb', 'ro', 'ms']) assert.ok(FOUR[id]);
});

test('A plan is told to each of them in their own language, with the time as it is said there', () => {
  const v = { name: 'Dan', title: 'Ramen', note: 'À samedi', starts_at: '2027-02-06T19:00:00Z', tz: 'Europe/Paris' };
  assert.equal(planLine('en-US', ['picked', 'added'], { ...v, tz: 'America/New_York' }), 'Dan picked Sat, Feb 6 at 2:00 PM for "Ramen". It\'s in your dates, and you can add it to your calendar from the plan. Dan added: "À samedi"');
  assert.match(planLine('fr-FR', ['picked', 'added'], v), /^Dan a choisi une date pour « Ramen »\. Samedi 6 février au soir, vers 20 h\. C’est dans tes dates.* Son mot : « À samedi »$/);
  assert.match(planLine('ja-JP', ['cant', 'said', 'other'], v), /^「Ramen」の日時は、Danさんの都合がつかないそうです。ひとこと「À samedi」。ほかの日時を考えましょうか？$/); assert.equal(planLine('nl-NL', ['off'], v), 'Dan called off "Ramen".', 'the app isn’t in Dutch');
  for (const id of Object.keys(PLAN)) for (const k of Object.keys(PLAN.en)) assert.doesNotMatch(planLine(id, [k as keyof typeof PLAN.en], v), /[{}]/, `${id}.${k}`);
});
