// Draws the preview cards a shared link shows, one per language, in the front page's own words: public/og/<words>.jpg for
// the pages (its first line, and day 1) and public/og/invite-<words>.jpg for an invitation (a ticket for two). They're
// committed, so the build doesn't draw them; run this after changing hero.ts, deck.ts or invitePage.ts. It needs
// Playwright and, for Japanese, Korean and Chinese, Noto Serif CJK on this machine:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/og-cards.mjs [only these words]
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packs } from './words.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, 'public/og');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const b64 = f => readFileSync(join(root, f)).toString('base64'), photo = f => `data:image/webp;base64,${b64(f)}`;
const face = (family, file, range = '') => `@font-face{font-family:'${family}';font-weight:100 900;src:url(data:font/woff2;base64,${b64(`public/fonts/${file}.woff2`)}) format('woff2')${range}}`;
const faces = [face('D', 'belluh-display-latin-ext', ';unicode-range:U+0100-017F'), face('D', 'belluh-display-latin', ';unicode-range:U+0000-00FF,U+2000-206F,U+20AC'), face('I', 'inter-latin'), face('Ix', 'inter-latin-ext')].join('');
const CJK = { ja: 'JP', ko: 'KR', zh: 'SC' }, esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** A line for each sentence, as on the page */
const lines = s => s.match(/[^.。]+[.。]/g).map(x => `<span>${esc(x.trim())}</span>`).join('');

function page(id, bg, body, css) {
  const cjk = CJK[id], serif = cjk ? `'D','Noto Serif CJK ${cjk}',serif` : "'D',Georgia,serif", sans = cjk ? `'I','Noto Sans CJK ${cjk}',sans-serif` : "'I','Ix',sans-serif";
  return `<!doctype html><html lang="${id}"><meta charset="utf-8"><style>${faces}
    *{margin:0;box-sizing:border-box} body{width:1200px;height:630px;background:${bg};position:relative;overflow:hidden;color:#0f172a;font-family:${sans}}
    .d{font-family:${serif};font-weight:${cjk ? 700 : 400};letter-spacing:${cjk ? '-.01em' : '-.028em'};line-height:${cjk ? 1.2 : 0.98}} .d span{display:block;white-space:nowrap;width:max-content}
    .b{position:absolute;left:72px;top:54px;display:flex;align-items:center;gap:12px;font:400 50px/1 'D';letter-spacing:-.022em} .b img{height:46px}
    p{font-size:30px;line-height:1.42;color:#334155;text-wrap:pretty;word-break:${id === 'ko' ? 'keep-all' : 'auto-phrase'}} ${css}</style>
    <div class="b"><img src="${photo('public/dragonfly.webp')}">Belluh</div>${body}</html>`;
}
const home = (id, H, D) => page(id, '#fbd5ea', `
  <div class="w"><h1 class="d fit" data-room="660" data-max="112">${lines(H.generic)}</h1><p>${esc(H.sub)}</p></div>
  <i class="c two"></i><i class="c one"><b class="d">${esc(D.day.replace('{n}', '1'))}</b></i>`,
  `.w{position:absolute;left:72px;top:118px;bottom:0;width:660px;display:flex;flex-direction:column;justify-content:center} .w p{margin-top:26px}
   .c{position:absolute;right:76px;top:62px;width:352px;height:500px;border-radius:52px;transform:rotate(3deg);font-style:normal} .two{background:#fff;transform:rotate(9deg) translate(16px,-4px)}
   .one{background:linear-gradient(180deg,rgba(0,0,0,.4),rgba(0,0,0,0) 36%),url(${photo('public/milestones/first-date.webp')}) 50% 30%/cover;box-shadow:0 40px 70px -40px rgba(60,16,60,.7)} .one b{position:absolute;left:34px;top:34px;color:#fff;font-size:68px;line-height:1}`);
const invite = (id, I, D) => page(id, '#f7a8d3', `
  <div class="s"><div class="t"><div class="m"><h1 class="d fit" data-room="640" data-max="112"><span>${esc(I.helloNoName)}</span></h1><p>${esc(I.docLine)}</p></div><div class="d a"><span>${esc(D.admit)}</span><span>${esc(D.two)}</span></div></div></div>`,
  `.s{position:absolute;left:72px;right:72px;top:146px;height:412px;filter:drop-shadow(0 34px 34px rgba(110,20,80,.24))}
   .t{height:100%;background:#fff;border-radius:56px;display:grid;grid-template-columns:1fr 316px;-webkit-mask:radial-gradient(circle 30px at calc(100% - 316px) 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 30px at calc(100% - 316px) 100%,#0000 98%,#000) bottom/100% 51% no-repeat}
   .t::after{content:'';position:absolute;top:52px;bottom:52px;right:313px;border-left:7px dotted #f3b6d8} .m{padding:0 32px 0 56px;display:flex;flex-direction:column;justify-content:center} .m p{margin-top:24px}
   .a{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:${CJK[id] ? 66 : 84}px;line-height:${CJK[id] ? 1.2 : 1}}`);

mkdirSync(out, { recursive: true });
const { packs: all, ids } = await packs(root), only = process.argv[2];
const browser = await chromium.launch(), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const id of ids) {
  if (only && !only.split(',').includes(id)) continue;
  const W = all[`front/${id}`].ui, I = all[`invite/${id}`].ui.invitePage, lang = id.split('-')[0];
  for (const [name, html] of [[id, home(lang, W.hero, W.deck)], [`invite-${id}`, invite(lang, I, W.deck)]]) {
    await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
    // The heading is as large as its longest line allows
    await tab.evaluate(() => { const h = document.querySelector('.fit'), room = +h.dataset.room; let px = +h.dataset.max; const wide = () => Math.max(...[...h.querySelectorAll('span')].map(s => s.getBoundingClientRect().width)) > room; h.style.fontSize = `${px}px`; while (px > 40 && wide()) { px -= 1; h.style.fontSize = `${px}px`; } });
    const file = join(out, `${name}.jpg`); await tab.screenshot({ path: file, type: 'jpeg', quality: 90 }); console.log(`${name}.jpg ${Math.round(statSync(file).size / 1024)} KB`);
  }
}
await browser.close();
