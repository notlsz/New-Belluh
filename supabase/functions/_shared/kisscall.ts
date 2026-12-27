// "Now." Once a day, at a moment nobody knows, on both phones at once (docs/kiss.md). When it is and for whom is decided in the database (kiss_due,
// 20261229010000_kisses.sql); here it goes out. Never where something either of them wrote sounds like fear: being told to kiss somebody is the last thing
// to hear then, so that day has no moment, and neither of them is told that it hasn't.
import { db } from './agentdb.ts';
import { notify } from './notify.ts';
import { farCall, kissCall } from './kisswords.ts';
import { eitherMayBeUnsafe } from './unsafe.ts';
import { localDateParts } from './occasions.ts';

interface Due { a: string; b: string; day: string; /** Their clocks don't agree: a thumb each, on two phones (docs/afar.md) */ far?: boolean }
const first = (s: unknown): string => String(s ?? '').trim().split(/\s+/)[0] ?? '';

/** Every five minutes. How many couples were called. `at`: another time than now, for a test. */
export async function callThem(at?: string): Promise<number> {
  const { data, error } = await db.rpc('kiss_due', at ? { p_now: at } : {}); if (error) { console.error('kiss', error.message.slice(0, 160)); return 0; }
  const all = (data ?? []) as Due[]; let n = 0;
  for (let i = 0; i < all.length; i += 40) {
    const some = all.slice(i, i + 40), ids = [...new Set(some.flatMap(d => [d.a, d.b]))];
    const [{ data: names }, { data: tongues }] = await Promise.all([db.from('profiles').select('id, full_name').in('id', ids), db.from('agent_settings').select('user_id, lang').in('user_id', ids)]);
    const name = (id: string) => first(names?.find(x => x.id === id)?.full_name), lang = (id: string) => tongues?.find(x => x.user_id === id)?.lang ?? null;
    await Promise.all(some.map(async d => {
      try {
        if (await eitherMayBeUnsafe([d.a, d.b])) { await db.from('kiss_calls').update({ hush: true }).eq('a', d.a).eq('b', d.b).eq('day', d.day); return; }
        const say = (to: string, other: string) => { const [title, body] = d.far ? farCall(lang(to), 'both', name(other) || '…') : kissCall(lang(to), name(other) || '…'); return notify(to, body, { pushOnly: true, title, tag: 'kiss', url: d.far ? '/?tab=kiss&far=1' : '/?tab=kiss' }); };
        // Both at once: whoever's is second would hear the first one's
        const [x, y] = await Promise.all([say(d.a, d.b), say(d.b, d.a)]); if (x || y) n++;
      } catch (e) { console.error('kiss call', String((e as Error)?.message ?? e).slice(0, 120)); }
    }));
  }
  return n;
}

/** One of them has just told Bella about a fight: nothing tells the two of them to kiss today, and the other one isn't told why. Making up is theirs to begin. */
export async function notToday(me: string, them: string | null, tz: string | null): Promise<void> {
  if (!them) return; const d = localDateParts(new Date(), tz ?? 'America/New_York'), [a, b] = [me, them].sort();
  const { error } = await db.from('kiss_calls').upsert({ a, b, day: `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`, at: new Date().toISOString(), hush: true }, { onConflict: 'a,b,day' }); if (error) console.error('kiss hush', error.message.slice(0, 120));
}

/** One of them holds a thumb out to the other one, somewhere else (docs/afar.md): that one's phone says so, once in ten minutes. Not where they're asleep, which the one who's waiting is
 *  told, with the time it is there, if both know that they're apart (known_apart): else it would be Belluh that gives away a trip; not to whoever asked for quiet; and never where either of them may be afraid of the other, which nobody is told. */
export async function callFar(me: string, them: string | null, now = new Date()): Promise<{ told: boolean; asleep?: string }> {
  if (!them) return { told: false }; const [a, b] = [me, them].sort();
  const [{ data: s }, { data: p }] = await Promise.all([db.from('agent_settings').select('lang, timezone, reminders_enabled, proactivity').eq('user_id', them).maybeSingle(), db.from('profiles').select('full_name').eq('id', me).maybeSingle()]);
  // First of all this: what time it is where they are is nobody's business who they may be afraid of
  if (s?.reminders_enabled === false || await eitherMayBeUnsafe([me, them])) return { told: false };
  try { const at = new Intl.DateTimeFormat('en-GB', { timeZone: s?.timezone ?? 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now), h = +at.slice(0, 2); if (s?.timezone && (h < 7 || h >= 23)) { const { data: known } = await db.rpc('known_apart', { p_a: me, p_b: them }); return known === true ? { told: false, asleep: at } : { told: false }; } } catch { /* a clock nobody knows */ }
  const { data: f } = await db.from('fars').select('by, called_at').eq('a', a).eq('b', b).maybeSingle(); if (f?.by !== me || (f.called_at && now.getTime() - Date.parse(f.called_at) < 10 * 60_000)) return { told: false };
  // Once, however often it's asked for at the same time
  const q = db.from('fars').update({ called_at: now.toISOString() }).eq('a', a).eq('b', b), { data } = await (f.called_at ? q.eq('called_at', f.called_at) : q.is('called_at', null)).select('a');
  if (!data?.length) return { told: false };
  const [title, body] = farCall(s?.lang, 'one', first(p?.full_name) || '…'); return { told: await notify(them, body, { pushOnly: true, title, tag: 'kiss', url: '/?tab=kiss&far=1' }) };
}
