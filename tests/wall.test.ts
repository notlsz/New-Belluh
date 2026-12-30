// The day on a lock screen (docs/day.md): the address is all there is, the picture is right for any phone, and nobody's told anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { bigThere, dayThere, inkOn, piecesOf, wallOf, wallPng } from '../supabase/functions/_shared/wall.ts';
import { DIGITS, WORDS } from '../supabase/functions/_shared/wallart.ts';
import { TONES } from '../src/lib/deck.ts';

const q = (o: Record<string, string>) => wallOf(new URLSearchParams(o)), OK = { d: '20251114', z: 'Asia/Tokyo', l: 'ja-JP', c: 'cfe9f3', w: '1179', h: '2556' };
test('Only an address of ours gets a picture, and a wrong one never breaks anything', () => {
  assert.deepEqual(q(OK), { d: '2025-11-14', tz: 'Asia/Tokyo', tag: 'ja-JP', bg: 'cfe9f3', w: 1179, h: 2556 }); for (const d of ['', '2025-11-14', '20251341', '19300101', '20250230', 'x']) assert.equal(q({ ...OK, d }), null, d);
  assert.equal(q({ ...OK, z: 'Mars/Base' })!.tz, 'UTC'); assert.equal(q({ ...OK, l: '///' })!.tag, 'en'); assert.equal(q({ ...OK, c: 'red' })!.bg, 'cfe8f2'); assert.deepEqual([q({ ...OK, w: '99999', h: '1' })!.w, q({ ...OK, w: '99999', h: '1' })!.h], [1700, 1136], 'and never one so large that it takes a server');
});
test('It’s the day where the phone is', () => {
  const t = new Date('2026-12-30T16:00:00Z'); assert.equal(dayThere('2025-11-14', 'America/New_York', t), 412); assert.equal(dayThere('2025-11-14', 'Asia/Tokyo', t), 413); assert.equal(dayThere('2027-01-01', 'UTC', t), null, 'not before it began'); assert.equal(dayThere('2026-12-30', 'UTC', t), 1);
  assert.ok(bigThere('2025-12-30', 'UTC', 366, t), 'a year'); assert.ok(bigThere('2024-02-29', 'UTC', 731, new Date('2026-02-28T12:00:00Z')), 'a leap day’s, on the 28th'); assert.ok(bigThere('2026-09-22', 'UTC', 100, t)); assert.ok(!bigThere('2025-11-14', 'UTC', 412, t));
});
test('Every language writes it its own way, with a picture for every sign it uses', () => {
  for (const tag of ['en', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-HK', 'zh-TW', 'fr-FR', 'it-IT', 'de-DE', 'es-ES', 'es-MX', 'pt-BR', 'pt-PT', 'ar-EG', 'bn-BD', 'da-DK', 'he-IL', 'hi-IN', 'id-ID', 'ms-MY', 'nb-NO', 'nl-NL', 'pl-PL', 'ro-RO', 'sv-SE', 'th-TH', 'tr-TR', 'vi-VN', 'no-NO', 'fi-FI']) { const p = piecesOf(12_345, tag); assert.ok(p.length >= 6, tag); assert.ok(p.every(x => x.length === 6), tag); }
  assert.ok(Object.keys(WORDS).length >= 26); for (const d of '0123456789') assert.ok(DIGITS[d], d); for (const t of Object.values(TONES)) assert.equal(inkOn(t.bg.slice(1)), '0f172a');
});
test('A PNG of the phone’s own size, small enough for every morning', async () => {
  const t = new Date('2026-12-30T16:00:00Z'), a = q(OK)!, png = Buffer.from((await wallPng(a, t))!); assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]); assert.equal(png.readUInt32BE(16), 1179); assert.equal(png.readUInt32BE(20), 2556); assert.ok(png.length < 60_000, String(png.length)); assert.equal(await wallPng({ ...a, d: '2027-06-01' }, t), null);
  let at = 8; const idat: Buffer[] = []; while (at < png.length) { const n = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8); if (type === 'IDAT') idat.push(png.subarray(at + 8, at + 8 + n)); at += 12 + n; } const raw = inflateSync(Buffer.concat(idat)); assert.equal(raw.length, (1179 + 1) * 2556); assert.ok(new Set(raw).size > 20, 'there’s something on it');
});
