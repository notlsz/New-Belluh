// two-people.mjs <address>: the way in, on the live site, as two people. Anna types two names and starts, sends Tom the link, Tom joins,
// Anna says three things to Bella. Both accounts are deleted at the end, whatever happened. Run once after a release, never in a loop:
// these are real accounts on the real server. PLAYWRIGHT is the path to playwright; behind a proxy, NODE_USE_ENV_PROXY=1.
import { pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : 'playwright').then(m => m.default ?? m);
const base = (process.argv[2] ?? 'https://belluh.placetta.pages.dev').replace(/\/$/, ''), shots = process.argv[3];
const browser = await chromium.launch(), people = new Set(), failed = []; let server = '';

async function phone(timezoneId) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId, permissions: ['clipboard-read', 'clipboard-write'] });
  await c.addInitScript(() => { try { delete Navigator.prototype.share; } catch { /* not there */ } });
  const p = await c.newPage();
  p.on('response', async r => { const u = new URL(r.url()); if (!/\.supabase\.co$/.test(u.host)) return; server = u.origin; if (r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${u.pathname} ${(await r.text().catch(() => '')).slice(0, 160)}`); });
  p.on('pageerror', e => failed.push(`page: ${String(e).slice(0, 160)}`));
  return p;
}
const session = p => p.evaluate(() => { const k = Object.keys(localStorage).find(x => /^sb-.*-auth-token$/.test(x)); return k ? JSON.parse(localStorage.getItem(k)) : null; });
const call = async (token, fn, body) => { const t = Date.now(), r = await fetch(`${server}/functions/v1/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }); return { ms: Date.now() - t, status: r.status, ...(await r.json().catch(() => ({}))) }; };
const said = (what, ok, more = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${more ? `  ${more}` : ''}`); if (!ok) process.exitCode = 1; };
const since = t => `${((Date.now() - t) / 1000).toFixed(1)} s`;

const anna = await phone('America/Los_Angeles'), tom = await phone('America/New_York'); let t;
try {
  await anna.goto(base, { waitUntil: 'load' }); await anna.locator('#two-me').scrollIntoViewIfNeeded(); await anna.locator('#two-me').fill('Anna'); await anna.locator('#two-them').fill('Tom');
  await anna.getByTestId('two-open').waitFor(); t = Date.now(); await anna.getByTestId('two-open').click(); const cards = anna.getByTestId('onboarding'); await cards.waitFor({ timeout: 15000 });
  said('the first card, and no form', !(await anna.locator('#auth-email').count()), since(t));
  await anna.getByRole('radio').first().click(); await anna.waitForTimeout(1100); await cards.getByRole('button', { name: 'Skip' }).last().click(); await anna.waitForTimeout(700); await anna.locator('#start-line').fill('He saved me the last dumpling.');
  t = Date.now(); await cards.locator('.deck-btn').last().click(); await Promise.race([anna.getByTestId('invite-first').waitFor({ timeout: 25000 }), anna.locator('#auth-email').waitFor({ timeout: 25000 })]);
  const a = await session(anna); said('from the last card to Home, without a form', !!a?.user?.is_anonymous, since(t)); people.add(a.access_token); if (shots) await anna.screenshot({ path: `${shots}/live-anna.png` });

  await anna.getByRole('button', { name: 'Send Tom your link' }).filter({ visible: true }).first().click(); let link = '';
  for (let i = 0; i < 30 && !/invite=/.test(link); i++) { await anna.waitForTimeout(300); link = await anna.evaluate(() => navigator.clipboard.readText()).catch(() => ''); }
  const u = new URL(link); await tom.goto(base + u.pathname + u.search, { waitUntil: 'load' }); await tom.waitForTimeout(2500); if (shots) await tom.screenshot({ path: `${shots}/live-asked.png` });
  t = Date.now(); await tom.locator('.deck-btn').filter({ visible: true }).first().click(); await tom.getByTestId('today').waitFor({ timeout: 25000 }); said('one tap, and Tom is at home with Anna', true, since(t));
  const b = await session(tom); if (b) people.add(b.access_token); if (shots) { await tom.waitForTimeout(1500); await tom.screenshot({ path: `${shots}/live-tom.png` }); }

  const h = await call(b.access_token, 'belluh-agent', { action: 'history' }); said('Bella knows who they are to each other', h.partner_name === 'Anna' && (await call(a.access_token, 'belluh-agent', { action: 'history' })).partner_name === 'Tom', `Tom's partner: ${h.partner_name}`);
  for (const message of ['hey', 'remind me to call his mom sunday at 5', "what's something small I could do for Tom tonight?"]) {
    const r = await call(a.access_token, 'belluh-agent', { action: 'chat', message, timezone: 'America/Los_Angeles' }), body = r.messages?.at(-1)?.body ?? r.message?.body ?? '';
    said(`"${message}"`, r.status === 200 && body.length > 0, `${(r.ms / 1000).toFixed(1)} s: ${body.replace(/\s+/g, ' ').slice(0, 220) || JSON.stringify(r).slice(0, 200)}`);
  }
  said('nothing the site asked for was refused', !failed.length, failed.join(' / ').slice(0, 600));
} catch (e) { said('got to the end', false, String(e).split('\n')[0]); console.log(failed.join('\n')); if (shots) await tom.screenshot({ path: `${shots}/live-stopped.png` }).catch(() => {}); }
finally {
  for (const p of [anna, tom]) { const s = await session(p).catch(() => null); if (s) people.add(s.access_token); }
  for (const token of people) { const r = await call(token, 'delete-account', { confirm: true }); console.log('deleted', r.status, r.deleted === true || r.error); }
  await browser.close();
}
