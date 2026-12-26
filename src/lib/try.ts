// belluh.com/try (docs/try.md): all of Belluh, with two people we made up in it and a month behind them. Both are accounts like any guest's, made on this phone
// and opened by nothing else, and everything in it goes the ordinary way: what one of them may read and write is what they can. Whoever holds the phone is
// both: each of the two has a storage of their own here, as if it were another phone, and switching trades the one for the other. What was on this phone
// before (their own login included) is put aside untouched and comes back when they leave, and the two are deleted.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseKey, supabaseUrl } from './supabaseUrl';
import { ACTS, write, type Act, type Side } from './kiss/kiss';
import { newId } from './kiss/keep';
import { madeUpId } from './draw/work';
import { commissionOf } from './draw/day';
import { dayIn, plus, wordOf, zone } from './word/day';
import { loadList } from './word/list';
import { a1, a2, a3, a4, b1, b2, b3, b4 } from './draw/month';

type Phone = Record<string, string>;
export interface Trying { on: Side; names: [string, string]; ids: [string, string]; at: number; before: Phone; other: Phone }
const KEY = 'belluh_trying', BOTH = new Set([KEY, 'belluh_lang', 'belluh_consent', 'belluh_denied']), LOGIN = () => `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;
export function trying(): Trying | null { try { const x = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return x && Array.isArray(x.names) && Array.isArray(x.ids) ? x : null; } catch { return null; } }
/** Everything this phone keeps for whoever is on it */
const phone = (): Phone => Object.fromEntries(Object.keys(localStorage).filter(k => !BOTH.has(k)).map(k => [k, localStorage.getItem(k)!]));
function put(p: Phone): void { for (const k of Object.keys(localStorage)) if (!BOTH.has(k)) localStorage.removeItem(k); for (const [k, v] of Object.entries(p)) localStorage.setItem(k, v); try { sessionStorage.clear(); } catch { /* nothing in it */ } }

/** The other one's phone. The page has to start again: whoever is on it now has nothing to do with whoever was. */
export function change(): void { const t = trying(); if (!t) return; const now = phone(); put(t.other); localStorage.setItem(KEY, JSON.stringify({ ...t, on: t.on ? 0 : 1, other: now })); window.location.assign('/'); }
/** Both their phones say "Now.", as they do once a day when nobody knows: the server says so to two who were made up for this, and nobody else. False: it didn't, or can't yet. */
export async function sayNow(): Promise<boolean> {
  const t = trying(), day = dayIn(zone()), k = 'belluh_word_shown'; if (!t) return false; try { localStorage.setItem(k, JSON.stringify((JSON.parse(localStorage.getItem(k) ?? '[]') as string[]).filter(w => w !== `call:${day}`))); } catch { /* it's said anyway */ }
  try { const { supabase } = await import('./supabaseClient'); return (await supabase.rpc('try_now', { p_day: day, p_partner: t.ids[t.on ? 0 : 1] })).data === true; } catch { return false; }
}
/** Both of them are deleted, and this phone is as it was */
export async function leave(): Promise<void> {
  const t = trying(); if (!t) return; const logins = [phone()[LOGIN()], t.other[LOGIN()]];
  await Promise.all(logins.map(async raw => { try { const { refresh_token, access_token, expires_at } = JSON.parse(raw), c = quiet('leave'); let token = access_token as string; if (expires_at * 1000 < Date.now() + 60_000) token = (await c.auth.refreshSession({ refresh_token })).data.session?.access_token ?? token; await c.functions.invoke('delete-account', { body: { confirm: true }, headers: { Authorization: `Bearer ${token}` } }); } catch { /* the server sweeps them up within a day */ } }));
  put(t.before); localStorage.removeItem(KEY); window.location.assign('/');
}
let n = 0; const quiet = (of: string): SupabaseClient => createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: `belluh-try-${of}-${++n}` } });

export interface Words { lines: readonly string[]; birthday: (name: string) => string; met: string }
const DAY = 86_400_000;
/** Which of the seven lines, whose, how many days ago, and the picture with it */
const WROTE: [line: number, who: Side, ago: number, photo?: string][] = [[0, 0, 1.2], [1, 1, 3.4, '/moments/rainy-campus.webp'], [2, 0, 6.1], [3, 1, 9.3, '/moments/river-walk.webp'], [4, 0, 15.2], [5, 1, 41.5, '/moments/sun-on-the-rocks.webp'], [6, 0, 23.4]];
/** Days ago, how long, whose thumb was first, how long it waited, who let go first */
const KISSED: [ago: number, ms: number, first: Side, wait: number, up: Side | null][] = [[1, 6420, 0, 700, 1], [2, 3180, 1, 1200, 1], [3, 11_730, 0, 400, null], [5, 2240, 1, 300, 1], [6, 7050, 0, 2100, 1], [8, 5360, 1, 900, 0], [11, 18_400, 0, 500, 0], [13, 1980, 1, 600, 1], [16, 4470, 0, 3300, 1], [20, 8210, 1, 800, 1], [24, 3640, 0, 1500, 1], [29, 2910, 1, 4200, 1]];
const DREW: [ago: number, of: string, by: string, tries: number, hour: number][] = [[2, a1, b3, 1, 23], [5, a3, b1, 2, 9], [11, a2, b2, 1, 19], [20, a4, b4, 1, 21]];

/** Makes the two of them and their month, and opens the phone of the first. False: the server couldn't let them in. */
export async function moveIn(names: [string, string], w: Words, at: { list: string; lang: string; country: string | null; act: Act }): Promise<boolean> {
  if (trying()) { window.location.assign('/'); return true; }
  const [a, b] = [quiet('a'), quiet('b')], tz = zone(), today = dayIn(tz);
  const [x, y] = await Promise.all([a, b].map((c, i) => c.auth.signInAnonymously({ options: { data: { full_name: names[i], trying: true } } }))), A = x.data.session, B = y.data.session; if (!A || !B) return false;
  const ids: [string, string] = [A.user.id, B.user.id], both = [a, b], run = (q: PromiseLike<{ error: unknown }>) => q.then(r => !r.error, () => false);
  // Who they are has to be there before anything between the two of them
  await Promise.all(both.map((c, i) => Promise.all([run(c.from('profiles').upsert({ id: ids[i], full_name: names[i], partner_name: names[1 - i] }, { onConflict: 'id' })), run(c.from('agent_settings').upsert({ user_id: ids[i], timezone: tz, lang: at.lang, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }))])));
  const { data: token } = await a.rpc('create_partner_invite'); if (!token || !(await run(b.rpc('accept_partner_invite', { p_token: token })))) return false;
  const now = Date.now(), evening = (ago: number, h = 21, m = 0) => { const d = new Date(now - ago * DAY); d.setHours(h, m, 12, 0); return d.getTime(); }, words = await loadList(at.list).catch(() => null), link = () => madeUpId();
  const met = new Date(now - 96 * DAY), born = new Date(now + 12 * DAY), row = ([line, who, ago, photo]: typeof WROTE[number]) => ({ user_id: ids[who], content: w.lines[line].replace(/\{them\}/g, names[1 - who]), type: photo ? 'Photo' : 'Freeform', is_shared: true, is_favorite: line === 5, tags: ['circle:c1'], photo_url: photo ? `${window.location.origin}${photo}` : null, date: new Date(now - ago * DAY).toISOString(), created_at: new Date(now - ago * DAY).toISOString() });
  await Promise.all([
    ...both.map((c, i) => run(c.from('journal_entries').insert([...WROTE.filter(e => e[1] === i).map(row), ...(i ? [] : [{ user_id: ids[0], content: JSON.stringify({ firstMet: plus(today, -96) }), type: 'Milestone', is_shared: true, is_favorite: false, tags: ['system_facts', 'circle:c1'], photo_url: null, date: new Date(now - 96 * DAY).toISOString(), created_at: new Date(now - 96 * DAY).toISOString() }])]))),
    run(a.from('occasions').insert([{ user_id: ids[0], kind: 'first_met', label: w.met, month: met.getMonth() + 1, day: met.getDate(), year: met.getFullYear(), repeats_yearly: true, source: 'app', source_message: 'day one' }, { user_id: ids[0], kind: 'birthday', label: w.birthday(names[1]), month: born.getMonth() + 1, day: born.getDate(), repeats_yearly: true, source: 'app' }])),
    ...KISSED.map(([ago, ms, first, wait, last], i) => { const n = Math.ceil(ms / 1000), shake = (s: number) => Array.from({ length: n }, (_, k) => (i * 3 + k * (s + 2) + s * 5) % (4 + s)), who = first, day = plus(today, -ago); return run(both[who].rpc('kiss_keep', { p_id: newId(), p_day: day, p_tz: tz, p_at: evening(ago, 18 + (i * 5) % 4, (i * 17) % 60), p_line: write({ ms, act: at.act, first, wait, let: last, at: [[(i * 5) % 7 - 3, (i * 3) % 6 - 3], [(i * 2) % 7 - 3, (i * 7) % 6 - 3]], shake: [shake(0), shake(1)] }), p_ms: ms, p_act: ACTS.indexOf(at.act), p_partner: ids[1 - who] })); }),
    ...DREW.map(([ago, ofA, ofB, tries, hour]) => { const id = link(), theirs = (ink: string, artist: string) => ({ ink, quote: '', tries, hour, price: null, artist }); return run(a.rpc('draw_link', { p_day: plus(today, -ago), p_link: id, p_mine: theirs(ofB, names[0]), p_theirs: theirs(ofA, names[1]) })); }),
    ...(words ? [run(a.rpc('slips_bring', { p_link: link(), p_rows: ([[1, true, null], [1, false, null], [2, false, 2], [3, true, 2], [4, true, 2], [6, false, 2], [7, true, 2]] as [number, boolean, number | null][]).map(([ago, mine, plea], k) => ({ k: String(k), day: plus(today, -ago), mine, owned: true, lang: at.list, word: wordOf(words, plus(today, -ago))[0], quote: '', plea, at: evening(ago, 12 + k, (k * 13) % 60) })) }))] : []),
    // The other one has been at it already today: what's played by both shows what it is the moment the first one has
    run(b.rpc('word_seen', { p_day: today, p_lang: at.list, p_tz: tz, p_partner: ids[0] })), run(b.rpc('jinx_play', { p_day: today, p_picks: [0, 1, 0, 1, 1], p_partner: ids[0] })),
    run(b.rpc('draw_keep', { p_day: today, p_prompt: commissionOf(today, true).prompt, p_ink: a3, p_quote: '', p_tries: 1, p_hour: 9, p_partner: ids[0] })),
  ]);
  const before = phone(), mine = (s: typeof A): Phone => ({ [LOGIN()]: JSON.stringify(s), [`belluh_onboarded:${s.user.id}`]: '1' }), t: Trying = { on: 0, names, ids, at: now, before, other: mine(B) };
  try { put(mine(A)); localStorage.setItem(KEY, JSON.stringify(t)); } catch { return false; } window.location.assign('/'); return true;
}
