// Draws the preview cards a shared link shows, one per language, from the words in src/i18n/ui: public/og/<words>.jpg
// for the pages and public/og/invite-<words>.jpg for an invitation. They're committed, so the build doesn't draw them;
// run this after changing siteMeta.ts or invitePage.ts. It needs Playwright and, for Japanese, Korean and Chinese,
// Noto Serif CJK on this machine:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/og-cards.mjs
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packs } from './words.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, 'public/og');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const b64 = f => readFileSync(join(root, f)).toString('base64');
const face = (family, weight, style, file) => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64(`public/fonts/${file}.woff2`)}) format('woff2')}`;
const faces = [face('M', 400, 'normal', 'merriweather-latin-400'), face('M', 700, 'normal', 'merriweather-latin-700'), face('M', 400, 'italic', 'merriweather-italic-latin-400'), face('I', '100 900', 'normal', 'inter-latin'), face('Ix', '100 900', 'normal', 'inter-latin-ext')].join('');
const CJK = { ja: 'JP', ko: 'KR', zh: 'SC' };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function card(id, [line1, line2], sub) {
  const cjk = CJK[id], serif = cjk ? `'M','Noto Serif CJK ${cjk}',serif` : "'M',Georgia,serif", sans = cjk ? `'I','Noto Sans CJK ${cjk}',sans-serif` : "'I','Ix',sans-serif";
  return `<!doctype html><html lang="${id}"><meta charset="utf-8"><style>${faces}
    *{margin:0;box-sizing:border-box} body{width:1200px;height:630px;background:url(data:image/webp;base64,${b64('scripts/assets/og-plate.webp')});position:relative;overflow:hidden}
    .w{position:absolute;left:570px;right:56px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;padding-bottom:4px}
    .b{font:700 35px/1.2 ${serif};color:#9bbecb;letter-spacing:-.01em}
    h1{margin-top:26px;font:400 78px/1.08 ${serif};letter-spacing:${cjk ? '0' : '-.02em'};word-break:${cjk ? 'keep-all' : 'normal'}} h1 span{display:block;white-space:nowrap;width:max-content}
    .a{color:#9bbecb} .c{color:#f0addd;font-style:${cjk ? 'normal' : 'italic'}} .one{color:#9bbecb;white-space:normal!important;width:auto!important;text-wrap:balance}
    p{margin-top:28px;font:400 27px/1.45 ${sans};color:#64748b;text-wrap:pretty;word-break:${id === 'ko' ? 'keep-all' : 'auto-phrase'}}
  </style><div class="w"><div class="b">Belluh</div><h1>${line2 ? `<span class="a">${esc(line1)}</span><span class="c">${esc(line2)}</span>` : `<span class="one">${esc(line1)}</span>`}</h1><p>${esc(sub)}</p></div></html>`;
}

mkdirSync(out, { recursive: true });
const { packs: all, ids } = await packs(root);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const id of ids) {
  const M = all[`front/${id}`].ui.siteMeta, I = all[`invite/${id}`].ui.invitePage, lang = id.split('-')[0];
  for (const [name, words, sub] of [[id, [M.card1, M.card2], M.cardSub], [`invite-${id}`, [I.helloNoName], I.docLine]]) {
    await page.setContent(card(lang, words, sub)); await page.evaluate(() => document.fonts.ready);
    // The heading is as large as its longest line allows
    await page.evaluate(() => { const h = document.querySelector('h1'), room = document.querySelector('.w').clientWidth; let px = 78; const wide = () => Math.max(...[...h.querySelectorAll('span')].map(s => s.scrollWidth)) > room || h.offsetHeight > 190; while (px > 44 && wide()) { px -= 2; h.style.fontSize = `${px}px`; } });
    const file = join(out, `${name}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 90 }); console.log(`${name}.jpg ${Math.round(statSync(file).size / 1024)} KB`);
  }
}
await browser.close();
