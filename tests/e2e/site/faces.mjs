// The first thing people see has two faces in it: both of them in a photo on the front page and on an invitation, half of each on
// /half. In every language, at every size: no word lies over either of them, both are on screen, and the main button can be
// reached without scrolling.
//   node tests/e2e/site/faces.mjs http://127.0.0.1:8788 /        (or /half, or /invite)
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const [,, base, page = '/'] = process.argv, b = await chromium.launch(); let bad = 0, n = 0;
const NAMES = { '/ja': 'Yuki', '/ko': '지민', '/zh': '小明', '/fr': 'Maximilienne', '/de': 'Christoph' };
for (const [w, h] of [[360, 740], [375, 667], [390, 844], [430, 932], [768, 1024], [820, 1180], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce' }), out = [];
  for (const l of ['', '/ja', '/ko', '/zh', '/fr', '/it', '/de', '/es', '/es-mx', '/pt', '/pt-pt']) {
    const p = await ctx.newPage();
    await p.goto(base + (page === '/invite' ? `${l}/invite?invite=abcdef123456&lang=x&from=${encodeURIComponent(NAMES[l] ?? 'Alexandra')}` : `${l}${page}?lang=x`), { waitUntil: 'load' }); await p.waitForTimeout(page === '/invite' ? 500 : 900);
    const r = await p.evaluate(() => {
      const top1 = document.querySelector('[data-testid=hero]') ?? document, half = top1.querySelector('[data-halves] img.half-portrait'), img = half ?? top1.querySelector('img[src*="first-date.webp"]'), R = img.getBoundingClientRect(), W = 928, H = 1152, k = Math.max(R.width / W, R.height / H);
      const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const X = f => R.left + (R.width - W * k) * px + f * W * k, Y = f => R.top + (R.height - H * k) * py + f * H * k;
      // A half is on the sheet every face is laid on (src/lib/half/half.ts): brow to chin, ear to nose
      const faces = half ? { her: [R.left + R.width * .32, R.top + R.height * .4, R.left + R.width * .5, R.top + R.height * .95], him: [R.left + R.width * .5, R.top + R.height * .4, R.left + R.width * .68, R.top + R.height * .95] } : { him: [X(.32), Y(.39), X(.45), Y(.533)], her: [X(.64), Y(.40), X(.77), Y(.546)] };
      const hits = [], root = img.closest('section, main');
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let top = Infinity, cta = 0;
      while (walk.nextNode()) { const t = walk.currentNode; if (!t.data.trim() || !t.parentElement.checkVisibility() || t.parentElement.closest('[aria-hidden=true]')) continue; const g = document.createRange(); g.selectNodeContents(t);
        for (const c of g.getClientRects()) { if (c.width < 2) continue; if (t.parentElement.closest('h1')) top = Math.min(top, c.top);
          for (const [who, f] of Object.entries(faces)) if (c.left < f[2] && c.right > f[0] && c.top < f[3] && c.bottom > f[1]) hits.push(`${who}: ${t.data.trim().slice(0, 18)}`); } }
      const go = [...root.querySelectorAll('button.deck-btn')].find(x => x.checkVisibility()); cta = Math.round(go.getBoundingClientRect().bottom);
      const seen = Object.values(faces).every(f => f[0] >= -4 && f[2] <= innerWidth + 4 && f[1] >= 0 && f[3] <= innerHeight);
      const h1 = root.querySelector('h1'); const lines = new Set(); { const g = document.createRange(); g.selectNodeContents(h1); for (const c of g.getClientRects()) lines.add(Math.round(c.top)); }
      return { hits: [...new Set(hits)], top: Math.round(top), chin: Math.round(Math.max(...Object.values(faces).map(f => f[3]))), cta, fold: innerHeight, seen, lines: lines.size, wide: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    n++; if (r.hits.length || r.cta > r.fold || !r.seen || r.wide) { bad++; out.push(`${l || '/en'} ${r.hits.join('; ')}${r.cta > r.fold ? ` BUTTON ${r.cta}>${r.fold}` : ''}${r.seen ? '' : ' FACE CUT'}${r.wide ? ' WIDE' : ''}`); }
    else out.push(`${l || '/en'} ${r.lines}L`);
    await p.close();
  }
  console.log(`${w}x${h}`, out.join(' | ')); await ctx.close();
}
console.log(`${n} screens, ${bad} with a problem`); await b.close(); process.exitCode = bad ? 1 : 0;
