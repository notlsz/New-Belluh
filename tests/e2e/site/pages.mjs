// Every public page in every language, opened the way a reader there would, on the build served by Cloudflare's own
// runtime (docs/front-door.md). Each must arrive finished and be taken over in place: nothing redrawn, nothing wider than
// the screen, no error, no failed request, no other company's server, and none of the signed-in app's words.
//   node tests/e2e/site/pages.mjs http://127.0.0.1:8788 [width] [only these addresses]
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const base = process.argv[2], W = +(process.argv[3] || 390), only = process.argv[4];
const xml = await (await fetch(base + '/sitemap.xml')).text(); let urls = [...new Set([...xml.matchAll(/<loc>https?:\/\/[^/<]+([^<]*)<\/loc>/g)].map(m => m[1]))];
const LOC = { '': ['en-US', 'America/New_York'], ja: ['ja-JP', 'Asia/Tokyo'], ko: ['ko-KR', 'Asia/Seoul'], zh: ['zh-CN', 'Asia/Shanghai'], fr: ['fr-FR', 'Europe/Paris'], it: ['it-IT', 'Europe/Rome'], de: ['de-DE', 'Europe/Berlin'], es: ['es-ES', 'Europe/Madrid'], 'es-mx': ['es-MX', 'America/Mexico_City'], pt: ['pt-BR', 'America/Sao_Paulo'], 'pt-pt': ['pt-PT', 'Europe/Lisbon'] };
const pre = u => { const m = /^\/([a-z]{2}(?:-[a-z]{2})?)(\/|$)/.exec(u); return m && m[1] in LOC ? m[1] : ''; };
urls.push(...Object.keys(LOC).flatMap(k => [`${k ? '/' + k : ''}/invite?invite=abc12345&from=Yuki`, `${k ? '/' + k : ''}/gift?g=${'a'.repeat(20)}`, `${k ? '/' + k : ''}/vote?v=${'a'.repeat(10)}`, `${k ? '/' + k : ''}/quiz#${'a'.repeat(12)}.${'A'.repeat(22)}`, `${k ? '/' + k : ''}/drawn#${'a'.repeat(12)}.${'A'.repeat(22)}`, `${k ? '/' + k : ''}/wall#${'a'.repeat(12)}.${'A'.repeat(22)}`, `${k ? '/' + k : ''}/dare#${'a'.repeat(12)}.${'A'.repeat(22)}`]));
// A gift and a vote are looked up as they open; these are there
const { readFileSync } = await import('node:fs'), BOTH = readFileSync(new URL('../half-both.jpg', import.meta.url)), VOTE = JSON.stringify({ id: 'a'.repeat(10), names: ['Yuki', 'Maximilienne'], told: [{ n: 0 }, { n: 5 }], pair: 1, ends: 0.81, top: 0.04, clocks: null, picture: 'https://ctbsycrlakdanfzbaqmz.supabase.co/storage/v1/object/public/posters/x.jpg', taps: [3, 5], mine: null, closes: new Date(Date.now() + 9e6).toISOString(), open: true });
const GIFT = JSON.stringify({ gift: { state: 'ready', from: 'Sam', one: 'Yuki', two: 'Maximilienne', note: 'With love.', look: 2, mail: false } }); 
// A quiz, sealed with the key in the address above (src/lib/ask/quiz.ts)
const seal = async (x, what) => { const iv = crypto.getRandomValues(new Uint8Array(12)), k = await crypto.subtle.importKey('raw', new Uint8Array(16), 'AES-GCM', false, ['encrypt']); return Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: Buffer.from(what) }, k, Buffer.from(JSON.stringify(x))))]).toString('base64url'); };
const QUIZ = JSON.stringify({ sealed: await seal({ by: 'Maximilienne', to: 'Yuki', eat: ['kbbq', 'tapas'], after: ['wheel', 'skating'], days: ['2027-01-08', '2027-01-09'], hour: 19 }, 'ask'), picks: null, step: 0, answer: null, live: false, again: null });
// A drawing under its cloth, and a wall with nothing on it yet (src/pages/Drawn.tsx, Wall.tsx)
const DRAWN = JSON.stringify({ card: await seal({ a: 'Maximilienne', m: 'Yuki' }, 'card'), done: false, paid: [null, null], invite: null, all: 0, full: false, works: [] });
// A dare that's just been opened (src/pages/Dare.tsx)
const DARE = async (lang, tz) => JSON.stringify({ rev: 1, now: Date.now(), two: true, card: await seal({ a: 'Maximilienne', m: 'Yuki', c: 0 }, 'card'), lang, tz, day: new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(Date.now()), invite: null, seats: [{ n: 1, name: await seal({ n: 'Maximilienne' }, 'seat'), looked: Date.now() }], slips: [] }), WORDS = { '': 'en', 'es-mx': 'es-MX', 'pt-pt': 'pt-PT' };
if (only) urls = urls.filter(u => new RegExp(only).test(u));
const b = await chromium.launch(); let bad = 0, n = 0; const q = [...urls]; const seen = {};
await Promise.all(Array.from({ length: 3 }, async () => {
  while (q.length) {
    const u = q.shift(), [locale, timezoneId] = LOC[pre(u)]; const ctx = await b.newContext({ viewport: { width: W, height: 844 }, locale, timezoneId, isMobile: W < 500, hasTouch: W < 500 });
    await ctx.route('**/functions/v1/belluh-gift', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: GIFT }));
    await ctx.route('**/functions/v1/belluh-draw', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: DRAWN }));
    const dare = await DARE(WORDS[pre(u)] ?? pre(u), timezoneId); await ctx.route('**/rest/v1/rpc/word_see', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: dare }));
    await ctx.route('**/functions/v1/belluh-ask', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: QUIZ }));
    await ctx.route('**/functions/v1/belluh-half**', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: VOTE })); await ctx.route('**/public/posters/**', r => r.fulfill({ contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: BOTH }));
    const p = await ctx.newPage(), errs = [], failed = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e).slice(0, 250))); p.on('requestfailed', r => failed.push(r.url())); p.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
    await p.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const f = document.getElementById('root')?.firstElementChild; if (f) { f.__sent = true; const deep = f.querySelectorAll('*:not(svg *)'); /* a drawing may measure itself and redraw */ window.__mid = deep[Math.floor(deep.length / 2)] ?? f; window.__mid.__sent = true; } }); });
    try {
      await p.goto(base + u, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => { const f = document.getElementById('root')?.firstElementChild; return f && Object.keys(f).some(k => k.startsWith('__react')); }, null, { timeout: 20000 }).catch(() => errs.push('NEVER TAKEN OVER')); await p.waitForTimeout(350);
      const r = await p.evaluate(() => ({ url: location.pathname, same: !!document.getElementById('root').firstElementChild?.__sent, mid: !!window.__mid?.isConnected, over: document.documentElement.scrollWidth - innerWidth, title: document.title, boot: document.documentElement.dataset.boot, text: document.getElementById('root').innerText.length, app: performance.getEntriesByType('resource').some(e => /words-app-/.test(e.name)), third: [...new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).host).filter(h => h !== location.host))] }));
      const problems = [!r.same && 'REDRAWN', !r.mid && !/(quiz|drawn|wall|dare)#/.test(u) /* it looks up whose it is, and then it's theirs */ && 'middle replaced', r.over > 0 && `overflow ${r.over}`, errs.length && errs.slice(0, 2).join(' | '), failed.length && 'failed ' + failed.slice(0, 2), r.boot && 'boot ' + r.boot, r.text < (/(quiz|drawn|wall|dare)#/.test(u) ? 20 : 60) && 'empty', (r.third = r.third.filter(h => !(/\/(gift\?|vote\?|(quiz|drawn|wall|dare)#)/.test(u) && /supabase\.co$/.test(h)) /* Belluh's own server, asked about what's behind the link */)).length && 'third party ' + r.third, r.app && !u.endsWith('/faq') && !/\/invite\?/.test(u) && 'waits for the words of the app', /* the help page names the app's own buttons, and an invitation fetches the app ahead: one tap lets them in */ r.url !== u.split(/[?#]/)[0] && 'went to ' + r.url].filter(Boolean);
      n++; if (problems.length) { bad++; const key = problems.join('; ').slice(0, 300); (seen[key] ??= []).push(u); }
    } catch (e) { bad++; console.log(u, String(e).slice(0, 200)); }
    await ctx.close();
  }
}));
for (const [k, v] of Object.entries(seen)) console.log(v.length, k, '\n     ', v.slice(0, 6).join(' ')); console.log(`${n} pages at ${W}px, ${bad} with problems`); await b.close();
process.exitCode = bad ? 1 : 0;
