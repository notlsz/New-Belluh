// The 3D emoji shown large (src/lib/emoji3d.tsx, BIG), drawn at 512 from Microsoft's own vectors (Fluent Emoji, MIT License), so they stay sharp
// at any size a card gives them. The small ones are for the size of the text around them. With no names, the whole list again. `--more` first: names for
// the app alone (src/lib/emojiMore.ts), so the front page doesn't carry the list of them.
//   npm pack @lobehub/fluent-emoji-modern, unpacked; then
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/art/emoji.mjs <package/assets> [1f9cb 1f319 ...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const [, , from, ...rest] = process.argv, more = rest[0] === '--more', names = more ? rest.slice(1) : rest, code = new URL('../../src/lib/emoji3d.tsx', import.meta.url), extra = new URL('../../src/lib/emojiMore.ts', import.meta.url), out = new URL('../../public/emoji/', import.meta.url);
let s = readFileSync(code, 'utf8'); const list = w => [...s.match(new RegExp(`const ${w} = new Set\\(\\[([^\\]]*)\\]\\)`))[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
const draw = async (k, size, file, quality) => {
  const f = [`${from}/${k}.svg`, `${from}/${k}-fe0f.svg`].find(existsSync); if (!f) { console.log('no drawing of', k); return 0; }
  const url = `data:image/svg+xml;base64,${readFileSync(f).toString('base64')}`;
  const made = await p.evaluate(async ([url, size, quality]) => { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, size, size); return c.toDataURL('image/webp', quality); }, [url, size, quality]);
  const bytes = Buffer.from(made.split(',')[1], 'base64'); writeFileSync(new URL(file, out), bytes); return bytes.length;
};
let n = 0; for (const k of names.length ? names : list('BIG')) n += await draw(k, 512, `big/${k}.webp`, 0.86);
for (const k of names) if (!list('HAVE').includes(k)) n += await draw(k, 160, `${k}.webp`, 0.82);
if (more) {
  const old = readFileSync(extra, 'utf8'), all = [...new Set([...(old.match(/'([0-9a-f -]+)'/)?.[1] ?? '').split(' ').filter(Boolean), ...names.filter(k => existsSync(new URL(`big/${k}.webp`, out)))])];
  writeFileSync(extra, old.replace(/'[0-9a-f -]*'/, `'${all.join(' ')}'`));
} else for (const w of ['HAVE', 'BIG']) { const all = [...new Set([...list(w), ...names])]; s = s.replace(new RegExp(`(const ${w} = new Set\\(\\[)[^\\]]*`), `$1${all.map(k => `"${k}"`).join(', ')}`); }
writeFileSync(code, s); console.log(Math.round(n / 1024), 'KB'); await b.close();
