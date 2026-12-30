// Draws the preview cards a shared link shows, one per language, in the front page's own words: public/og/<words>.jpg for
// the pages (its first screen: the photo, the line, what it is), invite-<words>.jpg for an invitation (a ticket for two),
// gift-<words>.jpg for a gift (its envelope, closed), half.jpg for half a face that waits for the other (it says nothing, so there's one), and
// vote-<words>.jpg for friends who are asked, crush-<words>.jpg and quiz-<words>.jpg for Plot Twist (docs/plot-twist.md), draw-, drawn- and wall-<words>.jpg for Draw me (docs/draw-me.md), word- and dare-<words>.jpg for Don't say it (docs/dont-say-it.md), kiss-<words>.jpg for the kiss (docs/kiss.md), day-<words>.jpg for What day are you two on? and wedding-<words>.jpg for the book everybody at a wedding writes in (docs/day.md). They're committed, so the build doesn't draw them; run this after changing
// hero.ts, deck.ts, half.ts, invitePage.ts or giftPage.ts. It needs
// Playwright and, for Japanese, Korean and Chinese, Noto Serif CJK on this machine:
//   PLAYWRIGHT=/path/to/playwright/index.mjs node scripts/og-cards.mjs [only these words] [only names that start like this, or front]
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packs } from './words.mjs';
import { svgOf, seedOf, toneOf, RIDGE } from '../src/lib/kiss/print.ts';
import { read } from '../src/lib/kiss/kiss.ts';
import { roomOf } from '../src/lib/draw/day.ts';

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
/** The front page's first screen (src/components/front/HeroPhoto.tsx). The line runs over his jacket, under both their faces */
const NIGHT = photo('public/milestones/first-date-1392.webp');
const home = (id, H) => page(id, '#0b0b0c', `<div class="p"><img src="${NIGHT}"></div>
  <div class="w"><h1 class="d fit" data-room="740" data-max="${CJK[id] ? 82 : 94}">${lines(H.generic)}</h1><p>${esc(H.what.match(/[^.。]+[.。]/)[0].trim())}</p></div>`,
  `body{color:#fff} .b{z-index:2} .p{position:absolute;inset:0 0 0 400px} .p img{width:100%;height:100%;object-fit:cover;object-position:center 58%} .p::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0b0b0c 0,rgba(11,11,12,.92) 8%,rgba(11,11,12,.45) 19%,rgba(11,11,12,0) 31%),linear-gradient(0deg,rgba(11,11,12,.86) 0,rgba(11,11,12,.6) 28%,rgba(11,11,12,0) 47%)}
   .w{position:absolute;left:72px;bottom:52px} .w p{margin-top:18px;font-size:32px;color:#fff}`);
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

/** What a crush there is asked first, the same as firstChoice in src/lib/ask/quiz.ts */
const EAT = { en: ['ramen:1f35c', 'tacos:1f32e'], ja: ['coffee:2615', 'gelato:1f368'], ko: ['pasta:1f35d', 'kbbq:1f969'], zh: ['hotpot:1f372', 'boba:1f9cb'], fr: ['wine:1f377', 'ramen:1f35c'], it: ['wine:1f377', 'gelato:1f368'], de: ['doner:1f959', 'pizza:1f355'], es: ['tapas:1f958', 'wine:1f377'], 'es-MX': ['tacos:1f32e', 'sushi:1f363'], pt: ['pizza:1f355', 'burgers:1f354'], 'pt-PT': ['gelato:1f368', 'pizza:1f355'] };
const PILL = "background:#0f172a;color:#fff;border-radius:99px;font-family:'D',serif;line-height:1;position:absolute;transform:translate(-50%,-50%);left:50%;top:50%;white-space:nowrap";
const pick = (T, x, px, size) => { const [k, code] = x.split(':'); return `<div style="text-align:center"><img src="${photo(`public/emoji/big/${code}.webp`)}" style="width:${px}px;filter:drop-shadow(0 18px 16px rgba(15,23,42,.16))"><div class="d" style="font-size:${size}px;margin-top:10px">${esc(T.eat[k])}</div></div>`; };
/** The page that makes one, with the first question beside it. And the quiz itself: only the question, because what it is mustn't be said. */
const crush = (id, lang, T, A) => { const [a, b] = EAT[id]; return page(lang, '#ffd9c7', `<div class="w"><h1 class="d fit" data-room="620" data-max="${CJK[lang] ? 88 : 104}">${T.title.split(/(?<=[.。、，])\s*|(?<=,)\s+/).filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('')}</h1><p>${esc(A.docLine.match(/[^.。]+[.。]/g).slice(0, 2).join(CJK[lang] && lang !== 'ko' ? '' : ' ').trim())}</p></div><div class="q"><div style="background:#fdf2a0;align-items:flex-start;padding-top:26px">${pick(T, a, 146, 42)}</div><div style="background:#ffc3df;align-items:flex-end;padding-bottom:26px">${pick(T, b, 146, 42)}</div><b style="${PILL};font-size:34px;padding:10px 20px 14px">${esc(T.or)}</b></div>`,
  `.w{position:absolute;left:72px;top:118px;bottom:0;width:620px;display:flex;flex-direction:column;justify-content:center} .w p{margin-top:26px} .q{position:absolute;right:64px;top:42px;width:356px;height:546px;border-radius:52px;overflow:hidden;display:grid;grid-template-rows:1fr 1fr} .q>div{display:flex;align-items:center;justify-content:center}`); };
const quiz = (id, lang, T) => { const [a, b] = EAT[id]; return page(lang, two('#fdf2a0', '#ffc3df'), `<div class="q"><div>${pick(T, a, 290, 74)}</div><div>${pick(T, b, 290, 74)}</div></div><b style="${PILL};top:55%;font-size:46px;padding:12px 28px 18px">${esc(T.or)}</b>`, `${mark} .q{position:absolute;inset:84px 0 0;display:grid;grid-template-columns:1fr 1fr} .q>div{display:flex;align-items:center;justify-content:center}`); };

/** Draw me: two on a wall; the one that's under a cloth, which says all there is to say; and the empty frame that asks to be filled */
const pen = []; globalThis.Path2D = class { d = ''; moveTo(x, y) { this.d += `M${x.toFixed(1)} ${y.toFixed(1)}`; } quadraticCurveTo(a, b, x, y) { this.d += `Q${a.toFixed(1)} ${b.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; } closePath() { this.d += 'Z'; } arc(x, y, r) { this.d += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; } };
const { paint } = await import('../src/lib/draw/paint.ts'), { unpack } = await import('../src/lib/draw/ink.ts'), works = await import('../src/lib/draw/samples.ts');
const drawing = s => { pen.length = 0; const c = { fillStyle: '', fill(p) { pen.push(`<path fill="${this.fillStyle}" d="${p.d}"/>`); } }; paint(c, unpack(s)); return `<svg viewBox="0 0 1000 1250" style="position:absolute;inset:0;width:100%;height:100%">${pen.join('')}</svg>`; };
const FRAME = readFileSync(join(root, 'src/styles.css'), 'utf8').split('\n').filter(l => /^\.frame/.test(l) && !/is-off|is-back/.test(l)).join('\n').replace(/url\(\/(frame\/[\w-]+\.webp)\)/g, (_, f) => `url(${photo(`public/${f}`)})`).replace(/\brem\b/g, 'rem');
const framed = (c, paper, inside, at, cloth) => `<div style="position:absolute;${at}"><span class="frame" style="--c:${c};--paper:${paper}"><span class="frame-shadow"></span><span class="frame-paper"><span class="frame-sheet">${inside}</span></span><span class="frame-wood"></span>${cloth ? `<span class="frame-cloth" style="--c:${cloth}"></span>` : ''}</span></div>`;
const SAY = '.w{position:absolute;left:72px;top:118px;bottom:0;width:600px;display:flex;flex-direction:column;justify-content:center} .w p{margin-top:24px}', cut = s => s.match(/[^.。]+[.。]?/g).map(x => x.trim()).filter(Boolean);
/** A line that fits in two or three, broken where the language likes it */
const big = (s, id, max) => (/[、，]/.test(s) ? `<h1 class="d fit" data-room="600" data-max="${max}">${s.split(/(?<=[、，])/).map(x => `<span>${esc(x)}</span>`).join('')}</h1>` : `<h1 class="d fit" data-room="600" data-max="${max}" data-lines="${CJK[id] ? 3 : 4}" style="width:600px;text-wrap:balance;word-break:${id === 'ko' ? 'keep-all' : 'auto-phrase'}">${esc(s)}</h1>`);
const draw = (lang, F) => page(lang, '#fde9a9', `<div class="w">${big(F.title, lang, CJK[lang] ? 84 : 92)}</div>${framed('#ff9dbb', '#fff7fb', drawing(works.maya), 'right:308px;top:62px;width:286px;transform:rotate(-3deg)')}${framed('#8fbdf5', '#f6faff', drawing(works.dan), 'right:44px;top:216px;width:286px;transform:rotate(3deg)')}`, FRAME + SAY.replace(/600px/, '560px'));
const drawn = (lang, D) => page(lang, '#fbd5ea', `<div class="w">${big(cut(`${D.drawnTitle}${/[.。]$/.test(D.drawnTitle) ? '' : lang === 'ja' || lang === 'zh' ? '。' : '.'}`)[0], lang, CJK[lang] ? 88 : 108)}<p>${esc(D.drawnLine)}</p></div>${framed('#ff9dbb', '#fff7fb', '', 'right:72px;top:52px;width:420px', '#f0668f')}`, FRAME + SAY);
const wall = (lang, D) => page(lang, '#fde9a9', `<div class="w"><h1 class="d fit" data-room="600" data-max="${CJK[lang] ? 96 : 116}">${[D.wall.me, D.wall.ten].map(x => `<span>${esc(x)}</span>`).join('')}</h1><p>${esc(D.wallLine)}</p></div>${framed('#ffcf5e', '#fffbef', '<span class="d" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:210px;opacity:.72">?</span>', 'right:72px;top:52px;width:420px')}`, FRAME + SAY);

/** What 6.4 seconds look like, across the line between the two of them, and the question everybody has then. It's something to be heard, so it says so the way anything does that is. */
const KT = [toneOf(roomOf(null, true).frame), toneOf(roomOf(null, false).frame)], KISS = read('k1-4xs-001-7-9a7b-1112121-0101001'), KD = svgOf(KISS, seedOf(KISS), KT, 1, 1), SEAM = 808;
const kiss = (lang, V) => { const tied = ['th', 'bn', 'hi', 'ar'].includes(lang), max = CJK[lang] ? 74 : lang === 'zh-HK' ? 64 : tied ? 62 : 88; return page(lang, KT[0].ground, `<div style="position:absolute;left:${SEAM}px;top:0;right:0;bottom:0;background:${KT[1].ground}"></div>
  <svg viewBox="${KD.box}" style="position:absolute;left:${SEAM - 330}px;top:-15px;width:660px;height:660px">${KD.sides.map(s => `<g style="mix-blend-mode:multiply" fill="none"><path d="${s.thumb}" fill="${s.ink}"/>${s.ridges.map(d => `<path d="${d}" stroke="#fff" stroke-width="${RIDGE}"/>`).join('')}${s.rings.map(d => `<path d="${d}" stroke="${s.ink}" stroke-width="${s.width}"/>`).join('')}</g>`).join('')}</svg>
  <svg viewBox="0 0 100 100" style="position:absolute;left:${SEAM - 74}px;top:226px;width:168px;height:168px"><path d="M24 14 L86 50 L24 86 Z" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round"/></svg>
  <div class="k"><h1 class="d fit" data-room="430" data-max="${max}" data-lines="4" style="width:430px;text-wrap:balance;word-break:${lang === 'ko' ? 'keep-all' : 'auto-phrase'}">${esc(V.docTitle).replace('，', '，<br>')}</h1></div>`, '.k{position:absolute;left:58px;top:70px;bottom:0;width:430px;display:flex;flex-direction:column;justify-content:center;color:#0f172a} .b{left:58px!important;right:auto!important}'); };
/** Don't say it: the curtain, and what a dare looks like before it's opened. The word is on neither. */
const lips = (at, px, turn) => `<img src="${photo('public/emoji/big/1f48b.webp')}" style="position:absolute;${at};width:${px}px;transform:rotate(${turn}deg)">`;
const word = (lang, V) => page(lang, '#0b0b0c', `<div class="w"><h1 class="d fit" data-room="620" data-max="${CJK[lang] ? 88 : 108}" data-lines="3" style="width:620px;text-wrap:balance;word-break:${lang === 'ko' ? 'keep-all' : 'auto-phrase'}">${esc(V.cover).replace('，', '，<br>')}</h1><p>${esc(V.coverB)}</p></div><img src="${photo('public/emoji/big/1f910.webp')}" style="position:absolute;right:64px;top:118px;width:400px;transform:rotate(8deg)">`, `body{color:#fff} ${SAY} .w p{color:rgba(255,255,255,.88)}`);
const dare = (lang, V) => page(lang, two('#ffa9c8', '#97c1f7'), `<div class="v"><p>${esc(V.until)}</p><i></i></div>${lips('left:96px;bottom:44px', 168, -14)}${lips('left:236px;bottom:18px', 168, 28)}${lips('right:92px;bottom:40px', 168, 12)}${lips('right:240px;bottom:58px', 168, -38)}${lips('right:196px;bottom:182px', 168, 64)}`, `${mark} .v{position:absolute;left:0;right:0;top:128px;text-align:center} .v p{font-size:44px;font-weight:600;color:#0f172a} .v i{display:block;width:760px;height:176px;margin:22px auto 0;background:#0b0b0c;border-radius:18px}`);

/** What day are you two on? (docs/day.md): the question, and a heap of what two people outlast, lying the way it does on the page */
const { Heap } = await import('../src/lib/word/heap.ts'), { TONES } = await import('../src/lib/deck.ts'), OUTLASTED = ['1f5fc', '1f383', '1f680', '26bd', '1fa90', '1f3b8', '2600', '1f3d9', '1f95b', '1f3be', '1f309', '1f9f1', '1f6f0', '1f5fa'];
const HEAPED = (() => { let s = 47; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, h = new Heap(560, 560); h.put(OUTLASTED, rnd); h.settle(900); return h.balls.map(b => { const d = b.r * 2.14; return `<img src="${photo(`public/emoji/big/${b.id}.webp`)}" style="position:absolute;left:${b.x - d / 2}px;top:${b.y - d / 2}px;width:${d}px;transform:rotate(${b.a}rad)">`; }).join(''); })();
const day = (lang, V) => page(lang, TONES.butter.bg, `<div class="w"><h1 class="d fit" data-room="500" data-max="${CJK[lang] ? 80 : ['hi', 'bn'].includes(lang) ? 66 : 104}" data-lines="${CJK[lang] ? 3 : 4}" style="width:500px;text-wrap:balance;word-break:${lang === 'ko' ? 'keep-all' : 'auto-phrase'}">${esc(V.ask).replace(/([，、])/, '$1<br>')}</h1><p>${esc(V.askB)}</p></div><div class="z" style="position:absolute;right:28px;top:46px;width:560px;height:560px">${HEAPED}</div>`, `${SAY} .w{width:500px!important} .w p{color:#0f172a}`);

/** The book (docs/day.md): what a grandmother wrote at a wedding this year, and the year it opens. Said the way years are said there. */
const wedding = (lang, tag, V) => { const year = new Intl.DateTimeFormat(tag, { year: 'numeric' }).format(new Date(2083, 5, 12)); return page(lang, TONES.butter.bg, `<div class="w"><h1 class="d fit" data-room="560" data-max="${CJK[lang] ? 74 : ['hi', 'bn'].includes(lang) ? 62 : 96}" data-lines="${/^(zh|ko)/.test(lang) ? 2 : 4}" style="width:560px;text-wrap:balance;word-break:${lang === 'ko' ? 'keep-all' : 'auto-phrase'}">${esc(V.h1).replace(/([，、])/, '$1<br>')}</h1></div><div class="z" style="position:absolute;right:56px;top:${['ar', 'hi', 'bn'].includes(lang) ? 34 : 70}px;width:460px;text-align:center"><img src="${photo('public/emoji/big/1f48c.webp')}" style="width:360px;transform:rotate(-6deg);filter:drop-shadow(0 26px 24px rgba(110,70,10,.2))"><div class="d y" style="font-size:${year.length > 6 ? 104 : year.length > 4 ? 140 : 190}px;line-height:1;margin-top:-6px;white-space:nowrap">${esc(year)}</div></div>`, `${SAY} .w{width:560px!important} .y{line-height:1!important}`); };

/** The same two in the languages only the game speaks (src/i18n/own), each in its own script, from the right where it's read from the right, and with what a slip costs there on it */
const SCRIPT = { ar: ['arabic', 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFC'], he: ['hebrew', 'U+0590-05FF,U+20AA,U+FB1D-FB4F'], th: ['thai', 'U+0E01-0E5B'], hi: ['devanagari', 'U+0900-097F,U+1CD0-1CF9,U+A830-A839,U+A8E0-A8FF'], bn: ['bengali', 'U+0980-09FE'] };
CJK['zh-TW'] = 'TC'; CJK['zh-HK'] = 'HK';
const codeOf = e => [...e].filter(c => c !== '️').map(c => c.codePointAt(0).toString(16)).join('-'), VIET = "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+1EA0-1EF9";
function own(html, id) {
  const of = SCRIPT[id], far = id === 'ar' || id === 'he';
  const css = `${of ? face('D', `belluh-display-${of[0]}`, `;unicode-range:${of[1]}`) : ''}${face('D', 'belluh-display-latin-ext', `;unicode-range:${VIET},U+0100-017F,U+0218-021B`)}${face('Iv', 'inter-vietnamese', `;unicode-range:${VIET}`)}
    ${of ? `.d,p{font-family:'D','I',sans-serif!important;letter-spacing:0!important} p{font-size:36px!important} .v p{font-size:52px!important} .d{line-height:${id === 'he' ? 1.06 : 1.3}!important}` : id === 'vi' ? "body{font-family:'I','Iv','Ix',sans-serif!important} .d{line-height:1.12!important;letter-spacing:-.012em!important;word-spacing:.07em}" : ''}
    ${far ? '.w{left:auto!important;right:72px!important} .z{right:auto!important;left:64px!important} body>.b:not(.mid){left:auto;right:72px}' : ''}`;
  return html.replace('<html lang', `<html dir="${far ? 'rtl' : 'ltr'}" lang`).replace('<div class="b">', '<div class="b" dir="ltr">').replace('</style>', `${css}</style>`);
}
const ownWord = (id, V) => own(word(id, V).replace('style="position:absolute;right:64px', 'class="z" style="position:absolute;right:64px'), id);
const ownDare = (id, V, pic) => { const card = own(dare(id, V), id).replaceAll(photo('public/emoji/big/1f48b.webp'), photo(`public/emoji/big/${codeOf(pic)}.webp`)); return id === 'ar' || id === 'he' ? card.replace('#ffa9c8 50%,#97c1f7 50%', '#97c1f7 50%,#ffa9c8 50%').replace('body>.b:not(.mid){left:auto;right:72px}', '') : card; };

const TAG = { en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', pt: 'pt-BR' };
mkdirSync(out, { recursive: true });
const { packs: all, ids } = await packs(root), only = process.argv[2];
const browser = await chromium.launch(), tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const id of ids) {
  if (only && !only.split(',').includes(id)) continue;
  const W = all[`front/${id}`].ui, I = all[`invite/${id}`].ui.invitePage, G = all[`gift/${id}`].ui.giftPage, lang = id.split('-')[0];
  for (const [name, html] of [[id, home(lang, W.hero)], [`invite-${id}`, invite(lang, I, W.deck)], [`gift-${id}`, gift(lang, G)], ...(id === 'en' ? [['half', half()]] : []), [`vote-${id}`, vote(lang, W.deck)], [`kiss-${id}`, kiss(lang, all[`kiss/${id}`].ui.kiss)], [`crush-${id}`, crush(id, lang, W.twist, all[`ask/${id}`].ui.ask)], [`quiz-${id}`, quiz(id, lang, W.twist)], [`draw-${id}`, draw(lang, W.drawFront)], [`drawn-${id}`, drawn(lang, all[`draw/${id}`].ui.draw)], [`wall-${id}`, wall(lang, all[`draw/${id}`].ui.draw)], [`word-${id}`, word(lang, all[`word/${id}`].ui.word)], [`dare-${id}`, dare(lang, all[`word/${id}`].ui.word)], [`day-${id}`, day(lang, all[`day/${id}`].ui.day)], [`wedding-${id}`, wedding(lang, TAG[id] ?? id, all[`wedding/${id}`].ui.wedding)]]) {
    if (process.argv[3] && !(process.argv[3] === 'front' ? name === id : name.startsWith(process.argv[3]))) continue;
    await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
    // The heading is as large as its longest line, or the lines it may take, allow
    await tab.evaluate(() => { const h = document.querySelector('.fit'); if (!h) return; const room = +h.dataset.room; let px = +h.dataset.max; const wide = () => (h.dataset.lines ? h.scrollWidth > room || h.offsetHeight > +h.dataset.lines * px * 1.25 : Math.max(...[...h.querySelectorAll('span')].map(s => s.getBoundingClientRect().width)) > room); h.style.fontSize = `${px}px`; while (px > 40 && wide()) { px -= 1; h.style.fontSize = `${px}px`; } });
    const file = join(out, `${name}.jpg`); await tab.screenshot({ path: file, type: 'jpeg', quality: 90 }); console.log(`${name}.jpg ${Math.round(statSync(file).size / 1024)} KB`);
    if (name === 'en') await tab.screenshot({ path: join(out, '../og.png'), type: 'png' }); // the press page's copy, and the app's own address
  }
}
const { OWN_LOCALES } = await import('../src/i18n/locale.ts');
for (const id of [...new Set(OWN_LOCALES.map(l => l.own))]) {
  if ((only && !only.split(',').includes(id)) || (process.argv[3] && !['word', 'dare', 'kiss', 'day', 'wedding'].some(k => k.startsWith(process.argv[3])))) continue;
  const mine = (await import(`../src/i18n/own/${id}.ts`)).default, V = { ...all['word/en'].ui.word, ...mine.word };
  for (const [name, html] of [[`word-${id}`, ownWord(id, V)], [`dare-${id}`, ownDare(id, V, V.costs2[0][0])], [`kiss-${id}`, own(kiss(id, mine.kiss), id)], [`day-${id}`, own(day(id, mine.day), id)], [`wedding-${id}`, own(wedding(id, id === 'bn' ? 'bn-u-nu-latn' : id, mine.wedding), id)]]) {
    if (process.argv[3] && !name.startsWith(process.argv[3])) continue;
    await tab.setContent(html); await tab.evaluate(() => document.fonts.ready);
    await tab.evaluate(() => { const h = document.querySelector('.fit'); if (!h) return; let px = +h.dataset.max; const high = parseFloat(getComputedStyle(h).lineHeight) / parseFloat(getComputedStyle(h).fontSize), wide = () => h.scrollWidth > +h.dataset.room || h.offsetHeight > +h.dataset.lines * px * high * 1.08; h.style.fontSize = `${px}px`; while (px > 40 && wide()) h.style.fontSize = `${(px -= 2)}px`; });
    const file = join(out, `${name}.jpg`); await tab.screenshot({ path: file, type: 'jpeg', quality: 90 }); console.log(`${name}.jpg ${Math.round(statSync(file).size / 1024)} KB`);
  }
}
await browser.close();
