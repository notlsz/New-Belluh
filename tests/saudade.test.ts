// Saudade (src/lib/saudade.ts): what the words heard so far ask for, read on the device with no model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { intentOf, instant, speechLang, REVIEW_SECONDS } from '../src/lib/saudade.ts';

test('"I miss you" is a note in the person\'s own words, the moment it is heard', () => {
  const i = intentOf('i miss you so much', 'en');
  assert.deepEqual(i, { kind: 'note', text: 'I miss you so much' });
  assert.ok(instant(i!));
  assert.deepEqual(intentOf('I miss her', 'en'), { kind: 'note', text: 'I miss you.' });
  assert.deepEqual(intentOf('tell her I miss her', 'en'), { kind: 'note', text: 'I miss you.' });
  assert.deepEqual(intentOf('tell him that dinner is at eight', 'en'), { kind: 'note', text: 'Dinner is at eight' });
});

test('every language the app speaks has its own words for missing someone', () => {
  const said: [string, Parameters<typeof intentOf>[1], string][] = [
    ['我好想你', 'zh', '我好想你'], ['会いたい', 'ja', '会いたい'], ['보고 싶어', 'ko', '보고 싶어'], ['te echo de menos', 'es', 'Te echo de menos'],
    ['estou com saudades', 'pt', 'Estou com saudades'], ['tu me manques', 'fr', 'Tu me manques'], ['ich vermisse dich', 'de', 'Ich vermisse dich'], ['mi manchi', 'it', 'Mi manchi'],
  ];
  for (const [s, lang, text] of said) assert.deepEqual(intentOf(s, lang), { kind: 'note', text }, s);
  assert.deepEqual(intentOf('我想她', 'zh'), { kind: 'note', text: '我想你了。' });
  assert.deepEqual(intentOf('elle me manque', 'fr'), { kind: 'note', text: 'Tu me manques.' });
  assert.equal(intentOf('mi manca il tempo', 'it'), null, 'missing time is not missing a person');
});

test('writing it down, a fight, and going somewhere act mid-sentence', () => {
  assert.deepEqual(intentOf('write this down we watched the sunset from the roof', 'en'), { kind: 'write', text: 'We watched the sunset from the roof' });
  assert.deepEqual(intentOf('dear diary', 'en'), { kind: 'write', text: '' });
  assert.deepEqual(intentOf('we just had a fight', 'en'), { kind: 'fight' });
  assert.deepEqual(intentOf('我们又吵架了', 'zh'), { kind: 'fight' });
  assert.deepEqual(intentOf('wir haben uns gestritten', 'de'), { kind: 'fight' });
  assert.deepEqual(intentOf('show me our map', 'en'), { kind: 'go', tab: 'map' });
  assert.deepEqual(intentOf('muéstrame el mapa', 'es'), { kind: 'go', tab: 'map' });
  assert.equal(intentOf('show me', 'en'), null, 'too early to tell where');
  assert.equal(intentOf('show me the weather in Lisbon', 'en'), null);
});

test('anything else waits for the end of the sentence, then goes to Bella', () => {
  assert.equal(intentOf('plan something for our anniversary', 'en'), null);
  assert.deepEqual(intentOf('plan something for our anniversary', 'en', { final: true }), { kind: 'ask', text: 'plan something for our anniversary' });
});

test('"send it" means something only while a note is waiting, and nothing else sends', () => {
  assert.deepEqual(intentOf('send it', 'en', { drafting: true }), { kind: 'send' });
  assert.equal(intentOf('send it', 'en'), null);
  assert.deepEqual(intentOf('send it', 'en', { final: true }), { kind: 'ask', text: 'send it' });
  assert.equal(intentOf('yes', 'en', { drafting: true }), null, 'a bare yes sends nothing');
  assert.ok(REVIEW_SECONDS >= 3, 'a spoken send can be stopped');
});

test('stop always stops', () => {
  for (const [s, l] of [['stop', 'en'], ['never mind', 'en'], ['算了', 'zh'], ['やめて', 'ja'], ['그만', 'ko'], ['déjalo', 'es'], ['laisse tomber', 'fr']] as const) assert.deepEqual(intentOf(s, l), { kind: 'stop' }, s);
});

test('a crisis or abuse is never a note or a shortcut: Bella hears all of it', () => {
  for (const s of ['I miss you and I want to kill myself', 'tell her I want to end my life', 'write this down, he hits me']) {
    assert.equal(intentOf(s, 'en'), null, s);
    const i = intentOf(s, 'en', { final: true });
    assert.equal(i?.kind, 'ask', s);
    assert.equal((i as { care?: boolean }).care, true, s);
  }
});

test('it is instant: ten thousand readings in well under a second', () => {
  const lines = ['i miss you so much', 'show me our map', 'we had a fight', 'plan a date for friday night', 'write this down today was perfect'];
  const t0 = performance.now();
  for (let k = 0; k < 10_000; k++) intentOf(lines[k % lines.length], 'en');
  const each = (performance.now() - t0) / 10_000;
  assert.ok(each < 0.1, `${each.toFixed(4)} ms a reading`);
});

test('the speech engine hears each country its own way', () => {
  assert.equal(speechLang('pt', 'PT'), 'pt-PT');
  assert.equal(speechLang('pt', 'BR'), 'pt-BR');
  assert.equal(speechLang('es', 'MX'), 'es-MX'); assert.equal(speechLang('es', 'US'), 'es-US'); assert.equal(speechLang('es', 'OTHER'), 'es-MX'); assert.equal(speechLang('es', 'ES'), 'es-ES');
  assert.equal(speechLang('zh', 'TW'), 'zh-TW');
  assert.equal(speechLang('en', 'GB'), 'en-GB');
  assert.equal(speechLang('ja', 'JP'), 'ja-JP');
});
