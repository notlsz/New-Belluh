// What a lock screen's number is made of (docs/day.md, "The lock screen"): every digit and the word around it, in every language, drawn once in the site's own faces as grey pictures
// that supabase/functions/_shared/wall.ts puts together in a few milliseconds, without a font or a browser. Again after a change to how a language says "Day 413", or a new one:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/art/wall.mjs http://127.0.0.1:4175      (the site, served by vite)
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const EM = 400, base = process.argv[2] ?? 'http://127.0.0.1:4175', RTL = new Set(['ar', 'he']);
const ui = (await import('../../src/i18n/ui/day.ts')).default, OWN = 'ar bn da he hi id ms nb nl pl ro sv th tr vi zh-HK zh-TW'.split(' ');
const says = Object.fromEntries(Object.entries(ui).filter(([, w]) => w.day).map(([l, w]) => [l, w.day])); for (const l of OWN) says[l] = (await import(`../../src/i18n/own/${l}.ts`)).default.day.day;
for (const [l, s] of Object.entries(says)) if (l.includes('-') && s === says[l.split('-')[0]]) delete says[l];   // Día in Mexico is Día in Spain
const b = await chromium.launch({ args: ['--no-proxy-server'] }), p = await b.newPage(); await p.goto(`${base}/day`); await p.waitForSelector('[data-ready]');
const art = await p.evaluate(async ({ EM, says, rtl }) => {
  const cv = document.createElement('canvas'); cv.width = EM * 9; cv.height = EM * 3; const c = cv.getContext('2d', { willReadFrequently: true });
  const face = l => { document.documentElement.lang = l; const e = document.createElement('span'); e.className = 'font-display'; document.body.append(e); const s = getComputedStyle(e), f = `${s.fontWeight} ${EM}px ${s.fontFamily}`; e.remove(); return f; };
  const draw = async (text, font, spacing = '0px') => {
    await document.fonts.load(font, text).catch(() => {}); await document.fonts.ready; c.font = font; c.letterSpacing = spacing; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000'; c.textBaseline = 'alphabetic'; const X = EM, Y = EM * 2; c.fillText(text, X, Y); const adv = c.measureText(text).width, d = c.getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, x1 = -1, y0 = cv.height, y1 = -1; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4] < 250) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { adv, x: 0, y: 0, w: 0, h: 0, a: '' }; const w = x1 - x0 + 1, h = y1 - y0 + 1; let a = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a += String.fromCharCode(Math.round((255 - d[(y * cv.width + x) * 4]) / 17) * 17); return { adv, x: x0 - X, y: y0 - Y, w, h, a: btoa(a) };
  };
  const out = { digits: {}, words: {}, foot: null }, latin = face('en');
  for (const [l, s] of Object.entries(says)) {
    const f = face(l), tight = /^(ja|zh)|^(ar|he|th|hi|bn)$/.test(l) ? '0px' : l === 'vi' ? `${-.012 * EM}px` : `${-.03 * EM}px`, [a, z] = s.split('{n}'); // the word leans on the number the way the line on the page does
    out.words[l] = rtl.includes(l) ? { z: await draw(' ' + a.trim(), f, tight), a: null } : { a: a ? await draw(a, f, tight) : null, z: z ? await draw(z, f, tight) : null };
  }
  for (const ch of '0123456789,.’\'') out.digits[ch] = await draw(ch, latin, `${-.03 * EM}px`);
  for (const [l, chs] of [['ar', '٠١٢٣٤٥٦٧٨٩٬'], ['bn', '০১২৩৪৫৬৭৮৯']]) { const f = face(l); for (const ch of chs) out.digits[ch] = await draw(ch, f); }
  out.foot = await draw('Belluh', latin.replace(`${EM}px`, `${EM / 4}px`), `${-.022 * EM / 4}px`); return out;
}, { EM, says, rtl: [...RTL] });
await b.close();
const pack = g => (g ? [Math.round(g.adv), g.x, g.y, g.w, g.h, g.w ? deflateRawSync(Buffer.from(g.a, 'base64'), { level: 9 }).toString('base64') : ''] : null), row = o => Object.entries(o).map(([k, g]) => `  ${JSON.stringify(k)}: ${JSON.stringify('adv' in g ? pack(g) : { a: pack(g.a), z: pack(g.z) })},`).join('\n');
const file = `// Made by scripts/art/wall.mjs: don't edit. Each picture is [how far the next one is, left, top (from the line it stands on), width, height, its greys (deflated, base64)] at ${EM} px.\nexport type Pic = [number, number, number, number, number, string];\nexport const EM = ${EM};\nexport const DIGITS: Record<string, Pic> = {\n${row(art.digits)}\n};\n/** What stands before the number and after it, from left to right as it's seen */\nexport const WORDS: Record<string, { a: Pic | null; z: Pic | null }> = {\n${row(art.words)}\n};\nexport const FOOT: Pic = ${JSON.stringify(pack(art.foot))};\n`;
writeFileSync(new URL('../../supabase/functions/_shared/wallart.ts', import.meta.url), file); console.log(Object.keys(art.words).length, 'languages,', Math.round(file.length / 1024), 'KB');
