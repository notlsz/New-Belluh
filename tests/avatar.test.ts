// Whose face is whose (src/lib/avatar.ts): what somebody chose, or their own initial. Nothing about anyone goes to the service that draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { chosenFace, drawnFace, faceOf } from '../src/lib/avatar.ts';

const letter = (src: string) => /<text[^>]*>([^<]*)</.exec(decodeURIComponent(src))?.[1], color = (src: string) => /fill="(#[0-9a-f]{6})"/.exec(decodeURIComponent(src))?.[1];
const D = 'https://api.dicebear.com/7.x/avataaars/svg?seed=';

test('a photo they put up, or a face they shuffled to, is theirs', () => {
  const photo = 'https://x.supabase.co/storage/v1/object/public/journal-media/avatars/a.jpg?t=1'; assert.equal(faceOf(photo, 'Anna', true), photo);
  const drawn = drawnFace(1766640000000); assert.match(drawn, /seed=1766640000000&mouth=smile/); assert.equal(chosenFace(drawn), drawn); assert.equal(chosenFace(`${D}1766640000000`), drawn, 'saved before faces were calm');
});

test('a face made from their email or account was picked for them: they get their initial, on their side’s color', () => {
  for (const seed of ['anna%40test.com', '4f1f7a52-90f4-4c4e-8bde-1d0a7f5f7d10', 'guest', 'partner']) { const f = faceOf(`${D}${seed}&mouth=smile`, 'Anna', true); assert.ok(f.startsWith('data:image/svg+xml')); assert.equal(letter(f), 'A'); }
  assert.equal(color(faceOf(null, 'Anna', true)), '#9bbecb'); assert.equal(color(faceOf(null, 'Tom', false)), '#f0addd');
  assert.equal(letter(faceOf(null, ' élodie', true)), 'É'); assert.equal(letter(faceOf(null, '美咲', false)), '美'); assert.equal(letter(faceOf(undefined, null, false)), '');
  assert.equal(chosenFace(faceOf(null, 'Anna', true)), null, 'the letter is never saved as a picture: it follows the name');
});

test('nowhere does the app make a drawing’s address from who somebody is', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap(f => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : /\.tsx?$/.test(f) ? [`${d}/${f}`] : []));
  assert.deepEqual(files('src').filter(f => readFileSync(f, 'utf8').includes('api.dicebear')), ['src/lib/avatar.ts']);
});
