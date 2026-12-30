// belluh.com's front door: the public pages are HTML written at build time, one address per language, and the app loads
// only for the people and links that need it (docs/front-door.md). These keep the lists that make that work in step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PERSONAL, PUBLIC_PAGES, APP_PAGES, knownPath, wantsApp, isPublic, tidy } from '../src/site/routes.ts';
import { LOCALES, detect, localeFor, pathIn, splitPath } from '../src/i18n/locale.ts';
import { giftIn, giftToOpen, paidIn } from '../src/lib/gift.ts';
import { backWithInvite, inviteIn, inviteLink, nameFrom, senderName } from '../src/lib/invite.ts';
// @ts-ignore: a build script, plain JavaScript
import { GROUPS, LANGUAGES, groupOf, packs } from '../scripts/words.mjs';

const root = join(import.meta.dirname, '..'), read = (p: string) => readFileSync(join(root, p), 'utf8');

test('Europe’s privacy notice never lies over the button of something somebody was sent', () => {
  const list = /SENT = \[([^\]]+)\]/.exec(readFileSync(new URL('../src/components/ConsentBanner.tsx', import.meta.url), 'utf8'))![1];
  for (const p of [...PERSONAL, '/half', '/signup', '/login']) assert.ok(list.includes(`'${p}'`), p);
});

test('Every address the app answers is sent to the app, and nothing else is', () => {
  const v = JSON.parse(read('vercel.json')) as { rewrites: { source: string; destination: string }[] };
  const sent = v.rewrites.map(r => { assert.equal(r.destination, '/app'); return r.source; });
  for (const p of APP_PAGES) assert.ok(sent.includes(p), `${p} has no rewrite, so belluh.com would answer it with a 404`);
  for (const s of sent) {
    const sample = s.replace(':path*', 'x').replace(':slug', 'abc12345');
    assert.ok(knownPath(sample) && !isPublic(sample), `${s} is sent to the app, which doesn't know it`);
  }
  assert.ok(!sent.some(s => s === '/(.*)' || s === '/:path*'), 'a catch-all would turn every typo into a page');
});

test('The photo is asked for ahead in the very size the page will use, or a phone would fetch it twice', () => {
  const ahead = read('scripts/prerender.mjs'), top = /FIRST_SIZES = '([^']+)'/.exec(read('src/components/front/HeroPhoto.tsx'))![1], card = /sizes = '([^']+)'/.exec(read('src/components/FirstPhoto.tsx'))![1];
  assert.ok(ahead.includes(`'/': first('${top}')`), top); assert.ok(ahead.includes(`'/invite': first('${card}')`), card);
  for (const f of ['first-date', 'first-date-1392', 'first-date-1856']) for (const type of ['avif', 'webp']) assert.ok(existsSync(join(root, `public/milestones/${f}.${type}`)), f);
});

test('An address nobody made is a 404', () => {
  for (const p of ['/wp-admin', '/ja', '/about/us', '/g/', '/login/x', '/careers/designer']) assert.ok(!knownPath(p), p);
  for (const p of ['/', '/about', '/about/', '/index.html', '/login', '/g/abc12345', '/report/9']) assert.ok(knownPath(p), p);
  assert.equal(tidy('/about/'), '/about');
});

test('Only people and links that need the app load it', () => {
  const at = (path: string, o: Partial<Parameters<typeof wantsApp>[0]> = {}) => wantsApp({ path, search: '', hash: '', signedIn: false, ...o });
  assert.ok(!at('/')); assert.ok(at('/', { signedIn: true }), 'a couple who are signed in go home');
  assert.ok(!at('/about', { signedIn: true }), 'reading a public page never needs it');
  assert.ok(at('/login')); assert.ok(at('/g/abc12345')); assert.ok(!at('/nowhere'));
  assert.ok(!at('/invite', { search: '?invite=abcdef123' }), 'an invited partner is welcomed first');
  assert.ok(at('/invite', { search: '?invite=abcdef123', signedIn: true }));
  // Coming back from an email, from Google, or from a notification
  for (const search of ['?code=x', '?token_hash=x&type=signup', '?tab=belluh', '?error_code=otp_expired']) assert.ok(at('/', { search }), search);
  for (const hash of ['#access_token=x&refresh_token=y', '#error_code=otp_expired&error_description=x']) assert.ok(at('/', { hash }), hash);
  assert.ok(at('/', { native: true }), 'the iPhone and Android apps are always the app');
});

test('A gift is for whoever holds its link: opened on the site, never in a search, and never by the app on its own', () => {
  const at = (path: string, o: Partial<Parameters<typeof wantsApp>[0]> = {}) => wantsApp({ path, search: `?g=${'a'.repeat(20)}`, hash: '', signedIn: false, ...o });
  assert.ok(!at('/gift')); assert.ok(!at('/gift', { signedIn: true }), 'a couple who are signed in unwrap it like anyone'); assert.ok(at('/signup'));
  assert.deepEqual(PERSONAL, ['/invite', '/gift', '/vote', '/quiz', '/drawn', '/wall', '/dare']); for (const p of PERSONAL) assert.ok(isPublic(p)); assert.ok(isPublic('/give'));
  const code = 'abcdefghjkmnpqrstuvw'; assert.equal(giftIn(`?g=${code}&s=cs_test_12345678`), code); assert.equal(paidIn(`?g=${code}&s=cs_test_12345678`), 'cs_test_12345678');
  for (const no of ['', '?g=', '?g=abc', `?g=${code}x`, '?g=<script>', `?g=${'A'.repeat(20)}`]) assert.equal(giftIn(no), null, no); assert.equal(paidIn(`?g=${code}`), null); assert.equal(paidIn('?s=../x'), null);
  assert.equal(giftToOpen(null, undefined, 7, 'nope', code, 'bcdefghjkmnpqrstuvwx'), code);
  // The app must not pick a gift up just by being fetched ahead on its page: whoever gave it would open it for themselves
  assert.ok(!/giftIn\(window\.location\.search\)/.test(read('src/App.tsx').split('const App: React.FC')[0]));
});

test('Every page has one address per language, and every address leads back to its page', () => {
  const all = LOCALES.flatMap(l => PUBLIC_PAGES.map(p => pathIn(p, l)));
  assert.equal(new Set(all).size, all.length);
  for (const l of LOCALES) for (const p of PUBLIC_PAGES) {
    const back = splitPath(pathIn(p, l));
    assert.equal(back.page, p); assert.equal(back.locale, l); assert.equal(back.prefixed, !!l.prefix);
  }
  assert.equal(splitPath('/JA/About/').locale.prefix, '/ja');
  assert.equal(splitPath('/japan').page, '/japan', 'a word that starts like a language is not one');
  assert.deepEqual(LOCALES.map(l => [l.lang, l.country]).sort(), [...LANGUAGES].sort(), 'the words are built for the same languages');
});

test('A visitor lands on their own language, their country’s way of writing it included', () => {
  const lands = (langs: string[], tz: string) => { const d = detect(langs, tz); return pathIn('/', localeFor(d.lang, d.country)); };
  assert.equal(lands(['en-US'], 'America/Los_Angeles'), '/'); assert.equal(lands(['en-GB'], 'Europe/London'), '/');
  assert.equal(lands(['ja-JP'], 'Asia/Tokyo'), '/ja/'); assert.equal(lands(['ko-KR'], 'Asia/Seoul'), '/ko/'); assert.equal(lands(['zh-CN'], 'Asia/Shanghai'), '/zh/');
  assert.equal(lands(['es-MX'], 'America/Mexico_City'), '/es-mx/'); assert.equal(lands(['es-ES'], 'Europe/Madrid'), '/es/'); assert.equal(lands(['es-ES'], 'Europe/London'), '/es/');
  // Nobody in the Americas says "vosotros"
  for (const [l, tz] of [['es-US', 'America/Los_Angeles'], ['es-MX', 'America/New_York'], ['es-AR', 'America/Argentina/Buenos_Aires'], ['es-419', 'America/Bogota'], ['es', 'America/Lima']]) assert.equal(lands([l], tz), '/es-mx/', `${l} in ${tz}`);
  assert.equal(lands(['pt-PT'], 'Europe/Lisbon'), '/pt-pt/'); assert.equal(lands(['pt-BR'], 'America/Sao_Paulo'), '/pt/');
  assert.equal(lands(['de-CH'], 'Europe/Zurich'), '/de/'); assert.equal(lands(['zh-TW', 'en-US'], 'Asia/Taipei'), '/', 'traditional Chinese readers are not given simplified');
});

test('An invite says who sent it, in the sender’s language, and survives signing up', () => {
  const ja = LOCALES.find(l => l.lang === 'ja')!;
  const link = inviteLink('https://belluh.com', 'abc_DEF-123', 'Yuki', ja);
  assert.equal(link, 'https://belluh.com/ja/invite?invite=abc_DEF-123&from=Yuki');
  assert.deepEqual(inviteIn(new URL(link).search), { token: 'abc_DEF-123', from: 'Yuki' });
  assert.equal(inviteIn('?from=Yuki'), null); assert.equal(inviteIn('?invite=<script>'), null);
  assert.equal(backWithInvite('https://belluh.com', { token: 'abc123', from: 'Ana' }), 'https://belluh.com/?invite=abc123&from=Ana', 'the address sign-in emails are allowed to open');
  // A name from a link is only ever a name
  for (const ok of ['Yuki', 'Anne-Marie', "O'Brien", '지민', '小明', 'Zoë', 'J. R.']) assert.equal(nameFrom(ok), ok);
  for (const no of ['', 'http://x.co', 'Visit evil.com now', '<b>Dan</b>', 'a'.repeat(40), 'call 555 0100']) assert.equal(nameFrom(no), '', no);
  assert.equal(senderName('mayar1992x', 'mayar1992x@gmail.com'), '', 'the first half of an email is not a name');
  assert.equal(senderName('maya', 'maya@gmail.com'), 'Maya'); assert.equal(senderName('Maya Chen', 'mc@x.com'), 'Maya');
});

// ------------------------------------------------------------------------------------------------- what a page downloads

/** Everything a file imports up front (not the parts it loads later), as paths from the project's root */
function reaches(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  if (!/\.tsx?$/.test(file) || file === 'src/i18n/own.ts') return seen; // it only asks whether a table is one of two, and never reads it
  for (const [, clause, from] of read(file).matchAll(/^\s*(?:import|export)\s+([^'"]*?\bfrom\s+)?['"](\.[^'"]+)['"]/gm)) {
    if (/^type\b/.test(clause ?? '')) continue;
    const base = join(dirname(file), from.replace(/\?.*$/, ''));
    const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')].find(p => /\.\w+$/.test(p) && existsSync(join(root, p)));
    if (hit) reaches(hit, seen);
  }
  return seen;
}
const pages = [...read('src/site/pages.ts').matchAll(/file: '([^']+)'[^\n]*?(?:words: \[([^\]]*)\]|\.\.\.COMPANY)/g)]
  .map(m => ({ file: m[1], words: m[2] === undefined ? ['company'] : m[2].split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean) }));

test('Each public page brings the words it shows, so nothing on it waits', () => {
  assert.ok(pages.length >= 12);
  const of = groupOf(join(root, 'src/i18n')) as Record<string, string>;
  for (const p of pages) for (const f of reaches(p.file)) {
    const table = /^src\/i18n\/ui\/(\w+)\.ts$/.exec(f)?.[1];
    if (table) assert.ok(of[table] === 'front' || p.words.includes(of[table]), `${p.file} uses the words in ${table}, which are in "${of[table]}": add it to the page in src/site/pages.ts, or move the table in scripts/words.mjs`);
  }
});

test('Public pages carry no app code and no account connection', () => {
  for (const p of [...pages.map(x => x.file), 'src/boot/site.tsx', 'src/site/Site.tsx']) for (const f of reaches(p)) {
    assert.ok(!/^src\/App\.tsx$|supabaseClient|^src\/services\/(auth|journal|agent)/.test(f), `${p} pulls in ${f}`);
    if (/\.tsx?$/.test(f)) assert.ok(!/^\s*import\s[^\n]*from\s+['"]@supabase/m.test(read(f)), `${p} pulls in Supabase through ${f}`);
  }
});

test('Nothing on the page comes from another company’s servers', () => {
  for (const f of ['index.html', 'src/styles.css', 'src/fonts.css', 'src/fonts-company.css', 'src/fonts-signature.css', 'src/fonts-caveat.css', 'scripts/prerender.mjs'])
    assert.ok(!/fonts\.(googleapis|gstatic)|cdn\.tailwindcss|esm\.sh|unpkg\.com|jsdelivr/.test(read(f)), f);
});

test('Every pack of words is whole in every language', async () => {
  const { packs: all } = await packs(root) as { packs: Record<string, { ui: Record<string, unknown> }> };
  const shape = (x: unknown): unknown => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
  const filled = (x: unknown, at: string): void => { if (typeof x === 'string') return; if (x == null) assert.fail(`${at} is missing`); if (typeof x === 'object') for (const [k, v] of Object.entries(x as object)) filled(v, `${at}.${k}`); };
  for (const g of Object.keys(GROUPS)) for (const [id, pack] of Object.entries(all).filter(([k]) => k.startsWith(`${g}/`))) {
    assert.deepEqual(Object.keys(pack.ui).sort(), Object.keys(all[`${g}/en`].ui).sort(), id);
    filled(pack.ui, id);
  }
  assert.deepEqual(shape(all['invite/ko'].ui), shape(all['invite/en'].ui));
});

test('What’s kept in one file is there, belongs to one file only, and no two files wait for each other', async () => {
  // @ts-ignore: a build script, plain JavaScript
  const { chunkOf, grouped } = await import('../scripts/chunks.mjs'), at = (m: string) => ['.ts', '.tsx'].map(e => join(root, 'src', m + e)).find(existsSync), group = (m: string): string | null => chunkOf(`/src/${m}.ts`) ?? (/^i18n\/(ui\/[\w-]+|words(\.packs)?)$/.test(m) ? 'words' : null);
  assert.equal(new Set(grouped).size, grouped.length); for (const m of grouped) assert.ok(at(m), `${m} is in scripts/chunks.mjs and not in src`);
  const needs = new Map<string, Set<string>>(), of = (m: string): string[] => { const f = at(m) ?? at(`${m}/index`); if (!f) return []; return [...readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s+([^'";]*?)(?:from\s*)?['"](\.[^'"]+)['"]/gm)].filter(x => !/^type\b/.test(x[1]) && !(/^\{([^}]*)\}\s*$/.exec(x[1].trim())?.[1].split(',').filter(y => y.trim()).every(y => /^\s*type\s/.test(y)) ?? false)).map(x => { const t = join(dirname(f), x[2]).slice(join(root, 'src').length + 1).replace(/\.tsx?$/, ''); return at(t) ? t : `${t}/index`; }); };
  // What it needs through a module nobody has claimed counts as well: that one ends up beside whoever asked first
  for (const m of grouped) { const g = group(m)!, seen = new Set<string>(), go = (x: string) => { for (const d of of(x)) { const dg = group(d); if (dg) { if (dg !== g) (needs.get(g) ?? needs.set(g, new Set()).get(g)!).add(dg); } else if (!seen.has(d) && !d.startsWith('..')) { seen.add(d); go(d); } } }; go(m); }
  const circle = (g: string, path: string[] = []): string[] | null => { if (path.includes(g)) return [...path, g]; for (const d of needs.get(g) ?? []) { const c = circle(d, [...path, g]); if (c) return c; } return null; };
  for (const g of new Set(grouped.map(group))) assert.equal(circle(g as string)?.join(' needs ') ?? null, null); assert.equal(needs.get('shell')?.size ?? 0, 0, 'every page has the shell, so it can’t bring anything along');
});
