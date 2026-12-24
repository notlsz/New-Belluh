// Draws the preview cards a shared link shows, one per language, in the front page's own words: public/og/<words>.jpg for
// the pages (its first line, half on each half of a face), invite-<words>.jpg for an invitation (a ticket for two),
// gift-<words>.jpg for a gift (its envelope, closed), half.jpg for half a face that waits for the other (it says nothing, so there's one), and
// vote-<words>.jpg for friends who are asked. They're committed, so the build doesn't draw them; run this after changing
// hero.ts, deck.ts, half.ts, invitePage.ts or giftPage.ts. It needs
// Playwright and, for Japanese, Korean and Chinese, Noto Serif CJK on this machine:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/og-cards.mjs [only these words] [only names that start like this, or front]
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
/** Two halves of one face on their two colors, standing on the bottom edge, their middle on the line */
const FACE = { her: photo('public/half/her-1120.webp'), him: photo('public/half/him-1120.webp') };
const halves = (l, r, w) => [[l, 'left'], [r, 'right']].map(([who, side]) => (who ? `<div style="position:absolute;${side}:0;bottom:0;width:600px;height:630px;overflow:hidden"><img src="${FACE[who]}" style="position:absolute;bottom:0;${side}:${600 - w / 2}px;width:${w}px"></div>` : '')).join('');
const two = (a, b) => `linear-gradient(90deg,${a} 50%,${b} 50%)`;
const mark = '.b{left:0;right:0;top:34px;justify-content:center;z-index:2;font-size:44px} .b img{height:40px;filter:brightness(.5) saturate(1.5)}';
/** Where a line may break: as on the page (src/components/front/HeroHalves.tsx) */
const breaks = (s, id) => (id === 'ja' ? s.split(/(?<=[、，])/) : id === 'zh' ? s.split(/(?=负责)|\s+/) : s.split(/ +/)).filter(Boolean);
const home = (id, H) => {
  const words = H.generic.match(/[^.。]+[.。]/g).map(x => breaks(x.trim(), id)), stacked = words.every(w => w.length <= 3), gap = CJK[id] && id !== 'ko' ? '' : ' ';
  const say = w => w.map(x => `<span>${esc(x)}</span>`).join(stacked ? '' : gap);
  return page(id, two('#9bbecb', '#f0addd'), `${halves('her', 'him', 600)}
    <div class="w d fit" data-room="${stacked ? 300 : 282}" data-max="112"><h1>${say(words[0])}</h1><h2>${say(words[1])}</h2></div>`,
    `${mark} .w{position:absolute;inset:148px 48px auto;display:grid;grid-template-columns:${stacked ? '300px 300px' : '286px 286px'};justify-content:space-between;line-height:${CJK[id] ? 1.16 : 0.95}} .w h1,.w h2{font:inherit} ${stacked ? '' : '.w span{display:inline-block}'}`);
};
/** Someone's half, and nobody's yet */
const half = () => page('en', two('#9bbecb', '#f0addd'), `${halves('her', '', 600)}<b class="q">?</b>`, `${mark} .q{position:absolute;left:600px;right:0;top:92px;text-align:center;font:400 500px/1 'D'}`);
const vote = (id, D) => page(id, two('#f6d264', '#c3b2f0'), `${halves('him', 'her', 470)}<h1 class="d fit v" data-room="1090" data-max="116"><span>${esc(D.better)}</span></h1>`, `${mark} .v{position:absolute;left:0;right:0;top:98px;text-align:center} .v span{margin:0 auto}`);
const invite = (id, I, D) => page(id, '#f7a8d3', `
  <div class="s"><div class="t"><div class="m"><h1 class="d fit" data-room="640" data-max="112"><span>${esc(I.helloNoName)}</span></h1><p>${esc(I.docLine)}</p></div><div class="d a"><span>${esc(D.admit)}</span><span>${esc(D.two)}</span></div></div></div>`,
  `.s{position:absolute;left:72px;right:72px;top:146px;height:412px;filter:drop-shadow(0 34px 34px rgba(110,20,80,.24))}
   .t{height:100%;background:#fff;border-radius:56px;display:grid;grid-template-columns:1fr 316px;-webkit-mask:radial-gradient(circle 30px at calc(100% - 316px) 0,#0000 98%,#000) top/100% 51% no-repeat,radial-gradient(circle 30px at calc(100% - 316px) 100%,#0000 98%,#000) bottom/100% 51% no-repeat}
   .t::after{content:'';position:absolute;top:52px;bottom:52px;right:313px;border-left:7px dotted #f3b6d8} .m{padding:0 32px 0 56px;display:flex;flex-direction:column;justify-content:center} .m p{margin-top:24px}
   .a{display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:${CJK[id] ? 66 : 84}px;line-height:${CJK[id] ? 1.2 : 1}}`);

const gift = (id, G) => page(id, '#cfe9f3', `
  <div class="w"><h1 class="d fit" data-room="500" data-max="104" ${CJK[id] ? '' : 'data-lines="2"'}>${CJK[id] ? G.docTitle.split(id === 'ko' ? / (?=\S+ \S+$)/ : /(?<=[の的])(?=.)/).map(x => `<span>${x}</span>`).join('') : esc(G.docTitle)}</h1><p>${esc(G.docLine)}</p></div>
  <svg class="e" viewBox="0 0 460 286"><path d="M0 26 A26 26 0 0 1 26 0 H434 a26 26 0 0 1 26 26 V260 a26 26 0 0 1 -26 26 H26 a26 26 0 0 1 -26 -26 Z" fill="#63b5d5"/><path d="M7 277 L204 119 Q230 99 256 119 L453 277 Q445 286 434 286 H26 Q15 286 7 277 Z" fill="#88c7df"/><path d="M8 7 Q14 0 26 0 H434 Q446 0 452 7 L256 150 Q230 168 204 150 Z" fill="#76bedb" style="filter:drop-shadow(0 6px 8px rgba(15,23,42,.18))"/></svg>
  <img class="h" src="${photo('public/emoji/big/1f49e.webp')}">`,
  `.w{position:absolute;left:72px;top:118px;bottom:0;width:500px;display:flex;flex-direction:column;justify-content:center} .w h1{text-wrap:balance} .w p{margin-top:24px}
   .e{position:absolute;right:64px;top:170px;width:510px;transform:rotate(-4deg);filter:drop-shadow(0 40px 40px rgba(20,70,95,.28))} .h{position:absolute;right:252px;top:296px;width:132px;transform:rotate(-4deg);filter:drop-shadow(0 8px 8px rgba(15,23,42,.2))}`);

mkdirSync(out, { recursive: true });
const { packs: all, ids } = await packs(root), only = process.argv[2];
const browser = await chromium.launch(), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const id of ids) {
  if (only && !only.split(',').includes(id)) continue;
  const W = all[`front/${id}`].ui, I = all[`invite/${id}`].ui.invitePage, G = all[`gift/${id}`].ui.giftPage, lang = id.split('-')[0];
  for (const [name, html] of [[id, home(lang, W.hero)], [`invite-${id}`, invite(lang, I, W.deck)], [`gift-${id}`, gift(lang, G)], ...(id === 'en' ? [['half', half()]] : []), [`vote-${id}`, vote(lang, W.deck)]]) {
    if (process.argv[3] && !(process.argv[3] === 'front' ? name === id : name.startsWith(process.argv[3]))) continue;
    await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
    // The heading is as large as its longest line, or the lines it may take, allow
    await tab.evaluate(() => { const h = document.querySelector('.fit'); if (!h) return; const room = +h.dataset.room; let px = +h.dataset.max; const wide = () => (h.dataset.lines ? h.scrollWidth > room || h.offsetHeight > +h.dataset.lines * px * 1.25 : Math.max(...[...h.querySelectorAll('span')].map(s => s.getBoundingClientRect().width)) > room); h.style.fontSize = `${px}px`; while (px > 40 && wide()) { px -= 1; h.style.fontSize = `${px}px`; } });
    const file = join(out, `${name}.jpg`); await tab.screenshot({ path: file, type: 'jpeg', quality: 90 }); console.log(`${name}.jpg ${Math.round(statSync(file).size / 1024)} KB`);
    if (name === 'en') await tab.screenshot({ path: join(out, '../og.png'), type: 'png' }); // the press page's copy, and the app's own address
  }
}
await browser.close();
