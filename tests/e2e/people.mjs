// Two people on the local stand-in (README.md), and the app open as either of them. Used by the browser tests that make
// their own couples. Needs psql (PGHOST, PGPORT, PGUSER), and the app served on 4175 against http://127.0.0.1:3000.
//   PLAYWRIGHT=/path/to/playwright/index.mjs, APP=http://127.0.0.1:4175
// Today is what it is on the phones below (Los Angeles), whatever the clock says where this runs: after midnight in New York it isn't the same day
process.env.TZ = 'America/Los_Angeles';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

export const APP = process.env.APP ?? 'http://127.0.0.1:4175', API = 'http://127.0.0.1:3000', DAY = 86_400_000, HOUR = 3_600_000, SF = 'Mission District, San Francisco', EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const SECRET = 'belluh-local-test-secret-0123456789abcdef';
let failed = 0;
export const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  (${String(detail).replace(/\s+/g, ' ').slice(0, 260)})`}`); };
export const jwt = (role, sub = '', email = '') => {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), h = b({ alg: 'HS256', typ: 'JWT' }), p = b({ role, ...(sub ? { sub, email } : {}), aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 7200 });
  return `${h}.${p}.${crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url')}`;
};
const client = token => createClient(API, jwt('anon'), { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
export const service = client(jwt('service_role')), must = async q => { const { data, error } = await q; if (error) throw new Error(error.message); return data; };
export const sql = q => execFileSync('psql', ['-q', '-t', '-A', '-d', process.env.PGDATABASE ?? 'belluh', '-c', q]).toString().trim();
export const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function people(names, settings = []) {
  const ids = names.map(() => crypto.randomUUID());
  sql(`insert into auth.users (id, email) values ${ids.map((id, i) => `('${id}', '${names[i].toLowerCase()}-${id.slice(0, 6)}@test.com')`).join(', ')}`);
  await must(service.from('profiles').upsert(ids.map((id, i) => ({ id, email: `${id.slice(0, 6)}@test.com`, full_name: `${names[i]} Test`, partner_name: names[1 - i] ?? (names.length === 1 && names[0] === 'Sam' ? 'Maya' : null) }))));
  await must(service.from('agent_settings').upsert(ids.map((id, i) => ({ user_id: id, timezone: 'America/Los_Angeles', country: 'US', lang: 'en-US', reminders_enabled: true, proactivity: 'normal', ...settings[i] }))));
  return ids.map((id, i) => { const email = `${id.slice(0, 6)}@test.com`, c = client(jwt('authenticated', id, email)); return { id, email, name: names[i], db: c, call: async (action, more = {}, fn = 'belluh-agent') => (await c.functions.invoke(fn, { body: { action, timezone: settings[i]?.timezone ?? 'America/Los_Angeles', ...more } })).data }; });
}
/** One line in the shared journal */
export const wrote = (p, days, content, more = {}) => { const at = new Date(Date.now() - days * DAY).toISOString(); return { user_id: p.id, content, title: null, type: 'text', is_shared: true, date: at, created_at: at, ...more }; };
/** `seen`: both have looked at today's word already and there's been a first kiss, so Home begins with the card a walk is about (docs/dont-say-it.md, docs/kiss.md) */
export async function couple(names = ['Sam', 'Maya'], settings = [], lines = true, seen = true) {
  const [a, b] = await people(names, settings);
  await must(service.from('partner_connections').insert({ user_id: a.id, partner_id: b.id, status: 'connected' }));
  if (seen) for (const [i, p] of [a, b].entries()) { const tz = settings[i]?.timezone ?? 'America/Los_Angeles'; sql(`insert into word_days (user_id, day, lang, tz) values ('${p.id}', (now() at time zone '${tz}')::date, 'en', '${tz}') on conflict do nothing`); }
  if (seen) sql(`insert into kisses (id, owner, day, at, line, ms) values (gen_random_uuid(), '${a.id}', (now() - interval '40 days')::date, now() - interval '40 days', 'k1-28k-012-4-8888-484-343', 2900)`);
  if (lines) await must(service.from('journal_entries').insert([wrote(a, 1, 'We walked home the long way and it was perfect'), wrote(b, 2, 'Dreaming of noodles again')]));
  return [a, b];
}
/** Moves an evening to this many hours from now */
export const shift = (id, hours) => must(service.from('date_nights').update({ starts_at: new Date(Date.now() + hours * HOUR).toISOString(), on_day: new Date(Date.now() + hours * HOUR).toISOString().slice(0, 10) }).eq('id', id));

const b = await chromium.launch();
/** `fresh`: an account made a moment ago, which signs up from the beginning. `paid`: the same functions with a payment key.
 *  `meta`: what's kept with the account itself. */
export async function open(who, { path = '/', locale = 'en-US', tz = 'America/Los_Angeles', w = 390, h = 844, paid = false, fresh = false, storage = {}, meta = {} } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale, timezoneId: tz, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700, permissions: ['clipboard-read', 'clipboard-write'] });
  const session = who && JSON.stringify({ access_token: jwt('authenticated', who.id, who.email), token_type: 'bearer', expires_in: 7200, expires_at: Math.floor(Date.now() / 1000) + 7200, refresh_token: 'local', user: { id: who.id, email: who.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: { full_name: `${who.name} Test`, ...meta }, created_at: fresh ? new Date().toISOString() : '2026-01-01T00:00:00Z' } });
  const consent = JSON.stringify({ preferences: false, analytics: false, marketing: false, at: Date.now(), v: 1 });
  await ctx.addInitScript(([s, id, more]) => { if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); if (s) { localStorage.setItem('sb-127-auth-token', s); if (id) localStorage.setItem(`belluh_onboarded:${id}`, '1'); } for (const [k, v] of Object.entries(more)) localStorage.setItem(k, v); }, [session, fresh ? null : who?.id, { belluh_consent: consent, ...storage }]);
  if (paid) await ctx.route('**/functions/v1/belluh-agent', r => r.continue({ url: r.request().url().replace('belluh-agent', 'paid-agent') }));
  // These walks make accounts and leave them. On the live server they'd be real, so a site that was built for it stops here.
  await ctx.route(/\.supabase\.co\//, r => { console.error(`\nStopped: the site at ${APP} talks to ${new URL(r.request().url()).host}. Build it for the local server (README.md).`); process.exit(1); });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(APP + path, { waitUntil: 'load' });
  return p;
}
export const btn = (p, name) => p.getByRole('button', { name, exact: true }).filter({ visible: true }).first();
/** Within `box`, these words come up (or go) */
export const says = async (box, text, ms = 25000) => { try { await box.getByText(text).filter({ visible: true }).first().waitFor({ timeout: ms }); return true; } catch { return false; } };
export const gone = async (box, text, ms = 15000) => { try { await box.getByText(text).filter({ visible: true }).first().waitFor({ state: 'hidden', timeout: ms }); return true; } catch { return false; } };
/** The card on top of the deck */
export const card = p => p.locator('[data-card]').first();
/** Takes hold of the top card and flicks it, the way a thumb does */
export async function swipe(p, way = 'right') {
  const r = await card(p).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * 0.3, d = way === 'right' ? 1 : -1;
  await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(x + d * i * 20, y + i, { steps: 2 }); await p.mouse.up(); await p.waitForTimeout(520);
}
export const kind = p => card(p).getAttribute('data-card').catch(() => null), done = p => p.getByTestId('deck-done');
/** Swipes left until a card of this kind is on top. False once the day is over. */
export async function dealTo(p, k, n = 12) { for (let i = 0; i < n; i++) { if ((await kind(p))?.startsWith(k)) return true; if (await done(p).count()) return false; await swipe(p, 'left'); await p.waitForTimeout(260); } return false; }
/** The deck as this phone has it in the morning: nothing swiped yet. Six cards a day is few when a walk wants to see all of them. */
export async function morning(p) { await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('belluh_deck')) localStorage.removeItem(k); }); await p.reload(); await p.locator('[data-card], [data-testid="deck-done"]').first().waitFor({ timeout: 25000 }); await p.waitForTimeout(600); }
/** The portrait, the five picks or the question: one of them is dealt today (roundOf in src/lib/deck.ts), the other two are under the last card. Opens it wherever it is, and says whether it was dealt. */
export async function begin(p, k) { if (await dealTo(p, k)) { await swipe(p); return true; } await p.getByTestId(`more-${k}`).click(); return false; }
/** Two on one phone, by the two keys that stand in for thumbs: down, `secs`, and `last` stays a moment longer */
export async function hold(p, secs, last = 'j') { const first = last === 'j' ? 'f' : 'j'; await p.keyboard.down('f'); await p.waitForTimeout(320); await p.keyboard.down('j'); await p.waitForTimeout(secs * 1000); await p.keyboard.up(first); await p.waitForTimeout(430); await p.keyboard.up(last); await p.getByTestId('kiss-secs').waitFor({ timeout: 9000 }); await p.waitForTimeout(500); }
export const pic = (out, name) => async p => { if (out) await p.screenshot({ path: `${out}/${name}.png` }); };
export async function finish() { await b.close(); console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0); }
